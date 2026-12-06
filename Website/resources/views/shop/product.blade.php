@extends('layouts.store')
@section('title', $product['name'])
@section('content')
@php
    $gallery = !empty($product['gallery']) ? $product['gallery'] : (!empty($product['image_url']) ? [$product['image_url']] : [asset('assets/images/no-image.svg')]);
    $price = (float) ($product['price'] ?? 0);
    $origPrice = !empty($product['original_price']) ? (float) $product['original_price'] : null;
    $discount = (int) ($product['discount_percent'] ?? 0);
@endphp

<div class="breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a> /
    <a href="{{ route('products.index') }}">Sản phẩm</a> /
    @if(!empty($product['category_name']))
        <a href="{{ route('products.index', ['category' => $product['category_id'] ?? '']) }}">{{ $product['category_name'] }}</a> /
    @endif
    {{ $product['name'] }}
</div>

<div class="detail-layout section">
    {{-- Gallery trái --}}
    <div class="detail-photo">
        <div style="position:relative;display:flex;align-items:center;justify-content:center;background:#f8fafc;border-radius:12px;padding:16px;">
            @if($discount > 0)
                <span class="tp-badge-discount" style="font-size:13px;padding:5px 12px;">Giảm {{ $discount }}%</span>
            @endif
            <img id="tpMainPhoto" src="{{ $gallery[0] }}" alt="{{ $product['name'] }}" onerror="this.onerror=null;this.src='{{ asset('assets/images/no-image.svg') }}'">
        </div>
        @if(count($gallery) > 1)
            <div class="tp-gallery-thumbs">
                @foreach($gallery as $idx => $imgUrl)
                    <button type="button" class="tp-thumb-btn {{ $idx === 0 ? 'active' : '' }}" onclick="document.getElementById('tpMainPhoto').src='{{ $imgUrl }}'; document.querySelectorAll('.tp-thumb-btn').forEach(b=>b.classList.remove('active')); this.classList.add('active');">
                        <img src="{{ $imgUrl }}" alt="{{ $product['name'] }} - ảnh {{ $idx + 1 }}">
                    </button>
                @endforeach
            </div>
        @endif
    </div>

    {{-- Thông tin phải --}}
    <div class="detail-info">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
            <span class="pill">{{ ($product['stock'] ?? 0) > 0 ? 'Còn hàng ('.$product['stock'].')' : 'Hết hàng' }}</span>
            @if(!empty($product['condition_label']))
                <span class="pill" style="background:#f1f5f9;color:#334155;">{{ $product['condition_label'] }}</span>
            @endif
            @if(!empty($product['is_serialized']))
                <span class="pill" style="background:#eff6ff;color:#0066cc;">Quản lý Serial / IMEI</span>
            @endif
        </div>

        <div class="sku">SKU: <span id="tpVariantSku">{{ $product['sku'] }}</span> · Thương hiệu: {{ $product['brand_name'] ?? $product['brand']['name'] ?? '---' }}</div>
        <h1>{{ $product['name'] }}</h1>

        <div class="tp-price-row" style="margin:12px 0;">
            <span class="tp-price-now" id="tpVariantPrice" style="font-size:28px;">{{ number_format($price, 0, ',', '.') }} ₫</span>
            @if($origPrice && $origPrice > $price)
                <span class="tp-price-old" style="font-size:16px;">{{ number_format($origPrice, 0, ',', '.') }} ₫</span>
            @endif
        </div>

        @if(!empty($product['variants']) && count($product['variants']) > 1)
            <div style="margin:14px 0;">
                <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:8px;">Chọn phiên bản / cấu hình:</div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;" id="tpVariantOptions">
                    @foreach($product['variants'] as $vIdx => $variant)
                        <button
                            type="button"
                            class="tp-variant-btn"
                            data-sku="{{ $variant['sku'] }}"
                            data-price="{{ number_format((float) $variant['price'], 0, ',', '.') }} ₫"
                            onclick="
                                document.getElementById('cartVariantSku').value = this.dataset.sku;
                                document.getElementById('tpVariantSku').textContent = this.dataset.sku;
                                document.getElementById('tpVariantPrice').textContent = this.dataset.price;
                                document.querySelectorAll('.tp-variant-btn').forEach(b => { b.style.borderColor='#cbd5e1'; b.style.background='#fff'; b.style.color='#0f172a'; });
                                this.style.borderColor='#0066cc'; this.style.background='#eff6ff'; this.style.color='#0066cc';
                            "
                            style="padding:8px 14px;border-radius:10px;border:1.5px solid {{ !empty($variant['is_default']) || $vIdx === 0 ? '#0066cc' : '#cbd5e1' }};background:{{ !empty($variant['is_default']) || $vIdx === 0 ? '#eff6ff' : '#fff' }};color:{{ !empty($variant['is_default']) || $vIdx === 0 ? '#0066cc' : '#0f172a' }};font-size:13px;font-weight:600;cursor:pointer;"
                        >
                            {{ $variant['variant_name'] }} — {{ number_format((float) $variant['price'], 0, ',', '.') }} ₫
                        </button>
                    @endforeach
                </div>
            </div>
        @endif

        @if(!empty($product['highlights']))
            <div class="tp-highlights-grid">
                @foreach(array_slice($product['highlights'], 0, 4) as $hf)
                    <div class="tp-highlight-item">
                        <small>{{ $hf['label'] ?? '' }}</small>
                        <b>{{ $hf['value'] ?? '' }}</b>
                    </div>
                @endforeach
            </div>
        @endif

        @if(!empty($product['warranty_months']) || !empty($product['is_serialized']))
            <div class="notice" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:10px;">
                @if(!empty($product['warranty_months']))
                    <b>🛡 Bảo hành chính hãng {{ $product['warranty_months'] }} tháng</b> kể từ ngày giao hàng thành công.<br>
                @endif
                @if(!empty($product['is_serialized']))
                    Thiết bị được gắn mã <b>Serial / IMEI</b> định danh trực tiếp trên Warranty Central để tra cứu &amp; tiếp nhận sửa chữa nhanh chóng.
                @endif
            </div>
        @endif

        <form class="qty-control" action="{{ route('cart.items.store') }}" method="post" style="margin-top:18px;">
            @csrf
            <input type="hidden" name="sku" id="cartVariantSku" value="{{ $product['sku'] }}">
            <label style="margin:0;">Số lượng
                <input type="number" name="quantity" value="1" min="1" max="{{ max(1, min(99, (int) ($product['stock'] ?? 0))) }}">
            </label>
            <button class="btn" type="submit" style="flex:1;padding:13px 20px;font-size:15px;" @disabled(($product['stock'] ?? 0) < 1)>
                🛒 Thêm vào giỏ hàng
            </button>
        </form>
    </div>
