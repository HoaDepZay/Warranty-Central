@extends('layouts.store')
@section('title', 'Tài khoản & Quản lý đơn hàng / Hỗ trợ / Bảo hành')
@section('content')
@php
    $activeTab = in_array($activeTab ?? 'orders', ['orders', 'support', 'cases', 'new-ticket'], true) ? $activeTab : 'orders';
    $supportRequests = $supportRequests ?? [];
    $tickets = $tickets ?? [];
    $customer = $customer ?? session('store_customer', []);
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
    <span style="color:var(--tp-ink);font-weight:600;">Tài khoản của tôi</span>
</div>

<div class="tp-card-section" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
    <div style="display:flex;align-items:center;gap:14px;">
        <div class="avatar">{{ mb_substr($customer['name'] ?? 'K', 0, 1) }}</div>
        <div>
            <h1 style="font-size:20px;margin:0 0 2px;">{{ $customer['name'] ?? 'Khách hàng' }}</h1>
            <p class="muted" style="margin:0;font-size:13px;">{{ $customer['email'] ?? '' }} · {{ $customer['phone'] ?? '' }}</p>
        </div>
    </div>
    <form action="{{ route('account.logout') }}" method="post" style="margin:0;">
        @csrf
        <button class="btn secondary" type="submit" style="padding:8px 18px;font-size:13px;">Đăng xuất</button>
    </form>
</div>

{{-- Thanh điều hướng chính trên /account --}}
<div class="tp-cat-tabs" id="tpAccountMainTabs" style="margin:0 0 18px;">
    <button type="button" class="tp-cat-tab tp-chip-btn {{ $activeTab === 'orders' ? 'active' : '' }}" data-tab="orders" onclick="tpSwitchAccountTab('orders')">
        <x-tp-icon name="shopping-bag" size="15" /> Đơn hàng ({{ count($orders) }})
    </button>
    <button type="button" class="tp-cat-tab tp-chip-btn {{ $activeTab === 'support' ? 'active' : '' }}" data-tab="support" onclick="tpSwitchAccountTab('support')">
        <x-tp-icon name="mail" size="15" /> Yêu cầu hỗ trợ ({{ count($supportRequests) }})
    </button>
    <button type="button" class="tp-cat-tab tp-chip-btn {{ $activeTab === 'cases' ? 'active' : '' }}" data-tab="cases" onclick="tpSwitchAccountTab('cases')">
        <x-tp-icon name="wrench" size="15" /> Phiếu Sửa chữa / BH ({{ count($tickets) }})
    </button>
    <button type="button" class="tp-cat-tab tp-chip-btn {{ $activeTab === 'new-ticket' ? 'active' : '' }}" data-tab="new-ticket" onclick="tpSwitchAccountTab('new-ticket')">
        <x-tp-icon name="plus" size="15" /> Gửi Yêu cầu hỗ trợ
    </button>
</div>

