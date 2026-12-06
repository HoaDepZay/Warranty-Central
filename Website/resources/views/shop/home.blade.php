@extends('layouts.store')
@section('title', 'Trang chủ')
@section('content')
@php
    $catIcons = [
        'Laptop' => '💻',
        'Điện thoại' => '📱',
        'PC để bàn' => '🖥️',
        'Màn hình' => '🖥',
        'Bàn phím' => '⌨️',
        'Chuột' => '🖱️',
        'RAM PC' => '🧩',
        'Ổ cứng SSD' => '💾',
        'Card màn hình (VGA)' => '🎮',
        'Bo mạch chủ' => '🔌',
        'Cổng chuyển' => '🔁',
        'Sạc & Cáp' => '⚡',
    ];
@endphp

{{-- Category Quick Strip (ThinkPro Style) --}}
<section class="tp-cat-strip">
    @forelse($categories ?? [] as $category)
        <a class="tp-cat-pill" href="{{ route('products.index', ['category' => $category['id']]) }}">
            <span class="tp-cat-icon">{{ $catIcons[$category['name']] ?? '📦' }}</span>
            <b>{{ $category['name'] }}</b>
            <small>{{ $category['parts_count'] ?? '' }} sản phẩm</small>
        </a>
    @empty
        <a class="tp-cat-pill" href="{{ route('products.index') }}">
            <span class="tp-cat-icon">💻</span>
            <b>Tất cả thiết bị</b>
            <small>Xem danh mục</small>
        </a>
    @endforelse
</section>

{{-- Hero Split Banner --}}
<section class="tp-hero">
    <div class="tp-hero-main">
        <span class="eyebrow">WARRANTY STORE · ĐỒNG BỘ WARRANTY CENTRAL</span>
        <h1>Công nghệ chính hãng — Bảo hành điện tử &amp; Sửa chữa tận tâm</h1>
        <p>Laptop, PC, Điện thoại, Màn hình và phụ kiện Setup chuẩn kỹ thuật. Tự động kích hoạt bảo hành theo Serial/IMEI khi giao hàng và hỗ trợ tiếp nhận sửa chữa minh bạch.</p>
        <div class="actions" style="margin:0;">
            <a class="btn light" href="{{ route('products.index') }}">Khám phá sản phẩm →</a>
            <a class="btn secondary" href="{{ route('orders.track') }}">Tra cứu đơn &amp; bảo hành</a>
        </div>
    </div>
    <div class="tp-hero-side">
        <div class="tp-side-card accent">
            <span class="eyebrow" style="color:#fe3464;">BẢO HÀNH SERIAL / IMEI</span>
            <b>Kích hoạt bảo hành tự động</b>
            <p>Mỗi thiết bị bán ra được gán Serial/IMEI định danh và tự động tính thời hạn bảo hành ngay khi giao thành công.</p>
        </div>
        <div class="tp-side-card">
            <span class="eyebrow" style="color:#0066cc;">TRUNG TÂM SỬA CHỮA</span>
            <b>Tiếp nhận bảo hành &amp; sửa chữa</b>
            <p>Lịch sử đơn hàng đồng bộ trực tiếp với đội ngũ kỹ thuật Warranty Central để tra cứu và xử lý nhanh.</p>
        </div>
    </div>
</section>

@if($apiUnavailable)
    <div class="notice error-notice">Chưa kết nối được dữ liệu Warranty Central. Vui lòng thử tải lại sau.</div>
@endif

{{-- Flash Sale / Giảm giá sốc --}}
@if(!empty($discountedProducts))
<section class="section">
    <div class="section-head">
        <div>
            <h2>🔥 Giá giảm sốc — Ưu đãi nổi bật</h2>
            <p class="muted">Các sản phẩm đang có mức giá tốt nhất kèm bảo hành chính hãng</p>
        </div>
        <a href="{{ route('products.index', ['sort' => 'discount']) }}">Xem tất cả ưu đãi →</a>
    </div>
    <div class="grid four">
        @foreach($discountedProducts as $product)
            @include('shop._product-card', ['product' => $product])
        @endforeach
    </div>
</section>
@endif

{{-- Sản phẩm nổi bật --}}
<section class="section">
    <div class="section-head">
        <div>
            <h2>Thiết bị &amp; Phụ kiện mới nhất</h2>
            <p class="muted">Kho hàng thực tế đồng bộ trực tiếp từ hệ thống Warranty Central</p>
        </div>
        <a href="{{ route('products.index') }}">Xem toàn bộ danh mục →</a>
    </div>
    <div class="grid four">
        @forelse($products as $product)
            @include('shop._product-card', ['product' => $product])
        @empty
            <p class="muted">Chưa có thiết bị nào được mở bán.</p>
        @endforelse
    </div>
</section>

{{-- 4 Trust Pillars --}}
<div class="grid four section">
    <div class="feature">
        <b>✓ 100% Chính hãng</b>
        <p>Thông tin cấu hình, tình trạng máy và giá bán minh bạch.</p>
    </div>
    <div class="feature">
        <b>🛡 Bảo hành Serial / IMEI</b>
        <p>Quản lý vòng đời bảo hành điện tử theo từng mã máy.</p>
    </div>
    <div class="feature">
        <b>🔧 Sửa chữa đồng bộ</b>
        <p>Tiếp nhận bảo hành &amp; sửa chữa nhanh tại Warranty Central.</p>
    </div>
    <div class="feature">
        <b>↺ Đổi trả dễ dàng</b>
        <p>Gửi yêu cầu đổi trả trực tuyến ngay trong tài khoản đơn hàng.</p>
    </div>
</div>
@endsection
