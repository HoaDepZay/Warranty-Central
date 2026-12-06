@php
    $price = (float) ($product['price'] ?? 0);
    $origPrice = ! empty($product['original_price']) ? (float) $product['original_price'] : null;
    $discount = (int) ($product['discount_percent'] ?? 0);
    $highlights = array_slice($product['highlights'] ?? [], 0, 2);
@endphp
<article class="product-card">
    <a href="{{ route('products.show', $product['sku']) }}" class="tp-card-imgwrap">
        @if($discount > 0)
            <span class="tp-badge-discount">-{{ $discount }}%</span>
        @endif
        @if(!empty($product['condition_label']) && str_contains($product['condition_label'], 'Like New'))
            <span class="tp-badge-cond">Like New</span>
        @endif
        <img src="{{ $product['image_url'] ?? asset('assets/images/no-image.svg') }}" alt="{{ $product['name'] }}" onerror="this.onerror=null;this.src='{{ asset('assets/images/no-image.svg') }}'">
    </a>
    <div class="sku">{{ strtoupper($product['brand']['name'] ?? $product['brand_name'] ?? 'OEM') }} · {{ $product['sku'] ?? '' }}</div>
    <a class="tp-card-title" href="{{ route('products.show', $product['sku']) }}">{{ $product['name'] }}</a>

    @if(!empty($highlights))
        <div class="tp-spec-chips">
            @foreach($highlights as $hf)
                @if(!empty($hf['value']))
                    <span class="tp-spec-chip" title="{{ $hf['label'] ?? '' }}: {{ $hf['value'] }}">{{ $hf['value'] }}</span>
                @endif
            @endforeach
        </div>
    @endif

    <div class="tp-price-row">
        <span class="tp-price-now">{{ number_format($price, 0, ',', '.') }} ₫</span>
        @if($origPrice && $origPrice > $price)
            <span class="tp-price-old">{{ number_format($origPrice, 0, ',', '.') }} ₫</span>
        @endif
    </div>

    <div class="tp-warranty-line">
        @if(!empty($product['warranty_months']))
            <span>🛡 BH {{ $product['warranty_months'] }} tháng</span>
        @endif
        @if(!empty($product['is_serialized']))
            <span>· Serial/IMEI</span>
        @endif
    </div>

    @if(($product['stock'] ?? 0) > 0)
        <span class="stock">Còn hàng ({{ $product['stock'] }})</span>
    @else
        <span class="stock out">Hết hàng</span>
    @endif

    <div class="product-actions">
        <a class="btn secondary" href="{{ route('products.show', $product['sku']) }}">Chi tiết</a>
        @if(($product['stock'] ?? 0) > 0)
            <form action="{{ route('cart.items.store') }}" method="post">@csrf<input type="hidden" name="sku" value="{{ $product['sku'] }}"><input type="hidden" name="quantity" value="1"><button type="submit">+ Thêm giỏ</button></form>
        @else
            <button type="button" disabled>Hết hàng</button>
        @endif
    </div>
</article>
