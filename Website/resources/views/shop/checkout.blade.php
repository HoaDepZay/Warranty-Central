@extends('layouts.store')
@section('title', 'Thanh toán')
@section('content')
<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a> <span>›</span>
    <a href="{{ route('cart.index') }}">Giỏ hàng</a> <span>›</span>
    <span style="color:var(--tp-ink);font-weight:600;">Thanh toán</span>
</div>

<h1 style="font-size:24px;margin:0 0 16px;">Thông tin đặt hàng &amp; thanh toán</h1>

@if(!session()->has('store_token'))
    <div class="tp-card-section" style="padding:14px 18px;margin-bottom:18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <span style="font-size:13.5px;">Bạn có thể <b>đặt hàng ngay không cần tài khoản</b>, hoặc đăng nhập nhanh để tự điền thông tin:</span>
            <button type="button" class="btn secondary" onclick="var el=document.getElementById('quickLoginBox');el.style.display=el.style.display==='none'?'block':'none';" style="padding:7px 14px;font-size:13px;">
                Đã có tài khoản? Đăng nhập nhanh
            </button>
        </div>
        <form id="quickLoginBox" action="{{ route('checkout.quick-login') }}" method="post" style="display:{{ $errors->has('quick_login') ? 'block' : 'none' }};margin-top:12px;padding-top:12px;border-top:1px solid var(--tp-border);">
            @csrf
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                <input type="email" name="email" value="{{ old('email') }}" placeholder="Email tài khoản..." required style="flex:1;min-width:180px;padding:9px 12px;">
                <input type="password" name="password" placeholder="Mật khẩu..." required style="flex:1;min-width:180px;padding:9px 12px;">
                <button type="submit" class="btn" style="padding:9px 18px;">Đăng nhập</button>
            </div>
        </form>
    </div>
@endif

