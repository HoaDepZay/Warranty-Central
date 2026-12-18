@extends('layouts.store')
@section('title', $product['name'])
@section('content')
@php
    $gallery = !empty($product['gallery']) ? $product['gallery'] : (!empty($product['image_url']) ? [$product['image_url']] : [asset('assets/images/no-image.svg')]);
    $price = (float) ($product['price'] ?? 0);
    $origPrice = !empty($product['original_price']) ? (float) $product['original_price'] : null;
    $discount = (int) ($product['discount_percent'] ?? 0);
    $stock = (int) ($product['stock'] ?? 0);
    $highlights = $product['highlights'] ?? [];
    $specs = $product['specifications'] ?? [];
@endphp

<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a>
    <span>›</span>
    <a href="{{ route('products.index') }}">Sản phẩm</a>
    @if(!empty($product['category_name']))
        <span>›</span>
        <a href="{{ route('products.index', ['category' => $product['category_id'] ?? '']) }}">{{ $product['category_name'] }}</a>
    @endif
    <span>›</span>
    <span style="color:var(--tp-ink);font-weight:600;">{{ $product['name'] }}</span>
</div>

<div class="tp-pdp-main">
    {{-- Left + Center inside white rounded-2xl card --}}
    <div class="tp-pdp-left-center">
        {{-- Left Column: Gallery + Product Policy --}}
        <div>
            <div class="tp-pdp-gallery-main">
                <img id="tpMainPhoto" src="{{ $gallery[0] }}" alt="{{ $product['name'] }}" onerror="this.onerror=null;this.src='{{ asset('assets/images/no-image.svg') }}'">
                <span class="tp-seal-badge">Chính hãng VN</span>
                @if($discount > 0)
                    <span class="tp-cond-badge" style="background:var(--tp-rose);">-{{ $discount }}%</span>
                @endif
            </div>

            @if(count($gallery) > 1)
                <div class="tp-pdp-thumbs">
                    @foreach($gallery as $idx => $imgUrl)
                        <button type="button" class="tp-thumb-btn {{ $idx === 0 ? 'active' : '' }}"
                                onclick="document.getElementById('tpMainPhoto').src='{{ $imgUrl }}'; document.querySelectorAll('.tp-thumb-btn').forEach(b=>b.classList.remove('active')); this.classList.add('active');">
                            <img src="{{ $imgUrl }}" alt="{{ $product['name'] }} - ảnh {{ $idx + 1 }}">
                        </button>
                    @endforeach
                </div>
            @endif

            <div class="tp-policy-box">
                <h4>Chính sách sản phẩm</h4>
                <div class="tp-policy-item"><span style="color:var(--tp-primary);margin-top:2px;"><x-tp-icon name="check" size="15" /></span><span>Sản phẩm chính hãng 100%, đầy đủ hóa đơn VAT.</span></div>
                <div class="tp-policy-item"><span style="color:var(--tp-primary);margin-top:2px;"><x-tp-icon name="zap" size="15" /></span><span>Miễn phí giao hàng hoả tốc 2H tại Hà Nội &amp; TP.HCM.</span></div>
                <div class="tp-policy-item"><span style="color:var(--tp-primary);margin-top:2px;"><x-tp-icon name="shield-check" size="15" /></span><span>Quản lý bảo hành điện tử theo Serial / IMEI đồng bộ Warranty Central.</span></div>
                <div class="tp-policy-item"><span style="color:var(--tp-primary);margin-top:2px;"><x-tp-icon name="wrench" size="15" /></span><span>Hỗ trợ cài đặt phần mềm &amp; kiểm tra kỹ thuật miễn phí.</span></div>
            </div>
        </div>

        {{-- Center Column: Title, SKU, Variants, Specs Summary --}}
        <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
                <span style="padding:4px 10px;border-radius:9999px;font-size:11.5px;font-weight:700;background:{{ $stock > 0 ? '#dcfce7' : '#ffe4e6' }};color:{{ $stock > 0 ? '#166534' : '#be123c' }};">
                    {{ $stock > 0 ? 'Còn hàng ('.$stock.')' : 'Hết hàng' }}
                </span>
                @if(!empty($product['condition_label']))
                    <span style="padding:4px 10px;border-radius:9999px;font-size:11.5px;font-weight:600;background:var(--tp-zinc-100);color:var(--tp-body);">{{ $product['condition_label'] }}</span>
                @endif
                @if(!empty($product['is_serialized']))
                    <span style="padding:4px 10px;border-radius:9999px;font-size:11.5px;font-weight:600;background:var(--tp-primary-soft);color:var(--tp-primary);">Serial / IMEI</span>
                @endif
            </div>

            <h1 style="font-size:22px;line-height:1.3;margin:0 0 8px;">{{ $product['name'] }}</h1>
            <div style="font-size:12.5px;color:var(--tp-muted);margin-bottom:16px;">
                SKU: <b id="tpVariantSku" style="color:var(--tp-ink);">{{ $product['sku'] }}</b>
                · Thương hiệu: <b style="color:var(--tp-ink);">{{ $product['brand_name'] ?? $product['brand']['name'] ?? '---' }}</b>
            </div>

            @if(!empty($product['variants']) && count($product['variants']) > 1)
                <div style="margin-bottom:16px;">
                    <div style="font-size:12.5px;font-weight:700;color:var(--tp-ink);margin-bottom:8px;">Phiên bản / Cấu hình</div>
                    <div style="display:flex;flex-direction:column;gap:8px;">
                        @foreach($product['variants'] as $vIdx => $variant)
                            @php $isActive = !empty($variant['is_default']) || $vIdx === 0; @endphp
                            <button type="button"
                                    class="tp-variant-card {{ $isActive ? 'active' : '' }}"
                                    data-sku="{{ $variant['sku'] }}"
                                    data-price="{{ number_format((float) $variant['price'], 0, ',', '.') }} ₫"
                                    onclick="
                                        document.getElementById('cartVariantSku').value = this.dataset.sku;
                                        document.getElementById('tpVariantSku').textContent = this.dataset.sku;
                                        document.getElementById('tpVariantPrice').textContent = this.dataset.price;
                                        document.querySelectorAll('.tp-variant-card').forEach(b => b.classList.remove('active'));
                                        this.classList.add('active');
                                    ">
                                <span style="font-size:13px;font-weight:600;">{{ $variant['variant_name'] }}</span>
                                <b style="font-family:'Lexend',sans-serif;font-size:13.5px;color:var(--tp-ink);white-space:nowrap;">{{ number_format((float) $variant['price'], 0, ',', '.') }} ₫</b>
                            </button>
                        @endforeach
                    </div>
                </div>
            @endif

            {{-- Thông số kỹ thuật summary card + Xem tất cả drawer trigger --}}
            <div class="tp-specs-summary">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <b style="font-family:'Lexend',sans-serif;font-size:14px;color:var(--tp-ink);">Thông số kỹ thuật</b>
                </div>

                @if(!empty($highlights))
                    <div class="tp-specs-3col">
                        @foreach($highlights as $hf)
                            <div>
                                <small>{{ $hf['label'] ?? '' }}</small>
                                <b>{{ $hf['value'] ?? '' }}</b>
                            </div>
                        @endforeach
                    </div>
                @endif

                @if(!empty($specs))
                    <div style="margin-top:12px;background:#fff;border:1px solid var(--tp-border);border-radius:10px;padding:4px 12px;">
                        @foreach($specs as $sLabel => $sVal)
                            <div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--tp-zinc-100);font-size:13px;">
                                <span style="color:var(--tp-muted);">{{ $sLabel }}</span>
                                <b style="text-align:right;max-width:60%;color:var(--tp-ink);">{{ is_scalar($sVal) ? $sVal : json_encode($sVal, JSON_UNESCAPED_UNICODE) }}</b>
                            </div>
                        @endforeach
                    </div>
                @elseif(empty($highlights))
                    <p style="margin:8px 0 0;font-size:12.5px;color:var(--tp-muted);">Thông số chi tiết đang được cập nhật từ Warranty Central.</p>
                @endif
            </div>
        </div>
    </div>

    {{-- Right Sticky Purchase Sidebar --}}
    <aside class="tp-pdp-sticky">
        <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
            <span id="tpVariantPrice" style="font-family:'Lexend',sans-serif;font-size:26px;font-weight:800;color:var(--tp-ink);">
                {{ number_format($price, 0, ',', '.') }} ₫
            </span>
            @if($origPrice && $origPrice > $price)
                <span style="font-size:14px;color:var(--tp-muted);text-decoration:line-through;">{{ number_format($origPrice, 0, ',', '.') }} ₫</span>
            @endif
            @if($discount > 0)
                <span style="font-size:14px;font-weight:700;color:var(--tp-rose);">-{{ $discount }}%</span>
            @endif
        </div>

        <form action="{{ route('cart.items.store') }}" method="post" id="tpPdpCartForm" onsubmit="if(!document.getElementById('tpBuyNowFlag').value) return tpAjaxAddToCart(this, event);">
            @csrf
            <input type="hidden" name="sku" id="cartVariantSku" value="{{ $product['sku'] }}">
            <input type="hidden" name="name" value="{{ $product['name'] }}">
            <input type="hidden" name="price" id="cartVariantPriceRaw" value="{{ $price }}">
            <input type="hidden" name="image_url" value="{{ $gallery[0] ?? '' }}">
            <input type="hidden" name="stock" value="{{ $stock }}">
            <input type="hidden" name="buy_now" id="tpBuyNowFlag" value="">

            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;padding:8px 12px;background:var(--tp-zinc-50);border-radius:10px;border:1px solid var(--tp-border);">
                <span style="font-size:13px;font-weight:600;color:var(--tp-ink);">Số lượng</span>
                <input type="number" name="quantity" value="1" min="1" max="{{ max(1, min(99, $stock)) }}"
                       style="width:74px;text-align:center;padding:6px 8px;border-radius:8px;border:1px solid var(--tp-border);">
            </div>

            <div class="tp-buy-row" style="flex-direction:column;gap:8px;">
                <button class="tp-buy-now-btn" type="submit" onclick="document.getElementById('tpBuyNowFlag').value='1'" @disabled($stock < 1) style="width:100%;">
                    {{ $stock > 0 ? 'Mua ngay' : 'Tạm hết hàng' }}
                </button>
                <button class="btn secondary block" type="submit" onclick="document.getElementById('tpBuyNowFlag').value=''" @disabled($stock < 1) style="height:42px;font-size:14px;">
                    <x-tp-icon name="shopping-cart" size="16" /> Thêm vào giỏ hàng
                </button>
            </div>
        </form>

        {{-- Gói bảo hành --}}
        <div style="margin-top:14px;padding:12px 14px;border-radius:12px;border:1.5px solid var(--tp-ink);background:var(--tp-zinc-50);">
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <b style="font-size:13px;color:var(--tp-ink);display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="shield-check" size="16" /> Bảo hành tiêu chuẩn</b>
                <span style="font-size:12px;font-weight:700;color:var(--tp-primary);">{{ !empty($product['warranty_months']) ? $product['warranty_months'].' tháng' : 'Chính hãng' }}</span>
            </div>
            <div style="font-size:12px;color:var(--tp-toned);margin-top:4px;">
                Kích hoạt điện tử theo Serial/IMEI, đồng bộ tiếp nhận sửa chữa tại Warranty Central.
            </div>
        </div>

        {{-- Quà tặng & Ưu đãi --}}
        <div class="tp-promo-box">
            <b style="font-family:'Lexend',sans-serif;font-size:13.5px;color:var(--tp-ink);">Quà tặng &amp; ưu đãi</b>
            <div class="tp-promo-item">
                <span class="tp-promo-num">1</span>
                <span>Hỗ trợ thanh toán <b>VietQR SePay</b> xác nhận tự động 24/7 hoặc <b>COD</b> khi nhận hàng.</span>
            </div>
            <div class="tp-promo-item">
                <span class="tp-promo-num">2</span>
                <span>Hỗ trợ đặt cọc trước linh hoạt và theo dõi tiến độ đơn hàng trực tuyến.</span>
            </div>
            <div class="tp-promo-item">
                <span class="tp-promo-num">3</span>
                <span>Miễn phí vệ sinh, cài đặt phần mềm &amp; tư vấn kỹ thuật trọn đời máy.</span>
            </div>
        </div>
    </aside>
</div>

{{-- Lower Sections: Description & Related Products --}}
<section class="tp-card-section" style="margin-top:18px;">
    <h2 style="font-size:18px;margin:0 0 12px;">Mô tả sản phẩm</h2>
    <p style="margin:0;line-height:1.75;color:var(--tp-body);font-size:14px;">
        {{ $product['description'] ?? 'Sản phẩm chính hãng phân phối và bảo hành đồng bộ cùng Warranty Central.' }}
    </p>
</section>

@if(!empty($related))
    <section class="tp-card-section">
        <div class="tp-section-header">
            <h2>Sản phẩm cùng danh mục</h2>
            <a class="tp-see-all" href="{{ route('products.index', ['category' => $product['category_id'] ?? '']) }}">Xem thêm ›</a>
        </div>
        <div class="tp-grid-4">
            @foreach(array_slice($related, 0, 4) as $item)
                @include('shop._product-card', ['product' => $item])
            @endforeach
        </div>
    </section>
@endif
@endsection
