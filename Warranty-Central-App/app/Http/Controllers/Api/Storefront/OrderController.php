<?php

namespace App\Http\Controllers\Api\Storefront;

use App\Http\Controllers\Controller;
use App\Models\CustomerAccount;
use App\Models\Order;
use App\Models\StorefrontReturn;
use App\Models\StorefrontSetting;
use App\Services\StorefrontOrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function __construct(private readonly StorefrontOrderService $orders) {}

    public function orders(Request $request): JsonResponse
    {
        $orders = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)
            ->with(['orderDetails.part.primaryImage', 'orderDetails.serials', 'storefrontReturns'])
            ->latest()->paginate(15);

        return response()->json(['data' => $orders->through(fn (Order $order) => $this->presentOrder($order))]);
    }

    public function order(Request $request, string $orderCode): JsonResponse
    {
        if (! $this->isBankTransferEnabled()) {
            throw ValidationException::withMessages(['payment_method' => 'Thanh toán chuyển khoản hiện đang tạm tắt.']);
        }

        $order = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)
            ->where('order_code', $orderCode)
            ->with(['orderDetails.part.primaryImage', 'orderDetails.serials', 'storefrontReturns.items.orderDetail'])
            ->firstOrFail();

        return response()->json(['data' => ['order' => $this->presentOrder($order)]]);
    }

    public function createOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'recipient_phone' => ['required', 'string', 'max:30'],
            'recipient_email' => ['required', 'email', 'max:255'],
            'address' => ['required', 'string', 'max:1000'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'payment_method' => ['required', 'in:cod,bank_transfer'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.sku' => ['required', 'string', 'max:255', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        if ($data['payment_method'] === 'bank_transfer' && ! $this->isBankTransferEnabled()) {
            throw ValidationException::withMessages(['payment_method' => 'Thanh toán chuyển khoản hiện đang tạm tắt. Vui lòng chọn phương thức khác.']);
        }

        $order = $this->orders->placeOrder($request->user(), $data);

        return response()->json(['data' => ['order' => $this->presentOrder($order)]], 201);
    }

    public function createGuestOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'recipient_phone' => ['required', 'string', 'max:30'],
            'recipient_email' => ['required', 'email', 'max:255'],
            'address' => ['required', 'string', 'max:1000'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'payment_method' => ['required', 'in:cod,bank_transfer'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.sku' => ['required', 'string', 'max:255', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        if ($data['payment_method'] === 'bank_transfer' && ! $this->isBankTransferEnabled()) {
            throw ValidationException::withMessages(['payment_method' => 'Thanh toán chuyển khoản hiện đang tạm tắt. Vui lòng chọn phương thức khác.']);
        }

        $order = $this->orders->placeGuestOrder($data);

        return response()->json([
            'data' => [
                'order' => $this->presentOrder($order),
                'guest_token' => $order->guest_token,
            ],
        ], 201);
    }

    public function guestOrder(Request $request, string $orderCode): JsonResponse
    {
        $token = (string) $request->query('guest_token', '');
        if ($token === '') {
            abort(403, 'Thiếu mã xác thực đơn hàng.');
        }

        $order = Order::query()->where('channel', 'website')
            ->where('order_code', $orderCode)
            ->where('guest_token', $token)
            ->with(['orderDetails.part.primaryImage', 'orderDetails.serials', 'storefrontReturns.items.orderDetail'])
            ->firstOrFail();

        return response()->json(['data' => ['order' => $this->presentOrder($order)]]);
    }

    public function claimGuestAccount(Request $request, string $orderCode): JsonResponse
    {
        $data = $request->validate([
            'guest_token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $order = Order::query()->where('channel', 'website')
            ->where('order_code', $orderCode)
            ->where('guest_token', $data['guest_token'])
            ->with('customer')
            ->firstOrFail();

        $customer = $order->customer;
        $email = Str::lower(trim((string) ($order->shipping_email ?: $customer?->email)));
        if (! $customer || $email === '') {
            throw ValidationException::withMessages(['password' => 'Không tìm thấy email khách hàng trên đơn này.']);
        }
        if ($customer->account()->exists() || CustomerAccount::query()->where('email', $email)->exists()) {
            throw ValidationException::withMessages(['password' => 'Email này đã có tài khoản. Vui lòng đăng nhập để xem toàn bộ đơn hàng.']);
        }

        $account = CustomerAccount::query()->create([
            'customer_id' => $customer->id,
            'email' => $email,
            'password' => $data['password'],
        ]);

        $account->load('customer');

        return response()->json([
            'data' => [
                'token' => $account->createToken('warranty-store', ['*'], now()->addDays(30))->plainTextToken,
                'customer' => [
                    'id' => $account->customer_id,
                    'name' => $account->customer?->name,
                    'email' => $account->email,
                    'phone' => $account->customer?->phone,
                    'address' => $account->customer?->address,
                ],
            ],
        ], 201);
    }

    public function cancelOrder(Request $request, string $orderCode): JsonResponse
    {
        if (! $this->isBankTransferEnabled()) {
            throw ValidationException::withMessages(['payment_method' => 'Thanh toán chuyển khoản hiện đang tạm tắt.']);
        }

        $order = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)
            ->where('order_code', $orderCode)->firstOrFail();

        return response()->json(['data' => ['order' => $this->presentOrder($this->orders->cancelOrder($order))]]);
    }

    public function cancelGuestOrder(Request $request, string $orderCode): JsonResponse
    {
        if (! $this->isBankTransferEnabled()) {
            throw ValidationException::withMessages(['payment_method' => 'Thanh toán chuyển khoản hiện đang tạm tắt.']);
        }

        $token = (string) $request->input('guest_token', '');
        $order = Order::query()->where('channel', 'website')
            ->where('order_code', $orderCode)
            ->where('guest_token', $token)
            ->firstOrFail();

        return response()->json(['data' => ['order' => $this->presentOrder($this->orders->cancelOrder($order))]]);
    }

    public function switchOrderToQr(Request $request, string $orderCode): JsonResponse
    {
        if (! $this->isBankTransferEnabled()) {
            throw ValidationException::withMessages(['payment_method' => 'Thanh toán chuyển khoản hiện đang tạm tắt.']);
        }

        $order = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)
            ->where('order_code', $orderCode)->firstOrFail();

        if (! in_array($order->status, ['pending', 'processing', 'shipped'], true) || $order->payment_status === 'paid') {
            throw ValidationException::withMessages(['payment_method' => 'Đơn hàng này không thể chuyển sang thanh toán QR.']);
        }

        $order->update([
            'payment_method' => 'bank_transfer',
            'qr_expires_at' => now()->addMinutes(15),
        ]);

        return response()->json(['data' => ['order' => $this->presentOrder($order->fresh(['orderDetails.part.primaryImage', 'customer']))]]);
    }

    public function switchGuestOrderToQr(Request $request, string $orderCode): JsonResponse
    {
        if (! $this->isBankTransferEnabled()) {
            throw ValidationException::withMessages(['payment_method' => 'Thanh toán chuyển khoản hiện đang tạm tắt.']);
        }

        $token = (string) $request->input('guest_token', '');
        $order = Order::query()->where('channel', 'website')
            ->where('order_code', $orderCode)
            ->where('guest_token', $token)
            ->firstOrFail();

        if (! in_array($order->status, ['pending', 'processing', 'shipped'], true) || $order->payment_status === 'paid') {
            throw ValidationException::withMessages(['payment_method' => 'Đơn hàng này không thể chuyển sang thanh toán QR.']);
        }

        $order->update([
            'payment_method' => 'bank_transfer',
            'qr_expires_at' => now()->addMinutes(15),
        ]);

        return response()->json(['data' => ['order' => $this->presentOrder($order->fresh(['orderDetails.part.primaryImage', 'customer']))]]);
    }

    private function isBankTransferEnabled(): bool
    {
        return (bool) (StorefrontSetting::query()->value('sepay_enabled') ?? false);
    }

    private function presentOrder(Order $order): array
    {
        $order->loadMissing(['orderDetails.part.primaryImage', 'orderDetails.serials', 'storefrontReturns.items.orderDetail']);
        $settings = StorefrontSetting::query()->first();

        $bankCode = $settings?->sepay_bank_code ?: 'MB';
        $accNumber = $settings?->bank_account_number;
        $remainingAmount = $order->remainingAmount();
        $qrUrl = ($settings?->sepay_enabled && $order->payment_method === 'bank_transfer' && $order->payment_status !== 'paid' && $remainingAmount > 0 && $accNumber)
            ? 'https://qr.sepay.vn/img?' . http_build_query([
                'acc' => $accNumber,
                'bank' => $bankCode,
                'amount' => (int) round($remainingAmount),
                'des' => $order->order_code,
            ])
            : null;

        $expiresAt = $order->qr_expires_at ?? $order->created_at?->copy()->addMinutes(15);

        return [
            'id' => $order->id,
            'order_code' => $order->order_code,
            'qr_url' => $qrUrl,
            'qr_expires_at' => $expiresAt?->toIso8601String(),
            'bank_name' => $settings?->bank_name,
            'bank_account_name' => $settings?->bank_account_name,
            'bank_account_number' => $accNumber,
            'status' => $order->status,
            'status_label' => match ($order->status) {
                'pending' => 'Chờ xác nhận', 'processing' => 'Đang chuẩn bị', 'shipped' => 'Đang giao',
                'completed' => 'Hoàn tất', 'cancelled' => 'Đã hủy', default => $order->status,
            },
            'payment_method' => $order->payment_method,
            'payment_method_label' => $order->payment_method === 'cod' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản ngân hàng',
            'payment_status' => $order->payment_status,
            'payment_status_label' => match ($order->payment_status) {
                'paid' => 'Hoàn thành thanh toán',
                'partial' => 'Thanh toán 1 phần (Đã đặt cọc)',
                'refund_pending' => 'Chờ hoàn tiền',
                'partially_refunded' => 'Đã hoàn một phần',
                'refunded' => 'Đã hoàn tiền',
                default => 'Chưa thanh toán',
            },
            'paid_amount' => (float) ($order->paid_amount ?? 0),
            'remaining_amount' => $remainingAmount,
            'shipping_name' => $order->shipping_name,
            'shipping_phone' => $order->shipping_phone,
            'shipping_email' => $order->shipping_email,
            'address' => $order->address,
            'shipping_fee' => (float) $order->shipping_fee,
            'total_amount' => (float) $order->total_amount,
            'created_at' => $order->created_at?->format('d/m/Y H:i'),
            'completed_at' => $order->completed_at?->format('d/m/Y H:i'),
            'return_window_days' => (int) ($settings?->return_window_days ?? 7),
            'can_return' => $order->status === 'completed' && $order->completed_at
                && now()->lte($order->completed_at->copy()->addDays((int) ($settings?->return_window_days ?? 7))),
            'returns' => $order->storefrontReturns->map(fn (StorefrontReturn $return) => [
                'return_code' => $return->return_code, 'status' => $return->status,
                'reason' => $return->reason, 'staff_note' => $return->staff_note,
                'refund_amount' => $return->refund_amount === null ? null : (float) $return->refund_amount,
                'created_at' => $return->created_at?->format('d/m/Y H:i'),
            ])->values()->all(),
            'items' => $order->orderDetails->map(fn ($detail) => [
                'order_detail_id' => $detail->id,
                'part_name' => $detail->part_name ?? $detail->part?->name,
                'sku' => $detail->sku ?? $detail->part?->sku,
                'quantity' => $detail->quantity,
                'unit_price' => (float) $detail->unit_price,
                'subtotal' => (float) $detail->subtotal,
                'warranty_months' => $detail->warranty_months,
                'warranty_expires_at' => $detail->warranty_months && $order->completed_at
                    ? $order->completed_at->copy()->addMonths($detail->warranty_months)->format('d/m/Y') : null,
                'serials' => $detail->serials->map(fn ($serial) => [
                    'id' => $serial->id, 'serial_number' => $serial->serial_number,
                    'warranty_started_at' => $serial->pivot->warranty_started_at ? \Illuminate\Support\Carbon::parse($serial->pivot->warranty_started_at)->format('d/m/Y') : null,
                    'warranty_expires_at' => $serial->pivot->warranty_expires_at ? \Illuminate\Support\Carbon::parse($serial->pivot->warranty_expires_at)->format('d/m/Y') : null,
                ])->values()->all(),
                'image_url' => $this->publicImageUrl($detail->part?->primaryImage?->image_url),
            ])->values()->all(),
        ];
    }

    private function publicImageUrl(?string $imageUrl): ?string
    {
        if (! $imageUrl || Str::startsWith($imageUrl, ['http://', 'https://'])) {
            return $imageUrl;
        }

        return url('/' . ltrim($imageUrl, '/'));
    }
}
