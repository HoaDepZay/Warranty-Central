@extends('layouts.store')
@section('title', 'Danh mục sản phẩm')
@section('content')
@php
    $activeCat = collect($categories)->firstWhere('id', (int) ($filters['category'] ?? 0));
    $activeBrand = collect($brands)->firstWhere('id', (int) ($filters['brand'] ?? 0));
    $pageTitle = $activeCat['name'] ?? 'Tất cả sản phẩm';
@endphp

<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a>
    <span>›</span>
    @if($activeCat)
        <a href="{{ route('products.index') }}">Sản phẩm</a>
        <span>›</span>
        <span style="color:var(--tp-ink);font-weight:600;">{{ $activeCat['name'] }}</span>
    @else
        <span style="color:var(--tp-ink);font-weight:600;">Sản phẩm</span>
    @endif
</div>

@if($apiUnavailable)
    <div class="notice error-notice" style="border-radius:12px;">Không kết nối được dữ liệu sản phẩm từ hệ thống trung tâm.</div>
@endif

{{-- Category Header Card + Brand Pills (ThinkPro /laptop style) --}}
<section class="tp-catalog-head">
    <h1>{{ $pageTitle }}@if($activeBrand) — {{ $activeBrand['name'] }}@endif</h1>
    <div class="tp-brand-pills">
        <a class="tp-brand-pill {{ empty($filters['brand']) ? 'active' : '' }}" href="{{ route('products.index', array_filter(array_merge($filters, ['brand' => null, 'page' => null]))) }}">Tất cả hãng</a>
        @foreach($brands as $brand)
            <a class="tp-brand-pill {{ ($filters['brand'] ?? '') == $brand['id'] ? 'active' : '' }}"
               href="{{ route('products.index', array_filter(array_merge($filters, ['brand' => $brand['id'], 'page' => null]))) }}">
                {{ $brand['name'] }}
            </a>
        @endforeach
    </div>
</section>