{{-- TAB 1: ĐƠN HÀNG CỦA TÔI --}}
<div id="tpAccountTabOrders" class="tp-card-section" style="display:{{ $activeTab === 'orders' ? 'block' : 'none' }};">
    <div class="tp-section-header" style="flex-wrap:wrap;">
        <div>
            <h2 style="margin:0;">Đơn hàng của tôi</h2>
            <p class="muted" style="margin:2px 0 0;font-size:13px;">Theo dõi trạng thái, hủy đơn trước khi giao hoặc chuyển sang thanh toán QR ngay.</p>
        </div>
        <a class="tp-see-all" href="{{ route('products.index') }}">Tiếp tục mua sắm ›</a>
    </div>

    <div class="tp-cat-tabs" id="tpOrderTabs" style="margin-bottom:16px;">
        <button type="button" class="tp-cat-tab tp-chip-btn active" onclick="tpFilterOrders('all', this)">Tất cả</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterOrders('pending', this)">Chờ xác nhận</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterOrders('processing', this)">Đang chuẩn bị</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterOrders('shipped', this)">Đang giao</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterOrders('completed', this)">Hoàn tất</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterOrders('cancelled', this)">Đã hủy</button>
    </div>

    @forelse($orders as $order)
        @php
            $st = $order['status'] ?? 'pending';
            $pm = $order['payment_method'] ?? 'cod';
            $ps = $order['payment_status'] ?? 'pending';
        @endphp
        <article class="order-card tp-order-row" data-status="{{ $st }}" style="padding:18px;border-radius:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--tp-zinc-100);">
                <div>
                    <b style="font-family:'Lexend',sans-serif;font-size:15px;color:var(--tp-ink);">#{{ $order['order_code'] ?? '' }}</b>
                    <span class="muted" style="font-size:12.5px;margin-left:8px;">{{ $order['created_at'] ?? '' }} · {{ count($order['items'] ?? $order['order_details'] ?? []) }} sản phẩm</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <span class="pill" style="background:{{ $st === 'cancelled' ? '#ffe4e6' : ($st === 'completed' ? '#dcfce7' : '#dbeafe') }}!important;color:{{ $st === 'cancelled' ? '#be123c' : ($st === 'completed' ? '#166534' : '#1d4ed8') }}!important;">
                        {{ $order['status_label'] ?? $st }}
                    </span>
                    <span class="pill" style="background:{{ $ps === 'paid' ? '#dcfce7' : '#f4f4f5' }}!important;color:{{ $ps === 'paid' ? '#166534' : '#52525b' }}!important;">
                        {{ $order['payment_status_label'] ?? $ps }}
                    </span>
                </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-top:12px;">
                <div>
                    <div style="font-size:12.5px;color:var(--tp-muted);">Tổng thanh toán ({{ $pm === 'cod' ? 'COD' : 'VietQR' }})</div>
                    <b style="font-family:'Lexend',sans-serif;font-size:17px;color:var(--tp-ink);">{{ number_format((float) ($order['total_amount'] ?? 0), 0, ',', '.') }} ₫</b>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                    @if($pm === 'cod' && $ps !== 'paid' && $st !== 'cancelled' && !empty($bankTransferEnabled))
                        <form action="{{ route('orders.switch-to-qr', $order['order_code']) }}" method="post" style="margin:0;">
                            @csrf
                            <button type="submit" class="btn" style="padding:7px 14px;font-size:12.5px;">Chuyển QR thanh toán</button>
                        </form>
                    @endif

                    @if(in_array($st, ['pending', 'processing'], true))
                        <form action="{{ route('orders.cancel', $order['order_code']) }}" method="post" onsubmit="return confirm('Bạn muốn hủy đơn hàng này?')" style="margin:0;">
                            @csrf
                            <button type="submit" class="remove-button" style="padding:7px 14px;font-size:12.5px;">Hủy đơn</button>
                        </form>
                    @endif

                    <a class="btn secondary" href="{{ route('orders.show', $order['order_code']) }}" style="padding:7px 14px;font-size:12.5px;">Chi tiết ›</a>
                </div>
            </div>
        </article>
    @empty
        <div class="empty-state">
            <p class="muted">Bạn chưa có đơn hàng nào.</p>
            <a class="btn" href="{{ route('products.index') }}">Bắt đầu mua sắm</a>
        </div>
    @endforelse
</div>

