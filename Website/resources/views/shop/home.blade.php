@extends('layouts.store')
@section('title', 'Trang chủ')
@section('content')
@php
    $catList = $categories ?? [];
    $brandList = $brands ?? [];
@endphp

@if($apiUnavailable)
    <div class="notice error-notice" style="border-radius:12px;">Chưa kết nối được dữ liệu Warranty Central. Vui lòng thử tải lại sau.</div>
@endif

{{-- 1. Hero Banner Carousel --}}
<section class="tp-hero-carousel" id="tpHeroCarousel">
    <div class="tp-hero-dots">
        <button type="button" class="tp-hero-dot active" onclick="tpSetHeroSlide(0)" aria-label="Slide 1"></button>
        <button type="button" class="tp-hero-dot" onclick="tpSetHeroSlide(1)" aria-label="Slide 2"></button>
    </div>

    <div class="tp-hero-slide active">
        <div>
            <span class="tp-hero-kicker">WARRANTY STORE · CHÍNH HÃNG 100%</span>
            <h1>Laptop &amp; Công nghệ chuẩn kỹ thuật — Bảo hành điện tử Serial / IMEI</h1>
            <p>Khám phá bộ sưu tập Laptop, PC, Màn hình và phụ kiện Setup mới nhất. Mỗi thiết bị đều được định danh Serial/IMEI đồng bộ trực tiếp với trung tâm sửa chữa Warranty Central.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <a class="btn" href="{{ route('products.index') }}" style="background:#fff;color:#18181b;padding:11px 22px;">Khám phá ngay →</a>
                <a class="btn" href="{{ route('warranty.lookup') }}" style="background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.3);padding:11px 20px;">Tra cứu bảo hành</a>
            </div>
        </div>
        <div class="tp-hero-visual">
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="zap" size="16" /> Giao hoả tốc 2H</b>
                <span>Miễn phí nội thành Hà Nội &amp; TP.HCM</span>
            </div>
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="shield-check" size="16" /> Bảo hành Serial</b>
                <span>Kích hoạt tự động ngay khi nhận máy</span>
            </div>
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="wrench" size="16" /> Hỗ trợ đến 24h</b>
                <span>Tiếp nhận sửa chữa đồng bộ minh bạch</span>
            </div>
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="credit-card" size="16" /> VietQR SePay</b>
                <span>Xác nhận thanh toán tự động tức thì</span>
            </div>
        </div>
    </div>

    <div class="tp-hero-slide slide-2">
        <div>
            <span class="tp-hero-kicker">ƯU ĐÃI ĐẶC QUYỀN · ĐẶT CỌC LINH HOẠT</span>
            <h1>Laptop AI &amp; Workstation 2026 — Giá tốt nhất, hỗ trợ trả góp &amp; đặt cọc</h1>
            <p>Đồng bộ kho hàng thời gian thực từ Warranty Central. Đặt hàng nhanh không cần đăng nhập tài khoản trước, theo dõi đơn và kích hoạt bảo hành dễ dàng.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
                <a class="btn" href="{{ route('products.index', ['sort' => 'discount']) }}" style="background:#fff;color:#18181b;padding:11px 22px;">Săn Deal giảm giá →</a>
                <a class="btn" href="{{ route('orders.track') }}" style="background:rgba(255,255,255,0.16);color:#fff;border:1px solid rgba(255,255,255,0.3);padding:11px 20px;">Tra cứu đơn hàng</a>
            </div>
        </div>
        <div class="tp-hero-visual">
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="laptop" size="16" /> Đa dạng cấu hình</b>
                <span>Lenovo, Dell, Asus, HP, Apple, MSI...</span>
            </div>
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="tag" size="16" /> Giảm giá đến 25%</b>
                <span>Cập nhật khuyến mãi mỗi ngày</span>
            </div>
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="package" size="16" /> Kiểm tra khi nhận</b>
                <span>Đầy đủ tem niêm phong &amp; hóa đơn VAT</span>
            </div>
            <div class="tp-hero-stat">
                <b style="display:inline-flex;align-items:center;gap:6px;"><x-tp-icon name="refresh" size="16" /> Đổi trả 15 ngày</b>
                <span>Yêu cầu trực tuyến ngay trên đơn hàng</span>
            </div>
        </div>
    </div>
</section>

