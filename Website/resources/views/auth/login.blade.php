@extends('layouts.store')
@section('title', 'Đăng nhập / Đăng ký')
@section('content')
@php
    $initialStep = session('auth_step', $errors->has('name') ? 'new_customer' : ($errors->has('password') && !$errors->has('phone') ? 'has_account' : 'email'));
    $initialEmail = old('email', '');
@endphp

<div class="tp-auth-card">
    <div style="text-align:center;margin-bottom:20px;">
        <span style="display:inline-grid;place-items:center;width:48px;height:48px;border-radius:9999px;background:var(--tp-primary-soft);color:var(--tp-primary);margin-bottom:10px;">
            <x-tp-icon name="shield-check" size="24" />
        </span>
        <h1 style="font-size:22px;margin:0 0 6px;">Đăng nhập hoặc Đăng ký</h1>
        <p class="muted" style="margin:0;font-size:13.5px;">Nhập Email để tiếp tục — hệ thống tự động nhận diện tài khoản hoặc đơn hàng trước đó của bạn.</p>
    </div>

    {{-- Bước 1: Nhập Email --}}
    <div id="tpStepEmail" style="display:{{ $initialStep === 'email' ? 'block' : 'none' }};">
        <form onsubmit="return tpCheckEmailStep(event)">
            <label for="tpCheckEmailInput">Địa chỉ Email *</label>
            <input id="tpCheckEmailInput" type="email" value="{{ $initialEmail }}" autocomplete="email" placeholder="nhap@email.com" required>
            <div id="tpCheckEmailErr" style="color:var(--tp-rose);font-size:12.5px;margin-top:6px;display:none;"></div>
            <button id="tpCheckEmailBtn" class="btn block" type="submit" style="margin-top:18px;height:44px;font-size:14.5px;">
                Tiếp theo →
            </button>
        </form>
    </div>

    {{-- Thanh hiển thị Email đã chọn ở Bước 2 --}}
    <div id="tpSelectedEmailBar" style="display:{{ $initialStep !== 'email' ? 'flex' : 'none' }};align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:12px;background:var(--tp-zinc-50);border:1px solid var(--tp-border);margin-bottom:16px;">
        <div style="font-size:13px;overflow:hidden;text-overflow:ellipsis;">
            <span class="muted">Email:</span> <b id="tpSelectedEmailText" style="color:var(--tp-ink);">{{ $initialEmail }}</b>
        </div>
        <button type="button" class="tp-ghost-btn" onclick="tpResetAuthStep()" style="background:none;border:0;color:var(--tp-primary);font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;">
            ← Đổi email khác
        </button>
    </div>

    {{-- Nhánh 1: Đã có tài khoản -> Nhập mật khẩu --}}
    <form id="tpFormHasAccount" action="{{ route('account.login.store') }}" method="post" style="display:{{ $initialStep === 'has_account' ? 'block' : 'none' }};">
        @csrf
        <input type="hidden" name="email" class="tp-bound-email" value="{{ $initialEmail }}">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <label for="tpLoginPassword" style="margin:0;">Mật khẩu *</label>
            <a id="tpForgotPassLink" href="{{ route('account.password.request', $initialEmail ? ['email' => $initialEmail] : []) }}" style="font-size:12.5px;font-weight:600;color:var(--tp-primary);text-decoration:none;">Quên mật khẩu?</a>
        </div>
        <input id="tpLoginPassword" name="password" type="password" autocomplete="current-password" placeholder="Nhập mật khẩu tài khoản..." required>
        <button class="btn block" type="submit" style="margin-top:18px;height:44px;font-size:14.5px;">Đăng nhập</button>
    </form>

    {{-- Nhánh 2: Guest từng mua hàng -> Xác nhận SĐT + Đặt mật khẩu mới --}}
    <form id="tpFormGuestActivate" action="{{ route('account.activate-guest') }}" method="post" style="display:{{ $initialStep === 'guest_purchased' ? 'block' : 'none' }};">
        @csrf
        <input type="hidden" name="email" class="tp-bound-email" value="{{ $initialEmail }}">
        <div class="notice" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:12px;font-size:13px;padding:12px 14px;margin:0 0 14px;">
            <b>Chào mừng quay lại!</b> Email này đã có lịch sử mua hàng tại WarrantyStore
            <span id="tpMaskedPhoneHint"></span>. Vui lòng nhập <b>Số điện thoại đặt hàng</b> và tạo <b>Mật khẩu mới</b> để kích hoạt tài khoản &amp; đồng bộ toàn bộ đơn hàng cũ.
        </div>
        <label for="tpGuestPhone">Số điện thoại đã dùng đặt hàng *</label>
        <input id="tpGuestPhone" name="phone" value="{{ old('phone') }}" placeholder="Nhập đúng SĐT đã đặt hàng..." required>

        <label for="tpGuestPass">Mật khẩu mới (tối thiểu 8 ký tự) *</label>
        <input id="tpGuestPass" name="password" type="password" minlength="8" autocomplete="new-password" placeholder="Đặt mật khẩu mới..." required>

        <label for="tpGuestPassConf">Xác nhận mật khẩu mới *</label>
        <input id="tpGuestPassConf" name="password_confirmation" type="password" minlength="8" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới..." required>

        <button class="btn block" type="submit" style="margin-top:18px;height:44px;font-size:14.5px;">Kích hoạt tài khoản &amp; Đăng nhập</button>
    </form>

    {{-- Nhánh 3: Khách hàng hoàn toàn mới -> Đăng ký --}}
    <form id="tpFormNewRegister" action="{{ route('account.register.store') }}" method="post" style="display:{{ $initialStep === 'new_customer' ? 'block' : 'none' }};">
        @csrf
        <input type="hidden" name="email" class="tp-bound-email" value="{{ $initialEmail }}">
        <div class="notice" style="background:var(--tp-zinc-50);border:1px solid var(--tp-border);color:var(--tp-body);border-radius:12px;font-size:13px;padding:10px 14px;margin:0 0 14px;">
            Email chưa có trong hệ thống. Vui lòng điền thông tin để tạo tài khoản mới.
        </div>
        <label for="tpRegName">Họ và tên *</label>
        <input id="tpRegName" name="name" value="{{ old('name') }}" autocomplete="name" placeholder="Nguyễn Văn A" required>

        <label for="tpRegPhone">Số điện thoại *</label>
        <input id="tpRegPhone" name="phone" value="{{ old('phone') }}" autocomplete="tel" placeholder="09xx xxx xxx" required>

        <label for="tpRegPass">Mật khẩu (ít nhất 8 ký tự) *</label>
        <input id="tpRegPass" name="password" type="password" minlength="8" autocomplete="new-password" placeholder="Tối thiểu 8 ký tự" required>

        <label for="tpRegPassConf">Nhập lại mật khẩu *</label>
        <input id="tpRegPassConf" name="password_confirmation" type="password" minlength="8" autocomplete="new-password" placeholder="Nhập lại mật khẩu" required>

        <button class="btn block" type="submit" style="margin-top:18px;height:44px;font-size:14.5px;">Tạo tài khoản mới</button>
    </form>
