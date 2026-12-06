<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Warranty Store — Hệ thống bán lẻ Laptop, Màn hình, PC, Điện thoại & Thiết bị công nghệ chính hãng, bảo hành điện tử theo Serial/IMEI cùng Warranty Central">
    <title>@yield('title', 'Warranty Store') — WARRANTY STORE</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('assets/store.css') }}">
    <link rel="stylesheet" href="{{ asset('assets/store-extra.css') }}">
</head>
<body>
<div class="tp-topbar">
    <div class="container tp-topbar-inner">
        <span>✓ <strong>Bảo hành điện tử Serial / IMEI</strong> · Đồng bộ trực tiếp với trung tâm sửa chữa Warranty Central</span>
        <span>Hotline hỗ trợ kỹ thuật &amp; bảo hành: <strong>1900 633 579</strong> (08:00 – 21:00)</span>
    </div>
</div>
<header class="site-header">
    <div class="container nav">
        <a class="brand" href="{{ route('home') }}"><span class="brand-mark">W</span> WARRANTY STORE</a>
        <form class="search" action="{{ route('products.index') }}" method="get">
            <input name="q" value="{{ request('q') }}" placeholder="Tìm Laptop, Màn hình, Điện thoại, Bàn phím, mã SKU..." aria-label="Tìm kiếm thiết bị và sản phẩm">
        </form>
        <button class="menu-toggle" type="button" aria-label="Mở menu" onclick="document.querySelector('.navlinks').classList.toggle('open')">☰</button>
        <nav class="navlinks">
            <a href="{{ route('home') }}">Trang chủ</a>
            <a href="{{ route('products.index') }}">Sản phẩm</a>
            <a href="{{ route('warranty.lookup') }}">Tra cứu BH</a>
            <a href="{{ route('orders.track') }}">Tra cứu đơn</a>
            @if(session()->has('store_customer'))
                <a href="{{ route('orders.index') }}">Đơn hàng</a>
                <a href="{{ route('account.index') }}">{{ session('store_customer.name', 'Tài khoản') }}</a>
            @else
                <a href="{{ route('account.login') }}">Đăng nhập</a>
            @endif
            <a class="cartlink" href="{{ route('cart.index') }}">🛒 Giỏ hàng <span>{{ array_sum(session('cart', [])) }}</span></a>
        </nav>
    </div>
</header>
<main><div class="container">
    @if(session('success'))<div class="notice">{{ session('success') }}</div>@endif
    @if(session('error'))<div class="notice error-notice">{{ session('error') }}</div>@endif
    @if($errors->any())<div class="notice error-notice"><ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>@endif
    @yield('content')
</div></main>
<footer><div class="container"><div class="footgrid">
    <div><b>WARRANTY STORE</b><p>Hệ thống bán lẻ Laptop, PC, Điện thoại, Màn hình &amp; Thiết bị công nghệ — quản lý bảo hành điện tử theo Serial/IMEI và sửa chữa đồng bộ cùng Warranty Central.</p></div>
    <div><b>Danh mục sản phẩm</b><a href="{{ route('products.index') }}">Tất cả sản phẩm</a><a href="{{ route('products.index', ['item_type' => 'device']) }}">Laptop, PC, Màn hình &amp; Điện thoại</a><a href="{{ route('products.index', ['item_type' => 'component']) }}">Linh kiện nâng cấp PC</a><a href="{{ route('products.index', ['item_type' => 'accessory']) }}">Bàn phím, Chuột &amp; Phụ kiện</a></div>
    <div><b>Bảo hành &amp; Hỗ trợ</b><a href="{{ route('warranty.lookup') }}">Tra cứu bảo hành Serial/IMEI</a><a href="{{ route('orders.track') }}">Tra cứu đơn hàng</a><a href="{{ route('cart.index') }}">Giỏ hàng của bạn</a><a href="{{ route('account.index') }}">Quản lý đơn hàng &amp; đổi trả</a></div>
    <div><b>Liên hệ</b><p>Hotline: 1900 633 579</p><p>Email: cskh@warrantystore.vn</p><p>08:00 – 21:00 (Thứ 2 – Chủ nhật)</p></div>
</div><div class="copyright">© {{ date('Y') }} WARRANTY STORE · Powered by Warranty Central</div></div></footer>
</body>
</html>