</div>

{{-- Mô tả & Thông số kỹ thuật --}}
<div class="layout section">
    <section class="panel">
        <h2>Mô tả sản phẩm</h2>
        <p style="line-height:1.7;color:#334155;">{{ $product['description'] ?? 'Sản phẩm chính hãng phân phối và bảo hành đồng bộ cùng Warranty Central.' }}</p>
    </section>

    @if(!empty($product['specifications']))
        <section class="panel">
            <h2>Thông số kỹ thuật</h2>
            <div class="spec-list">
                @foreach($product['specifications'] as $label => $value)
                    <div class="spec-row">
                        <span class="muted">{{ $label }}</span>
                        <b style="text-align:right;max-width:60%;">{{ is_scalar($value) ? $value : json_encode($value, JSON_UNESCAPED_UNICODE) }}</b>
                    </div>
                @endforeach
            </div>
        </section>
    @endif
</div>

@if(!empty($related))
    <section class="section">
        <div class="section-head">
            <h2>Sản phẩm cùng danh mục</h2>
            <a href="{{ route('products.index', ['category' => $product['category_id'] ?? '']) }}">Xem thêm →</a>
        </div>
        <div class="grid four">
            @foreach($related as $item)
                @include('shop._product-card', ['product' => $item])
            @endforeach
        </div>
    </section>
@endif
@endsection
