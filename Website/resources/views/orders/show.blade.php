@extends('layouts.store')
@section('title', 'Đơn hàng '.$order['order_code'])
@section('content')
@php
    $status = $order['status'] ?? 'pending';
    $paymentStatus = $order['payment_status'] ?? 'pending';
    $paymentMethod = $order['payment_method'] ?? 'cod';
    $steps = [
        'pending' => 'Chờ xác nhận',
        'processing' => 'Đang chuẩn bị',
        'shipped' => 'Đang giao hàng',
        'completed' => 'Đã giao hoàn tất',
    ];
    $stepOrder = ['pending' => 0, 'processing' => 1, 'shipped' => 2, 'completed' => 3];
    $currentStep = $stepOrder[$status] ?? -1;
@endphp

<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a> <span>›</span>
    @if(session()->has('store_token'))
        <a href="{{ route('orders.index') }}">Đơn hàng của tôi</a> <span>›</span>
    @endif
    <span style="color:var(--tp-ink);font-weight:600;">Đơn hàng #{{ $order['order_code'] }}</span>
</div>

<div class="checkout-layout">
    {{-- Left Main Column: Prominent Status + Payment + QR + Actions --}}
    <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="panel" style="padding:24px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;">
                <div>
                    <span class="sku" style="font-weight:700;color:var(--tp-primary);">ĐƠN HÀNG #{{ $order['order_code'] }}</span>
                    <h1 style="font-size:24px;margin:4px 0 4px;">Chi tiết đơn hàng</h1>
                    <p class="muted" style="margin:0;">Ngày đặt: {{ $order['created_at'] ?? '' }} · Giao thành công: {{ $order['completed_at'] ?? 'Chưa giao' }}</p>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <span class="pill" style="padding:6px 14px;font-size:13px;background:{{ $status === 'cancelled' ? '#ffe4e6' : ($status === 'completed' ? '#dcfce7' : '#dbeafe') }}!important;color:{{ $status === 'cancelled' ? '#be123c' : ($status === 'completed' ? '#166534' : '#1d4ed8') }}!important;">
                        {{ $order['status_label'] ?? $status }}
                    </span>
                    <span class="pill" style="padding:6px 14px;font-size:13px;background:{{ $paymentStatus === 'paid' ? '#dcfce7' : ($paymentStatus === 'partial' ? '#fef3c7' : '#f4f4f5') }}!important;color:{{ $paymentStatus === 'paid' ? '#166534' : ($paymentStatus === 'partial' ? '#b45309' : '#3f3f46') }}!important;">
                        {{ $order['payment_status_label'] ?? $paymentStatus }}
                    </span>
                </div>
            </div>

            {{-- Visual Status Stepper --}}
            @if($status !== 'cancelled')
                <div class="tp-stepper">
                    @php $idx = 0; @endphp
                    @foreach($steps as $sKey => $sLabel)
                        <div class="tp-step {{ $idx < $currentStep ? 'done' : ($idx === $currentStep ? 'current' : '') }}">
                            <div>{{ $idx + 1 }}. {{ $sLabel }}</div>
                        </div>
                        @php $idx++; @endphp
                    @endforeach
                </div>
            @else
                <div class="notice error-notice" style="border-radius:12px;margin:14px 0;">Đơn hàng này đã bị hủy.</div>
            @endif

            <div class="success-grid" style="margin-top:14px;">
                <div style="background:var(--tp-zinc-50);padding:14px;border-radius:12px;border:1px solid var(--tp-border);">
                    <h3 style="font-size:14px;margin:0 0 8px;">Thông tin giao hàng</h3>
                    <p style="margin:3px 0;font-weight:600;color:var(--tp-ink);">{{ $order['shipping_name'] ?? $order['customer']['name'] ?? '' }}</p>
                    <p style="margin:3px 0;">{{ $order['shipping_phone'] ?? $order['customer']['phone'] ?? '' }}</p>
                    <p style="margin:3px 0;">{{ $order['shipping_email'] ?? $order['customer']['email'] ?? '' }}</p>
                    <p style="margin:3px 0;color:var(--tp-toned);">{{ $order['address'] ?? '' }}</p>
                </div>
                <div style="background:var(--tp-zinc-50);padding:14px;border-radius:12px;border:1px solid var(--tp-border);">
                    <h3 style="font-size:14px;margin:0 0 8px;">Thông tin thanh toán</h3>
                    <p style="margin:3px 0;">Phương thức: <b>{{ $order['payment_method_label'] ?? ($paymentMethod === 'cod' ? 'COD (Thanh toán khi nhận hàng)' : 'Chuyển khoản QR') }}</b></p>
                    <p style="margin:3px 0;">Đã thanh toán: <b style="color:#047857;">{{ number_format((float) ($order['paid_amount'] ?? 0), 0, ',', '.') }} ₫</b></p>
                    @if((float) ($order['remaining_amount'] ?? 0) > 0 && $paymentStatus !== 'paid')
                        <p style="margin:3px 0;">Còn lại: <b style="color:#b45309;">{{ number_format((float) $order['remaining_amount'], 0, ',', '.') }} ₫</b></p>
                    @endif
                    <p style="margin:6px 0 0;font-size:16px;">Tổng đơn: <b style="color:var(--tp-ink);">{{ number_format((float) ($order['total_amount'] ?? 0), 0, ',', '.') }} ₫</b></p>
                </div>
            </div>

            {{-- Order Action Buttons (Switch COD -> QR & Cancel Order) --}}
            @if($status !== 'cancelled')
                <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">
                    @if($paymentMethod === 'cod' && $paymentStatus !== 'paid' && !empty($bankTransferEnabled))
                        <form action="{{ route('orders.switch-to-qr', $order['order_code']) }}" method="post" style="margin:0;">
                            @csrf
                            <button type="submit" class="btn" style="padding:10px 18px;font-size:13.5px;">
                                <x-tp-icon name="credit-card" size="15" /> Chuyển sang thanh toán QR ngay
                            </button>
                        </form>
                    @endif

                    @if(in_array($status, ['pending', 'processing'], true))
                        <form action="{{ route('orders.cancel', $order['order_code']) }}" method="post" onsubmit="return confirm('Bạn chắc chắn muốn hủy đơn hàng này?')" style="margin:0;">
                            @csrf
                            <button class="remove-button" type="submit" style="padding:10px 18px;font-size:13.5px;">Hủy đơn hàng</button>
                        </form>
                    @endif
                </div>
            @endif

            {{-- SePay QR Box --}}
            @if(!empty($order['qr_url']) && $paymentStatus !== 'paid' && $status !== 'cancelled')
                <div class="notice" style="background:#f8fafc;border:1px solid #cbd5e1;color:#0f172a;border-radius:16px;padding:22px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;align-items:center;margin:18px 0 0;">
                    <div style="text-align:center;">
                        <div style="display:inline-block;padding:12px;background:#fff;border:2px solid #bfdbfe;border-radius:16px;">
                            <img src="{{ $order['qr_url'] }}" alt="Mã QR thanh toán" style="width:200px;height:200px;display:block;border-radius:8px;">
                        </div>
                        <div id="qrCountdownWrap" style="margin-top:10px;font-size:13px;font-weight:700;color:#b45309;">
                            Hết hạn phiên QR sau: <span id="qrCountdown" style="font-family:monospace;">15:00</span>
                        </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:8px;font-size:13.5px;">
                        <h3 style="margin:0 0 4px;color:#0f172a;">Quét mã QR để thanh toán (SePay tự động)</h3>
                        <div>Ngân hàng: <b>{{ $order['bank_name'] ?? '' }}</b> · Chủ TK: <b>{{ $order['bank_account_name'] ?? '' }}</b></div>
                        <div>Số tài khoản: <b style="font-family:monospace;font-size:15px;">{{ $order['bank_account_number'] ?? '' }}</b></div>
                        <div>Số tiền cần chuyển: <b style="color:#047857;font-size:16px;">{{ number_format((float) ($order['remaining_amount'] ?? $order['total_amount'] ?? 0), 0, ',', '.') }} ₫</b></div>
                        <div>Nội dung chuyển khoản: <b style="font-family:monospace;color:#2563eb;font-size:15px;">{{ $order['order_code'] }}</b></div>
                        <div style="margin-top:6px;display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;font-size:13px;font-weight:600;width:fit-content;">
                            <span style="width:14px;height:14px;border:2px solid #93c5fd;border-top-color:#1d4ed8;border-radius:50%;display:inline-block;animation:wcSpin 0.8s linear infinite;"></span>
                            <span>Đang chờ thanh toán — tự động cập nhật tức thì qua WebSocket...</span>
                        </div>
                    </div>
                </div>
                <style>@keyframes wcSpin{to{transform:rotate(360deg);}}</style>
                <script src="https://js.pusher.com/8.4.0/pusher.min.js"></script>
                <script>
                    (function(){
                        var rawExpires = {!! !empty($order['qr_expires_at']) ? json_encode($order['qr_expires_at']) : 'null' !!};
                        var expiresAt = rawExpires ? new Date(rawExpires).getTime() : (Date.now() + 15 * 60 * 1000);
                        var el = document.getElementById('qrCountdown');
                        var expired = false;
                        function tick() {
                            var diff = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
                            var m = String(Math.floor(diff / 60)).padStart(2, '0');
                            var s = String(diff % 60).padStart(2, '0');
                            if (el) el.textContent = m + ':' + s;
                            if (diff === 0 && !expired) {
                                expired = true;
                                if (document.getElementById('qrCountdownWrap')) {
                                    document.getElementById('qrCountdownWrap').innerHTML = '<span style="color:#dc2626;">Phiên QR đã hết hạn (15 phút) — Vui lòng tải lại trang.</span>';
                                }
                            }
                        }
                        tick();
                        setInterval(tick, 1000);

                        var currentStatus = {!! json_encode($paymentStatus) !!};
                        var currentPaid = {{ (float) ($order['paid_amount'] ?? 0) }};
                        var orderCode = {!! json_encode($order['order_code']) !!};
                        var wsConnected = false;

                        function handleStatusUpdate(d) {
                            if (d && (d.payment_status === 'paid' || d.payment_status !== currentStatus || Number(d.paid_amount || 0) !== currentPaid)) {
                                window.location.reload();
                            }
                        }

                        // 1. Kết nối Laravel Reverb WebSocket (0 request polling khi WS đang hoạt động)
                        if (typeof Pusher !== 'undefined') {
                            try {
                                var reverbCfg = @json(config('storefront.reverb'));
                                var useTls = (reverbCfg.scheme || 'http') === 'https';
                                var wsHost = window.location.hostname || reverbCfg.host || '127.0.0.1';
                                var pusher = new Pusher(reverbCfg.key || 'secret', {
                                    wsHost: wsHost,
                                    wsPort: reverbCfg.port || 8080,
                                    wssPort: reverbCfg.port || 8080,
                                    forceTLS: useTls,
                                    enabledTransports: ['ws', 'wss'],
                                    disableStats: true,
                                    cluster: 'mt1'
                                });
                                pusher.connection.bind('connected', function() { wsConnected = true; });
                                pusher.connection.bind('disconnected', function() { wsConnected = false; });
                                pusher.connection.bind('error', function() { wsConnected = false; });

                                var channel = pusher.subscribe('order.' + orderCode);
                                channel.bind('payment.updated', handleStatusUpdate);
                            } catch (e) {
                                wsConnected = false;
                            }
                        }

                        // 2. Fallback nhẹ (15s/lần) chỉ chạy khi WS mất kết nối, tab đang mở và chưa hết 15 phút
                        setInterval(function(){
                            if (wsConnected || expired || document.hidden) return;
                            fetch({!! json_encode(route('orders.payment-status', $order['order_code'])) !!}, { headers: { 'Accept': 'application/json' } })
                                .then(function(r){ return r.json(); })
                                .then(handleStatusUpdate)
                                .catch(function(){});
                        }, 15000);
                    })();
                </script>
            @endif
        </div>

        @php
            $returnStatusLabels = [
                'requested' => 'Chờ duyệt', 'approved' => 'Đã duyệt', 'rejected' => 'Từ chối',
                'received' => 'Đã nhận hàng', 'refunded' => 'Đã hoàn tiền', 'cancelled' => 'Đã hủy',
            ];
        @endphp
        @foreach($order['returns'] ?? [] as $return)
            <div class="notice" style="border-radius:14px;">
                <b>Yêu cầu trả hàng {{ $return['return_code'] }}</b> · {{ $returnStatusLabels[$return['status']] ?? $return['status'] }} · {{ $return['created_at'] }}<br>
                {{ $return['staff_note'] ?? 'Cửa hàng đang xử lý yêu cầu.' }}
            </div>
        @endforeach

        @if($order['can_return'] ?? false)
            <section class="panel" style="padding:20px;">
                <h3>Yêu cầu trả hàng</h3>
                <p class="muted">Gửi yêu cầu trong {{ $order['return_window_days'] }} ngày kể từ ngày giao thành công.</p>
                @foreach($order['items'] as $item)
                    <form action="{{ route('orders.returns.store', $order['order_code']) }}" method="post" style="margin-top:12px;padding:14px;border:1px solid var(--tp-border);border-radius:12px;">
                        @csrf
                        <input type="hidden" name="items[0][order_detail_id]" value="{{ $item['order_detail_id'] }}">
                        <b>{{ $item['part_name'] }} ({{ $item['sku'] }})</b>
                        <label>Số lượng cần trả<input type="number" name="items[0][quantity]" min="1" max="{{ $item['quantity'] }}" value="1" required></label>
                        <label>Lý do<textarea name="reason" rows="2" required></textarea></label>
                        <button class="btn secondary" type="submit" style="margin-top:10px;">Gửi yêu cầu trả mặt hàng này</button>
                    </form>
                @endforeach
            </section>
        @endif

        @if(!empty($isGuestOrder) && !session()->has('store_token'))
            <div class="panel" style="background:#f8fafc;padding:20px;">
                <h3 style="margin:0 0 6px;">Tạo tài khoản nhanh để theo dõi đơn &amp; bảo hành trọn đời</h3>
                <p class="muted" style="margin:0 0 12px;">Email mặc định: <b>{{ $order['shipping_email'] ?? $order['customer']['email'] ?? '' }}</b></p>
                <form action="{{ route('orders.claim-account', $order['order_code']) }}" method="post" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                    @csrf
                    <input type="password" name="password" placeholder="Đặt mật khẩu (tối thiểu 8 ký tự)" required minlength="8" style="flex:1;min-width:190px;padding:10px 12px;">
                    <input type="password" name="password_confirmation" placeholder="Nhập lại mật khẩu" required minlength="8" style="flex:1;min-width:190px;padding:10px 12px;">
                    <button type="submit" class="btn" style="padding:10px 18px;">Lưu tài khoản</button>
                </form>
            </div>
        @endif
    </div>

    {{-- Right Sticky Sidebar: Danh sách sản phẩm trong đơn --}}
    <aside class="summary" style="position:sticky;top:86px;padding:20px;">
        <h3 style="font-size:16px;margin:0 0 12px;">Danh sách sản phẩm ({{ count($order['items'] ?? $order['order_details'] ?? []) }})</h3>
        <div style="max-height:380px;overflow-y:auto;">
            @foreach($order['items'] ?? $order['order_details'] ?? [] as $item)
                <div class="order-product" style="align-items:flex-start;">
                    <img src="{{ $item['image_url'] ?? asset('assets/images/no-image.svg') }}" alt="">
                    <div style="min-width:0;">
                        <b style="font-size:13px;display:block;">{{ $item['part_name'] ?? $item['part']['name'] ?? '' }}</b>
                        <div class="sku">{{ $item['sku'] ?? $item['part']['sku'] ?? '' }} × {{ $item['quantity'] }}</div>
                        @if(!empty($item['warranty_months']))
                            <small style="color:var(--tp-primary);display:block;">BH {{ $item['warranty_months'] }} tháng</small>
                        @endif
                        @foreach($item['serials'] ?? [] as $serial)
                            <small style="display:block;font-family:monospace;color:var(--tp-ink);">SN: {{ $serial['serial_number'] }}</small>
                        @endforeach
                    </div>
                    <b style="font-size:13px;white-space:nowrap;">{{ number_format((float) ($item['subtotal'] ?? 0), 0, ',', '.') }} ₫</b>
                </div>
            @endforeach
        </div>
        <div class="summary-line"><span>Phí giao hàng</span><b>{{ number_format((float) ($order['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</b></div>
        <div class="total"><span>Tổng đơn</span><strong>{{ number_format((float) ($order['total_amount'] ?? 0), 0, ',', '.') }} ₫</strong></div>
    </aside>
</div>
@endsection
