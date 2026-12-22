@extends('layouts.store')
@section('title', 'Quên mật khẩu')
@section('content')
<div class="tp-auth-card">
    <div style="text-align:center;margin-bottom:20px;">
        <span style="display:inline-grid;place-items:center;width:48px;height:48px;border-radius:9999px;background:var(--tp-primary-soft);color:var(--tp-primary);margin-bottom:10px;">
            <x-tp-icon name="mail" size="24" />
        </span>
        <h1 style="font-size:22px;margin:0 0 6px;">Quên mật khẩu</h1>
        <p class="muted" style="margin:0;font-size:13.5px;">Nhập email tài khoản của bạn để nhận liên kết đặt lại mật khẩu mới.</p>
    </div>

    @if (session('status'))
        <div class="notice" style="background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:12px;font-size:13px;padding:12px 14px;margin:0 0 16px;">
            {{ session('status') }}
        </div>
    @endif

    <form action="{{ route('account.password.email') }}" method="post">
        @csrf
        <label for="tpForgotEmail">Địa chỉ Email *</label>
        <input id="tpForgotEmail" name="email" type="email" value="{{ old('email', $email ?? '') }}" autocomplete="email" placeholder="nhap@email.com" required autofocus>
        @error('email')
            <div style="color:var(--tp-rose);font-size:12.5px;margin-top:6px;">{{ $message }}</div>
        @enderror

        <button class="btn block" type="submit" style="margin-top:18px;height:44px;font-size:14.5px;">
            Gửi liên kết đặt lại mật khẩu
        </button>
    </form>

    <div style="text-align:center;margin-top:16px;font-size:13px;">
        <a href="{{ route('account.login') }}" style="color:var(--tp-primary);font-weight:600;text-decoration:none;">
            ← Quay lại Đăng nhập
        </a>
    </div>
</div>
@endsection
