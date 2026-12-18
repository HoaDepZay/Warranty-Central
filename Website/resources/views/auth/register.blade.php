@extends('layouts.store')
@section('title', 'Tạo tài khoản')
@section('content')
<div class="tp-auth-card">
    <div style="text-align:center;margin-bottom:20px;">
        <span style="display:inline-grid;place-items:center;width:48px;height:48px;border-radius:9999px;background:var(--tp-primary-soft);color:var(--tp-primary);margin-bottom:10px;">
            <x-tp-icon name="laptop" size="24" />
        </span>
        <h1 style="font-size:22px;margin:0 0 6px;">Tạo tài khoản khách hàng</h1>
        <p class="muted" style="margin:0;font-size:13.5px;">Quản lý đơn hàng, thanh toán VietQR và tra cứu bảo hành điện tử.</p>
    </div>

    <form action="{{ route('account.register.store') }}" method="post">
        @csrf
        <label for="name">Họ và tên *</label>
        <input id="name" name="name" value="{{ old('name') }}" autocomplete="name" placeholder="Nguyễn Văn A" required>

        <label for="phone">Số điện thoại *</label>
        <input id="phone" name="phone" value="{{ old('phone') }}" autocomplete="tel" placeholder="09xx xxx xxx" required>

        <label for="email">Email *</label>
        <input id="email" name="email" type="email" value="{{ old('email') }}" autocomplete="email" placeholder="nhap@email.com" required>

        <label for="password">Mật khẩu (ít nhất 8 ký tự) *</label>
        <input id="password" name="password" type="password" autocomplete="new-password" placeholder="Tối thiểu 8 ký tự" required>

        <label for="password_confirmation">Nhập lại mật khẩu *</label>
        <input id="password_confirmation" name="password_confirmation" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu" required>

        <button class="btn block" type="submit" style="margin-top:20px;height:44px;font-size:14.5px;">Tạo tài khoản</button>
    </form>

    <div style="text-align:center;margin-top:18px;padding-top:16px;border-top:1px solid var(--tp-zinc-100);font-size:13.5px;color:var(--tp-toned);">
        Đã có tài khoản? <a href="{{ route('account.login') }}" style="color:var(--tp-primary);font-weight:700;">Đăng nhập</a>
    </div>
</div>
@endsection
