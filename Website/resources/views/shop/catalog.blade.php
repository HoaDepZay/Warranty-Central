@extends('layouts.store')
@section('title', 'Danh mục sản phẩm')
@section('content')
<div class="breadcrumb"><a href="{{ route('home') }}">Trang chủ</a> / Danh mục sản phẩm</div>
<h1>Danh mục thiết bị &amp; sản phẩm</h1><p class="muted">Tìm kiếm Laptop, PC, Điện thoại, phụ kiện và linh kiện theo tên, thương hiệu, danh mục hoặc mã SKU.</p>
@if($apiUnavailable)<div class="notice error-notice">Không kết nối được dữ liệu sản phẩm từ hệ thống trung tâm.</div>@endif
<div class="catalog section">
    <aside class="filterbox"><form method="get" action="{{ route('products.index') }}"><div class="section-head"><h3>Bộ lọc tìm kiếm</h3><a class="text-button" href="{{ route('products.index') }}">Xóa bộ lọc</a></div>
        <label for="q">Tên hoặc mã SKU</label><input id="q" name="q" value="{{ $filters['q'] ?? '' }}" placeholder="Nhập tên thiết bị hoặc SKU">
        <label for="item_type">Nhóm hàng</label><select id="item_type" name="item_type"><option value="">Tất cả</option><option value="device" @selected(($filters['item_type'] ?? '') === 'device')>Thiết bị (Laptop, PC, Điện thoại)</option><option value="accessory" @selected(($filters['item_type'] ?? '') === 'accessory')>Phụ kiện</option><option value="component" @selected(($filters['item_type'] ?? '') === 'component')>Linh kiện</option><option value="other" @selected(($filters['item_type'] ?? '') === 'other')>Khác</option></select>
        <label for="category">Danh mục</label><select id="category" name="category"><option value="">Tất cả</option>@foreach($categories as $category)<option value="{{ $category['id'] }}" @selected(($filters['category'] ?? '') == $category['id'])>{{ $category['name'] }}</option>@endforeach</select>
        <label for="brand">Thương hiệu</label><select id="brand" name="brand"><option value="">Tất cả</option>@foreach($brands as $brand)<option value="{{ $brand['id'] }}" @selected(($filters['brand'] ?? '') == $brand['id'])>{{ $brand['name'] }}</option>@endforeach</select>
        <label for="price">Khoảng giá</label><select id="price" name="price"><option value="">Tất cả mức giá</option><option value="under-1m" @selected(($filters['price'] ?? '') === 'under-1m')>Dưới 1.000.000 ₫</option><option value="1m-3m" @selected(($filters['price'] ?? '') === '1m-3m')>1.000.000–3.000.000 ₫</option><option value="over-3m" @selected(($filters['price'] ?? '') === 'over-3m')>Trên 3.000.000 ₫</option></select>
        <label class="checkline"><input type="checkbox" name="in_stock" value="1" @checked(!empty($filters['in_stock']))> Chỉ hiển thị còn hàng</label><label for="sort">Sắp xếp</label><select id="sort" name="sort"><option value="relevance">Mới nhất</option><option value="discount" @selected(($filters['sort'] ?? '') === 'discount')>Giảm giá nhiều nhất</option><option value="price_asc" @selected(($filters['sort'] ?? '') === 'price_asc')>Giá tăng dần</option><option value="price_desc" @selected(($filters['sort'] ?? '') === 'price_desc')>Giá giảm dần</option></select><button class="btn block" type="submit">Lọc sản phẩm</button>
    </form></aside>
    <section><div class="section-head"><b>Hiển thị {{ $pagination['total'] ?? count($products) }} sản phẩm</b></div><div class="grid products-grid">@forelse($products as $product)@include('shop._product-card', ['product' => $product])@empty<div class="empty-state wide"><h2>Không tìm thấy sản phẩm phù hợp</h2><p class="muted">Hãy thử xóa hoặc thay đổi bộ lọc.</p></div>@endforelse</div>
        @if(!empty($pagination['links']) && ($pagination['last_page'] ?? 1) > 1)
            <nav class="pagination">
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
                        <a href="{{ $href }}" class="{{ ($link['active'] ?? false) ? 'active' : '' }}">{!! $link['label'] !!}</a>
                    @else
                        <span class="disabled" aria-disabled="true">{!! $link['label'] !!}</span>
                    @endif
                @endforeach
            </nav>
        @endif
    </section>
</div>
@endsection
