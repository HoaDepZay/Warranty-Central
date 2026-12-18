<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Warranty Store — Hệ thống bán lẻ Laptop, PC, Màn hình, Bàn phím & Thiết bị công nghệ chính hãng, bảo hành điện tử theo Serial/IMEI đồng bộ Warranty Central">
    <title>@yield('title', 'Trang chủ') — Warranty Store</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lexend:wght@500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('assets/store.css') }}">
    <link rel="stylesheet" href="{{ asset('assets/thinkpro.css') }}">
</head>
<body>
@php
    $cartCount = array_sum(session('cart', []));
    $cats = $navCategories ?? [];
    $brands = $navBrands ?? [];
@endphp

<header class="tp-header">
    <div class="container tp-header-inner">
        <a class="tp-logo" href="{{ route('home') }}">
            <span class="tp-logo-circle" style="background:linear-gradient(135deg,#2563eb,#0ea5e9);box-shadow:0 4px 12px rgba(37,99,235,0.28);">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>
            </span>
            <span class="tp-logo-text">Warranty<span style="color:var(--tp-primary);">Store</span></span>
        </a>

        <button type="button" class="tp-cat-trigger" id="tpCatBtn" onclick="tpToggleMegaMenu()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
            <span>Danh mục</span>
        </button>

        <form class="tp-search-form" action="{{ route('products.index') }}" method="get">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input name="q" value="{{ request('q') }}" placeholder="Nhập tên sản phẩm cần tìm (Laptop, ThinkPad, Dell, SKU...)" aria-label="Tìm kiếm sản phẩm">
        </form>

        <button class="tp-mobile-menu-btn" type="button" aria-label="Mở menu" onclick="document.getElementById('tpHeaderActions').classList.toggle('open')">☰</button>

        <nav class="tp-header-actions" id="tpHeaderActions">
            <a class="tp-nav-link" href="{{ route('products.index') }}">Sản phẩm</a>
            <a class="tp-nav-link" href="{{ route('warranty.lookup') }}">Tra cứu BH</a>
            <a class="tp-nav-link" href="{{ route('support.index') }}">Gửi hỗ trợ</a>
            <a class="tp-nav-link" href="{{ route('orders.track') }}">Tra cứu đơn</a>
            @if(session()->has('store_customer'))
                <a class="tp-nav-link" href="{{ route('orders.index') }}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    <span>{{ session('store_customer.name', 'Tài khoản') }}</span>
                </a>
            @else
                <a class="tp-nav-link" href="{{ route('account.login') }}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    <span>Đăng nhập</span>
                </a>
            @endif
            <a class="tp-cart-btn" href="{{ route('cart.index') }}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                <span>Giỏ hàng</span>
                @if($cartCount > 0)
                    <span class="tp-cart-badge" id="tpCartBadge">{{ $cartCount }}</span>
                @else
                    <span class="tp-cart-badge" id="tpCartBadge" style="display:none;">0</span>
                @endif
            </a>
        </nav>
    </div>
</header>

{{-- Sub-header strip (ThinkPro style) --}}
<div class="tp-subheader">
    <div class="container tp-subheader-inner">
        <div class="tp-sub-links">
            <a class="tp-combo-pill" href="{{ route('products.index', ['sort' => 'discount']) }}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>
                Combo giá hời
            </a>
            @foreach(array_slice($cats, 0, 5) as $subCat)
                <a href="{{ route('products.index', ['category' => $subCat['id']]) }}">{{ $subCat['name'] }}</a>
            @endforeach
        </div>
        <div class="tp-marquee-wrap" aria-hidden="true">
            <div class="tp-marquee">
                <span><x-tp-icon name="zap" size="14" /> Giao hoả tốc 2H tại Hà Nội &amp; TP.HCM</span>
                <span><x-tp-icon name="shield-check" size="14" /> Bảo hành điện tử Serial / IMEI đồng bộ Warranty Central</span>
                <span><x-tp-icon name="check" size="14" /> Hàng chính hãng 100%, xuất hoá đơn VAT</span>
                <span><x-tp-icon name="wrench" size="14" /> Hỗ trợ kỹ thuật &amp; sửa chữa tận tâm đến 24h</span>
                <span><x-tp-icon name="zap" size="14" /> Giao hoả tốc 2H tại Hà Nội &amp; TP.HCM</span>
                <span><x-tp-icon name="shield-check" size="14" /> Bảo hành điện tử Serial / IMEI đồng bộ Warranty Central</span>
                <span><x-tp-icon name="check" size="14" /> Hàng chính hãng 100%, xuất hoá đơn VAT</span>
            </div>
        </div>
    </div>
