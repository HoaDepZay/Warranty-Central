<?php

namespace App\Http\Controllers\Retail;

use App\Http\Controllers\Controller;

use App\Http\Requests\RetailOrderRequest;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Part;
use App\Models\Warehouse;
use App\Services\RetailOrderService;
use App\Services\StorefrontOrderService;
use Exception;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RetailOrderController extends Controller
{
    protected $retailOrderService;
    protected $retailOrderRepository;
    protected $storefrontOrderService;

    public function __construct(RetailOrderService $retailOrderService, \App\Repositories\Contracts\RetailOrderRepositoryInterface $retailOrderRepository, StorefrontOrderService $storefrontOrderService)
    {
        $this->retailOrderService = $retailOrderService;
        $this->retailOrderRepository = $retailOrderRepository;
        $this->storefrontOrderService = $storefrontOrderService;
    }

    public function index(Request $request)
    {
        $filters = $request->only(['search', 'status', 'warehouse_id', 'user_id']);
        $orders = $this->retailOrderRepository->getOrdersWithFilters($filters, 10);

        $warehouses = \App\Models\Warehouse::select('id', 'name')->get();
        $users = \App\Models\User::select('id', 'name')->get();

        return Inertia::render('Retail/Index', [
            'orders' => $orders,
            'warehouses' => $warehouses,
            'users' => $users,
            'filters' => $filters
        ]);
    }

    public function create()
    {
        // PhÃ¡Â»Â¥c vÃ¡Â»Â¥ mÃƒÂ n hÃƒÂ¬nh POS
        $warehouses = Warehouse::all();
        $customers = Customer::all();
        // Load parts với thông tin tồn kho & biến thể
        $parts = Part::with(['warehouses', 'primaryImage', 'category', 'brand', 'activeVariants.warehouses'])
            ->where('is_active', true)->where('is_sellable', true)
            ->get()
            ->map(function ($part) {
                return [
                    'id' => $part->id,
                    'sku' => $part->sku,
                    'name' => $part->name,
                    'price' => $part->price,
                    'is_serialized' => $part->is_serialized,
                    'warranty_months' => $part->warranty_months,
                    'image_url' => $part->image_url,
                    'brand' => $part->brand ? $part->brand->name : null,
                    'category' => $part->category ? $part->category->name : null,
                    'warehouses' => $part->warehouses->map(function ($w) {
                        return [
                            'id' => $w->id,
                            'stock' => $w->pivot->stock,
                        ];
                    }),
                    'variants' => $part->activeVariants->map(fn ($v) => [
                        'id' => $v->id,
                        'sku' => $v->sku,
                        'variant_name' => $v->variant_name,
                        'price' => $v->price,
                        'is_default' => (bool) $v->is_default,
                        'warehouses' => $v->warehouses->map(fn ($w) => [
                            'id' => $w->id,
                            'stock' => $w->pivot->stock,
                        ])->values(),
                    ])->values(),
                ];
            });

        $users = \App\Models\User::all();

        return Inertia::render('Retail/Create', [
            'warehouses' => $warehouses,
            'customers' => $customers,
            'parts' => $parts,
            'users' => $users
        ]);
    }

    public function store(RetailOrderRequest $request)
    {
        try {
            $order = $this->retailOrderService->createOrder(
                $request->validated()
            );

            return redirect()->route('retail.show', $order->id)
                ->with('success', 'Đơn hàng bán lẻ đã được tạo thành công.');
                
        } catch (Exception $e) {
            return back()->withErrors(['error' => $e->getMessage()]);
        }
    }

    public function show(Order $order)
    {
        $order->load(['customer', 'user', 'warehouse', 'orderDetails.part.unit', 'orderDetails.part.primaryImage', 'orderDetails.serials']);
        
        $customers = \App\Models\Customer::select('id', 'name', 'phone')->get();
        $settings = \App\Models\StorefrontSetting::query()->first();
        $bankCode = $settings?->sepay_bank_code ?: 'MB';
        $accNumber = $settings?->bank_account_number;
        $remainingAmount = $order->remainingAmount();
        $qrUrl = ($accNumber && $order->payment_status !== 'paid' && $remainingAmount > 0)
            ? 'https://qr.sepay.vn/img?' . http_build_query([
                'acc' => $accNumber,
                'bank' => $bankCode,
                'amount' => (int) round($remainingAmount),
                'des' => $order->order_code,
            ])
            : null;

        $expiresAt = $order->qr_expires_at ?? $order->created_at?->copy()->addMinutes(15);

        return Inertia::render('Retail/Show', [
            'order' => $order,
            'customers' => $customers,
            'warrantySerials' => \App\Models\WarrantySerial::query()
                ->where('order_id', $order->id)
                ->latest()
                ->get(['id', 'serial_number', 'part_id', 'part_variant_id', 'warranty_months', 'warranty_expires_at', 'status']),
            'sepayQr' => [
                'qr_url' => $qrUrl,
                'bank_name' => $settings?->bank_name,
                'bank_code' => $bankCode,
                'account_name' => $settings?->bank_account_name,
                'account_number' => $accNumber,
                'remaining_amount' => $remainingAmount,
                'expires_at' => $expiresAt?->toIso8601String(),
                'ttl_minutes' => 15,
            ],
        ]);
    }

    public function refreshQr(Order $order)
    {
        if ($order->payment_status !== 'paid') {
            $order->update(['qr_expires_at' => now()->addMinutes(15)]);
        }

        return back()->with('success', 'Đã gia hạn phiên thanh toán QR thêm 15 phút.');
    }

    public function paymentStatus(Order $order)
    {
        return response()->json([
            'payment_status' => $order->payment_status,
            'paid_amount' => (float) ($order->paid_amount ?? 0),
            'remaining_amount' => $order->remainingAmount(),
            'status' => $order->status,
        ]);
    }

    public function update(Request $request, Order $order)
    {
        $validated = $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'address' => 'nullable|string|max:255',
            'note' => 'nullable|string'
        ]);

        $order->update($validated);

        return back()->with('success', 'Đã cập nhật thông tin đơn hàng.');
    }

    public function cancel(Order $order)
    {
        try {
            if ($order->channel === 'website') {
                $this->storefrontOrderService->cancelOrder($order);
            } else {
                $this->retailOrderService->cancelOrder($order);
            }
            return back()->with('success', 'Đã hủy đơn hàng và hoàn lại tồn kho thành công.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Không thể hủy đơn hàng: ' . $e->getMessage()]);
        }
    }

    public function updateWebsiteStatus(Request $request, Order $order)
    {
        abort_unless($order->channel === 'website', 404);

        $data = $request->validate(['status' => ['required', 'in:processing,shipped,completed,cancelled']]);
        $transitions = [
            'pending' => ['processing', 'shipped', 'completed', 'cancelled'],
            'processing' => ['shipped', 'completed', 'cancelled'],
            'shipped' => ['completed', 'cancelled'],
        ];

        if (! in_array($data['status'], $transitions[$order->status] ?? [], true)) {
            return back()->withErrors(['status' => 'Không thể chuyển đơn sang trạng thái đã chọn.']);
        }

        try {
            if ($data['status'] === 'cancelled') {
                $this->storefrontOrderService->cancelOrder($order);
            } else {
                if ($data['status'] === 'shipped') {
                    $this->storefrontOrderService->markShipped($order);
                } elseif ($data['status'] === 'completed') {
                    $this->storefrontOrderService->markCompleted($order);
                } else {
                    $order->update(['status' => $data['status']]);
                }
            }

            $order->refresh();
            $email = $order->shipping_email ?: $order->customer?->email;
            if ($email) {
                try {
                    $eventType = $data['status'] === 'completed' ? 'completed' : 'status_changed';
                    \Illuminate\Support\Facades\Mail::to($email)->queue(new \App\Mail\OrderStatusMail($order, $eventType));
                } catch (\Throwable) {
                    // Ignore mail failure
                }
            }
        } catch (\Throwable $exception) {
            return back()->withErrors(['status' => $exception->getMessage()]);
        }

        return back()->with('success', 'Đã cập nhật trạng thái đơn website.');
    }

    public function updateWebsitePayment(Request $request, Order $order)
    {
        $data = $request->validate([
            'payment_status' => ['required', 'in:pending,partial,paid,refunded'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
        ]);
        if ($data['payment_status'] === 'refunded' && $order->payment_status !== 'refund_pending') {
            return back()->withErrors(['payment_status' => 'Đơn hàng chưa ở trạng thái chờ hoàn tiền.']);
        }
        if (in_array($data['payment_status'], ['paid', 'partial'], true) && $order->status === 'cancelled') {
            return back()->withErrors(['payment_status' => 'Không thể xác nhận thanh toán cho đơn đã hủy.']);
        }

        $total = (float) $order->total_amount;
        $paidAmount = (float) ($order->paid_amount ?? 0);
        if ($data['payment_status'] === 'paid') {
            $paidAmount = $total;
        } elseif ($data['payment_status'] === 'pending') {
            $paidAmount = 0;
        } elseif ($data['payment_status'] === 'partial') {
            $inputPaid = isset($data['paid_amount']) ? (float) $data['paid_amount'] : $paidAmount;
            if ($inputPaid <= 0 || $inputPaid >= $total) {
                return back()->withErrors(['paid_amount' => 'Số tiền đã thanh toán (đặt cọc) phải lớn hơn 0 và nhỏ hơn tổng đơn.']);
            }
            $paidAmount = $inputPaid;
        }

        $order->update([
            'payment_status' => $data['payment_status'],
            'paid_amount' => $paidAmount,
        ]);

        return back()->with('success', 'Đã cập nhật trạng thái thanh toán.');
    }

    public function destroy(Order $order)
    {
        try {
            $this->retailOrderService->deleteOrder($order);
            return back()->with('success', 'Đã hủy/xóa đơn hàng và hoàn lại tồn kho thành công.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Không thể xóa đơn hàng: ' . $e->getMessage()]);
        }
    }
}