{{-- 2. Danh mục nổi bật (Auto-playing horizontal slider) --}}
<section class="tp-card-section">
    <div class="tp-section-header">
        <h2>Danh mục nổi bật</h2>
        <div style="display:flex;align-items:center;gap:8px;">
            <button type="button" class="tp-ghost-btn" onclick="tpScrollCatSlider(-1)" aria-label="Trước" style="width:32px;height:32px;padding:0!important;border-radius:9999px;border:1px solid var(--tp-border);background:#fff;color:var(--tp-ink)!important;display:inline-grid;place-items:center;cursor:pointer;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <button type="button" class="tp-ghost-btn" onclick="tpScrollCatSlider(1)" aria-label="Sau" style="width:32px;height:32px;padding:0!important;border-radius:9999px;border:1px solid var(--tp-border);background:#fff;color:var(--tp-ink)!important;display:inline-grid;place-items:center;cursor:pointer;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>
            <a class="tp-see-all" href="{{ route('products.index') }}" style="margin-left:6px;">Xem tất cả ›</a>
        </div>
    </div>
    <div class="tp-cat-slider-wrap">
        <div class="tp-cat-slider" id="tpCatSlider">
            @forelse($catList as $category)
                <a class="tp-cat-tile" href="{{ route('products.index', ['category' => $category['id']]) }}">
                    <div class="tp-cat-tile-icon"><x-tp-icon :name="$category['name']" size="24" /></div>
                    <b>{{ $category['name'] }}</b>
                    @if(!empty($category['parts_count']))
                        <small>{{ $category['parts_count'] }} sản phẩm</small>
                    @endif
                </a>
            @empty
                <a class="tp-cat-tile" href="{{ route('products.index') }}">
                    <div class="tp-cat-tile-icon"><x-tp-icon name="laptop" size="24" /></div>
                    <b>Tất cả sản phẩm</b>
                </a>
            @endforelse
        </div>
    </div>
</section>

{{-- 3. Flash Sale --}}
@if(!empty($discountedProducts))
<section class="tp-flash-section">
    <div class="tp-flash-head">
        <div class="tp-flash-title">
            <span class="tp-flash-logo" style="display:inline-flex;align-items:center;gap:8px;"><x-tp-icon name="zap" size="22" /> FLASH SALE</span>
            <span class="tp-flash-badge">Đang diễn ra · Số lượng có hạn</span>
        </div>
        <a class="btn" href="{{ route('products.index', ['sort' => 'discount']) }}" style="background:#fff;color:#e11d48;padding:7px 16px;font-size:13px;">Xem tất cả ›</a>
    </div>
    <div class="tp-grid-5">
        @foreach($discountedProducts as $product)
            @include('shop._product-card', ['product' => $product])
        @endforeach
    </div>
</section>
@endif

{{-- 4. Gợi ý cho bạn (Lọc trực tiếp ngay trên section không cần reload) --}}
<section class="tp-card-section" id="tpSuggestedSection">
    <div class="tp-section-header">
        <h2>Gợi ý cho bạn</h2>
        <a class="tp-see-all" href="{{ route('products.index') }}">Xem tất cả ›</a>
    </div>

    <div class="tp-cat-tabs" id="tpSuggestCatTabs">
        <button type="button" class="tp-cat-tab tp-chip-btn active" data-cat="" data-brand-ids="[]" onclick="tpFilterSuggested({cat: ''}, this)">Tất cả</button>
        @foreach(array_slice($catList, 0, 8) as $cat)
            <button type="button" class="tp-cat-tab tp-chip-btn" data-cat="{{ $cat['id'] }}" data-brand-ids="{{ json_encode($cat['brand_ids'] ?? []) }}" onclick="tpFilterSuggested({cat: '{{ $cat['id'] }}'}, this)" style="display:inline-flex;align-items:center;gap:6px;">
                <x-tp-icon :name="$cat['name']" size="15" /> {{ $cat['name'] }}
            </button>
        @endforeach
    </div>

    @if(!empty($brandList))
    <div class="tp-brand-pills" id="tpSuggestBrandPills" style="margin-bottom:16px;">
        <button type="button" class="tp-brand-pill tp-chip-btn active" data-brand="" onclick="tpFilterSuggested({brand: ''}, this)">Tất cả hãng</button>
        @foreach($brandList as $bIdx => $brand)
            <button type="button" class="tp-brand-pill tp-chip-btn" data-brand="{{ $brand['id'] }}" style="{{ $bIdx >= 12 ? 'display:none;' : '' }}" onclick="tpFilterSuggested({brand: '{{ $brand['id'] }}'}, this)">{{ $brand['name'] }}</button>
        @endforeach
    </div>
    @endif

    <div class="tp-grid-5" id="tpSuggestedGrid">
        @forelse($products as $product)
            @include('shop._product-card', ['product' => $product])
        @empty
            <p style="color:var(--tp-muted);grid-column:1/-1;">Chưa có sản phẩm nào được mở bán.</p>
        @endforelse
    </div>

    <div style="text-align:center;margin-top:18px;">
        <a class="btn secondary" href="{{ route('products.index') }}" style="padding:10px 26px;">Xem tất cả sản phẩm ›</a>
    </div>