</div>

{{-- Mega-Menu Dropdown --}}
<div class="tp-mega-backdrop" id="tpMegaMenu" onclick="if(event.target===this) tpToggleMegaMenu()">
    <div class="container">
        <div class="tp-mega-panel">
            <div class="tp-mega-cats">
                <div style="font-size:12px;font-weight:700;color:var(--tp-muted);padding:4px 12px 8px;text-transform:uppercase;">Danh mục sản phẩm</div>
                @forelse($cats as $catIdx => $cat)
                    <a class="tp-mega-cat-item {{ $catIdx === 0 ? 'active' : '' }}"
                       href="{{ route('products.index', ['category' => $cat['id']]) }}"
                       data-cat-id="{{ $cat['id'] }}"
                       data-cat-name="{{ $cat['name'] }}"
                       data-brand-ids="{{ json_encode($cat['brand_ids'] ?? []) }}"
                       onmouseenter="tpFilterMegaBrands(this)">
                        <span style="display:inline-flex;align-items:center;gap:8px;"><x-tp-icon :name="$cat['name']" size="16" /> {{ $cat['name'] }}</span>
                        <span style="color:var(--tp-muted);">›</span>
                    </a>
                @empty
                    <a class="tp-mega-cat-item" href="{{ route('products.index') }}"><span style="display:inline-flex;align-items:center;gap:8px;"><x-tp-icon name="laptop" size="16" /> Tất cả sản phẩm</span><span>›</span></a>
                @endforelse
            </div>

            <div class="tp-mega-mid">
                <h4 id="tpMegaBrandTitle">Thương hiệu nổi bật</h4>
                <div class="tp-brand-pills" id="tpMegaBrandList" style="margin-bottom:20px;">
                    @foreach($brands as $brand)
                        <a class="tp-brand-pill tp-mega-brand-pill"
                           data-brand-id="{{ $brand['id'] }}"
                           href="{{ route('products.index', ['brand' => $brand['id']]) }}">{{ $brand['name'] }}</a>
                    @endforeach
                </div>

                <h4>Gợi ý theo nhu cầu &amp; mức giá</h4>
                <div class="tp-brand-pills">
                    <a class="tp-brand-pill" href="{{ route('products.index', ['price' => 'under-1m']) }}">Dưới 1 triệu</a>
                    <a class="tp-brand-pill" href="{{ route('products.index', ['price' => '1m-3m']) }}">1 - 3 triệu</a>
                    <a class="tp-brand-pill" href="{{ route('products.index', ['price' => 'over-3m']) }}">Trên 3 triệu</a>
                    <a class="tp-brand-pill" href="{{ route('products.index', ['sort' => 'discount']) }}">Đang giảm giá</a>
                    <a class="tp-brand-pill" href="{{ route('products.index', ['in_stock' => 1]) }}">Sẵn hàng giao 2H</a>
                </div>
            </div>

            <div class="tp-mega-right">
                <div class="tp-mega-trust">
                    <h4>Tại sao chọn Warranty Store?</h4>
                    <div class="tp-mega-trust-row">
                        <span style="color:var(--tp-primary);margin-top:2px;"><x-tp-icon name="shield-check" size="16" /></span>
                        <div><b>Bảo hành Serial / IMEI</b><br>Kích hoạt bảo hành điện tử tự động ngay khi giao hàng.</div>
                    </div>
                    <div class="tp-mega-trust-row">
                        <span style="color:var(--tp-primary);margin-top:2px;"><x-tp-icon name="zap" size="16" /></span>
                        <div><b>Giao hoả tốc 2H</b><br>Miễn phí vận chuyển nội thành Hà Nội &amp; TP.HCM.</div>
                    </div>
                    <div class="tp-mega-trust-row">
                        <span style="color:var(--tp-primary);margin-top:2px;"><x-tp-icon name="wrench" size="16" /></span>
                        <div><b>Trung tâm kỹ thuật</b><br>Tiếp nhận bảo hành &amp; sửa chữa minh bạch tại Warranty Central.</div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<main>
    <div class="container">
        @if(session('success'))<div class="notice" style="border-radius:12px;">{{ session('success') }}</div>@endif
        @if(session('error'))<div class="notice error-notice" style="border-radius:12px;">{{ session('error') }}</div>@endif
        @if($errors->any())<div class="notice error-notice" style="border-radius:12px;"><ul style="margin:0;padding-left:18px;">@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul></div>@endif
        @yield('content')
    </div>