{{-- TAB 2: YÊU CẦU HỖ TRỢ KHÁCH HÀNG (SUP-...) --}}
<div id="tpAccountTabSupport" class="tp-card-section" style="display:{{ $activeTab === 'support' ? 'block' : 'none' }};">
    <div class="tp-section-header" style="flex-wrap:wrap;">
        <div>
            <h2 style="margin:0;">Yêu cầu hỗ trợ đã gửi</h2>
            <p class="muted" style="margin:2px 0 0;font-size:13px;">Theo dõi câu trả lời từ nhân viên CSKH đối với các thắc mắc về đơn hàng, bảo hành, hướng dẫn sử dụng...</p>
        </div>
        <button type="button" class="btn" style="padding:8px 16px;font-size:13px;" onclick="tpSwitchAccountTab('new-ticket')">
            + Gửi yêu cầu mới
        </button>
    </div>

    @forelse($supportRequests as $sr)
        @php
            $srStatus = $sr['status'] ?? 'pending';
            $srBg = $srStatus === 'cancelled' ? '#ffe4e6' : (in_array($srStatus, ['resolved', 'closed'], true) ? '#dcfce7' : ($srStatus === 'pending' ? '#fef3c7' : '#dbeafe'));
            $srColor = $srStatus === 'cancelled' ? '#be123c' : (in_array($srStatus, ['resolved', 'closed'], true) ? '#166534' : ($srStatus === 'pending' ? '#92400e' : '#1d4ed8'));
            $srCode = $sr['request_code'] ?? $sr['ticket_code'] ?? '';
        @endphp
        <article class="order-card" style="padding:18px;border-radius:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--tp-zinc-100);">
                <div>
                    <b style="font-family:'Lexend',sans-serif;font-size:15px;color:var(--tp-primary);">#{{ $srCode }}</b>
                    <span class="muted" style="font-size:12.5px;margin-left:8px;">{{ $sr['created_at'] ?? '' }}</span>
                    @if(!empty($sr['order_code']))
                        <span class="muted" style="font-size:12.5px;margin-left:6px;">· Đơn: <a href="{{ route('orders.show', $sr['order_code']) }}" style="color:var(--tp-primary);text-decoration:none;font-weight:600;">{{ $sr['order_code'] }}</a></span>
                    @endif
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <span class="pill" style="background:#f4f4f5!important;color:#3f3f46!important;">{{ $sr['category_label'] ?? 'Hỗ trợ' }}</span>
                    <span class="pill" style="background:{{ $srBg }}!important;color:{{ $srColor }}!important;">{{ $sr['status_label'] ?? $srStatus }}</span>
                </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-top:12px;">
                <div style="flex:1;min-width:240px;">
                    @if(!empty($sr['subject']) || !empty($sr['device_name']))
                        <div style="font-size:15px;font-weight:700;color:var(--tp-ink);">{{ $sr['subject'] ?: $sr['device_name'] }}</div>
                    @endif
                    <p style="font-size:13px;color:var(--tp-body);margin:6px 0 0;line-height:1.5;">{{ $sr['description'] ?? $sr['issue_description'] ?? '' }}</p>

                    @if(!empty($sr['staff_reply']))
                        <div style="font-size:13px;color:#065f46;background:#ecfdf5;border:1px solid #a7f3d0;padding:10px 12px;border-radius:10px;margin-top:10px;">
                            <b>Phản hồi từ nhân viên:</b> {{ $sr['staff_reply'] }}
                        </div>
                    @endif

                    @if(!empty($sr['converted_ticket_code']))
                        <div style="font-size:12.5px;color:#1d4ed8;font-weight:600;margin-top:8px;">
                            Đã chuyển sang Phiếu Sửa chữa / Bảo hành: <a href="javascript:void(0)" onclick="tpSwitchAccountTab('cases')" style="color:#1d4ed8;text-decoration:underline;">{{ $sr['converted_ticket_code'] }}</a>
                        </div>
                    @endif
                </div>

                @if($srStatus === 'pending')
                    <form action="{{ route('account.tickets.cancel', $srCode) }}" method="post" onsubmit="return confirm('Bạn muốn hủy yêu cầu hỗ trợ này?')" style="margin:0;">
                        @csrf
                        <button type="submit" class="remove-button" style="padding:7px 14px;font-size:12.5px;">Hủy yêu cầu</button>
                    </form>
                @endif
            </div>
        </article>
    @empty
        <div class="empty-state">
            <p class="muted">Bạn chưa gửi yêu cầu hỗ trợ nào.</p>
            <button type="button" class="btn" onclick="tpSwitchAccountTab('new-ticket')">Gửi yêu cầu hỗ trợ ngay</button>
        </div>
    @endforelse
</div>

