@extends('layouts.store')
@section('title', 'Thanh toán')
@section('content')
<div class="breadcrumb"><a href="{{ route('cart.index') }}">Giỏ hàng</a> / Thanh toán</div>
<h1>Thông tin đặt hàng & thanh toán</h1>

<div class="checkout-layout section">
    <form id="checkout-form" class="panel" action="{{ route('checkout.store') }}" method="post">
        @csrf
        <h2>1. Thông tin người nhận</h2>
        <div class="formgrid">
            <div class="wide"><label for="recipient_name">Họ và tên *</label><input id="recipient_name" name="recipient_name" value="{{ old('recipient_name', $customer['name'] ?? '') }}" required></div>
            <div><label for="recipient_phone">Số điện thoại *</label><input id="recipient_phone" name="recipient_phone" value="{{ old('recipient_phone', $customer['phone'] ?? '') }}" required></div>
            <div><label for="recipient_email">Email nhận thông báo *</label><input id="recipient_email" name="recipient_email" type="email" value="{{ old('recipient_email', $customer['email'] ?? '') }}" required></div>
            <div class="wide"><label for="address">Địa chỉ giao hàng *</label><textarea id="address" name="address" rows="2" required>{{ old('address', $customer['address'] ?? '') }}</textarea></div>
            <div class="wide"><label for="notes">Ghi chú đơn hàng</label><textarea id="notes" name="notes" rows="3">{{ old('notes') }}</textarea></div>
        </div>

        <hr>
        <h2>2. Phương thức vận chuyển</h2>
        <div class="notice">Giao hàng tiêu chuẩn · Phí cố định {{ number_format((float) ($settings['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</div>

        <hr>
        <h2>3. Phương thức thanh toán</h2>
        <label class="radio-card"><input type="radio" name="payment_method" value="cod" @checked(old('payment_method', 'cod') === 'cod')><span><b>Thanh toán khi nhận hàng (COD)</b><small>Thanh toán trực tiếp khi nhận hàng.</small></span></label>
        <label class="radio-card"><input type="radio" name="payment_method" value="bank_transfer" @checked(old('payment_method') === 'bank_transfer')><span><b>QR Ngân hàng (Chuyển khoản nhanh 24/7 - SePay)</b><small>Quét mã VietQR sau khi đặt hàng, hệ thống tự động xác nhận qua SePay.</small></span></label>
        @if(!empty($settings['bank_account_number']))
            <div class="notice"><b>Thông tin chuyển khoản</b><br>{{ $settings['bank_name'] }}<br>Chủ tài khoản: {{ $settings['bank_account_name'] }}<br>Số tài khoản: {{ $settings['bank_account_number'] }}<br>Nội dung: ghi mã đơn sau khi đặt hàng.</div>
        @else
            <div class="notice">Thông tin chuyển khoản sẽ được nhân viên gửi sau khi xác nhận đơn.</div>
        @endif
        <button class="btn block" type="submit">✓ Xác nhận đặt hàng</button>
    </form>

    <aside class="summary">
        <h2>Tóm tắt đơn hàng</h2>
        @foreach($cart['items'] as $item)
            <div class="order-product">
                <img src="{{ $item['product']['image_url'] ?? asset('assets/images/no-image.svg') }}" alt="">
                <div><b>{{ $item['product']['name'] }}</b><div class="sku">{{ $item['product']['sku'] }} × {{ $item['quantity'] }}</div></div>
                <b>{{ number_format($item['line_total'], 0, ',', '.') }} ₫</b>
            </div>
        @endforeach
        <div class="summary-line"><span>Tạm tính</span><b>{{ number_format($cart['subtotal'], 0, ',', '.') }} ₫</b></div>
        <div class="summary-line"><span>Vận chuyển</span><b>{{ number_format((float) ($settings['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</b></div>
        <div class="total"><span>Tổng thanh toán</span><strong>{{ number_format($cart['subtotal'] + (float) ($settings['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</strong></div>
        <a href="{{ route('cart.index') }}" class="text-link">Quay lại chỉnh sửa giỏ hàng</a>
    </aside>
</div>
@endsection