</section>

{{-- 5. Bento Category Promo Grid (kèm ảnh sản phẩm thực tế ThinkPro) --}}
<section class="tp-bento">
    <div class="tp-bento-card blue tall" style="position:relative;">
        <div style="position:relative;z-index:2;">
            <h3>Laptop đỉnh</h3>
            <p>Ultrabook, Gaming &amp; Workstation thế hệ mới — cấu hình chuẩn kỹ thuật, bảo hành điện tử Serial.</p>
        </div>
        <img src="https://cdn.danghoa-erp.site/warranty-central/products/real/apl-mbp14-m3.png" alt="Laptop đỉnh" style="width:82%;max-height:175px;object-fit:contain;margin:4px auto;filter:drop-shadow(0 12px 24px rgba(0,0,0,0.3));" onerror="this.style.display='none'">
        <a class="tp-bento-cta" href="{{ route('products.index', ['item_type' => 'device']) }}" style="position:relative;z-index:2;">Xem ngay</a>
    </div>

    <div class="tp-bento-col">
        <div class="tp-bento-top2">
            <div class="tp-bento-card sky" style="position:relative;">
                <div style="position:relative;z-index:2;max-width:64%;">
                    <h3>Phụ kiện hay</h3>
                    <p>Bàn phím, chuột, sạc chính hãng.</p>
                </div>
                <img src="https://cdn.danghoa-erp.site/warranty-central/products/real/apl-ip15pm-256.png" alt="Phụ kiện hay" style="position:absolute;right:10px;bottom:10px;width:74px;height:74px;object-fit:contain;border-radius:14px;background:rgba(255,255,255,0.92);padding:6px;pointer-events:none;box-shadow:0 6px 14px rgba(0,0,0,0.18);" onerror="this.style.display='none'">
                <a class="tp-bento-cta" href="{{ route('products.index', ['item_type' => 'accessory']) }}" style="position:relative;z-index:2;">Xem ngay</a>
            </div>
            <div class="tp-bento-card mint" style="position:relative;">
                <div style="position:relative;z-index:2;max-width:64%;">
                    <h3>Linh kiện chuẩn</h3>
                    <p>RAM, SSD, VGA nâng cấp.</p>
                </div>
                <img src="https://cdn.danghoa-erp.site/warranty-central/products/real/sam-s24u-256.webp" alt="Linh kiện chuẩn" style="position:absolute;right:10px;bottom:10px;width:74px;height:74px;object-fit:contain;border-radius:14px;background:rgba(255,255,255,0.92);padding:6px;pointer-events:none;box-shadow:0 6px 14px rgba(0,0,0,0.18);" onerror="this.style.display='none'">
                <a class="tp-bento-cta" href="{{ route('products.index', ['item_type' => 'component']) }}" style="position:relative;z-index:2;">Xem ngay</a>
            </div>
        </div>
        <div class="tp-bento-card blue" style="min-height:160px;position:relative;">
            <div style="position:relative;z-index:2;max-width:72%;">
                <h3>Bảo hành &amp; Sửa chữa đồng bộ</h3>
                <p>Tra cứu hạn bảo hành theo mã Serial/IMEI mọi lúc trên Warranty Central.</p>
            </div>
            <a class="tp-bento-cta" href="{{ route('warranty.lookup') }}" style="position:relative;z-index:2;">Tra cứu ngay</a>
        </div>
    </div>

    <div class="tp-bento-card mint tall" style="position:relative;">
        <div style="position:relative;z-index:2;">
            <h3>Góc Setup &amp; Màn hình</h3>
            <p>Màn hình đồ hoạ chuẩn màu, PC đồng bộ và phụ kiện bàn làm việc tối giản.</p>
        </div>
        <img src="https://cdn.danghoa-erp.site/warranty-central/products/real/xia-14-256.webp" alt="Góc Setup" style="width:74%;max-height:170px;object-fit:contain;margin:6px auto;border-radius:16px;background:rgba(255,255,255,0.92);padding:10px;box-shadow:0 12px 24px rgba(0,0,0,0.22);" onerror="this.style.display='none'">
        <a class="tp-bento-cta" href="{{ route('products.index', ['sort' => 'discount']) }}" style="position:relative;z-index:2;">Xem ngay</a>
    </div>
