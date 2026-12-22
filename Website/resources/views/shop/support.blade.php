@extends('layouts.store')
@section('title', 'Gửi yêu cầu hỗ trợ khách hàng')
@section('content')
@php
    $supportCategories = [
        'order_support' => 'Hỗ trợ đơn hàng',
        'warranty_check' => 'Kiểm tra & Chính sách bảo hành',
        'usage_guide' => 'Hướng dẫn sử dụng & Cài đặt',
        'tech_consultation' => 'Tư vấn kỹ thuật & Báo giá',
        'repair_warranty' => 'Yêu cầu Sửa chữa / Bảo hành',
        'complaint_feedback' => 'Khiếu nại & Góp ý',
        'other' => 'Khác',
    ];
@endphp
<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a> <span>›</span>
    <span style="color:var(--tp-ink);font-weight:600;">Gửi Yêu cầu Hỗ trợ</span>
</div>

<h1 style="font-size:24px;margin:0 0 16px;">Trung tâm Tiếp nhận Yêu cầu Hỗ trợ Khách hàng</h1>

<div class="checkout-layout">
    {{-- Form gửi yêu cầu hỗ trợ --}}
    <form class="panel" action="{{ route('support.store') }}" method="post" style="padding:24px;">
        @csrf
        <h2 style="font-size:18px;margin:0 0 14px;">Thông tin yêu cầu của bạn</h2>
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

            <div class="wide">
                <label for="category">Phân loại yêu cầu *</label>
                <select id="category" name="category" class="tp-native-select" onchange="document.getElementById('tpRepairOptionWrap').style.display=this.value==='repair_warranty'?'block':'none';">
                    @foreach($supportCategories as $val => $label)
                        <option value="{{ $val }}" @selected(old('category', 'order_support') === $val)>{{ $label }}</option>
                    @endforeach
                </select>
            </div>

            <div class="wide">
                <label for="subject">Tiêu đề ngắn gọn (tùy chọn)</label>
                <input id="subject" name="subject" value="{{ old('subject') }}" placeholder="VD: Kiểm tra tiến độ giao đơn / Hướng dẫn cài driver / Báo lỗi thiết bị...">
            </div>

            <div>
                <label for="device_name">Tên sản phẩm / Thiết bị (nếu có)</label>
                <input id="device_name" name="device_name" value="{{ old('device_name') }}" placeholder="VD: Laptop Dell Inspiron 7440">
            </div>
            <div>
                <label for="device_serial">Số Serial / IMEI (nếu có)</label>
                <input id="device_serial" name="device_serial" value="{{ old('device_serial') }}" placeholder="Nhập nếu cần kiểm tra bảo hành">
            </div>

            <div id="tpRepairOptionWrap" class="wide" style="display:{{ old('category') === 'repair_warranty' ? 'block' : 'none' }};">
                <label for="case_type">Hình thức hỗ trợ kỹ thuật</label>
                <select id="case_type" name="case_type" class="tp-native-select" onchange="document.getElementById('tpOnsiteFields').style.display=this.value.endsWith('onsite')?'grid':'none';">
                    <option value="warranty_center" @selected(old('case_type') === 'warranty_center')>Bảo hành tại trung tâm</option>
                    <option value="warranty_onsite" @selected(old('case_type') === 'warranty_onsite')>Bảo hành tại nhà (KTV đến tận nơi)</option>
                    <option value="repair_center" @selected(old('case_type') === 'repair_center')>Sửa chữa tại trung tâm</option>
                    <option value="repair_onsite" @selected(old('case_type') === 'repair_onsite')>Sửa chữa tại nhà (KTV đến tận nơi)</option>
                </select>
                <div id="tpOnsiteFields" class="formgrid" style="margin-top:12px;display:{{ str_ends_with(old('case_type', ''), 'onsite') ? 'grid' : 'none' }};">
                    <div>
                        <label for="onsite_address">Địa chỉ hỗ trợ tại nhà</label>
                        <input id="onsite_address" name="onsite_address" value="{{ old('onsite_address', $customer['address'] ?? '') }}" placeholder="Số nhà, đường, quận/huyện...">
                    </div>
                    <div>
                        <label for="customer_desired_datetime">Thời gian hẹn mong muốn</label>
                        <input id="customer_desired_datetime" name="customer_desired_datetime" type="datetime-local" value="{{ old('customer_desired_datetime') }}">
                    </div>
                </div>
            </div>

            <div class="wide">
                <label for="issue_description">Nội dung chi tiết yêu cầu *</label>
                <textarea id="issue_description" name="issue_description" rows="4" required placeholder="Mô tả chi tiết vấn đề hoặc câu hỏi của bạn...">{{ old('issue_description') }}</textarea>
            </div>
        </div>
        <button type="submit" class="btn block" style="margin-top:18px;height:44px;font-size:14.5px;">
            <x-tp-icon name="mail" size="16" /> Gửi yêu cầu hỗ trợ
        </button>
    </form>

    {{-- Cột phải: Tra cứu & Danh sách Yêu cầu đã gửi --}}
    <aside class="summary" style="position:sticky;top:86px;padding:22px;">
        <h3 style="font-size:16px;margin:0 0 10px;">Tra cứu yêu cầu hỗ trợ đã gửi</h3>
        <form action="{{ route('support.index') }}" method="get" style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px;">
            <input name="phone" value="{{ $phone }}" placeholder="Số điện thoại..." style="padding:9px 12px;">
            <input name="ticket_code" value="{{ $ticketCode }}" placeholder="Hoặc mã yêu cầu SUP-..." style="padding:9px 12px;">
            <button type="submit" class="btn secondary block" style="padding:9px 14px;">Tra cứu trạng thái</button>
        </form>

        <h4 style="font-size:14px;margin:0 0 10px;">Danh sách yêu cầu ({{ count($tickets) }})</h4>
        <div style="display:flex;flex-direction:column;gap:10px;max-height:420px;overflow-y:auto;">
            @forelse($tickets as $t)
                <div style="padding:12px;border:1px solid var(--tp-border);border-radius:12px;background:var(--tp-zinc-50);">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <b style="font-family:monospace;color:var(--tp-primary);font-size:13px;">{{ $t['request_code'] ?? $t['ticket_code'] ?? '' }}</b>
                        <span class="pill" style="font-size:11px;">{{ $t['status_label'] ?? $t['status'] }}</span>
                    </div>
                    <div style="font-size:12px;font-weight:700;color:var(--tp-ink);margin-top:4px;">{{ $t['category_label'] ?? 'Hỗ trợ' }}</div>
                    @if(!empty($t['device_name']))
                        <div style="font-size:12.5px;color:var(--tp-ink);margin-top:2px;">{{ $t['device_name'] }}</div>
                    @endif
                    <div style="font-size:12px;color:var(--tp-muted);margin-top:2px;">{{ $t['created_at'] ?? '' }}</div>
                    <p style="font-size:12.5px;color:var(--tp-body);margin:6px 0 0;">{{ $t['description'] ?? $t['issue_description'] ?? '' }}</p>
                    @if(!empty($t['staff_reply']))
                        <div style="margin-top:6px;padding:8px 10px;border-radius:8px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:12px;">
                            <b>Phản hồi từ CSKH:</b> {{ $t['staff_reply'] }}
                        </div>
                    @endif
                    @if(!empty($t['converted_ticket_code']))
                        <div style="margin-top:6px;font-size:12px;color:#1d4ed8;font-weight:600;">
                            Đã chuyển sang phiếu kỹ thuật: {{ $t['converted_ticket_code'] }}
                        </div>
                    @endif
                </div>
            @empty
                <p class="muted" style="font-size:13px;">Nhập SĐT hoặc mã yêu cầu để xem phản hồi từ nhân viên hỗ trợ.</p>
            @endforelse
        </div>
    </aside>
</div>
@endsection
