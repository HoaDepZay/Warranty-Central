<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Customer;
use App\Models\CustomerAccount;
use App\Models\Order;
use App\Models\Part;
use App\Models\StorefrontSetting;
use App\Models\StorefrontReturn;
use App\Services\SerialWarrantyService;
use App\Services\StorefrontOrderService;
use App\Services\StorefrontReturnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StorefrontController extends Controller
{
    public function __construct(private readonly StorefrontOrderService $orders, private readonly StorefrontReturnService $returns) {}

    public function products(Request $request): JsonResponse
    {
        $cacheKey = 'sf_products_v1_' . md5(json_encode($request->query()));
        $payload = Cache::remember($cacheKey, 120, function () use ($request) {
            $settings = Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first());
            $warehouseId = $settings?->online_warehouse_id;

            $query = Part::query()
                ->where('is_active', true)
                ->where('is_sellable', true)
                ->where('is_published', true)
                ->with(['brand:id,name', 'category:id,name', 'primaryImage'])
                ->withSum(['warehouses as stock' => fn ($q) => $q->where('warehouses.id', $warehouseId ?: 0)], 'part_warehouse.stock')
                ->withCount(['serials as available_serials' => fn ($q) => $q->where('warehouse_id', $warehouseId ?: 0)->where('status', 'available')]);

            if ($request->filled('search')) {
                $search = $request->string('search')->toString();
                $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('sku', 'like', "%{$search}%"));
            }
            if ($request->filled('category_id')) $query->where('category_id', $request->integer('category_id'));
            if ($request->filled('brand_id')) $query->where('brand_id', $request->integer('brand_id'));
            if ($request->filled('item_type')) $query->where('item_type', $request->string('item_type'));
            if ($request->filled('min_price')) $query->where('price', '>=', $request->input('min_price'));
            if ($request->filled('max_price')) $query->where('price', '<=', $request->input('max_price'));
            if ($request->boolean('in_stock')) {
                $query->whereHas('warehouses', fn ($q) => $q->where('warehouses.id', $warehouseId ?: 0)->wherePivot('stock', '>', 0));
                $query->where(fn ($q) => $q->where('is_serialized', false)->orWhereHas('serials', fn ($serials) => $serials->where('warehouse_id', $warehouseId ?: 0)->where('status', 'available')));
            }

            match ($request->input('sort')) {
                'price_asc' => $query->orderBy('price'),
                'price_desc' => $query->orderByDesc('price'),
                'discount' => $query->orderByRaw('CASE WHEN original_price > price THEN (original_price - price) / original_price ELSE 0 END DESC'),
                default => $query->latest(),
            };

            return $query->paginate(min(max($request->integer('per_page', 12), 1), 200))->through(fn (Part $part) => $this->presentPart($part, $warehouseId ?: 0));
        });

        return response()->json(['data' => $payload]);
    }

    public function product(string $sku): JsonResponse
    {
        $product = Cache::remember('sf_product_v1_' . md5($sku), 60, function () use ($sku) {
            $part = $this->catalogQuery()
                ->where(function ($q) use ($sku) {
                    $q->where('sku', $sku)
                        ->orWhereHas('activeVariants', fn ($vq) => $vq->where('sku', $sku));
                })
                ->firstOrFail();

            return $this->presentPart($part);
        });

        return response()->json(['data' => ['product' => $product]]);
    }

    public function categories(): JsonResponse
    {
        $categories = Cache::remember('sf_categories_v2', 120, function () {
            $pairs = Part::query()
                ->where('is_active', true)
                ->where('is_sellable', true)
                ->where('is_published', true)
                ->whereNotNull('category_id')
                ->whereNotNull('brand_id')
                ->select('category_id', 'brand_id')
                ->distinct()
                ->get()
                ->groupBy('category_id')
                ->map(fn ($rows) => $rows->pluck('brand_id')->values()->all());

            return Category::query()
                ->whereHas('parts', fn ($query) => $query->where('is_active', true)->where('is_sellable', true)->where('is_published', true))
                ->withCount(['parts as parts_count' => fn ($query) => $query->where('is_active', true)->where('is_sellable', true)->where('is_published', true)])
                ->orderBy('name')->get(['id', 'name'])
                ->map(fn ($c) => [
                    'id' => $c->id,
                    'name' => $c->name,
                    'parts_count' => $c->parts_count,
                    'brand_ids' => $pairs[$c->id] ?? [],
                ]);
        });

        return response()->json(['data' => $categories]);
    }

    public function brands(): JsonResponse
    {
        $brands = Cache::remember('sf_brands_v1', 120, fn () => Brand::query()
            ->whereHas('parts', fn ($query) => $query->where('is_active', true)->where('is_sellable', true)->where('is_published', true))
            ->orderBy('name')->get(['id', 'name']));

        return response()->json(['data' => $brands]);
    }

    public function settings(): JsonResponse
    {
        $settings = Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first());

        return response()->json(['data' => [
            'shipping_fee' => (float) ($settings?->shipping_fee ?? 0),
            'return_window_days' => (int) ($settings?->return_window_days ?? 7),
            'bank_name' => $settings?->bank_name,
            'sepay_bank_code' => $settings?->sepay_bank_code,
            'bank_account_name' => $settings?->bank_account_name,
            'bank_account_number' => $settings?->bank_account_number,
            'sepay_enabled' => (bool) ($settings?->sepay_enabled ?? false),
        ]]);
    }

    public function warrantyLookup(Request $request, SerialWarrantyService $serialWarranty): JsonResponse
    {
        $serial = trim((string) $request->query('serial', ''));
        if ($serial === '') {
            return response()->json([
                'found' => false,
                'is_company_product' => false,
                'warranty_status' => 'not_found',
                'is_under_warranty' => false,
                'message' => 'Vui lòng nhập số Serial / IMEI cần tra cứu.',
            ], 422);
        }

        $result = $serialWarranty->lookupBySerial($serial);

        if (!empty($result['customer'])) {
            $phone = (string) ($result['customer']['phone'] ?? '');
            $maskedPhone = strlen($phone) >= 4
                ? str_repeat('*', max(0, strlen($phone) - 3)) . substr($phone, -3)
                : '***';
            $result['customer'] = [
                'name' => $result['customer']['name'] ?? null,
                'phone_masked' => $maskedPhone,
            ];
        }

        return response()->json($result);
    }

    public function checkEmail(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:255']]);
        $email = Str::lower(trim($data['email']));

        if (CustomerAccount::query()->where('email', $email)->exists()) {
            return response()->json(['data' => ['status' => 'has_account']]);
        }

        $customer = Customer::query()->where('email', $email)->first();
        if (! $customer) {
            $guestOrder = Order::query()
                ->where('channel', 'website')
                ->where('shipping_email', $email)
                ->with('customer')
                ->latest()
                ->first();
            $customer = $guestOrder?->customer;
            $phone = $guestOrder?->shipping_phone ?: $customer?->phone;
            $name = $guestOrder?->shipping_name ?: $customer?->name;
        } else {
            $phone = $customer->phone;
            $name = $customer->name;
        }

        if ($customer || ! empty($phone)) {
            $digits = preg_replace('/\D+/', '', (string) $phone);
            $masked = strlen($digits) >= 6
                ? substr($digits, 0, 3) . '***' . substr($digits, -3)
                : '***';

            return response()->json([
                'data' => [
                    'status' => 'guest_purchased',
                    'masked_phone' => $masked,
                    'name' => $name,
                ],
            ]);
        }

        return response()->json(['data' => ['status' => 'new_customer']]);
    }

    public function activateGuest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);
        $email = Str::lower(trim($data['email']));
        $inputDigits = preg_replace('/\D+/', '', $data['phone']);

        if (CustomerAccount::query()->where('email', $email)->exists()) {
            throw ValidationException::withMessages(['email' => 'Email này đã có tài khoản. Vui lòng đăng nhập.']);
        }

        $customer = Customer::query()->where('email', $email)->first();
        $orders = Order::query()->where('channel', 'website')->where('shipping_email', $email)->get();
        if (! $customer && $orders->isNotEmpty()) {
            $customer = Customer::query()->find($orders->first()->customer_id);
        }

        if (! $customer) {
            throw ValidationException::withMessages(['email' => 'Không tìm thấy lịch sử mua hàng với email này.']);
        }

        $knownPhones = collect([$customer->phone])
            ->merge($orders->pluck('shipping_phone'))
            ->filter()
            ->map(fn ($p) => preg_replace('/\D+/', '', (string) $p))
            ->unique()
            ->all();

        if (! in_array($inputDigits, $knownPhones, true)) {
            throw ValidationException::withMessages(['phone' => 'Số điện thoại chưa khớp với đơn hàng đã đặt của email này.']);
        }

        $account = CustomerAccount::query()->create([
            'customer_id' => $customer->id,
            'email' => $email,
            'password' => $data['password'],
        ]);

        return response()->json(['data' => $this->issueToken($account)], 201);
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255', 'unique:customer_accounts,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);
        $data['email'] = Str::lower($data['email']);

        $customer = Customer::query()->where('email', $data['email'])->first();
        if ($customer?->account()->exists()) {
            throw ValidationException::withMessages(['email' => 'Email này đã có tài khoản.']);
        }
        $customer ??= Customer::query()->create([
            'name' => $data['name'], 'phone' => $data['phone'], 'email' => $data['email'],
        ]);
        $customer->update(['name' => $data['name'], 'phone' => $data['phone']]);

        $account = CustomerAccount::query()->create([
            'customer_id' => $customer->id,
            'email' => $data['email'],
            'password' => $data['password'],
        ]);

        return response()->json(['data' => $this->issueToken($account)], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $account = CustomerAccount::query()->with('customer')->where('email', Str::lower($data['email']))->first();

        if (! $account || ! Hash::check($data['password'], $account->password)) {
            throw ValidationException::withMessages(['email' => 'Email hoặc mật khẩu không đúng.']);
        }

        return response()->json(['data' => $this->issueToken($account)]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['data' => ['logged_out' => true]]);
    }

    public function orders(Request $request): JsonResponse
    {
        $orders = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)
            ->with(['orderDetails.part.primaryImage'])->latest()->paginate(20)
            ->through(fn (Order $order) => $this->presentOrder($order));

        return response()->json(['data' => $orders]);
    }

    public function order(Request $request, string $orderCode): JsonResponse
    {
        $order = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)
            ->where('order_code', $orderCode)
            ->with(['orderDetails.part.primaryImage', 'customer'])->firstOrFail();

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
        $token = trim((string) $request->query('guest_token', $request->header('X-Guest-Token', '')));
        if ($token === '') {
            return response()->json(['message' => 'Thiếu mã xác thực đơn hàng.'], 403);
        }

        $order = Order::query()
            ->where('channel', 'website')
            ->where('order_code', $orderCode)
            ->where('guest_token', $token)
            ->with(['orderDetails.part.primaryImage', 'customer'])
            ->firstOrFail();

        return response()->json(['data' => ['order' => $this->presentOrder($order)]]);
    }

    public function claimGuestAccount(Request $request, string $orderCode): JsonResponse
    {
        $token = trim((string) $request->input('guest_token', ''));
        $data = $request->validate([
            'guest_token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $order = Order::query()
            ->where('channel', 'website')
            ->where('order_code', $orderCode)
            ->where('guest_token', $token)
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

        return response()->json(['data' => $this->issueToken($account)], 201);
    }

    public function cancelOrder(Request $request, string $orderCode): JsonResponse
    {
        $order = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)
            ->where('order_code', $orderCode)->firstOrFail();

        return response()->json(['data' => ['order' => $this->presentOrder($this->orders->cancelOrder($order))]]);
    }

    public function cancelGuestOrder(Request $request, string $orderCode): JsonResponse
    {
        $token = (string) $request->input('guest_token', '');
        $order = Order::query()->where('channel', 'website')
            ->where('order_code', $orderCode)
            ->where('guest_token', $token)
            ->firstOrFail();

        return response()->json(['data' => ['order' => $this->presentOrder($this->orders->cancelOrder($order))]]);
    }

    public function switchOrderToQr(Request $request, string $orderCode): JsonResponse
    {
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

    public function returns(Request $request): JsonResponse
    {
        $rows = StorefrontReturn::query()->where('customer_account_id', $request->user()->id)
            ->with('items.orderDetail')->latest()->paginate(20);
        return response()->json(['data' => $rows]);
    }

    public function createReturn(Request $request, string $orderCode): JsonResponse
    {
        $order = Order::query()->where('channel', 'website')
            ->where('customer_id', $request->user()->customer_id)->where('order_code', $orderCode)->firstOrFail();
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.order_detail_id' => ['required', 'integer', 'distinct', 'exists:order_details,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.serial_ids' => ['sometimes', 'array', 'max:99'],
            'items.*.serial_ids.*' => ['integer', 'distinct', 'exists:part_serials,id'],
        ]);
        $return = $this->returns->createRequest($request->user(), $order, $data);
        return response()->json(['data' => ['return' => $this->presentReturn($return)]], 201);
    }

    public function cancelReturn(Request $request, string $returnCode): JsonResponse
    {
        $return = StorefrontReturn::query()->where('customer_account_id', $request->user()->id)
            ->where('return_code', $returnCode)->firstOrFail();
        $return = $this->returns->cancelRequest($return);
        return response()->json(['data' => ['return' => $this->presentReturn($return)]]);
    }

    private function catalogQuery(): \Illuminate\Database\Eloquent\Builder
    {
        $warehouseId = Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first())?->online_warehouse_id ?: 0;

        return Part::query()->where('is_active', true)->where('is_sellable', true)->where('is_published', true)
            ->with(['brand:id,name', 'category:id,name', 'primaryImage', 'images', 'activeVariants.warehouses'])
            ->withSum(['warehouses as stock' => fn ($q) => $q->where('warehouses.id', $warehouseId)], 'part_warehouse.stock')
            ->withCount(['serials as available_serials' => fn ($q) => $q->where('warehouse_id', $warehouseId)->where('status', 'available')]);
    }

    private function presentPart(Part $part, ?int $warehouseId = null): array
    {
        $warehouseId ??= (int) (Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first())?->online_warehouse_id ?: 0);
        $imageUrl = $this->publicImageUrl($part->primaryImage?->image_url);
        $gallery = $part->relationLoaded('images')
            ? $part->images->sortByDesc('is_primary')->map(fn ($img) => $this->publicImageUrl($img->image_url))->filter()->values()->all()
            : ($imageUrl ? [$imageUrl] : []);

        $price = (float) $part->price;
        $originalPrice = $part->original_price ? (float) $part->original_price : null;
        $discountPercent = ($originalPrice && $originalPrice > $price && $price > 0)
            ? (int) round((($originalPrice - $price) / $originalPrice) * 100)
            : 0;

        return [
            'id' => $part->id,
            'sku' => $part->sku,
            'name' => $part->name,
            'description' => $part->description,
            'item_type' => $part->item_type,
            'is_serialized' => $part->is_serialized,
            'warranty_months' => $part->warranty_months,
            'condition_label' => $part->condition_label ?? 'Mới 100% Chính hãng',
            'specifications' => $part->specifications ?? [],
            'highlights' => $part->highlights ?? [],
            'price' => $price,
            'original_price' => $originalPrice,
            'discount_percent' => $discountPercent,
            'stock' => $part->is_serialized ? min((int) ($part->stock ?? 0), (int) ($part->available_serials ?? 0)) : (int) ($part->stock ?? 0),
            'brand_id' => $part->brand_id,
            'brand_name' => $part->brand?->name,
            'category_id' => $part->category_id,
            'category_name' => $part->category?->name,
            'image_url' => $imageUrl,
            'gallery' => $gallery,
            'variants' => $part->relationLoaded('activeVariants') ? $part->activeVariants->map(function ($v) use ($part, $warehouseId) {
                $vStock = $v->warehouses->firstWhere('id', $warehouseId)?->pivot?->stock;
                return [
                    'id' => $v->id,
                    'sku' => $v->sku,
                    'variant_name' => $v->variant_name,
                    'price' => (float) $v->price,
                    'original_price' => $v->original_price ? (float) $v->original_price : null,
                    'is_default' => (bool) $v->is_default,
                    'stock' => $vStock !== null ? (int) $vStock : (int) ($part->stock ?? 0),
                ];
            })->values()->all() : [],
        ];
    }

    private function issueToken(CustomerAccount $account): array
    {
        $account->load('customer');

        return [
            'token' => $account->createToken('warranty-store', ['*'], now()->addDays(30))->plainTextToken,
            'customer' => [
                'id' => $account->customer_id,
                'name' => $account->customer?->name,
                'email' => $account->email,
                'phone' => $account->customer?->phone,
                'address' => $account->customer?->address,
            ],
        ];
    }

    private function presentOrder(Order $order): array
    {
        $order->loadMissing(['orderDetails.part.primaryImage', 'orderDetails.serials', 'storefrontReturns.items.orderDetail']);
        $settings = StorefrontSetting::query()->first();

        $bankCode = $settings?->sepay_bank_code ?: 'MB';
        $accNumber = $settings?->bank_account_number;
        $remainingAmount = $order->remainingAmount();
        $qrUrl = ($order->payment_method === 'bank_transfer' && $order->payment_status !== 'paid' && $remainingAmount > 0 && $accNumber)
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

    private function presentReturn(StorefrontReturn $return): array
    {
        return [
            'return_code' => $return->return_code, 'status' => $return->status,
            'reason' => $return->reason, 'staff_note' => $return->staff_note,
            'refund_amount' => $return->refund_amount === null ? null : (float) $return->refund_amount,
            'created_at' => $return->created_at?->format('d/m/Y H:i'),
        ];
    }

    private function publicImageUrl(?string $imageUrl): ?string
    {
        if (! $imageUrl || Str::startsWith($imageUrl, ['http://', 'https://'])) {
            return $imageUrl;
        }

        return url('/'.ltrim($imageUrl, '/'));
    }
}