<form id="checkout-form" action="{{ route('checkout.store') }}" method="post" onsubmit="tpSyncFullAddress()">
    @csrf
    <div class="checkout-layout">
        {{-- Left Column: Recipient & Vietnam Cascading Address --}}
        <div class="panel" style="padding:24px;">
            <h2 style="font-size:18px;margin:0 0 14px;">1. Thông tin người nhận &amp; Giao hàng</h2>
            <div class="formgrid">
                <div class="wide">
                    <label for="recipient_name">Họ và tên *</label>
                    <input id="recipient_name" name="recipient_name" value="{{ old('recipient_name', $customer['name'] ?? '') }}" required placeholder="Nhập họ tên người nhận">
                </div>
                <div>
                    <label for="recipient_phone">Số điện thoại *</label>
                    <input id="recipient_phone" name="recipient_phone" value="{{ old('recipient_phone', $customer['phone'] ?? '') }}" required placeholder="09xx xxx xxx">
                </div>
                <div>
                    <label for="recipient_email">Email nhận thông báo *</label>
                    <input id="recipient_email" name="recipient_email" type="email" value="{{ old('recipient_email', $customer['email'] ?? '') }}" required placeholder="email@example.com">
                </div>

                {{-- Vietnam Address Levels --}}
                <div>
                    <label for="tpProvince">Tỉnh / Thành phố *</label>
                    <select id="tpProvince" class="tp-native-select">
                        <option value="">Chọn Tỉnh / Thành phố</option>
                    </select>
                </div>
                <div>
                    <label for="tpDistrict">Quận / Huyện *</label>
                    <select id="tpDistrict" class="tp-native-select">
                        <option value="">Chọn Quận / Huyện</option>
                    </select>
                </div>
                <div class="wide">
                    <label for="tpWard">Phường / Xã *</label>
                    <select id="tpWard" class="tp-native-select">
                        <option value="">Chọn Phường / Xã</option>
                    </select>
                </div>
                <div class="wide">
                    <label for="tpStreetDetail">Địa chỉ chi tiết (Số nhà, tên đường, tòa nhà...) *</label>
                    <input id="tpStreetDetail" type="text" value="{{ old('address', $customer['address'] ?? '') }}" placeholder="VD: Số 123 Nguyễn Trãi..." required>
                    <input type="hidden" id="address" name="address" value="{{ old('address', $customer['address'] ?? '') }}">
                </div>

                <div class="wide">
                    <label for="notes">Ghi chú đơn hàng</label>
                    <textarea id="notes" name="notes" rows="2" placeholder="Ghi chú thời gian giao hàng hoặc yêu cầu xuất hóa đơn...">{{ old('notes') }}</textarea>
                </div>
            </div>

            <hr style="border:0;border-top:1px solid var(--tp-border);margin:20px 0;">
            <h2 style="font-size:18px;margin:0 0 10px;">2. Phương thức vận chuyển</h2>
            <div class="notice" style="background:var(--tp-zinc-50);border:1px solid var(--tp-border);color:var(--tp-ink);border-radius:12px;margin:0;">
                <x-tp-icon name="zap" size="15" /> Giao hàng tiêu chuẩn / Hoả tốc 2H · Phí vận chuyển:
                <b>{{ number_format((float) ($settings['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</b>
            </div>
        </div>

        {{-- Right Sticky Column: Order Summary + Payment Method --}}
        <aside class="summary" style="position:sticky;top:86px;padding:22px;">
            <h2 style="font-size:18px;margin:0 0 12px;">Tóm tắt đơn hàng</h2>
            <div style="max-height:240px;overflow-y:auto;margin-bottom:10px;">
                @foreach($cart['items'] as $item)
                    <div class="order-product">
                        <img src="{{ $item['product']['image_url'] ?? asset('assets/images/no-image.svg') }}" alt="">
                        <div>
                            <b style="font-size:13px;">{{ $item['product']['name'] }}</b>
                            <div class="sku">{{ $item['product']['sku'] }} × {{ $item['quantity'] }}</div>
                        </div>
                        <b style="font-size:13px;">{{ number_format($item['line_total'], 0, ',', '.') }} ₫</b>
                    </div>
                @endforeach
            </div>

            <div class="summary-line"><span>Tạm tính</span><b>{{ number_format($cart['subtotal'], 0, ',', '.') }} ₫</b></div>
            <div class="summary-line"><span>Vận chuyển</span><b>{{ number_format((float) ($settings['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</b></div>
            <div class="total"><span>Tổng thanh toán</span><strong>{{ number_format($cart['subtotal'] + (float) ($settings['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</strong></div>

            <hr style="border:0;border-top:1px solid var(--tp-border);margin:14px 0;">
            <h3 style="font-size:15px;margin:0 0 10px;">3. Phương thức thanh toán</h3>
            @php($bankTransferEnabled = !empty($settings['sepay_enabled']))
            <label class="radio-card">
                <input type="radio" name="payment_method" value="cod" @checked(!$bankTransferEnabled || old('payment_method', 'cod') === 'cod')>
                <span><b>Thanh toán khi nhận hàng (COD)</b><small>Thanh toán tiền mặt trực tiếp khi nhận hàng.</small></span>
            </label>
            @if($bankTransferEnabled)
                <label class="radio-card">
                    <input type="radio" name="payment_method" value="bank_transfer" @checked(old('payment_method') === 'bank_transfer')>
                    <span><b>QR Ngân hàng (VietQR - SePay tự động)</b><small>Quét mã VietQR ngay sau khi đặt, xác nhận tức thì.</small></span>
                </label>

                @if(!empty($settings['bank_account_number']))
                    <div class="notice" style="background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:12px;font-size:12.5px;padding:10px 12px;margin:10px 0;">
                        <b>{{ $settings['bank_name'] }}</b> · STK: <b style="font-family:monospace;">{{ $settings['bank_account_number'] }}</b><br>
                        Chủ TK: {{ $settings['bank_account_name'] }}
                    </div>
                @endif
            @endif

            <button class="btn block" type="submit" style="height:46px;font-size:15px;margin-top:8px;">
                <x-tp-icon name="check" size="16" /> Xác nhận đặt hàng
            </button>
            <div style="text-align:center;margin-top:10px;">
                <a href="{{ route('cart.index') }}" style="font-size:12.5px;color:var(--tp-primary);font-weight:600;">← Quay lại chỉnh sửa giỏ hàng</a>
            </div>
        </aside>
    </div>
</form>

@push('scripts')
<script>
let tpVnProvinces = [];
const tpProvEl = document.getElementById('tpProvince');
const tpDistEl = document.getElementById('tpDistrict');
const tpWardEl = document.getElementById('tpWard');

function tpSyncSelect(el) {
    if (el && typeof el.tpSync === 'function') el.tpSync();
}

function tpSyncFullAddress() {
    const street = (document.getElementById('tpStreetDetail')?.value || '').trim();
    const w = tpWardEl?.value || '';
    const d = tpDistEl?.value || '';
    const p = tpProvEl?.value || '';
    const parts = [street, w, d, p].filter(Boolean);
    document.getElementById('address').value = parts.join(', ');
}

fetch('https://provinces.open-api.vn/api/?depth=3')
    .then(r => r.json())
    .then(data => {
        tpVnProvinces = Array.isArray(data) ? data : [];
        tpProvEl.innerHTML = '<option value="">Chọn Tỉnh / Thành phố</option>';
        tpVnProvinces.forEach(p => {
            const opt = new Option(p.name, p.name);
            tpProvEl.add(opt);
        });
        tpSyncSelect(tpProvEl);
    })
    .catch(() => {
        ['Thành phố Hà Nội', 'Thành phố Hồ Chí Minh', 'Thành phố Đà Nẵng', 'Thành phố Cần Thơ'].forEach(name => {
            tpProvEl.add(new Option(name, name));
        });
        tpSyncSelect(tpProvEl);
    });

tpProvEl?.addEventListener('change', () => {
    const prov = tpVnProvinces.find(p => p.name === tpProvEl.value);
    tpDistEl.innerHTML = '<option value="">Chọn Quận / Huyện</option>';
    tpWardEl.innerHTML = '<option value="">Chọn Phường / Xã</option>';
    (prov?.districts || []).forEach(d => tpDistEl.add(new Option(d.name, d.name)));
    tpSyncSelect(tpDistEl);
    tpSyncSelect(tpWardEl);
});

tpDistEl?.addEventListener('change', () => {
    const prov = tpVnProvinces.find(p => p.name === tpProvEl.value);
    const dist = (prov?.districts || []).find(d => d.name === tpDistEl.value);
    tpWardEl.innerHTML = '<option value="">Chọn Phường / Xã</option>';
    (dist?.wards || []).forEach(w => tpWardEl.add(new Option(w.name, w.name)));
    tpSyncSelect(tpWardEl);
});
</script>
@endpush
@endsection