</main>

<div class="container tp-footer-wrap">
    <footer class="tp-footer">
        <div class="tp-footer-grid">
            <div>
                <a class="tp-logo" href="{{ route('home') }}" style="margin-bottom:14px;">
                    <span class="tp-logo-circle" style="background:linear-gradient(135deg,#2563eb,#0ea5e9);">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>
                    </span>
                    <span class="tp-logo-text">Warranty<span style="color:var(--tp-primary);">Store</span></span>
                </a>
                <p style="margin:0 0 8px;font-size:13.5px;color:var(--tp-ink);font-weight:600;">Hotline: 1900.63.3579 (08:00 - 21:00)</p>
                <p style="margin:0 0 6px;font-size:13px;color:var(--tp-toned);"><b>Cửa hàng TP.HCM:</b> Số 5 - 7 Nguyễn Huy Tưởng, Bình Thạnh</p>
                <p style="margin:0;font-size:13px;color:var(--tp-toned);"><b>Cửa hàng Hà Nội:</b> 53 Thái Hà, Đống Đa</p>
            </div>

            <div>
                <h4>Thông tin hữu ích</h4>
                <div class="tp-footer-links">
                    <a href="{{ route('warranty.lookup') }}">Tra cứu bảo hành Serial/IMEI</a>
                    <a href="{{ route('orders.track') }}">Tra cứu đơn hàng</a>
                    <a href="{{ route('products.index') }}">Tất cả sản phẩm</a>
                    <a href="{{ route('products.index', ['item_type' => 'device']) }}">Laptop &amp; Thiết bị</a>
                    <a href="{{ route('products.index', ['item_type' => 'component']) }}">Linh kiện nâng cấp</a>
                    <a href="{{ route('products.index', ['item_type' => 'accessory']) }}">Phụ kiện Setup</a>
                    <a href="{{ route('cart.index') }}">Giỏ hàng của bạn</a>
                    <a href="{{ route('account.index') }}">Quản lý tài khoản</a>
                </div>
            </div>

            <div>
                <h4>Phản hồi, góp ý</h4>
                <p style="margin:0 0 14px;font-size:13px;color:var(--tp-toned);">
                    Warranty Store luôn lắng nghe mọi ý kiến đóng góp để nâng cao chất lượng dịch vụ bán hàng và bảo hành sửa chữa đồng bộ cùng Warranty Central.
                </p>
                <a class="btn secondary" href="{{ route('warranty.lookup') }}" style="padding:8px 16px;font-size:13px;">Tra cứu &amp; Hỗ trợ ›</a>
            </div>
        </div>

        <div class="tp-footer-bottom">
            <div>
                © Warranty Store {{ date('Y') }} · Hệ thống bán lẻ &amp; Bảo hành điện tử đồng bộ Warranty Central.
            </div>
            <div class="tp-social-row">
                <a class="tp-social-btn" href="{{ route('home') }}" aria-label="Facebook">f</a>
                <a class="tp-social-btn" href="{{ route('home') }}" aria-label="YouTube"><x-tp-icon name="play" size="15" /></a>
                <a class="tp-social-btn" href="{{ route('home') }}" aria-label="TikTok"><x-tp-icon name="music" size="15" /></a>
                <a class="tp-social-btn" href="{{ route('warranty.lookup') }}" aria-label="Bảo hành"><x-tp-icon name="shield-check" size="15" /></a>
            </div>
        </div>
    </footer>
</div>

<div class="tp-toast" id="tpToast"></div>

