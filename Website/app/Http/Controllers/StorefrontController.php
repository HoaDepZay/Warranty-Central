<?php

namespace App\Http\Controllers;

use App\Services\StorefrontApi;
use App\Services\StorefrontApiException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\View\View;

class StorefrontController extends Controller
{
    public function __construct(private readonly StorefrontApi $api) {}

    public function home(): View
    {
        $homeData = Cache::get('web_home_data_v2');
        if ($homeData === null) {
            $products = $this->safe(fn () => $this->api->products(['per_page' => 150]));
            $discounted = $this->safe(fn () => $this->api->products(['per_page' => 5, 'sort' => 'discount']));
            $categories = $this->safe(fn () => $this->api->categories());
            $brands = $this->safe(fn () => $this->api->brands());

            $allProducts = $products['data'] ?? $products['items'] ?? [];
            $homeData = [
                'products' => array_slice($allProducts, 0, 10),
                'allProducts' => $allProducts,
                'discountedProducts' => $discounted['data'] ?? $discounted['items'] ?? [],
                'categories' => $categories['data'] ?? $categories ?? [],
                'brands' => $brands['data'] ?? $brands ?? [],
                'apiUnavailable' => $products === null,
            ];

            if ($products !== null) {
                Cache::put('web_home_data_v2', $homeData, 120);
            }
        }

        return view('shop.home', $homeData);
    }

    public function homeFilter(Request $request): \Illuminate\Http\Response
    {
        $categoryId = $request->query('category');
        $brandId = $request->query('brand');
        $cacheKey = 'web_home_filter_v1_' . md5(($categoryId ?? '') . '|' . ($brandId ?? ''));

        $products = Cache::remember($cacheKey, 60, function () use ($categoryId, $brandId) {
            $res = $this->safe(fn () => $this->api->products([
                'category_id' => $categoryId ?: null,
                'brand_id' => $brandId ?: null,
                'per_page' => 10,
            ]));

            return $res['data'] ?? $res['items'] ?? [];
        });

        $html = '';
        foreach ($products as $product) {
            $html .= view('shop._product-card', ['product' => $product])->render();
        }
        if ($html === '') {
            $html = '<p style="color:var(--tp-muted);grid-column:1/-1;padding:16px 0;">Không có sản phẩm phù hợp với bộ lọc đã chọn.</p>';
        }

        return response($html);
    }

    public function catalog(Request $request): \Illuminate\Http\Response
    {
        $startedAt = microtime(true);
        $filters = $request->only(['q', 'category', 'brand', 'price', 'in_stock', 'sort', 'page', 'item_type']);
        [$minPrice, $maxPrice] = match ($filters['price'] ?? '') {
            'under-1m' => [null, 999999],
            '1m-3m' => [1000000, 3000000],
            'over-3m' => [3000001, null],
            default => [null, null],
        };
        $normalized = array_filter($filters, fn ($v) => $v !== null && $v !== '');
        if (isset($normalized['q'])) {
            $normalized['q'] = mb_strtolower(preg_replace('/\s+/', ' ', trim((string) $normalized['q'])));
            if ($normalized['q'] === '') {
                unset($normalized['q']);
            }
        }
        if (($normalized['page'] ?? null) == 1) {
            unset($normalized['page']);
        }
        if (($normalized['sort'] ?? null) === 'relevance') {
            unset($normalized['sort']);
        }
        ksort($normalized);

        $prodCacheKey = 'web_catalog_p_v1_' . md5(json_encode($normalized));
        $products = Cache::get($prodCacheKey);
        $webSource = 'website_' . config('cache.default') . '_cache_hit';
        if ($products === null) {
            $webSource = 'website_cache_miss_called_api';
            $products = $this->safe(fn () => $this->api->products([
                'search' => $filters['q'] ?? null,
                'category_id' => $filters['category'] ?? null,
                'brand_id' => $filters['brand'] ?? null,
                'item_type' => $filters['item_type'] ?? null,
                'min_price' => $minPrice,
                'max_price' => $maxPrice,
                'in_stock' => $filters['in_stock'] ?? null,
                'sort' => $filters['sort'] ?? null,
                'page' => $filters['page'] ?? 1,
            ]));
            if ($products !== null) {
                Cache::put($prodCacheKey, $products, 60);
            }
        }

        $meta = Cache::remember('web_catalog_meta_v1', 120, function () {
            return [
                'categories' => $this->safe(fn () => $this->api->categories()) ?? [],
                'brands' => $this->safe(fn () => $this->api->brands()) ?? [],
            ];
        });

        $elapsedMs = round((microtime(true) - $startedAt) * 1000, 1);
        Log::info('[Web CatalogTrace]', [
            'source' => $webSource,
            'cache_key' => $prodCacheKey,
            'filters' => $normalized,
            'time_ms' => $elapsedMs,
        ]);

        return response()
            ->view('shop.catalog', [
                'products' => $products['data'] ?? $products['items'] ?? [],
                'pagination' => $products,
                'categories' => $meta['categories'],
                'brands' => $meta['brands'],
                'apiUnavailable' => $products === null,
                'filters' => $filters,
            ])
            ->header('X-Web-Cache', $webSource)
            ->header('X-Web-Time-Ms', (string) $elapsedMs);
    }