{{-- TAB 3: PHIẾU SỬA CHỮA & BẢO HÀNH (TCK-...) --}}
<div id="tpAccountTabCases" class="tp-card-section" style="display:{{ $activeTab === 'cases' ? 'block' : 'none' }};">
    <div class="tp-section-header" style="flex-wrap:wrap;">
        <div>
            <h2 style="margin:0;">Phiếu Sửa chữa &amp; Bảo hành của tôi</h2>
            <p class="muted" style="margin:2px 0 0;font-size:13px;">Theo dõi tiến độ kiểm tra, sửa chữa và bảo hành thiết bị do kỹ thuật viên tiếp nhận xử lý.</p>
        </div>
    </div>

    <div class="tp-cat-tabs" id="tpCaseTabs" style="margin-bottom:16px;">
        <button type="button" class="tp-cat-tab tp-chip-btn active" onclick="tpFilterCases('all', this)">Tất cả</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterCases('pending', this)">Chờ tiếp nhận</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterCases('in_progress', this)">Đang xử lý</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterCases('completed', this)">Hoàn thành</button>
        <button type="button" class="tp-cat-tab tp-chip-btn" onclick="tpFilterCases('cancelled', this)">Đã hủy</button>
    </div>

    @forelse($tickets as $ticket)
        @php
            $tStatus = $ticket['status'] ?? 'pending';
            $tGroup = match (true) {
                $tStatus === 'pending' => 'pending',
                in_array($tStatus, ['diagnosing', 'waiting_for_parts', 'repairing', 'testing'], true) => 'in_progress',
                in_array($tStatus, ['completed', 'returned'], true) => 'completed',
                $tStatus === 'cancelled' => 'cancelled',
                default => 'in_progress',
            };
            $tBg = $tStatus === 'cancelled' ? '#ffe4e6' : (in_array($tStatus, ['completed', 'returned'], true) ? '#dcfce7' : ($tStatus === 'pending' ? '#fef3c7' : '#dbeafe'));
            $tColor = $tStatus === 'cancelled' ? '#be123c' : (in_array($tStatus, ['completed', 'returned'], true) ? '#166534' : ($tStatus === 'pending' ? '#92400e' : '#1d4ed8'));
            $cost = (float) ($ticket['actual_cost'] ?? 0) > 0 ? (float) $ticket['actual_cost'] : (float) ($ticket['estimated_cost'] ?? 0);
            $actualCost = (float) ($ticket['actual_cost'] ?? 0);
            $tPayStatus = $ticket['payment_status'] ?? 'unpaid';
            $tCode = $ticket['ticket_code'] ?? '';
        @endphp
        <article class="order-card tp-case-row" data-group="{{ $tGroup }}" style="padding:18px;border-radius:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--tp-zinc-100);">
                <div>
                    <b style="font-family:'Lexend',sans-serif;font-size:15px;color:var(--tp-primary);">#{{ $tCode }}</b>
                    <span class="muted" style="font-size:12.5px;margin-left:8px;">{{ $ticket['created_at'] ?? '' }}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <span class="pill" style="background:#f4f4f5!important;color:#3f3f46!important;">
                        {{ $ticket['type_label'] ?? 'Kỹ thuật' }} · {{ ($ticket['service_mode'] ?? 'center') === 'onsite' ? 'Tại nhà' : 'Tại trung tâm' }}
                    </span>
                    <span class="pill" style="background:{{ $tBg }}!important;color:{{ $tColor }}!important;">
                        {{ $ticket['status_label'] ?? $tStatus }}
                    </span>
                    @if($actualCost > 0)
                        <span class="pill" style="background:{{ $tPayStatus === 'paid' ? '#dcfce7' : '#fef3c7' }}!important;color:{{ $tPayStatus === 'paid' ? '#166534' : '#92400e' }}!important;">
                            {{ $tPayStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán' }}
                        </span>
                    @endif
                </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-top:12px;">
                <div style="flex:1;min-width:240px;">
                    <div style="font-size:15px;font-weight:700;color:var(--tp-ink);">{{ $ticket['device_name'] ?? '' }}</div>
                    @if(!empty($ticket['device_serial']))
                        <div style="font-size:12.5px;color:var(--tp-muted);margin-top:2px;">Serial/IMEI: <span style="font-family:monospace;color:var(--tp-ink);">{{ $ticket['device_serial'] }}</span></div>
                    @endif
                    <p style="font-size:13px;color:var(--tp-body);margin:6px 0 0;line-height:1.5;">{{ $ticket['issue_description'] ?? '' }}</p>

                    @if(!empty($ticket['completion_media_url']))
                        <div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#f8fafc;border:1px solid var(--tp-border);">
                            <div style="font-size:12px;font-weight:700;color:var(--tp-ink);margin-bottom:4px;">Trạng thái hoàn thành thiết bị:</div>
                            <a href="{{ $ticket['completion_media_url'] }}" target="_blank" rel="noreferrer" style="font-size:12.5px;color:var(--tp-primary);font-weight:600;word-break:break-all;">
                                {{ $ticket['completion_media_url'] }}
                            </a>
                        </div>
                    @endif
                </div>

                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;">
                    @if($cost > 0)
                        <div style="text-align:right;">
                            <div style="font-size:12px;color:var(--tp-muted);">{{ $actualCost > 0 ? 'Chi phí thực tế' : 'Chi phí dự kiến' }}</div>
                            <b style="font-family:'Lexend',sans-serif;font-size:16px;color:var(--tp-ink);">{{ number_format($cost, 0, ',', '.') }} ₫</b>
                        </div>
                    @endif

                    @if($tStatus === 'completed' && $actualCost > 0 && $tPayStatus !== 'paid' && !empty($ticket['qr_url']) && !empty($bankTransferEnabled))
                        <button type="button" class="btn" style="padding:8px 16px;font-size:13px;" onclick="tpToggleTicketQr('{{ $tCode }}')">
                            Thanh toán QR ngay
                        </button>
                    @endif
                </div>
            </div>

            {{-- Box QR Thanh toán online cho phiếu sửa chữa --}}
            @if($tStatus === 'completed' && $actualCost > 0 && $tPayStatus !== 'paid' && !empty($ticket['qr_url']) && !empty($bankTransferEnabled))
                <div id="tpTicketQr_{{ $tCode }}" data-ticket-qr="{{ $tCode }}" style="display:none;margin-top:14px;padding:16px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe;">
                    <div style="display:grid;grid-template-columns:180px 1fr;gap:16px;align-items:center;">
                        <img src="{{ $ticket['qr_url'] }}" alt="QR {{ $tCode }}" style="width:180px;height:180px;object-fit:contain;background:#fff;border-radius:10px;padding:6px;border:1px solid #dbeafe;">
                        <div style="font-size:13px;line-height:1.7;">
                            <div style="font-weight:700;color:#1e3a8a;font-size:14.5px;margin-bottom:4px;">Quét mã QR để thanh toán chi phí sửa chữa</div>
                            <div>Ngân hàng: <b>{{ $ticket['bank_info']['bank_name'] ?? '' }}</b></div>
                            <div>Số tài khoản: <b style="font-family:monospace;">{{ $ticket['bank_info']['account_number'] ?? '' }}</b></div>
                            <div>Số tiền: <b style="color:var(--tp-primary);">{{ number_format($actualCost, 0, ',', '.') }} ₫</b></div>
                            <div>Nội dung CK: <b style="font-family:monospace;color:#be123c;">{{ $tCode }}</b></div>
                            <div style="margin-top:8px;color:#1d4ed8;font-weight:600;font-size:12.5px;">
                                Đang chờ chuyển khoản — tự động xác nhận &amp; mở chọn lịch trả máy ngay khi nhận tiền...
                            </div>
                        </div>
                    </div>
                </div>
            @endif

            {{-- Chọn hình thức & lịch trả máy sau khi đã thanh toán (hoặc miễn phí BH) --}}
            @if($tStatus === 'completed' && ($tPayStatus === 'paid' || $actualCost <= 0))
                <div style="margin-top:14px;padding:14px 16px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;">
                    @if(!empty($ticket['return_method']))
                        <div style="font-size:13px;color:#065f46;line-height:1.6;">
                            <b>Đã đặt lịch nhận lại máy:</b>
                            {{ $ticket['return_method'] === 'shipping' ? 'Đặt ship giao tận nơi' : 'Nhận tại trung tâm bảo hành' }}
                            @if(!empty($ticket['return_scheduled_at']))
                                · Thời gian: <b>{{ $ticket['return_scheduled_at'] }}</b>
                            @endif
                            @if(!empty($ticket['return_address']))
                                <br>Địa chỉ giao: {{ $ticket['return_address'] }}
                            @endif
                        </div>
                    @else
                        <form action="{{ route('account.cases.return-schedule', $tCode) }}" method="post">
                            @csrf
                            <div style="font-size:13.5px;font-weight:700;color:#065f46;margin-bottom:10px;">
                                Chọn hình thức &amp; thời gian nhận lại máy
                            </div>
                            <div class="formgrid">
                                <div>
                                    <label for="ret_method_{{ $tCode }}">Hình thức nhận máy *</label>
                                    <select id="ret_method_{{ $tCode }}" name="return_method" class="tp-native-select" onchange="document.getElementById('ret_addr_wrap_{{ $tCode }}').style.display=this.value==='shipping'?'block':'none';">
                                        <option value="center_pickup">Nhận tại trung tâm bảo hành</option>
                                        <option value="shipping">Đặt ship giao tận nơi</option>
                                    </select>
                                </div>
                                <div>
                                    <label for="ret_time_{{ $tCode }}">Thời gian hẹn nhận máy *</label>
                                    <input id="ret_time_{{ $tCode }}" name="return_scheduled_at" type="datetime-local" required>
                                </div>
                                <div id="ret_addr_wrap_{{ $tCode }}" class="wide" style="display:none;">
                                    <label for="ret_addr_{{ $tCode }}">Địa chỉ giao ship *</label>
                                    <input id="ret_addr_{{ $tCode }}" name="return_address" value="{{ $customer['address'] ?? '' }}" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành...">
                                </div>
                            </div>
                            <button type="submit" class="btn" style="margin-top:12px;padding:8px 18px;font-size:13px;">
                                Xác nhận lịch nhận máy
                            </button>
                        </form>
                    @endif
                </div>
            @endif
        </article>
    @empty
        <div class="empty-state">
            <p class="muted">Bạn chưa có phiếu sửa chữa / bảo hành nào.</p>
        </div>
    @endforelse
</div>

{{-- TAB 4: GỬI YÊU CẦU HỖ TRỢ --}}
<div id="tpAccountTabNewTicket" class="tp-card-section" style="display:{{ $activeTab === 'new-ticket' ? 'block' : 'none' }};">
    <div class="tp-section-header" style="flex-wrap:wrap;">
        <div>
            <h2 style="margin:0;">Gửi Yêu cầu Hỗ trợ Khách hàng</h2>
            <p class="muted" style="margin:2px 0 0;font-size:13px;">Chọn đúng phân loại yêu cầu để nhân viên hỗ trợ nhanh nhất.</p>
        </div>
    </div>

    <form action="{{ route('support.store') }}" method="post">
        @csrf
        <input type="hidden" name="redirect_to" value="account">
        <div class="formgrid">
            <div>
                <label for="acc_customer_name">Họ và tên *</label>
                <input id="acc_customer_name" name="customer_name" value="{{ old('customer_name', $customer['name'] ?? '') }}" required>
            </div>
            <div>
                <label for="acc_customer_phone">Số điện thoại *</label>
                <input id="acc_customer_phone" name="customer_phone" value="{{ old('customer_phone', $customer['phone'] ?? '') }}" required>
            </div>
            <div>
                <label for="acc_customer_email">Email liên hệ</label>
                <input id="acc_customer_email" name="customer_email" type="email" value="{{ old('customer_email', $customer['email'] ?? '') }}">
            </div>
            <div>
                <label for="acc_order_code">Mã đơn hàng liên quan (nếu có)</label>
                <input id="acc_order_code" name="order_code" list="tpAccountOrderCodes" value="{{ old('order_code') }}" placeholder="Chọn hoặc nhập mã đơn WEB-...">
                <datalist id="tpAccountOrderCodes">
                    @foreach($orders as $o)
                        @if(!empty($o['order_code']))
                            <option value="{{ $o['order_code'] }}"></option>
                        @endif
                    @endforeach
                </datalist>
            </div>
            <div class="wide">
                <label for="acc_category">Phân loại yêu cầu *</label>
                <select id="acc_category" name="category" class="tp-native-select" onchange="document.getElementById('tpAccountRepairWrap').style.display=this.value==='repair_warranty'?'block':'none';">
                    @foreach($supportCategories as $val => $label)
                        <option value="{{ $val }}" @selected(old('category', 'order_support') === $val)>{{ $label }}</option>
                    @endforeach
                </select>
            </div>
            <div class="wide">
                <label for="acc_subject">Tiêu đề ngắn gọn (tùy chọn)</label>
                <input id="acc_subject" name="subject" value="{{ old('subject') }}" placeholder="VD: Hỏi tiến độ giao hàng / Kiểm tra bảo hành / Hướng dẫn cài đặt...">
            </div>
            <div>
                <label for="acc_device_name">Tên sản phẩm / Thiết bị (nếu có)</label>
                <input id="acc_device_name" name="device_name" value="{{ old('device_name') }}" placeholder="VD: Laptop Dell Inspiron 7440">
            </div>
            <div>
                <label for="acc_device_serial">Số Serial / IMEI (nếu có)</label>
                <input id="acc_device_serial" name="device_serial" value="{{ old('device_serial') }}" placeholder="Nhập nếu cần kiểm tra bảo hành">
            </div>
            <div id="tpAccountRepairWrap" class="wide" style="display:{{ old('category') === 'repair_warranty' ? 'block' : 'none' }};">
                <label for="acc_case_type">Hình thức hỗ trợ kỹ thuật</label>
                <select id="acc_case_type" name="case_type" class="tp-native-select" onchange="document.getElementById('tpAccountOnsiteFields').style.display=this.value.endsWith('onsite')?'grid':'none';">
                    <option value="warranty_center" @selected(old('case_type') === 'warranty_center')>Bảo hành tại trung tâm</option>
                    <option value="warranty_onsite" @selected(old('case_type') === 'warranty_onsite')>Bảo hành tại nhà (KTV đến tận nơi)</option>
                    <option value="repair_center" @selected(old('case_type') === 'repair_center')>Sửa chữa tại trung tâm</option>
                    <option value="repair_onsite" @selected(old('case_type') === 'repair_onsite')>Sửa chữa tại nhà (KTV đến tận nơi)</option>
                </select>
                <div id="tpAccountOnsiteFields" class="formgrid" style="margin-top:12px;display:{{ str_ends_with(old('case_type', ''), 'onsite') ? 'grid' : 'none' }};">
                    <div>
                        <label for="acc_onsite_address">Địa chỉ hỗ trợ tại nhà</label>
                        <input id="acc_onsite_address" name="onsite_address" value="{{ old('onsite_address', $customer['address'] ?? '') }}" placeholder="Số nhà, đường, quận/huyện...">
                    </div>
                    <div>
                        <label for="acc_desired_datetime">Thời gian hẹn mong muốn</label>
                        <input id="acc_desired_datetime" name="customer_desired_datetime" type="datetime-local" value="{{ old('customer_desired_datetime') }}">
                    </div>
                </div>
            </div>
            <div class="wide">
                <label for="acc_issue_description">Nội dung chi tiết yêu cầu *</label>
                <textarea id="acc_issue_description" name="issue_description" rows="4" required placeholder="Mô tả chi tiết vấn đề hoặc câu hỏi của bạn...">{{ old('issue_description') }}</textarea>
            </div>
        </div>
        <button type="submit" class="btn" style="margin-top:18px;height:44px;padding:0 24px;font-size:14.5px;">
            <x-tp-icon name="mail" size="16" /> Gửi yêu cầu hỗ trợ
        </button>
    </form>
</div>

@push('scripts')
<script src="https://js.pusher.com/8.4.0/pusher.min.js"></script>
<script>
function tpToggleTicketQr(code) {
    const box = document.getElementById('tpTicketQr_' + code);
    if (!box) return;
    const isOpen = box.style.display === 'block';
    box.style.display = isOpen ? 'none' : 'block';
    if (!isOpen && typeof Pusher !== 'undefined' && !box.dataset.wsBound) {
        box.dataset.wsBound = '1';
        try {
            const reverbCfg = @json(config('storefront.reverb'));
            const useTls = (reverbCfg.scheme || 'http') === 'https';
            const wsHost = window.location.hostname || reverbCfg.host || '127.0.0.1';
            const pusher = new Pusher(reverbCfg.key || 'secret', {
                wsHost: wsHost,
                wsPort: reverbCfg.port || 8080,
                wssPort: reverbCfg.port || 8080,
                forceTLS: useTls,
                enabledTransports: ['ws', 'wss'],
                disableStats: true,
                cluster: 'mt1'
            });
            const ch = pusher.subscribe('ticket.' + code);
            ch.bind('payment.updated', function(d) {
                if (d && d.payment_status === 'paid') {
                    window.location.href = @json(route('account.index', ['tab' => 'cases']));
                }
            });
        } catch {}
    }
}

function tpSwitchAccountTab(tab) {
    document.getElementById('tpAccountTabOrders').style.display = tab === 'orders' ? 'block' : 'none';
    document.getElementById('tpAccountTabSupport').style.display = tab === 'support' ? 'block' : 'none';
    document.getElementById('tpAccountTabCases').style.display = tab === 'cases' ? 'block' : 'none';
    document.getElementById('tpAccountTabNewTicket').style.display = tab === 'new-ticket' ? 'block' : 'none';

    document.querySelectorAll('#tpAccountMainTabs .tp-cat-tab').forEach(b => {
        b.classList.toggle('active', b.dataset.tab === tab);
    });

    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url);
}

function tpFilterOrders(status, btn) {
    document.querySelectorAll('#tpOrderTabs .tp-cat-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tp-order-row').forEach(row => {
        row.style.display = (status === 'all' || row.dataset.status === status) ? 'block' : 'none';
    });
}

function tpFilterCases(group, btn) {
    document.querySelectorAll('#tpCaseTabs .tp-cat-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tp-case-row').forEach(row => {
        row.style.display = (group === 'all' || row.dataset.group === group) ? 'block' : 'none';
    });
}
</script>
@endpush
@endsection
