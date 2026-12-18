@extends('layouts.store')
@section('title', 'Gửi yêu cầu hỗ trợ & Bảo hành')
@section('content')
<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a> <span>›</span>
    <span style="color:var(--tp-ink);font-weight:600;">Gửi Ticket Hỗ trợ &amp; Bảo hành</span>
</div>

<h1 style="font-size:24px;margin:0 0 16px;">Yêu cầu hỗ trợ kỹ thuật &amp; Bảo hành sản phẩm</h1>

<div class="checkout-layout">
    {{-- Form gửi yêu cầu hỗ trợ --}}
    <form class="panel" action="{{ route('support.store') }}" method="post" style="padding:24px;">
        @csrf
        <h2 style="font-size:18px;margin:0 0 14px;">Thông tin thiết bị &amp; Lỗi cần hỗ trợ</h2>
        <div class="formgrid">
            <div>
                <label for="customer_name">Họ và tên *</label>
                <input id="customer_name" name="customer_name" value="{{ old('customer_name', $customer['name'] ?? '') }}" required placeholder="Nguyễn Văn A">
            </div>
            <div>
                <label for="customer_phone">Số điện thoại *</label>
                <input id="customer_phone" name="customer_phone" value="{{ old('customer_phone', $customer['phone'] ?? '') }}" required placeholder="09xx xxx xxx">
            </div>
            <div>
                <label for="customer_email">Email liên hệ</label>
                <input id="customer_email" name="customer_email" type="email" value="{{ old('customer_email', $customer['email'] ?? '') }}" placeholder="email@example.com">
            </div>
            <div>
                <label for="order_code">Mã đơn hàng (nếu có)</label>
                <input id="order_code" name="order_code" value="{{ old('order_code') }}" placeholder="VD: WEB-20261218-...">
            </div>
            <div>
                <label for="device_name">Tên sản phẩm / Thiết bị *</label>
                <input id="device_name" name="device_name" value="{{ old('device_name') }}" required placeholder="VD: Laptop Dell Inspiron 7440">
            </div>
            <div>
                <label for="device_serial">Số Serial / IMEI (nếu có)</label>
                <input id="device_serial" name="device_serial" value="{{ old('device_serial') }}" placeholder="Hệ thống sẽ tự kiểm tra hạn BH">
            </div>
            <div class="wide">
                <label for="case_type">Hình thức hỗ trợ *</label>
                <select id="case_type" name="case_type" class="tp-native-select" onchange="document.getElementById('tpOnsiteFields').style.display=this.value.endsWith('onsite')?'grid':'none';">
                    <option value="warranty_center" @selected(old('case_type') === 'warranty_center')>Bảo hành tại trung tâm</option>
                    <option value="warranty_onsite" @selected(old('case_type') === 'warranty_onsite')>Bảo hành tại nhà (KTV đến tận nơi)</option>
                    <option value="repair_center" @selected(old('case_type') === 'repair_center')>Sửa chữa tại trung tâm</option>
                    <option value="repair_onsite" @selected(old('case_type') === 'repair_onsite')>Sửa chữa tại nhà (KTV đến tận nơi)</option>
                </select>
            </div>
            <div id="tpOnsiteFields" class="wide formgrid" style="display:{{ str_ends_with(old('case_type', ''), 'onsite') ? 'grid' : 'none' }};">
                <div>
                    <label for="onsite_address">Địa chỉ hỗ trợ tại nhà</label>
                    <input id="onsite_address" name="onsite_address" value="{{ old('onsite_address', $customer['address'] ?? '') }}" placeholder="Số nhà, đường, quận/huyện...">
                </div>
                <div>
                    <label for="customer_desired_datetime">Thời gian hẹn mong muốn</label>
                    <input id="customer_desired_datetime" name="customer_desired_datetime" type="datetime-local" value="{{ old('customer_desired_datetime') }}">
                </div>
            </div>
            <div class="wide">
                <label for="issue_description">Mô tả tình trạng / Lỗi gặp phải *</label>
                <textarea id="issue_description" name="issue_description" rows="4" required placeholder="Mô tả chi tiết lỗi (không lên nguồn, sọc màn hình, chai pin...)">{{ old('issue_description') }}</textarea>
            </div>
        </div>
        <button type="submit" class="btn block" style="margin-top:18px;height:44px;font-size:14.5px;">
            <x-tp-icon name="wrench" size="16" /> Gửi Ticket yêu cầu hỗ trợ
        </button>
    </form>

    {{-- Cột phải: Tra cứu & Danh sách Ticket đã gửi --}}
    <aside class="summary" style="position:sticky;top:86px;padding:22px;">
        <h3 style="font-size:16px;margin:0 0 10px;">Tra cứu phiếu hỗ trợ đã gửi</h3>
        <form action="{{ route('support.index') }}" method="get" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            <input name="phone" value="{{ $phone }}" placeholder="Số điện thoại..." style="padding:9px 12px;">
            <input name="ticket_code" value="{{ $ticketCode }}" placeholder="Hoặc mã phiếu TCK-..." style="padding:9px 12px;">
            <button type="submit" class="btn secondary block" style="padding:9px 14px;">Tra cứu trạng thái</button>
        </form>

        <h4 style="font-size:14px;margin:0 0 10px;">Danh sách yêu cầu ({{ count($tickets) }})</h4>
        <div style="display:flex;flex-direction:column;gap:10px;max-height:380px;overflow-y:auto;">
            @forelse($tickets as $t)
                <div style="padding:12px;border:1px solid var(--tp-border);border-radius:12px;background:var(--tp-zinc-50);">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <b style="font-family:monospace;color:var(--tp-primary);font-size:13px;">{{ $t['ticket_code'] }}</b>
                        <span class="pill" style="font-size:11px;">{{ $t['status'] }}</span>
                    </div>
                    <div style="font-size:13px;font-weight:600;color:var(--tp-ink);margin-top:4px;">{{ $t['device_name'] }}</div>
                    <div style="font-size:12px;color:var(--tp-muted);margin-top:2px;">{{ $t['created_at'] }} · {{ $t['service_mode'] === 'onsite' ? 'Tại nhà' : 'Tại trung tâm' }}</div>
                    <p style="font-size:12.5px;color:var(--tp-body);margin:6px 0 0;">{{ $t['issue_description'] }}</p>
                </div>
            @empty
                <p class="muted" style="font-size:13px;">Nhập SĐT hoặc mã phiếu để xem tiến độ xử lý từ kỹ thuật viên.</p>
            @endforelse
        </div>
    </aside>
</div>
@endsection