</section>

{{-- 6. Chọn Warranty Store • Chọn sự yên tâm (có ảnh minh họa) --}}
<section class="tp-card-section">
    <div class="tp-section-header">
        <h2>Chọn Warranty Store • Chọn sự yên tâm</h2>
        <a class="tp-see-all" href="{{ route('warranty.lookup') }}">Kiểm tra bảo hành ›</a>
    </div>
    <div class="tp-trust-grid">
        <div class="tp-trust-card" style="background-image:linear-gradient(180deg, rgba(15,23,42,0.25) 0%, rgba(15,23,42,0.92) 72%), url('https://cdn.danghoa-erp.site/warranty-central/products/real/apl-mbp14-m3.png');background-size:cover;background-position:center;">
            <h3>Trải nghiệm tận tay</h3>
            <p>Kiểm tra máy thực tế, minh bạch cấu hình và tình trạng trước khi thanh toán.</p>
        </div>
        <div class="tp-trust-card" style="background-image:linear-gradient(180deg, rgba(30,58,138,0.25) 0%, rgba(15,23,42,0.92) 72%), url('https://cdn.danghoa-erp.site/warranty-central/products/real/apl-ip15pm-256.png');background-size:cover;background-position:center;">
            <h3>Tư vấn tận tâm</h3>
            <p>Đội ngũ kỹ thuật viên hiểu sâu phần cứng giúp chọn đúng thiết bị theo nhu cầu.</p>
        </div>
        <div class="tp-trust-card" style="background-image:linear-gradient(180deg, rgba(15,118,110,0.25) 0%, rgba(19,78,74,0.92) 72%), url('https://cdn.danghoa-erp.site/warranty-central/products/real/sam-s24u-256.webp');background-size:cover;background-position:center;">
            <h3>Trung tâm khách hàng</h3>
            <p>Đồng bộ lịch sử mua hàng, Serial bảo hành và tiếp nhận sửa chữa tại Warranty Central.</p>
        </div>
        <div class="tp-trust-card" style="background-image:linear-gradient(180deg, rgba(49,46,129,0.25) 0%, rgba(30,27,75,0.92) 72%), url('https://cdn.danghoa-erp.site/warranty-central/products/real/xia-14-256.webp');background-size:cover;background-position:center;">
            <h3>Phục vụ đến 24 giờ</h3>
            <p>Đặt hàng trực tuyến, thanh toán QR tự động và tra cứu đơn hàng mọi lúc.</p>
        </div>
    </div>

    <div class="tp-cert-strip">
        <div>
            <b style="color:var(--tp-ink);font-size:14px;">Đối tác phân phối &amp; trung tâm bảo hành chính hãng</b>
            <div style="font-size:12.5px;color:var(--tp-toned);margin-top:2px;">100% sản phẩm xuất kho kèm mã Serial/IMEI định danh điện tử.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
            @foreach(['LENOVO', 'ASUS', 'DELL', 'HP', 'APPLE', 'LOGITECH'] as $partner)
                <span style="background:#fff;border:1px solid #bae6fd;border-radius:9999px;padding:5px 12px;font-size:11.5px;font-weight:700;color:#0369a1;">{{ $partner }}</span>
            @endforeach
        </div>
    </div>
</section>

@push('scripts')
<script>
let tpHeroIdx = 0;
const tpSlides = document.querySelectorAll('.tp-hero-slide');
const tpDots = document.querySelectorAll('.tp-hero-dot');
function tpSetHeroSlide(idx) {
    tpHeroIdx = idx;
    tpSlides.forEach((s, i) => s.classList.toggle('active', i === idx));
    tpDots.forEach((d, i) => d.classList.toggle('active', i === idx));
}
if (tpSlides.length > 1) {
    setInterval(() => tpSetHeroSlide((tpHeroIdx + 1) % tpSlides.length), 6000);
}