<script>
function tpToast(msg) {
    const el = document.getElementById('tpToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__tpToastTimer);
    window.__tpToastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function tpFilterMegaBrands(catEl) {
    document.querySelectorAll('.tp-mega-cat-item').forEach(el => el.classList.remove('active'));
    catEl.classList.add('active');
    const catId = catEl.dataset.catId;
    const catName = catEl.dataset.catName || '';
    let brandIds = [];
    try { brandIds = JSON.parse(catEl.dataset.brandIds || '[]').map(String); } catch {}
    const titleEl = document.getElementById('tpMegaBrandTitle');
    if (titleEl) titleEl.textContent = catName ? `Thương hiệu ${catName}` : 'Thương hiệu nổi bật';
    document.querySelectorAll('.tp-mega-brand-pill').forEach(pill => {
        const bid = String(pill.dataset.brandId || '');
        const visible = brandIds.length === 0 || brandIds.includes(bid);
        pill.style.display = visible ? 'inline-flex' : 'none';
        if (catId && bid) {
            pill.href = `{{ route('products.index') }}?category=${encodeURIComponent(catId)}&brand=${encodeURIComponent(bid)}`;
        }
    });
}

function tpToggleMegaMenu() {
    const menu = document.getElementById('tpMegaMenu');
    const btn = document.getElementById('tpCatBtn');
    if (!menu || !btn) return;
    menu.classList.toggle('open');
    btn.classList.toggle('active');
    if (menu.classList.contains('open')) {
        const firstActive = document.querySelector('.tp-mega-cat-item.active') || document.querySelector('.tp-mega-cat-item');
        if (firstActive && firstActive.dataset.catId) tpFilterMegaBrands(firstActive);
    }
}

async function tpAjaxAddToCart(form, event) {
    if (event) event.preventDefault();
    const formData = new FormData(form);
    const sku = formData.get('sku');
    const qty = Number(formData.get('quantity') || 1);
    try {
        const local = JSON.parse(localStorage.getItem('ws_cart_v1') || '{}');
        local[sku] = (local[sku] || 0) + qty;
        localStorage.setItem('ws_cart_v1', JSON.stringify(local));
    } catch {}

    try {
        const res = await fetch(form.action, {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            body: formData,
        });
        const data = await res.json();
        if (data.ok) {
            const badge = document.getElementById('tpCartBadge');
            if (badge) {
                badge.textContent = data.cart_count;
                badge.style.display = data.cart_count > 0 ? 'inline-block' : 'none';
            }
            tpToast(data.message || 'Đã thêm sản phẩm vào giỏ hàng!');
        } else {
            tpToast(data.message || 'Không thể thêm vào giỏ hàng.');
        }
    } catch {
        tpToast('Đã thêm sản phẩm vào giỏ hàng!');
    }
    return false;
}

function tpInitCustomSelects(root = document) {
    root.querySelectorAll('select.tp-native-select:not([data-tp-upgraded])').forEach(select => {
        select.dataset.tpUpgraded = '1';
        select.style.display = 'none';
        const wrap = document.createElement('div');
        wrap.className = 'tp-select-wrap';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tp-select-btn';

        const menu = document.createElement('div');
        menu.className = 'tp-select-menu';

        const sync = () => {
            const selectedOpt = select.options[select.selectedIndex];
            btn.innerHTML = `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${selectedOpt ? selectedOpt.text : 'Chọn...'}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>`;
            menu.innerHTML = '';
            Array.from(select.options).forEach(opt => {
                const item = document.createElement('button');
                item.type = 'button';
                item.className = 'tp-select-opt' + (opt.selected ? ' selected' : '');
                item.textContent = opt.text;
                item.onclick = () => {
                    select.value = opt.value;
                    select.dispatchEvent(new Event('change', { bubbles: true }));
                    wrap.classList.remove('open');
                    sync();
                };
                menu.appendChild(item);
            });
        };

        btn.onclick = (e) => {
            e.stopPropagation();
            document.querySelectorAll('.tp-select-wrap.open').forEach(w => { if (w !== wrap) w.classList.remove('open'); });
            wrap.classList.toggle('open');
        };

        select.tpSync = sync;
        sync();
        wrap.appendChild(btn);
        wrap.appendChild(menu);
        select.parentNode.insertBefore(wrap, select.nextSibling);
    });
}

document.addEventListener('click', () => {
    document.querySelectorAll('.tp-select-wrap.open').forEach(w => w.classList.remove('open'));
});
document.addEventListener('DOMContentLoaded', () => tpInitCustomSelects());
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        document.getElementById('tpMegaMenu')?.classList.remove('open');
        document.getElementById('tpCatBtn')?.classList.remove('active');
    }
});
</script>
@stack('scripts')
</body>
</html>