<div class="tp-catalog-body">
    {{-- Left Filter Sidebar --}}
    <aside class="tp-filter-sidebar">
        <form method="get" action="{{ route('products.index') }}" id="tpFilterForm">
            <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--tp-zinc-100);">
                <b style="font-family:'Lexend',sans-serif;font-size:15px;color:var(--tp-ink);">Bộ lọc tìm kiếm</b>
                <a href="{{ route('products.index') }}" style="font-size:12.5px;color:var(--tp-primary);font-weight:600;">Xóa tất cả</a>
            </div>

            <div class="tp-filter-group">
                <div class="tp-filter-title">Từ khóa / SKU</div>
                <input id="q" name="q" value="{{ $filters['q'] ?? '' }}" placeholder="Tên máy, mã SKU..." style="border-radius:10px;padding:9px 12px;font-size:13px;">
            </div>

            <div class="tp-filter-group">
                <div class="tp-filter-title">Danh mục</div>
                <select id="category" name="category" class="tp-native-select">
                    <option value="">Tất cả danh mục</option>
                    @foreach($categories as $category)
                        <option value="{{ $category['id'] }}" @selected(($filters['category'] ?? '') == $category['id'])>{{ $category['name'] }}</option>
                    @endforeach
                </select>
            </div>

            <div class="tp-filter-group">
                <div class="tp-filter-title">Thương hiệu</div>
                <select id="brand" name="brand" class="tp-native-select">
                    <option value="">Tất cả thương hiệu</option>
                    @foreach($brands as $brand)
                        <option value="{{ $brand['id'] }}" @selected(($filters['brand'] ?? '') == $brand['id'])>{{ $brand['name'] }}</option>
                    @endforeach
                </select>
            </div>

            <div class="tp-filter-group">
                <div class="tp-filter-title">Nhóm hàng</div>
                <select id="item_type" name="item_type" class="tp-native-select">
                    <option value="">Tất cả</option>
                    <option value="device" @selected(($filters['item_type'] ?? '') === 'device')>Thiết bị (Laptop, PC, Điện thoại)</option>
                    <option value="accessory" @selected(($filters['item_type'] ?? '') === 'accessory')>Phụ kiện Setup</option>
                    <option value="component" @selected(($filters['item_type'] ?? '') === 'component')>Linh kiện nâng cấp</option>
                    <option value="other" @selected(($filters['item_type'] ?? '') === 'other')>Khác</option>
                </select>
            </div>

            <div class="tp-filter-group">
                <div class="tp-filter-title">Khoảng giá</div>
                <select id="price" name="price" class="tp-native-select">
                    <option value="">Tất cả mức giá</option>
                    <option value="under-1m" @selected(($filters['price'] ?? '') === 'under-1m')>Dưới 1.000.000 ₫</option>
                    <option value="1m-3m" @selected(($filters['price'] ?? '') === '1m-3m')>1.000.000 – 3.000.000 ₫</option>
                    <option value="over-3m" @selected(($filters['price'] ?? '') === 'over-3m')>Trên 3.000.000 ₫</option>
                </select>
                <div class="tp-brand-pills" style="margin-top:8px;">
                    <a class="tp-brand-pill {{ ($filters['price'] ?? '') === 'under-1m' ? 'active' : '' }}" style="font-size:11.5px;padding:4px 10px;" href="{{ route('products.index', array_filter(array_merge($filters, ['price' => 'under-1m', 'page' => null]))) }}">Dưới 1Tr</a>
                    <a class="tp-brand-pill {{ ($filters['price'] ?? '') === '1m-3m' ? 'active' : '' }}" style="font-size:11.5px;padding:4px 10px;" href="{{ route('products.index', array_filter(array_merge($filters, ['price' => '1m-3m', 'page' => null]))) }}">1–3Tr</a>
                    <a class="tp-brand-pill {{ ($filters['price'] ?? '') === 'over-3m' ? 'active' : '' }}" style="font-size:11.5px;padding:4px 10px;" href="{{ route('products.index', array_filter(array_merge($filters, ['price' => 'over-3m', 'page' => null]))) }}">Trên 3Tr</a>
                </div>
            </div>

            <div class="tp-filter-group">
                <div class="tp-filter-title">Ưu đãi &amp; Tình trạng</div>
                <label class="checkline" style="margin:0 0 8px;font-weight:500;font-size:13px;">
                    <input type="checkbox" name="in_stock" value="1" @checked(!empty($filters['in_stock']))>
                    <span>Chỉ hiển thị sản phẩm còn hàng</span>
                </label>
                <div class="tp-brand-pills">
                    <a class="tp-brand-pill {{ ($filters['sort'] ?? '') === 'discount' ? 'active' : '' }}" style="font-size:11.5px;padding:4px 10px;" href="{{ route('products.index', array_filter(array_merge($filters, ['sort' => 'discount', 'page' => null]))) }}">Đang giảm giá</a>
                    <a class="tp-brand-pill {{ ($filters['in_stock'] ?? '') == '1' ? 'active' : '' }}" style="font-size:11.5px;padding:4px 10px;" href="{{ route('products.index', array_filter(array_merge($filters, ['in_stock' => '1', 'page' => null]))) }}">Sẵn kho 2H</a>
                </div>
            </div>

            <input type="hidden" name="sort" id="tpHiddenSort" value="{{ $filters['sort'] ?? 'relevance' }}">
            <button class="btn block" type="submit" style="margin-top:12px;">Áp dụng bộ lọc</button>
        </form>
    </aside>

    {{-- Right Product Grid --}}
    <section>
        <div class="tp-catalog-toolbar">
            <div style="font-size:14px;font-weight:600;color:var(--tp-ink);">
                {{ $pagination['total'] ?? count($products) }} sản phẩm
            </div>
            <div style="display:flex;align-items:center;gap:8px;min-width:240px;">
                <span style="font-size:13px;color:var(--tp-muted);white-space:nowrap;">Sắp xếp:</span>
                <select aria-label="Sắp xếp sản phẩm" class="tp-native-select"
                        onchange="document.getElementById('tpHiddenSort').value=this.value;document.getElementById('tpFilterForm').submit();">
                    <option value="relevance" @selected(($filters['sort'] ?? '') === 'relevance' || empty($filters['sort']))>Phổ biến / Mới nhất</option>
                    <option value="discount" @selected(($filters['sort'] ?? '') === 'discount')>Giảm giá nhiều nhất</option>
                    <option value="price_asc" @selected(($filters['sort'] ?? '') === 'price_asc')>Giá thấp đến cao</option>
                    <option value="price_desc" @selected(($filters['sort'] ?? '') === 'price_desc')>Giá cao đến thấp</option>
                </select>
            </div>
        </div>

        <div class="tp-grid-4">
            @forelse($products as $product)
                @include('shop._product-card', ['product' => $product])
            @empty
                <div class="empty-state" style="grid-column:1/-1;border-radius:16px;">
                    <h2>Không tìm thấy sản phẩm phù hợp</h2>
                    <p class="muted">Hãy thử xóa hoặc thay đổi điều kiện lọc ở cột bên trái.</p>
                    <a class="btn secondary" href="{{ route('products.index') }}" style="margin-top:10px;">Xem tất cả sản phẩm</a>
                </div>
            @endforelse
        </div>

        @if(!empty($pagination['links']) && ($pagination['last_page'] ?? 1) > 1)
            <nav class="pagination" style="margin-top:20px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
                @foreach($pagination['links'] as $link)
                    @php
                        $pageNumber = null;
                        if (!empty($link['url'])) {
                            parse_str((string) parse_url($link['url'], PHP_URL_QUERY), $linkQuery);
                            $pageNumber = $linkQuery['page'] ?? null;
                        }
                        $href = $pageNumber ? route('products.index', array_merge(request()->query(), ['page' => $pageNumber])) : null;
                    @endphp
                    @if($href)
                        <a href="{{ $href }}" class="{{ ($link['active'] ?? false) ? 'active' : '' }}" style="padding:8px 14px;border-radius:9999px;background:{{ ($link['active'] ?? false) ? 'var(--tp-primary)' : '#fff' }};color:{{ ($link['active'] ?? false) ? '#fff' : 'var(--tp-ink)' }};border:1px solid var(--tp-border);font-size:13px;font-weight:600;">{!! $link['label'] !!}</a>
                    @else
                        <span class="disabled" style="padding:8px 14px;border-radius:9999px;background:#fafafa;color:#a1a1aa;border:1px solid var(--tp-border);font-size:13px;" aria-disabled="true">{!! $link['label'] !!}</span>
                    @endif
                @endforeach
            </nav>
        @endif

        {{-- Bottom SEO & FAQ Card (ThinkPro /laptop style) --}}
        <div class="tp-card-section" style="margin-top:20px;">
            <h3 style="margin:0 0 8px;font-size:16px;">Mua {{ $pageTitle }} chính hãng tại Warranty Store</h3>
            <p style="margin:0;color:var(--tp-toned);font-size:13.5px;line-height:1.65;">
                Tất cả sản phẩm tại Warranty Store đều được kiểm tra chất lượng đầu vào kỹ lưỡng, xuất kho kèm mã Serial / IMEI định danh và kích hoạt bảo hành điện tử trực tiếp trên hệ thống trung tâm Warranty Central. Hỗ trợ giao nhanh 2H tại Hà Nội, TP.HCM và thanh toán VietQR tự động.
            </p>
        </div>
    </section>
</div>
@endsection
