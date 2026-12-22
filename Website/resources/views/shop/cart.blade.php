@extends('layouts.store')
@section('title', 'Giỏ hàng')
@section('content')
@php
    $totalQty = array_sum(session('cart', []));
@endphp

<div class="tp-breadcrumb">
    <a href="{{ route('home') }}">Trang chủ</a> <span>›</span>
    <a href="{{ route('products.index') }}">Sản phẩm</a> <span>›</span>
    <span style="color:var(--tp-ink);font-weight:600;">Giỏ hàng</span>
</div>

<div style="display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:18px;">
    <div>
        <h1 style="font-size:24px;margin:0 0 4px;">Giỏ hàng của bạn</h1>
        <p class="muted" style="margin:0;font-size:13.5px;">Có <b>{{ $totalQty }}</b> sản phẩm trong giỏ hàng</p>
    </div>
    <a href="{{ route('products.index') }}" style="font-size:13.5px;font-weight:600;color:var(--tp-primary);text-decoration:none;">
        ← Tiếp tục mua sắm
    </a>
</div>

@if(!$cart['items'])
    <div class="empty-state section" style="padding:48px 24px;">
        <div class="empty-icon" style="display:flex;justify-content:center;margin-bottom:12px;">
            <x-tp-icon name="shopping-cart" size="44" />
        </div>
        <h2 style="margin:0 0 6px;">Giỏ hàng đang trống</h2>
        <p class="muted" style="margin:0 0 18px;">Hãy chọn những sản phẩm công nghệ phù hợp với nhu cầu của bạn.</p>
        <a class="btn" href="{{ route('products.index') }}">Khám phá sản phẩm</a>
    </div>
@else
    <div class="cart-layout section" style="gap:24px;">
        <section style="display:flex;flex-direction:column;gap:12px;">
            @foreach($cart['items'] as $item)
                @php
                    $sku = $item['product']['sku'];
                    $stock = (int) ($item['product']['stock'] ?? 0);
                    $maxQty = min(99, max(1, $stock > 0 ? $stock : 99));
                @endphp
                <article class="cart-row" style="margin:0;padding:16px 20px;gap:18px;grid-template-columns:88px minmax(0,1fr) auto auto;">
                    <a href="{{ route('products.show', $sku) }}" style="display:block;width:88px;height:88px;border:1px solid var(--tp-zinc-100);border-radius:12px;background:#f8fafc;padding:6px;">
                        <img src="{{ $item['product']['image_url'] ?? asset('assets/images/no-image.svg') }}"
                             alt="{{ $item['product']['name'] }}"
                             style="width:100%;height:100%;object-fit:contain;background:transparent;border-radius:8px;">
                    </a>

                    <div style="min-width:0;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                            <span class="sku" style="font-family:monospace;font-size:12px;color:var(--tp-muted);">{{ $sku }}</span>
                            <span class="pill" style="font-size:11px;padding:2px 8px;background:{{ $stock > 0 ? '#ecfdf5' : '#fff1f2' }}!important;color:{{ $stock > 0 ? '#047857' : '#be123c' }}!important;">
                                {{ $stock > 0 ? "Còn {$stock}" : 'Hết hàng' }}
                            </span>
                        </div>
                        <a href="{{ route('products.show', $sku) }}" class="item-name" style="display:block;font-size:15px;font-weight:700;color:var(--tp-ink);text-decoration:none;line-height:1.4;margin-bottom:4px;">
                            {{ $item['product']['name'] }}
                        </a>
                        <div class="muted" style="font-size:13px;">
                            Đơn giá: <b style="color:var(--tp-ink);">{{ number_format((float) $item['product']['price'], 0, ',', '.') }} ₫</b>
                        </div>
                    </div>

                    <form class="qty" action="{{ route('cart.items.update', $sku) }}" method="post" style="margin:0;display:inline-flex;align-items:center;border:1px solid var(--tp-border);border-radius:10px;background:#fff;overflow:hidden;gap:0;">
                        @csrf
                        @method('PATCH')
                        <button type="button"
                                class="tp-qty-step"
                                onclick="tpCartStep(this, -1)"
                                aria-label="Giảm số lượng"
                                style="width:34px;height:36px;border:0;background:transparent;color:var(--tp-ink);font-size:16px;font-weight:700;cursor:pointer;display:grid;place-items:center;">−</button>
                        <input type="number"
                               name="quantity"
                               min="1"
                               max="{{ $maxQty }}"
                               value="{{ $item['quantity'] }}"
                               aria-label="Số lượng"
                               onchange="this.form.submit()"
                               style="width:44px;height:36px;padding:0;border:0;border-left:1px solid var(--tp-zinc-100);border-right:1px solid var(--tp-zinc-100);border-radius:0;text-align:center;font-weight:700;font-size:14px;outline:none;">
                        <button type="button"
                                class="tp-qty-step"
                                onclick="tpCartStep(this, 1)"
                                aria-label="Tăng số lượng"
                                style="width:34px;height:36px;border:0;background:transparent;color:var(--tp-ink);font-size:16px;font-weight:700;cursor:pointer;display:grid;place-items:center;">+</button>
                    </form>

                    <div class="line-total" style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;min-width:118px;">
                        <b style="font-family:'Lexend',sans-serif;font-size:16px;color:var(--tp-primary);white-space:nowrap;">
                            {{ number_format($item['line_total'], 0, ',', '.') }} ₫
                        </b>
                        <form method="post" action="{{ route('cart.items.destroy', $sku) }}" style="margin:0;">
                            @csrf
                            @method('DELETE')
                            <button class="remove-button"
                                    type="submit"
                                    style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;">
                                <x-tp-icon name="trash-2" size="13" /> Xóa
                            </button>
                        </form>
                    </div>
                </article>
            @endforeach
        </section>

        <aside class="summary" style="position:sticky;top:86px;padding:22px;">
            <h2 style="font-size:18px;margin:0 0 12px;">Tóm tắt giỏ hàng</h2>
            <div class="summary-line" style="font-size:13.5px;">
                <span class="muted">Tạm tính ({{ $totalQty }} sản phẩm)</span>
                <b>{{ number_format($cart['subtotal'], 0, ',', '.') }} ₫</b>
            </div>
            <div class="summary-line" style="font-size:13.5px;">
                <span class="muted">Phí vận chuyển</span>
                <span class="muted">Tính tại bước thanh toán</span>
            </div>
            <div class="total" style="padding:14px 0;margin:4px 0 12px;border-top:1px solid var(--tp-border);font-size:17px;">
                <span>Thành tiền</span>
                <strong style="font-size:20px;color:var(--tp-primary);">{{ number_format($cart['subtotal'], 0, ',', '.') }} ₫</strong>
            </div>
            <a class="btn block" href="{{ route('checkout') }}" style="height:44px;font-size:14.5px;">
                Tiến hành thanh toán →
            </a>
            <p class="tiny muted" style="text-align:center;margin:10px 0 0;">
                Có thể đặt hàng ngay không cần đăng nhập.
            </p>
        </aside>
    </div>
@endif

@push('scripts')
<script>
function tpCartStep(btn, delta) {
    const form = btn.closest('form');
    const input = form.querySelector('input[name="quantity"]');
    if (!input) return;
    const min = Number(input.min || 1);
    const max = Number(input.max || 99);
    const next = Math.min(max, Math.max(min, Number(input.value || 1) + delta));
    if (next !== Number(input.value)) {
        input.value = next;
        form.submit();
    }
}
</script>
@endpush
@endsection
