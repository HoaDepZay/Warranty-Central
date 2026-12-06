@extends('layouts.store')
@section('title', 'Tra cứu đơn hàng')
@section('content')
<div class="breadcrumb"><a href="{{ route('home') }}">Trang chủ</a> / Tra cứu đơn hàng</div><h1>Tra cứu đơn hàng</h1><p class="muted">Đăng nhập để tìm và theo dõi đơn hàng an toàn.</p><form class="panel tracking-form" method="get" action="{{ route('orders.track') }}"><label for="code">Mã đơn hàng</label><div class="inline-form"><input id="code" name="code" value="{{ $code }}" placeholder="Ví dụ: RET-20260101-ABCDE" required><button class="btn" type="submit">Tra cứu</button></div></form>
@if($order)<div class="panel"><div class="section-head"><div><span class="sku">ĐƠN HÀNG #{{ $order['order_code'] }}</span><h2>Trạng thái đơn: {{ $order['status_label'] ?? $order['status'] }}</h2></div><a href="{{ route('orders.show', $order['order_code']) }}">Xem chi tiết →</a></div><p class="muted">Thanh toán: {{ $order['payment_status_label'] ?? $order['payment_status'] ?? '' }}</p></div>@endif
@endsection
