@extends('layouts.store')
@section('title', 'Quản lý đơn hàng')
@section('content')
<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a> <span>›</span>
    <span style="color:var(--tp-ink);font-weight:600;">Tài khoản &amp; Đơn hàng</span>
</div>

<div class="tp-card-section" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;">
    <div style="display:flex;align-items:center;gap:14px;">
        <div class="avatar">{{ mb_substr(session('store_customer.name', 'K'), 0, 1) }}</div>
        <div>
            <h1 style="font-size:20px;margin:0 0 2px;">{{ session('store_customer.name') }}</h1>
            <p class="muted" style="margin:0;font-size:13px;">{{ session('store_customer.email') }} · {{ session('store_customer.phone') }}</p>
        </div>
    </div>
    <form action="{{ route('account.logout') }}" method="post" style="margin:0;">
        @csrf
        <button class="btn secondary" type="submit" style="padding:8px 18px;font-size:13px;">Đăng xuất</button>
    </form>
</div>

<div class="tp-card-section">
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
                    @if($pm === 'cod' && $ps !== 'paid' && $st !== 'cancelled')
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

@push('scripts')
<script>
function tpFilterOrders(status, btn) {
    document.querySelectorAll('#tpOrderTabs .tp-cat-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tp-order-row').forEach(row => {
        row.style.display = (status === 'all' || row.dataset.status === status) ? 'block' : 'none';
    });
}
</script>
@endpush
@endsection
