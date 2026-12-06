<?php

namespace App\Http\Controllers;

use App\Services\StorefrontApi;
use App\Services\StorefrontApiException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class StorefrontController extends Controller
{
    public function __construct(private readonly StorefrontApi $api) {}

    public function home(): View
    {
        $products = $this->safe(fn () => $this->api->products(['per_page' => 8]));
        $discounted = $this->safe(fn () => $this->api->products(['per_page' => 4, 'sort' => 'discount']));
        $categories = $this->safe(fn () => $this->api->categories());

        return view('shop.home', [
            'products' => $products['data'] ?? $products['items'] ?? [],
            'discountedProducts' => $discounted['data'] ?? $discounted['items'] ?? [],
            'categories' => $categories['data'] ?? $categories,
            'apiUnavailable' => $products === null,
        ]);
    }

    public function catalog(Request $request): View
    {
        $filters = $request->only(['q', 'category', 'brand', 'price', 'in_stock', 'sort', 'page', 'item_type']);
        [$minPrice, $maxPrice] = match ($filters['price'] ?? '') {
            'under-1m' => [null, 999999],
            '1m-3m' => [1000000, 3000000],
            'over-3m' => [3000001, null],
            default => [null, null],
        };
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

        return view('shop.catalog', [
            'products' => $products['data'] ?? $products['items'] ?? [],
            'pagination' => $products,
            'categories' => $this->safe(fn () => $this->api->categories()) ?? [],
            'brands' => $this->safe(fn () => $this->api->brands()) ?? [],
            'apiUnavailable' => $products === null,
            'filters' => $filters,
        ]);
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

    public function addToCart(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'sku' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);
        $product = $this->api->product($validated['sku']);
        $product = $product['product'] ?? $product;

        if ((int) ($product['stock'] ?? 0) < 1) {
            return back()->withErrors(['cart' => 'Sản phẩm hiện đã hết hàng.']);
        }

        $cart = session('cart', []);
        $newQuantity = ($cart[$validated['sku']] ?? 0) + $validated['quantity'];
        if ($newQuantity > (int) $product['stock']) {
            return back()->withErrors(['cart' => 'Số lượng vượt quá tồn kho hiện có.']);
        }
        $cart[$validated['sku']] = min(99, $newQuantity);
        session(['cart' => $cart]);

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
            $order = $this->api->createOrder([...$validated, 'items' => $items]);
        } catch (StorefrontApiException $exception) {
            return back()->withInput()->withErrors($exception->errors ?: ['order' => $exception->getMessage()]);
        }

        session()->forget('cart');

        return redirect()->route('orders.show', $order['order']['order_code'] ?? $order['order_code'] ?? $order['id']);
    }

    public function order(string $orderCode): View
    {
        $order = $this->api->order($orderCode);

        return view('orders.show', ['order' => $order['order'] ?? $order]);
    }

    public function orders(): View
    {
        $orders = $this->api->orders();

        return view('orders.index', ['orders' => $orders['data'] ?? $orders]);
    }

    public function cancelOrder(string $orderCode): RedirectResponse
    {
        try {
            $this->api->cancelOrder($orderCode);
        } catch (StorefrontApiException $exception) {
            return back()->withErrors(['order' => $exception->getMessage()]);
        }

        return back()->with('success', 'Đơn hàng đã được hủy.');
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

    private function cartWithProducts(): array
    {
        $items = [];
        $subtotal = 0;

        foreach (session('cart', []) as $sku => $quantity) {
            try {
                $payload = $this->api->product($sku);
                $product = $payload['product'] ?? $payload;
                $lineTotal = (float) ($product['price'] ?? 0) * (int) $quantity;
                $items[] = ['product' => $product, 'quantity' => (int) $quantity, 'line_total' => $lineTotal];
                $subtotal += $lineTotal;
            } catch (StorefrontApiException) {
                // Keep the unavailable line out of the rendered cart; checkout revalidates it in the backend.
            }
        }

        return ['items' => $items, 'subtotal' => $subtotal];
    }

    private function safe(\Closure $callback): ?array
    {
        try {
            return $callback();
        } catch (StorefrontApiException) {
            return null;
        }
    }
}
