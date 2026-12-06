@extends('layouts.store')
@section('title', 'Đơn hàng '.$order['order_code'])
@section('content')
<div class="breadcrumb"><a href="{{ route('account.index') }}">Tài khoản</a> / Đơn hàng {{ $order['order_code'] }}</div>
@if(session('success'))<div class="notice">{{ session('success') }}</div>@endif
@if($errors->any())<div class="notice">{{ $errors->first() }}</div>@endif
<div class="panel">
    <div class="section-head"><div><span class="sku">ĐƠN HÀNG #{{ $order['order_code'] }}</span><h1>Thông tin đơn hàng</h1><p class="muted">Ngày đặt: {{ $order['created_at'] ?? '' }} · Giao thành công: {{ $order['completed_at'] ?? 'Chưa giao' }}</p></div><span class="pill">{{ $order['status_label'] ?? $order['status'] }}</span></div>
    <div class="success-grid"><div><h3>Thông tin giao hàng</h3><p>{{ $order['shipping_name'] ?? $order['customer']['name'] ?? '' }}</p><p>{{ $order['shipping_phone'] ?? $order['customer']['phone'] ?? '' }}</p><p>{{ $order['shipping_email'] ?? $order['customer']['email'] ?? '' }}</p><p>{{ $order['address'] ?? '' }}</p></div><div><h3>Thanh toán</h3><p>{{ $order['payment_method_label'] ?? $order['payment_method'] ?? '' }}</p><p>{{ $order['payment_status_label'] ?? $order['payment_status'] ?? '' }}</p><h3>Tổng cộng</h3><b>{{ number_format((float) ($order['total_amount'] ?? 0), 0, ',', '.') }} ₫</b></div></div>
    @if(!empty($order['qr_url']) && ($order['payment_status'] ?? '') !== 'paid')
        <div class="notice" style="background:#f8fafc;border:1px solid #cbd5e1;color:#0f172a;border-radius:16px;padding:22px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px;align-items:center;margin:18px 0;">
            <div style="text-align:center;">
                <div style="display:inline-block;padding:12px;background:#fff;border:2px solid #bfdbfe;border-radius:16px;">
                    <img src="{{ $order['qr_url'] }}" alt="Mã QR thanh toán" style="width:210px;height:210px;display:block;border-radius:8px;">
                </div>
                <div id="qrCountdownWrap" style="margin-top:10px;font-size:13px;font-weight:700;color:#b45309;">
                    Hết hạn phiên QR sau: <span id="qrCountdown" style="font-family:monospace;">15:00</span>
                </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;font-size:14px;">
                <h3 style="margin:0 0 4px;color:#0f172a;">Quét mã QR để thanh toán (SePay tự động xác nhận)</h3>
                <div>Ngân hàng: <b>{{ $order['bank_name'] ?? '' }}</b> · Chủ TK: <b>{{ $order['bank_account_name'] ?? '' }}</b></div>
                <div>Số tài khoản: <b style="font-family:monospace;font-size:15px;">{{ $order['bank_account_number'] ?? '' }}</b></div>
                <div>Số tiền: <b style="color:#047857;font-size:16px;">{{ number_format((float) ($order['total_amount'] ?? 0), 0, ',', '.') }} ₫</b></div>
                <div>Nội dung chuyển khoản: <b style="font-family:monospace;color:#0066cc;font-size:15px;">{{ $order['order_code'] }}</b></div>
                <small style="color:#64748b;">Hệ thống tự động kiểm tra và cập nhật trạng thái đơn hàng mỗi 5 giây.</small>
            </div>
        </div>
        <script>
            (function(){
                var expiresAt = {{ !empty($order['qr_expires_at']) ? 'new Date(' . json_encode($order['qr_expires_at']) . ').getTime()' : '(Date.now() + 15 * 60 * 1000)' }};
                var el = document.getElementById('qrCountdown');
                function tick() {
                    var diff = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
                    var m = String(Math.floor(diff / 60)).padStart(2, '0');
                    var s = String(diff % 60).padStart(2, '0');
                    if (el) el.textContent = m + ':' + s;
                    if (diff === 0 && document.getElementById('qrCountdownWrap')) {
                        document.getElementById('qrCountdownWrap').innerHTML = '<span style="color:#dc2626;">Phiên QR đã hết hạn (15 phút) — Vui lòng tải lại hoặc liên hệ cửa hàng.</span>';
                    }
                }
                tick();
                setInterval(tick, 1000);
                setInterval(function(){ window.location.reload(); }, 5000);
            })();
        </script>
    @elseif(($order['payment_method'] ?? '') === 'bank_transfer' && ($order['payment_status'] ?? '') !== 'paid')
        <div class="notice" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e;border-radius:12px;padding:14px 16px;margin:16px 0;">
            <b>Chưa thể tạo mã QR thanh toán:</b> Admin chưa cấu hình <b>Mã ngân hàng &amp; Số tài khoản nhận tiền</b> trong mục <i>Cấu hình cửa hàng</i> (<code>/storefront/settings</code>).
        </div>
    @endif
    <div class="panel"><h3>Chi tiết sản phẩm</h3>
        @foreach($order['items'] ?? $order['order_details'] ?? [] as $item)
            <div class="order-product"><img src="{{ $item['image_url'] ?? asset('assets/images/no-image.svg') }}" alt=""><div><b>{{ $item['part_name'] ?? $item['part']['name'] ?? '' }}</b><div class="sku">{{ $item['sku'] ?? $item['part']['sku'] ?? '' }} × {{ $item['quantity'] }}</div>
                @if(!empty($item['warranty_months']))<small>Bảo hành {{ $item['warranty_months'] }} tháng tính từ ngày giao thành công.</small>@endif
                @foreach($item['serials'] ?? [] as $serial)<small class="block">IMEI/Serial: {{ $serial['serial_number'] }} · Bảo hành đến {{ $serial['warranty_expires_at'] ?? 'chưa kích hoạt' }}</small>@endforeach
            </div><b>{{ number_format((float) ($item['subtotal'] ?? 0), 0, ',', '.') }} ₫</b></div>
        @endforeach
        <div class="summary-line"><span>Phí giao hàng</span><b>{{ number_format((float) ($order['shipping_fee'] ?? 0), 0, ',', '.') }} ₫</b></div><div class="total"><span>Tổng đơn</span><strong>{{ number_format((float) ($order['total_amount'] ?? 0), 0, ',', '.') }} ₫</strong></div>
    </div>
    @if(in_array($order['status'], ['pending', 'processing'], true))<form action="{{ route('orders.cancel', $order['order_code']) }}" method="post" onsubmit="return confirm('Bạn muốn hủy đơn hàng này?')">@csrf<button class="remove-button" type="submit">Hủy đơn hàng</button></form>@endif
    @php
        $returnStatusLabels = [
            'requested' => 'Chờ duyệt',
            'approved' => 'Đã duyệt',
            'rejected' => 'Từ chối',
            'received' => 'Đã nhận hàng',
            'refunded' => 'Đã hoàn tiền',
            'cancelled' => 'Đã hủy',
        ];
    @endphp
    @foreach($order['returns'] ?? [] as $return)<div class="notice"><b>Yêu cầu trả hàng {{ $return['return_code'] }}</b> · {{ $returnStatusLabels[$return['status']] ?? $return['status'] }} · {{ $return['created_at'] }}<br>{{ $return['staff_note'] ?? 'Cửa hàng đang xử lý yêu cầu.' }}@if(!empty($return['refund_amount']))<br>Số tiền hoàn: {{ number_format((float) $return['refund_amount'], 0, ',', '.') }} ₫@endif</div>@endforeach
    @if($order['can_return'] ?? false)
        <section class="panel"><h3>Yêu cầu trả hàng</h3><p>Gửi yêu cầu trong {{ $order['return_window_days'] }} ngày kể từ ngày giao thành công. Cửa hàng sẽ nhận và kiểm tra hàng trước khi ghi nhận hoàn tiền.</p>
            @foreach($order['items'] as $index => $item)
                <form action="{{ route('orders.returns.store', $order['order_code']) }}" method="post" class="panel">@csrf
                    <input type="hidden" name="items[0][order_detail_id]" value="{{ $item['order_detail_id'] }}">
                    <b>{{ $item['part_name'] }} ({{ $item['sku'] }})</b>
                    <label class="block">Số lượng cần trả<input type="number" name="items[0][quantity]" min="1" max="{{ $item['quantity'] }}" value="1" required></label>
                    @foreach($item['serials'] ?? [] as $serial)<label class="block"><input type="checkbox" name="items[0][serial_ids][]" value="{{ $serial['id'] }}"> {{ $serial['serial_number'] }}</label>@endforeach
                    <label class="block">Lý do<textarea name="reason" rows="2" required></textarea></label>
                    <button class="btn secondary" type="submit">Gửi yêu cầu trả mặt hàng này</button>
                </form>
            @endforeach
        </section>
    @endif
</div>
@endsection
