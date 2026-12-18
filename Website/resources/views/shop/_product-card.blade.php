@php
    $price = (float) ($product['price'] ?? 0);
    $origPrice = ! empty($product['original_price']) ? (float) $product['original_price'] : null;
    $discount = (int) ($product['discount_percent'] ?? 0);
    $stock = (int) ($product['stock'] ?? 0);
    $imgUrl = $product['image_url'] ?? asset('assets/images/no-image.svg');
@endphp
<article class="tp-pcard">
    <a href="{{ route('products.show', $product['sku']) }}" class="tp-pcard-img">
        <img src="{{ $imgUrl }}" alt="{{ $product['name'] }}" loading="lazy" onerror="this.onerror=null;this.src='{{ asset('assets/images/no-image.svg') }}'">
        <span class="tp-seal-badge">Chính hãng VN</span>
        @if(!empty($product['condition_label']) && str_contains($product['condition_label'], 'Like New'))
            <span class="tp-cond-badge">Like New</span>
        @endif
    </a>

    <a class="tp-pcard-title" href="{{ route('products.show', $product['sku']) }}">{{ $product['name'] }}</a>

    <div class="tp-pcard-price-row">
        <span class="tp-pcard-price">{{ number_format($price, 0, ',', '.') }} ₫</span>
        @if($origPrice && $origPrice > $price)
            <span class="tp-pcard-old">{{ number_format($origPrice, 0, ',', '.') }} ₫</span>
        @endif
        @if($discount > 0)
            <span class="tp-pcard-disc">-{{ $discount }}%</span>
        @endif
    </div>

    <div class="tp-pcard-meta">
        <span class="tp-2h-badge">2H</span>
        <span>Hà Nội, TP.HCM</span>
        @if(!empty($product['warranty_months']))
            <span>· BH {{ $product['warranty_months'] }}T</span>
        @endif
    </div>

    <div class="tp-pcard-foot">
        <a class="tp-compare-chip" href="{{ route('products.show', $product['sku']) }}">
            <span>+ Chi tiết</span>
        </a>
        @if($stock > 0)
            <div style="display:flex;align-items:center;gap:6px;">
                <form action="{{ route('cart.items.store') }}" method="post" onsubmit="return tpAjaxAddToCart(this, event)" style="margin:0;">
                    @csrf
                    <input type="hidden" name="sku" value="{{ $product['sku'] }}">
                    <input type="hidden" name="quantity" value="1">
                    <input type="hidden" name="name" value="{{ $product['name'] }}">
                    <input type="hidden" name="price" value="{{ $price }}">
                    <input type="hidden" name="image_url" value="{{ $imgUrl }}">
                    <input type="hidden" name="stock" value="{{ $stock }}">
                    <button type="submit" class="tp-quick-cart-btn tp-icon-btn" title="Thêm vào giỏ hàng" aria-label="Thêm vào giỏ hàng" style="width:32px;height:32px;padding:0!important;display:inline-grid;place-items:center;">
                        <x-tp-icon name="shopping-cart" size="15" />
                    </button>
                </form>
                <form action="{{ route('cart.items.store') }}" method="post" style="margin:0;">
                    @csrf
                    <input type="hidden" name="sku" value="{{ $product['sku'] }}">
                    <input type="hidden" name="quantity" value="1">
                    <input type="hidden" name="name" value="{{ $product['name'] }}">
                    <input type="hidden" name="price" value="{{ $price }}">
                    <input type="hidden" name="image_url" value="{{ $imgUrl }}">
                    <input type="hidden" name="stock" value="{{ $stock }}">
                    <input type="hidden" name="buy_now" value="1">
                    <button type="submit" class="tp-icon-btn" title="Mua ngay" aria-label="Mua ngay" style="width:32px;height:32px;padding:0!important;display:inline-grid;place-items:center;background:var(--tp-primary);color:#fff;border-radius:9999px;">
                        <x-tp-icon name="zap" size="15" />
                    </button>
                </form>
            </div>
        @else
            <span style="font-size:11.5px;color:var(--tp-rose);font-weight:600;">Hết hàng</span>
        @endif
    </div>
</article>