// Auto-playing Category Slider
const tpCatSlider = document.getElementById('tpCatSlider');
let tpCatPaused = false;
function tpScrollCatSlider(dir) {
    if (!tpCatSlider) return;
    if (dir > 0 && tpCatSlider.scrollLeft + tpCatSlider.clientWidth >= tpCatSlider.scrollWidth - 10) {
        tpCatSlider.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
        tpCatSlider.scrollBy({ left: dir * 280, behavior: 'smooth' });
    }
}
if (tpCatSlider) {
    tpCatSlider.addEventListener('mouseenter', () => tpCatPaused = true);
    tpCatSlider.addEventListener('mouseleave', () => tpCatPaused = false);
    setInterval(() => { if (!tpCatPaused) tpScrollCatSlider(1); }, 3200);
}

// Instant 0ms client-side filter for "Gợi ý cho bạn"
window.__tpHomeProducts = {!! json_encode(array_map(fn($p) => [
    'sku' => $p['sku'] ?? '',
    'name' => $p['name'] ?? '',
    'price' => (float) ($p['price'] ?? 0),
    'original_price' => !empty($p['original_price']) ? (float) $p['original_price'] : null,
    'discount_percent' => (int) ($p['discount_percent'] ?? 0),
    'stock' => (int) ($p['stock'] ?? 0),
    'category_id' => $p['category_id'] ?? null,
    'brand_id' => $p['brand_id'] ?? null,
    'warranty_months' => $p['warranty_months'] ?? null,
    'condition_label' => $p['condition_label'] ?? '',
    'image_url' => $p['image_url'] ?? asset('assets/images/no-image.svg'),
], $allProducts ?? $products ?? []), JSON_UNESCAPED_UNICODE) !!};

const tpSuggestState = { cat: '', brand: '' };
const tpNoImg = @json(asset('assets/images/no-image.svg'));
const tpCartUrl = @json(route('cart.items.store'));
const tpCsrf = @json(csrf_token());

