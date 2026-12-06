@extends('layouts.store')
@section('title', 'Đăng nhập')
@section('content')
<div class="auth-wrap"><form class="panel" action="{{ route('account.login.store') }}" method="post">@csrf<span class="eyebrow">Chào mừng trở lại</span><h1>Đăng nhập tài khoản</h1><p class="muted">Đăng nhập để checkout và theo dõi đơn hàng.</p><label for="email">Email</label><input id="email" name="email" type="email" value="{{ old('email') }}" autocomplete="email" required><label for="password">Mật khẩu</label><input id="password" name="password" type="password" autocomplete="current-password" required><button class="btn block section" type="submit">Đăng nhập</button><p class="muted">Chưa có tài khoản? <a href="{{ route('account.register') }}">Đăng ký ngay</a></p></form></div>
@endsection
