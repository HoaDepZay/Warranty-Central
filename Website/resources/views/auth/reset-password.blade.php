@extends('layouts.store')
@section('title', 'Đặt lại mật khẩu')
@section('content')
<div class="tp-auth-card">
    <div style="text-align:center;margin-bottom:20px;">
        <span style="display:inline-grid;place-items:center;width:48px;height:48px;border-radius:9999px;background:var(--tp-primary-soft);color:var(--tp-primary);margin-bottom:10px;">
            <x-tp-icon name="shield-check" size="24" />
        </span>
        <h1 style="font-size:22px;margin:0 0 6px;">Đặt lại mật khẩu mới</h1>
        <p class="muted" style="margin:0;font-size:13.5px;">Tạo mật khẩu mới (tối thiểu 8 ký tự) cho tài khoản <b>{{ old('email', $email) }}</b>.</p>
    </div>

    @error('token')
        <div class="notice" style="background:#fff1f2;border:1px solid #fecdd3;color:#9f1239;border-radius:12px;font-size:13px;padding:12px 14px;margin:0 0 16px;">
            {{ $message }}
        </div>
    @enderror

    <form action="{{ route('account.password.update') }}" method="post">
        @csrf
        <input type="hidden" name="token" value="{{ old('token', $token) }}">
        <input type="hidden" name="email" value="{{ old('email', $email) }}">

        <label for="tpResetPass">Mật khẩu mới (tối thiểu 8 ký tự) *</label>
        <input id="tpResetPass" name="password" type="password" minlength="8" autocomplete="new-password" placeholder="Nhập mật khẩu mới..." required autofocus>
        @error('password')
            <div style="color:var(--tp-rose);font-size:12.5px;margin-top:6px;">{{ $message }}</div>
        @enderror

        <label for="tpResetPassConf">Xác nhận mật khẩu mới *</label>
        <input id="tpResetPassConf" name="password_confirmation" type="password" minlength="8" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới..." required>

        <button class="btn block" type="submit" style="margin-top:18px;height:44px;font-size:14.5px;">
            Lưu mật khẩu mới
        </button>
    </form>

    <div style="text-align:center;margin-top:16px;font-size:13px;">
        <a href="{{ route('account.password.request', ['email' => old('email', $email)]) }}" style="color:var(--tp-primary);font-weight:600;text-decoration:none;">
            Gửi lại liên kết đặt lại mật khẩu
        </a>
    </div>
</div>
@endsection