function tpEsc(str) {
    return String(str ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}
function tpFmtVnd(val) {
    return new Intl.NumberFormat('vi-VN').format(Math.round(val || 0)) + ' ₫';
}

function tpSyncSuggestBrands(catId, catBtnEl) {
    let allowedIds = [];
    if (catId) {
        try { allowedIds = JSON.parse(catBtnEl?.dataset?.brandIds || '[]').map(String); } catch {}
        if (allowedIds.length === 0) {
            allowedIds = [...new Set(
                window.__tpHomeProducts
                    .filter(p => String(p.category_id) === String(catId) && p.brand_id)
                    .map(p => String(p.brand_id))
            )];
        }
    }

    const pills = document.querySelectorAll('#tpSuggestBrandPills .tp-brand-pill[data-brand]');
    let shownCount = 0;
    let activeStillVisible = !tpSuggestState.brand;

    pills.forEach(pill => {
        const bid = String(pill.dataset.brand || '');
        if (!bid) {
            pill.style.display = 'inline-flex';
            return;
        }
        let visible = false;
        if (!catId) {
            visible = shownCount < 12;
        } else {
            visible = allowedIds.includes(bid);
        }
        pill.style.display = visible ? 'inline-flex' : 'none';
        if (visible) {
            shownCount++;
            if (bid === String(tpSuggestState.brand)) activeStillVisible = true;
        }
    });

    if (!activeStillVisible) {
        tpSuggestState.brand = '';
        pills.forEach(p => p.classList.toggle('active', (p.dataset.brand || '') === ''));
    }
}

function tpFilterSuggested(next, btnEl) {
    if (next.cat !== undefined) {
        tpSuggestState.cat = next.cat;
        document.querySelectorAll('#tpSuggestCatTabs .tp-cat-tab').forEach(b => b.classList.remove('active'));
        btnEl.classList.add('active');
        tpSyncSuggestBrands(next.cat, btnEl);
    }
    if (next.brand !== undefined) {
        tpSuggestState.brand = next.brand;
        document.querySelectorAll('#tpSuggestBrandPills .tp-brand-pill').forEach(b => b.classList.remove('active'));
        btnEl.classList.add('active');
    }
    const grid = document.getElementById('tpSuggestedGrid');
    if (!grid) return;

    const filtered = window.__tpHomeProducts.filter(p => {
        if (tpSuggestState.cat && String(p.category_id) !== String(tpSuggestState.cat)) return false;
        if (tpSuggestState.brand && String(p.brand_id) !== String(tpSuggestState.brand)) return false;
        return true;
    }).slice(0, 10);

    if (filtered.length === 0) {
        grid.innerHTML = '<p style="color:var(--tp-muted);grid-column:1/-1;padding:16px 0;">Không có sản phẩm phù hợp với bộ lọc đã chọn.</p>';
        return;
    }

    grid.innerHTML = filtered.map(p => {
        const detailUrl = `/products/${encodeURIComponent(p.sku)}`;
        const oldHtml = (p.original_price && p.original_price > p.price) ? `<span class="tp-pcard-old">${tpFmtVnd(p.original_price)}</span>` : '';
        const discHtml = p.discount_percent > 0 ? `<span class="tp-pcard-disc">-${p.discount_percent}%</span>` : '';
        const likeNew = (p.condition_label || '').includes('Like New') ? '<span class="tp-cond-badge">Like New</span>' : '';
        const bhHtml = p.warranty_months ? `<span>· BH ${p.warranty_months}T</span>` : '';
        const actionsHtml = p.stock > 0 ? `
            <div style="display:flex;align-items:center;gap:6px;">
                <form action="${tpCartUrl}" method="post" onsubmit="return tpAjaxAddToCart(this, event)" style="margin:0;">
                    <input type="hidden" name="_token" value="${tpCsrf}">
                    <input type="hidden" name="sku" value="${tpEsc(p.sku)}">
                    <input type="hidden" name="quantity" value="1">
                    <input type="hidden" name="name" value="${tpEsc(p.name)}">
                    <input type="hidden" name="price" value="${p.price}">
                    <input type="hidden" name="image_url" value="${tpEsc(p.image_url)}">
                    <input type="hidden" name="stock" value="${p.stock}">
                    <button type="submit" class="tp-quick-cart-btn tp-icon-btn" title="Thêm vào giỏ hàng" aria-label="Thêm vào giỏ hàng" style="width:32px;height:32px;padding:0!important;display:inline-grid;place-items:center;">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
                    </button>
                </form>
                <form action="${tpCartUrl}" method="post" style="margin:0;">
                    <input type="hidden" name="_token" value="${tpCsrf}">
                    <input type="hidden" name="sku" value="${tpEsc(p.sku)}">
                    <input type="hidden" name="quantity" value="1">
                    <input type="hidden" name="name" value="${tpEsc(p.name)}">
                    <input type="hidden" name="price" value="${p.price}">
                    <input type="hidden" name="image_url" value="${tpEsc(p.image_url)}">
                    <input type="hidden" name="stock" value="${p.stock}">
                    <input type="hidden" name="buy_now" value="1">
                    <button type="submit" class="tp-icon-btn" title="Mua ngay" aria-label="Mua ngay" style="width:32px;height:32px;padding:0!important;display:inline-grid;place-items:center;background:var(--tp-primary);color:#fff;border-radius:9999px;">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>
                    </button>
                </form>
            </div>` : '<span style="font-size:11.5px;color:var(--tp-rose);font-weight:600;">Hết hàng</span>';

        return `<article class="tp-pcard">
            <a href="${detailUrl}" class="tp-pcard-img">
                <img src="${tpEsc(p.image_url)}" alt="${tpEsc(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${tpNoImg}'">
                <span class="tp-seal-badge">Chính hãng VN</span>
                ${likeNew}
            </a>
            <a class="tp-pcard-title" href="${detailUrl}">${tpEsc(p.name)}</a>
            <div class="tp-pcard-price-row">
                <span class="tp-pcard-price">${tpFmtVnd(p.price)}</span>${oldHtml}${discHtml}
            </div>
            <div class="tp-pcard-meta"><span class="tp-2h-badge">2H</span><span>Hà Nội, TP.HCM</span>${bhHtml}</div>
            <div class="tp-pcard-foot"><a class="tp-compare-chip" href="${detailUrl}"><span>+ Chi tiết</span></a>${actionsHtml}</div>
        </article>`;
    }).join('');
}
</script>
@endpush
@endsection