</div>

@push('scripts')
<script>
async function tpCheckEmailStep(e) {
    e.preventDefault();
    const emailInput = document.getElementById('tpCheckEmailInput');
    const errEl = document.getElementById('tpCheckEmailErr');
    const btn = document.getElementById('tpCheckEmailBtn');
    const email = (emailInput?.value || '').trim();
    if (!email) return false;

    errEl.style.display = 'none';
    btn.disabled = true;
    btn.textContent = 'Đang kiểm tra...';

    try {
        const res = await fetch(@json(route('account.check-email')), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': @json(csrf_token()),
            },
            body: JSON.stringify({ email }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
            errEl.textContent = json.message || 'Email không hợp lệ.';
            errEl.style.display = 'block';
            return false;
        }

        const status = json.data?.status || 'new_customer';
        document.getElementById('tpStepEmail').style.display = 'none';
        document.getElementById('tpSelectedEmailBar').style.display = 'flex';
        document.getElementById('tpSelectedEmailText').textContent = email;
        document.querySelectorAll('.tp-bound-email').forEach(el => el.value = email);
        const forgotLink = document.getElementById('tpForgotPassLink');
        if (forgotLink) {
            forgotLink.href = @json(route('account.password.request')) + '?email=' + encodeURIComponent(email);
        }

        document.getElementById('tpFormHasAccount').style.display = status === 'has_account' ? 'block' : 'none';
        document.getElementById('tpFormGuestActivate').style.display = status === 'guest_purchased' ? 'block' : 'none';
        document.getElementById('tpFormNewRegister').style.display = status === 'new_customer' ? 'block' : 'none';

        if (status === 'guest_purchased' && json.data?.masked_phone) {
            document.getElementById('tpMaskedPhoneHint').textContent = `(SĐT gợi ý: ${json.data.masked_phone})`;
        }
    } catch {
        errEl.textContent = 'Không thể kết nối hệ thống, vui lòng thử lại.';
        errEl.style.display = 'block';
    } finally {
        btn.disabled = false;
        btn.textContent = 'Tiếp theo →';
    }
    return false;
}

function tpResetAuthStep() {
    document.getElementById('tpStepEmail').style.display = 'block';
    document.getElementById('tpSelectedEmailBar').style.display = 'none';
    document.getElementById('tpFormHasAccount').style.display = 'none';
    document.getElementById('tpFormGuestActivate').style.display = 'none';
    document.getElementById('tpFormNewRegister').style.display = 'none';
    document.getElementById('tpCheckEmailInput')?.focus();
}
</script>
@endpush
@endsection
