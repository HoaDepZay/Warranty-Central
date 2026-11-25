import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Toaster } from 'react-hot-toast';

export default function AuthenticatedLayout({
    header,
    children,
}: PropsWithChildren<{ header?: React.ReactNode }>) {
    const user = usePage().props.auth.user;
    const { url } = usePage();
    const [showingNavigationDropdown, setShowingNavigationDropdown] = useState(false);
    const { t, i18n } = useTranslation();
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const isInventoryActive = url.startsWith('/inventory') || url.startsWith('/brands') || url.startsWith('/categories');
    const [isInventoryOpen, setIsInventoryOpen] = useState(isInventoryActive);

    const isRetailActive = url.startsWith('/retail') || url.startsWith('/customers');
    const [isRetailOpen, setIsRetailOpen] = useState(isRetailActive);

    // Đóng mobile sidebar khi thay đổi route
    useEffect(() => {
        setIsMobileSidebarOpen(false);
    }, [url]);

    // Khóa scroll body khi mobile sidebar mở
    useEffect(() => {
        if (isMobileSidebarOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [isMobileSidebarOpen]);

    const NavItems = () => (
        <ul className="space-y-1 font-body-md text-body-md font-label-caps text-label-caps">
            <li>
                <Link
                    href={route('dashboard')}
                    className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out ${
                        url.startsWith('/dashboard')
                            ? 'bg-brand-blue/10 text-brand-blue font-bold border-l-4 border-brand-blue'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-l-4 border-transparent'
                    }`}
                >
                    <span className="material-symbols-outlined">dashboard</span>
                    {t('sidebar.dashboard')}
                </Link>
            </li>
            <li>
                <Link
                    href={route('tickets.index')}
                    className={`relative flex items-center gap-3 px-4 py-3 transition-colors duration-200 ease-in-out ${
                        url.startsWith('/tickets')
                            ? 'bg-brand-blue/10 text-brand-blue font-bold border-l-4 border-brand-blue'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-l-4 border-transparent'
                    }`}
                >
                    <span className={`material-symbols-outlined ${url.startsWith('/tickets') ? 'filled' : ''}`}>handyman</span>
                    <span>Đơn bảo hành</span>
                </Link>
            </li>
            <li>
                <Link
                    href={route('schedule.mine')}
                    className={`relative flex items-center gap-3 px-4 py-3 transition-colors duration-200 ease-in-out ${
                        url === '/schedule'
                            ? 'bg-brand-blue/10 text-brand-blue font-bold border-l-4 border-brand-blue'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-l-4 border-transparent'
                    }`}
                >
                    <span className="material-symbols-outlined">calendar_today</span>
                    <span>Lịch của tôi</span>
                </Link>
            </li>
            {(user.role === 'admin' || user.role === 'ticket_lead') && (
                <li>
                    <Link
                        href={route('schedule.all')}
                        className={`relative flex items-center gap-3 px-4 py-3 transition-colors duration-200 ease-in-out ${
                            url.startsWith('/schedule/all')
                                ? 'bg-brand-blue/10 text-brand-blue font-bold border-l-4 border-brand-blue'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-l-4 border-transparent'
                        }`}
                    >
                        <span className="material-symbols-outlined">calendar_month</span>
                        <span>Lịch KTV</span>
                    </Link>
                </li>
            )}
            <li>
                <div className="flex flex-col">
                    <div
                        className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors duration-200 ease-in-out ${
                            isInventoryActive
                                ? 'bg-brand-blue/10 text-brand-blue font-bold border-l-4 border-brand-blue'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-l-4 border-transparent'
                        }`}
                        onClick={() => setIsInventoryOpen(!isInventoryOpen)}
                    >
                        <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined">inventory_2</span>
                            {t('sidebar.inventory')}
                        </div>
                        <span className={`material-symbols-outlined transition-transform duration-200 ${isInventoryOpen ? 'rotate-180' : ''}`}>
                            expand_more
                        </span>
                    </div>

                    {isInventoryOpen && (
                        <div className="flex flex-col bg-slate-50/50 border-y border-slate-100 py-1">
                            <Link
                                href={route('inventory.index')}
                                className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                    url.startsWith('/inventory')
                                        ? 'text-brand-blue font-bold'
                                        : 'text-slate-500 hover:text-brand-blue hover:bg-brand-blue/5'
                                }`}
                            >
                                Danh sách
                            </Link>
                            {user.role === 'admin' && (
                                <>
                                    <Link
                                        href={route('brands.index')}
                                        className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                            url.startsWith('/brands')
                                                ? 'text-brand-blue font-bold'
                                                : 'text-slate-500 hover:text-brand-blue hover:bg-brand-blue/5'
                                        }`}
                                    >
                                        Thương hiệu
                                    </Link>
                                    <Link
                                        href={route('categories.index')}
                                        className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                            url.startsWith('/categories')
                                                ? 'text-brand-blue font-bold'
                                                : 'text-slate-500 hover:text-brand-blue hover:bg-brand-blue/5'
                                        }`}
                                    >
                                        Danh mục
                                    </Link>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </li>

            <li>
                <div className="flex flex-col">
                    <div
                        className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors duration-200 ease-in-out ${
                            isRetailActive
                                ? 'bg-brand-blue/10 text-brand-blue font-bold border-l-4 border-brand-blue'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-l-4 border-transparent'
                        }`}
                        onClick={() => setIsRetailOpen(!isRetailOpen)}
                    >
                        <div className="flex items-center gap-3">
                            <span className="material-symbols-outlined">point_of_sale</span>
                            Đơn Bán Lẻ
                        </div>
                        <span className={`material-symbols-outlined transition-transform duration-200 ${isRetailOpen ? 'rotate-180' : ''}`}>
                            expand_more
                        </span>
                    </div>

                    {isRetailOpen && (
                        <div className="flex flex-col bg-slate-50/50 border-y border-slate-100 py-1">
                            <Link
                                href={route('retail.index')}
                                className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                    url.startsWith('/retail')
                                        ? 'text-brand-blue font-bold'
                                        : 'text-slate-500 hover:text-brand-blue hover:bg-brand-blue/5'
                                }`}
                            >
                                Danh sách đơn
                            </Link>
                            <Link
                                href={route('customers.index')}
                                className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                    url.startsWith('/customers')
                                        ? 'text-brand-blue font-bold'
                                        : 'text-slate-500 hover:text-brand-blue hover:bg-brand-blue/5'
                                }`}
                            >
                                Khách hàng
                            </Link>
                        </div>
                    )}
                </div>
            </li>

            {user.role === 'admin' && (
                <li>
                    <Link
                        href={route('users.index')}
                        className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                            url.startsWith('/users')
                                ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                        }`}
                    >
                        <span className="material-symbols-outlined">badge</span>
                        {t('sidebar.employees')}
                    </Link>
                </li>
            )}
            <li>
                <Link
                    href={route('profile.edit')}
                    className={`relative flex items-center gap-3 px-4 py-3 transition-colors duration-200 ease-in-out border-l-4 ${
                        url.startsWith('/profile')
                            ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                    }`}
                >
                    <span className="material-symbols-outlined">settings</span>
                    {t('sidebar.settings')}
                </Link>
            </li>
        </ul>
    );

    return (
        <div className="bg-surface text-on-surface antialiased overflow-x-hidden min-h-screen flex">
            <Toaster position="top-center" reverseOrder={false} />

            {/* ===== DESKTOP SIDEBAR ===== */}
            <nav className="bg-white border-r border-slate-200 fixed left-0 top-0 h-full w-sidebar-width hidden md:flex flex-col py-6 z-50 shadow-sm">
                <div className="px-6 mb-8 flex items-center gap-3">
                    <div>
                        <h1 className="font-headline-md text-headline-md font-bold text-brand-navy tracking-wide">
                            WarrantyPro
                        </h1>
                        <p className="font-label-sm text-label-sm text-slate-500">Management System</p>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    <NavItems />
                </div>
            </nav>

            {/* ===== MOBILE SIDEBAR OVERLAY ===== */}
            {isMobileSidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 md:hidden backdrop-blur-sm"
                    onClick={() => setIsMobileSidebarOpen(false)}
                />
            )}

            {/* ===== MOBILE SIDEBAR DRAWER ===== */}
            <nav
                className={`fixed left-0 top-0 h-full w-[280px] bg-white border-r border-slate-200 flex flex-col py-6 z-50 shadow-xl transition-transform duration-300 ease-in-out md:hidden ${
                    isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="px-6 mb-6 flex items-center justify-between">
                    <div>
                        <h1 className="font-headline-md text-headline-md font-bold text-brand-navy tracking-wide">
                            WarrantyPro
                        </h1>
                        <p className="font-label-sm text-label-sm text-slate-500">Management System</p>
                    </div>
                    <button
                        onClick={() => setIsMobileSidebarOpen(false)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
                    >
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto">
                    <NavItems />
                </div>
                {/* User info ở dưới mobile sidebar */}
                <div className="px-4 pt-4 border-t border-slate-100 mt-2">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                        <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-brand-peach/50 shadow-sm shrink-0">
                            <img
                                alt="Profile"
                                className="w-full h-full object-cover"
                                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDNEqE5mCme7rdzYjbXQhUL3KHLHBbTKm5VXm3S65iFdFaRCn9CYPUUlbDfjcqIMByTUeP7xyvi5xHlsU-RGaWwF9AyQJm4Q9MAhiTvdyS-91ULKIlBQOTGk--RnbdeKxO1VfdI3aO4a_wtE1dkjbaxixVIOalhI40YB-vvrr5BgIEJQ4AG4V2HaXF40FBsXZ0GlzFUAInVL6H_puL0Wp49DqCqlOS8tQysr0HUUPOHwlYU0wlN3iQ1"
                            />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-brand-navy truncate">{user.name}</div>
                            <div className="text-xs text-brand-blue font-medium capitalize">{user.role}</div>
                        </div>
                        <Link
                            method="post"
                            as="button"
                            href={route('logout')}
                            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Đăng xuất"
                        >
                            <span className="material-symbols-outlined text-[20px]">logout</span>
                        </Link>
                    </div>
                </div>
            </nav>

            {/* ===== MAIN CONTENT AREA ===== */}
            <div className="flex-1 flex flex-col md:ml-sidebar-width min-h-screen min-w-0 max-w-full">

                {/* ===== TOP NAV BAR ===== */}
                <header className="bg-white/90 backdrop-blur-md border-b border-surface-border fixed top-0 right-0 h-topbar-height z-40 flex items-center justify-between px-4 md:px-gutter w-full md:w-[calc(100%-260px)] ml-auto shadow-sm">
                    <div className="flex items-center gap-3 flex-1">
                        {/* Mobile: hamburger menu */}
                        <button
                            onClick={() => setIsMobileSidebarOpen(true)}
                            className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors -ml-1 shrink-0"
                            aria-label="Mở menu"
                        >
                            <span className="material-symbols-outlined">menu</span>
                        </button>

                        {/* Desktop: search bar */}
                        <div className="relative w-64 hidden sm:block">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                                search
                            </span>
                            <input
                                type="text"
                                className="w-full pl-9 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-full font-body-md text-brand-navy focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition-all"
                                placeholder={t('topbar.search')}
                            />
                        </div>

                        {/* Mobile: Page title area - sẽ bị overridden bởi header prop nếu có */}
                        <div className="sm:hidden flex-1 min-w-0">
                            <span className="text-sm font-bold text-brand-navy truncate">WarrantyPro</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 md:gap-4">
                        <button className="text-slate-400 hover:text-brand-blue transition-colors p-2">
                            <span className="material-symbols-outlined">notifications</span>
                        </button>
                        <button className="text-slate-400 hover:text-brand-blue transition-colors p-2 hidden md:flex">
                            <span className="material-symbols-outlined">help_outline</span>
                        </button>

                        <div
                            className="relative ml-1 flex items-center gap-2 md:gap-3 cursor-pointer group"
                            onClick={() => setShowingNavigationDropdown(!showingNavigationDropdown)}
                        >
                            <div className="text-right hidden sm:block">
                                <div className="text-sm font-bold text-brand-navy">{user.name}</div>
                                <div className="text-xs text-brand-blue font-medium capitalize">{user.role}</div>
                            </div>
                            <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-brand-peach/50 shadow-sm shrink-0">
                                <img
                                    alt="Profile"
                                    className="w-full h-full object-cover"
                                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDNEqE5mCme7rdzYjbXQhUL3KHLHBbTKm5VXm3S65iFdFaRCn9CYPUUlbDfjcqIMByTUeP7xyvi5xHlsU-RGaWwF9AyQJm4Q9MAhiTvdyS-91ULKIlBQOTGk--RnbdeKxO1VfdI3aO4a_wtE1dkjbaxixVIOalhI40YB-vvrr5BgIEJQ4AG4V2HaXF40FBsXZ0GlzFUAInVL6H_puL0Wp49DqCqlOS8tQysr0HUUPOHwlYU0wlN3iQ1"
                                />
                            </div>

                            {/* Dropdown Menu */}
                            {showingNavigationDropdown && (
                                <div className="absolute right-0 top-12 mt-2 w-48 bg-white border border-slate-100 rounded-xl shadow-lg py-2 z-50">
                                    <Link href={route('profile.edit')} className="flex items-center gap-2 px-4 py-2 text-sm text-brand-navy hover:bg-slate-50 font-medium">
                                        <span className="material-symbols-outlined text-[18px] text-slate-400">person</span>
                                        Hồ sơ cá nhân
                                    </Link>
                                    <Link method="post" as="button" href={route('logout')} className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-brand-rose hover:bg-rose-50 font-medium mt-1">
                                        <span className="material-symbols-outlined text-[18px]">logout</span>
                                        Đăng xuất
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* ===== MAIN CANVAS ===== */}
                <main className="flex-1 mt-topbar-height p-4 md:p-gutter lg:p-margin bg-surface min-w-0 max-w-full pb-20 md:pb-8">
                    {header && (
                        <div className="mb-4 md:mb-section-gap">
                            {header}
                        </div>
                    )}
                    {children}
                </main>

                {/* ===== BOTTOM NAVIGATION (Mobile Only) ===== */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 flex items-center justify-around px-2 py-1 shadow-[0_-2px_12px_rgba(0,0,0,0.08)]">
                    <Link
                        href={route('dashboard')}
                        className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] transition-colors ${
                            url.startsWith('/dashboard')
                                ? 'text-brand-blue'
                                : 'text-slate-400'
                        }`}
                    >
                        <span className={`material-symbols-outlined text-[24px] ${url.startsWith('/dashboard') ? 'filled' : ''}`}>
                            dashboard
                        </span>
                        <span className="text-[10px] font-semibold">Trang chủ</span>
                    </Link>

                    <Link
                        href={route('tickets.index')}
                        className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] transition-colors ${
                            url.startsWith('/tickets')
                                ? 'text-brand-blue'
                                : 'text-slate-400'
                        }`}
                    >
                        <span className={`material-symbols-outlined text-[24px] ${url.startsWith('/tickets') ? 'filled' : ''}`}>
                            handyman
                        </span>
                        <span className="text-[10px] font-semibold">Bảo hành</span>
                    </Link>

                    <Link
                        href={route('schedule.mine')}
                        className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] transition-colors ${
                            url === '/schedule'
                                ? 'text-brand-blue'
                                : 'text-slate-400'
                        }`}
                    >
                        <span className={`material-symbols-outlined text-[24px] ${url === '/schedule' ? 'filled' : ''}`}>
                            calendar_today
                        </span>
                        <span className="text-[10px] font-semibold">Lịch</span>
                    </Link>

                    <Link
                        href={route('inventory.index')}
                        className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] transition-colors ${
                            isInventoryActive
                                ? 'text-brand-blue'
                                : 'text-slate-400'
                        }`}
                    >
                        <span className={`material-symbols-outlined text-[24px] ${isInventoryActive ? 'filled' : ''}`}>
                            inventory_2
                        </span>
                        <span className="text-[10px] font-semibold">Kho</span>
                    </Link>

                    <button
                        onClick={() => setIsMobileSidebarOpen(true)}
                        className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl min-w-[56px] transition-colors text-slate-400`}
                    >
                        <span className="material-symbols-outlined text-[24px]">more_horiz</span>
                        <span className="text-[10px] font-semibold">Thêm</span>
                    </button>
                </nav>
            </div>
        </div>
    );
}