    public function product(string $sku): View
    {
        $product = $this->api->product($sku);
        $product = $product['product'] ?? $product;
        $related = $this->api->products(['category_id' => $product['category_id'] ?? null, 'per_page' => 4]);

        return view('shop.product', [
            'product' => $product,
            'related' => array_values(array_filter($related['data'] ?? $related['items'] ?? [], fn ($item) => ($item['sku'] ?? null) !== $sku)),
        ]);
    }

    public function cart(): View
    {
        $cart = $this->cartWithProducts();

        return view('shop.cart', ['cart' => $cart]);
    }

    public function addToCart(Request $request): RedirectResponse|\Illuminate\Http\JsonResponse
    {
        $validated = $request->validate([
            'sku' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'name' => ['nullable', 'string', 'max:255'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'image_url' => ['nullable', 'string', 'max:1000'],
            'stock' => ['nullable', 'integer', 'min:0'],
            'buy_now' => ['nullable'],
        ]);

        if (isset($validated['name'], $validated['price'], $validated['stock'])) {
            $product = [
                'sku' => $validated['sku'],
                'name' => $validated['name'],
                'price' => (float) $validated['price'],
                'image_url' => $validated['image_url'] ?? null,
                'stock' => (int) $validated['stock'],
            ];
        } else {
            try {
                $product = $this->api->product($validated['sku']);
                $product = $product['product'] ?? $product;
            } catch (\Throwable $e) {
                $msg = $e->getMessage() ?: 'Không thể kiểm tra tồn kho sản phẩm lúc này, vui lòng thử lại.';
                return $request->expectsJson()
                    ? response()->json(['ok' => false, 'message' => $msg], 422)
                    : back()->withErrors(['cart' => $msg]);
            }
        }

        if ((int) ($product['stock'] ?? 0) < 1) {
            $msg = 'Sản phẩm hiện đã hết hàng.';
            return $request->expectsJson()
                ? response()->json(['ok' => false, 'message' => $msg], 422)
                : back()->withErrors(['cart' => $msg]);
        }

        $cart = session('cart', []);
        $newQuantity = ($cart[$validated['sku']] ?? 0) + $validated['quantity'];
        if ($newQuantity > (int) $product['stock']) {
            $msg = 'Số lượng vượt quá tồn kho hiện có.';
            return $request->expectsJson()
                ? response()->json(['ok' => false, 'message' => $msg], 422)
                : back()->withErrors(['cart' => $msg]);
        }
        $cart[$validated['sku']] = min(99, $newQuantity);
        session(['cart' => $cart]);

        $meta = session('cart_meta', []);
        $meta[$validated['sku']] = [
            'sku' => $validated['sku'],
            'name' => $product['name'] ?? $validated['sku'],
            'price' => (float) ($product['price'] ?? 0),
            'image_url' => $product['image_url'] ?? null,
            'stock' => (int) ($product['stock'] ?? 0),
        ];
        session(['cart_meta' => $meta]);

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'cart_count' => array_sum($cart),
                'message' => 'Đã thêm sản phẩm vào giỏ hàng.',
            ]);
        }

        if ($request->boolean('buy_now')) {
            return redirect()->route('checkout');
        }

        return back()->with('success', 'Đã thêm sản phẩm vào giỏ hàng.');
    }

    public function updateCart(Request $request, string $sku): RedirectResponse
    {
        $validated = $request->validate(['quantity' => ['required', 'integer', 'min:1', 'max:99']]);
        $cart = session('cart', []);

        if (array_key_exists($sku, $cart)) {
            $payload = $this->api->product($sku);
            $product = $payload['product'] ?? $payload;
            if ($validated['quantity'] > (int) ($product['stock'] ?? 0)) {
                return back()->withErrors(['cart' => 'Số lượng vượt quá tồn kho hiện có.']);
            }
            $cart[$sku] = $validated['quantity'];
            session(['cart' => $cart]);
        }

        return redirect()->route('cart.index');
    }

    public function removeFromCart(string $sku): RedirectResponse
    {
        $cart = session('cart', []);
        unset($cart[$sku]);
        session(['cart' => $cart]);

        return redirect()->route('cart.index');
    }

    public function checkout(): View|RedirectResponse
    {
        $cart = $this->cartWithProducts();

        if ($cart['items'] === []) {
            return redirect()->route('cart.index')->with('error', 'Giỏ hàng của bạn đang trống.');
        }

        return view('shop.checkout', [
            'cart' => $cart,
            'settings' => $this->api->settings(),
            'customer' => session('store_customer', []),
        ]);
    }

    public function placeOrder(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'recipient_phone' => ['required', 'string', 'max:30'],
            'recipient_email' => ['required', 'email', 'max:255'],
            'address' => ['required', 'string', 'max:1000'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'payment_method' => ['required', 'in:cod,bank_transfer'],
        ]);

        $items = collect(session('cart', []))
            ->map(fn ($quantity, $sku) => ['sku' => $sku, 'quantity' => (int) $quantity])
            ->values()->all();

        if ($items === []) {
            return redirect()->route('cart.index')->with('error', 'Giỏ hàng của bạn đang trống.');
        }

        try {
            if (session()->has('store_token')) {
                $payload = $this->api->createOrder([...$validated, 'items' => $items]);
            } else {
                $payload = $this->api->createGuestOrder([...$validated, 'items' => $items]);
            }
        } catch (StorefrontApiException $exception) {
            return back()->withInput()->withErrors($exception->errors ?: ['order' => $exception->getMessage()]);
        }

        session()->forget('cart');

        $order = $payload['order'] ?? $payload;
        $orderCode = $order['order_code'] ?? $order['id'];

        if (! empty($payload['guest_token'])) {
            $guestOrders = session('guest_orders', []);
            $guestOrders[$orderCode] = $payload['guest_token'];
            session()->put('guest_orders', $guestOrders);
        }

        return redirect()->route('orders.show', $orderCode);
    }

    public function order(string $orderCode): View|RedirectResponse
    {
        $guestToken = session("guest_orders.{$orderCode}");
        if (session()->has('store_token')) {
            $order = $this->api->order($orderCode);
        } elseif ($guestToken) {
            $order = $this->api->guestOrder($orderCode, $guestToken);
        } else {
            return redirect()->route('account.login')->with('error', 'Vui lòng đăng nhập để xem đơn hàng này.');
        }

        $settings = $this->safe(fn () => $this->api->settings()) ?? [];

        return view('orders.show', [
            'order' => $order['order'] ?? $order,
            'isGuestOrder' => ! session()->has('store_token') && (bool) $guestToken,
            'bankTransferEnabled' => (bool) ($settings['sepay_enabled'] ?? false),
        ]);
    }

    public function paymentStatus(string $orderCode): \Illuminate\Http\JsonResponse
    {
        try {
            $guestToken = session("guest_orders.{$orderCode}");
            if (session()->has('store_token')) {
                $payload = $this->api->order($orderCode);
            } elseif ($guestToken) {
                $payload = $this->api->guestOrder($orderCode, $guestToken);
            } else {
                return response()->json(['payment_status' => 'pending'], 200);
            }
            $order = $payload['order'] ?? $payload;
            return response()->json([
                'payment_status' => $order['payment_status'] ?? 'pending',
                'paid_amount' => (float) ($order['paid_amount'] ?? 0),
                'status' => $order['status'] ?? 'pending',
            ]);
        } catch (StorefrontApiException) {
            return response()->json(['payment_status' => 'pending'], 200);
        }
    }

    public function claimAccount(Request $request, string $orderCode): RedirectResponse
    {
        $guestToken = session("guest_orders.{$orderCode}");
        if (! $guestToken) {
            return back()->withErrors(['password' => 'Phiên đặt hàng không hợp lệ.']);
        }

        $validated = $request->validate([
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        try {
            $result = $this->api->claimGuestAccount($orderCode, $guestToken, $validated['password'], $validated['password_confirmation']);
        } catch (StorefrontApiException $exception) {
            return back()->withErrors($exception->errors ?: ['password' => $exception->getMessage()]);
        }

        $request->session()->regenerate();
        $request->session()->put('store_token', $result['token']);
        $request->session()->put('store_customer', $result['customer']);

        return redirect()->route('orders.show', $orderCode)->with('success', 'Đã tạo tài khoản thành công! Bạn có thể theo dõi tất cả đơn hàng và bảo hành bất cứ lúc nào.');
    }

    public function orders(Request $request): View
    {
        $orders = $this->api->orders();
        $supportRes = $this->safe(fn () => $this->api->supportTickets([]));
        $supportRequests = $supportRes['data'] ?? $supportRes ?? [];
        $ticketsRes = $this->safe(fn () => $this->api->customerTickets());
        $tickets = $ticketsRes['data'] ?? $ticketsRes ?? [];
        $settings = $this->safe(fn () => $this->api->settings()) ?? [];

        return view('orders.index', [
            'orders' => $orders['data'] ?? $orders,
            'supportRequests' => is_array($supportRequests) ? $supportRequests : [],
            'tickets' => is_array($tickets) ? $tickets : [],
            'customer' => session('store_customer', []),
            'activeTab' => $request->query('tab', session('account_tab', 'orders')),
            'bankTransferEnabled' => (bool) ($settings['sepay_enabled'] ?? false),
        ]);
    }

    public function cancelSupportTicket(string $ticketCode): RedirectResponse
    {
        try {
            $this->api->cancelSupportTicket($ticketCode);
        } catch (StorefrontApiException $exception) {
            return redirect()->route('account.index', ['tab' => 'support'])
                ->withErrors(['ticket' => $exception->getMessage()]);
        }

        return redirect()->route('account.index', ['tab' => 'support'])
            ->with('success', "Đã hủy yêu cầu hỗ trợ #{$ticketCode}.");
    }

    public function scheduleTicketReturn(Request $request, string $ticketCode): RedirectResponse
    {
        $validated = $request->validate([
            'return_method' => ['required', 'in:center_pickup,shipping'],
            'return_scheduled_at' => ['required', 'date'],
            'return_address' => ['nullable', 'required_if:return_method,shipping', 'string', 'max:500'],
        ]);

        try {
            $this->api->scheduleTicketReturn($ticketCode, $validated);
        } catch (StorefrontApiException $exception) {
            return redirect()->route('account.index', ['tab' => 'cases'])
                ->withInput()
                ->withErrors($exception->errors ?: ['return_schedule' => $exception->getMessage()]);
        }

        return redirect()->route('account.index', ['tab' => 'cases'])
            ->with('success', "Đã lưu lịch hẹn trả máy cho phiếu #{$ticketCode}.");
    }

    public function cancelOrder(string $orderCode): RedirectResponse
    {
        try {
            $guestToken = session("guest_orders.{$orderCode}");
            if (session()->has('store_token')) {
                $this->api->cancelOrder($orderCode);
            } elseif ($guestToken) {
                $this->api->cancelGuestOrder($orderCode, $guestToken);
            } else {
                return redirect()->route('account.login')->with('error', 'Vui lòng đăng nhập để hủy đơn hàng.');
            }
        } catch (StorefrontApiException $exception) {
            return back()->withErrors(['order' => $exception->getMessage()]);
        }

        return redirect()->route('orders.show', $orderCode)->with('success', 'Đơn hàng đã được hủy.');
    }

    public function switchToQr(string $orderCode): RedirectResponse
    {
        try {
            $guestToken = session("guest_orders.{$orderCode}");
            if (session()->has('store_token')) {
                $this->api->switchOrderToQr($orderCode);
            } elseif ($guestToken) {
                $this->api->switchGuestOrderToQr($orderCode, $guestToken);
            } else {
                return redirect()->route('account.login')->with('error', 'Vui lòng đăng nhập để chuyển phương thức thanh toán.');
            }
        } catch (StorefrontApiException $exception) {
            return back()->withErrors(['order' => $exception->getMessage()]);
        }

        return redirect()->route('orders.show', $orderCode)->with('success', 'Đã chuyển sang thanh toán QR Ngân hàng. Vui lòng quét mã để thanh toán ngay!');
    }

    public function requestReturn(Request $request, string $orderCode): RedirectResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.order_detail_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.serial_ids' => ['sometimes', 'array', 'max:99'],
            'items.*.serial_ids.*' => ['integer', 'distinct'],
        ]);
        try {
            $return = $this->api->createReturn($orderCode, $validated);
        } catch (StorefrontApiException $exception) {
            return back()->withInput()->withErrors($exception->errors ?: ['return' => $exception->getMessage()]);
        }
        return back()->with('success', 'Đã gửi yêu cầu trả hàng '.($return['return']['return_code'] ?? '').'. Cửa hàng sẽ phản hồi sau khi kiểm tra.');
    }

    public function track(Request $request): View
    {
        $order = null;

        if ($request->filled('code')) {
            $payload = $this->api->order($request->string('code')->toString());
            $order = $payload['order'] ?? $payload;
        }

        return view('orders.track', ['order' => $order, 'code' => $request->query('code')]);
    }

    public function warrantyLookup(Request $request): View
    {
        $serial = trim((string) $request->query('serial', ''));
        $result = $serial !== '' ? $this->safe(fn () => $this->api->warrantyLookup($serial)) : null;

        return view('shop.warranty-lookup', [
            'serial' => $serial,
            'result' => $result,
        ]);
    }

    public function support(Request $request): View
    {
        $phone = trim((string) $request->query('phone', ''));
        $ticketCode = trim((string) $request->query('ticket_code', ''));
        $tickets = [];

        if (session()->has('store_token') || $phone !== '' || $ticketCode !== '') {
            $res = $this->safe(fn () => $this->api->supportTickets([
                'phone' => $phone ?: null,
                'ticket_code' => $ticketCode ?: null,
            ]));
            $tickets = $res['data'] ?? $res ?? [];
        }

        return view('shop.support', [
            'customer' => session('store_customer', []),
            'tickets' => $tickets,
            'phone' => $phone,
            'ticketCode' => $ticketCode,
        ]);
    }

    public function submitSupport(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'category' => ['required', 'in:order_support,warranty_check,usage_guide,tech_consultation,repair_warranty,complaint_feedback,other'],
            'subject' => ['nullable', 'string', 'max:255'],
            'order_code' => ['nullable', 'string', 'max:60'],
            'device_name' => ['nullable', 'string', 'max:255'],
            'device_serial' => ['nullable', 'string', 'max:120'],
            'case_type' => ['nullable', 'in:warranty_center,warranty_onsite,repair_center,repair_onsite'],
            'issue_description' => ['required', 'string', 'max:2000'],
            'onsite_address' => ['nullable', 'string', 'max:500'],
            'customer_desired_datetime' => ['nullable', 'date'],
        ]);

        try {
            $res = $this->api->createSupportTicket($validated);
            $ticket = $res['ticket'] ?? $res;
            $code = $ticket['request_code'] ?? $ticket['ticket_code'] ?? '';
            $msg = "Đã gửi yêu cầu hỗ trợ thành công! Mã yêu cầu của bạn là {$code}.";

            if ($request->input('redirect_to') === 'account') {
                return redirect()->route('account.index', ['tab' => 'support'])
                    ->with('success', $msg);
            }

            return redirect()->route('support.index', [
                'phone' => $validated['customer_phone'],
                'ticket_code' => $code,
            ])->with('success', $msg);
        } catch (StorefrontApiException $exception) {
            if ($request->input('redirect_to') === 'account') {
                return redirect()->route('account.index', ['tab' => 'new-ticket'])
                    ->withInput()
                    ->withErrors($exception->errors ?: ['support' => $exception->getMessage()]);
            }

            return back()->withInput()->withErrors($exception->errors ?: ['support' => $exception->getMessage()]);
        }
    }

    private function cartWithProducts(): array
    {
        $items = [];
        $subtotal = 0;
        $meta = session('cart_meta', []);

        foreach (session('cart', []) as $sku => $quantity) {
            try {
                if (isset($meta[$sku])) {
                    $product = $meta[$sku];
                } else {
                    $payload = $this->api->product($sku);
                    $product = $payload['product'] ?? $payload;
                }
                $lineTotal = (float) ($product['price'] ?? 0) * (int) $quantity;
                $items[] = ['product' => $product, 'quantity' => (int) $quantity, 'line_total' => $lineTotal];
                $subtotal += $lineTotal;
            } catch (\Throwable) {
                // Keep the unavailable line out of the rendered cart; checkout revalidates it in the backend.
            }
        }

        return ['items' => $items, 'subtotal' => $subtotal];
    }

    private function safe(\Closure $callback): ?array
    {
        try {
            return $callback();
        } catch (\Throwable) {
            return null;
        }
    }
}
