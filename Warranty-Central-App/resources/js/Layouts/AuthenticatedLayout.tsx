import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, useState } from 'react';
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

    const isInventoryActive = url.startsWith('/inventory') || url.startsWith('/brands') || url.startsWith('/categories');
    const [isInventoryOpen, setIsInventoryOpen] = useState(isInventoryActive);

    const isRetailActive = url.startsWith('/retail') || url.startsWith('/customers');
    const [isRetailOpen, setIsRetailOpen] = useState(isRetailActive);

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
    };

    return (
        <div className="bg-surface text-on-surface antialiased overflow-x-hidden min-h-screen flex">
            <Toaster position="top-center" reverseOrder={false} />
            {/* SideNavBar */}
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
                                href={route('support-requests.index')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-colors duration-200 ease-in-out ${
                                    url.startsWith('/support-requests')
                                        ? 'bg-brand-blue/10 text-brand-blue font-bold border-l-4 border-brand-blue'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-l-4 border-transparent'
                                }`}
                            >
                                <span className={`material-symbols-outlined ${url.startsWith('/support-requests') ? 'filled' : ''}`}>support_agent</span>
                                <span>Yêu cầu hỗ trợ</span>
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
                                        <li>
                            <Link
                                href={route('warranty-serials.index')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                    url.startsWith('/warranty-serials')
                                        ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                }`}
                            >
                                <span className="material-symbols-outlined">qr_code_scanner</span>
                                Bảo hành Serial
                            </Link>
                        </li>
                        <li>
                            <Link
                                href={route('commissions.index')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                    url.startsWith('/commissions')
                                        ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                }`}
                            >
                                <span className="material-symbols-outlined">payments</span>
                                Lương & Hoa hồng
                            </Link>
                        </li>

                        <li>
                            <Link
                                href={route('permissions.index')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                    url.startsWith('/permissions')
                                        ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                }`}
                            >
                                <span className="material-symbols-outlined">admin_panel_settings</span>
                                Phân quyền &amp; Ủy quyền
                            </Link>
                        </li>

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

                        <li>
                            <Link
                                href={route('warranty-serials.index')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                    url.startsWith('/warranty-serials')
                                        ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                }`}
                            >
                                <span className="material-symbols-outlined">qr_code_scanner</span>
                                Bảo hành Serial
                            </Link>
                        </li>
                        <li>
                            <Link
                                href={route('commissions.index')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                    url.startsWith('/commissions')
                                        ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                }`}
                            >
                                <span className="material-symbols-outlined">payments</span>
                                Lương & Hoa hồng
                            </Link>
                        </li>

                        <li>
                            <Link
                                href={route('permissions.index')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                    url.startsWith('/permissions')
                                        ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                }`}
                            >
                                <span className="material-symbols-outlined">admin_panel_settings</span>
                                Phân quyền &amp; Ủy quyền
                            </Link>
                        </li>

                        {user.role === 'admin' && (
                            <>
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
                                <li>
                                    <Link
                                        href={route('storefront.settings.edit')}
                                        className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                            url.startsWith('/storefront/settings')
                                                ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                                : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined">storefront</span>
                                        Cấu hình cửa hàng
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={route('storefront.returns.index')}
                                        className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out border-l-4 ${
                                            url.startsWith('/storefront/returns')
                                                ? 'bg-brand-blue/10 text-brand-blue font-bold border-brand-blue'
                                                : 'text-slate-600 hover:bg-slate-50 hover:text-brand-blue border-transparent'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined">assignment_return</span>
                                        Yêu cầu trả hàng
                                    </Link>
                                </li>
                            </>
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
                </div>
            </nav>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col md:ml-sidebar-width min-h-screen min-w-0 max-w-full">
                {/* TopNavBar */}
                <header className="bg-white/90 backdrop-blur-md border-b border-surface-border fixed top-0 right-0 h-topbar-height z-40 flex items-center justify-between px-gutter w-full md:w-[calc(100%-260px)] ml-auto shadow-sm">
                    <div className="flex items-center gap-4 flex-1">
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
                    </div>
                    <div className="flex items-center gap-4">
                        <button className="text-slate-400 hover:text-brand-blue transition-colors">
                            <span className="material-symbols-outlined">notifications</span>
                        </button>
                        <button className="text-slate-400 hover:text-brand-blue transition-colors">
                            <span className="material-symbols-outlined">help_outline</span>
                        </button>
                        
                        <div className="relative ml-2 flex items-center gap-3 cursor-pointer group" onClick={() => setShowingNavigationDropdown(!showingNavigationDropdown)}>
                            <div className="text-right hidden sm:block">
                                <div className="text-sm font-bold text-brand-navy">{user.name}</div>
                                <div className="text-xs text-brand-blue font-medium capitalize">{user.role}</div>
                            </div>
                            <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-brand-peach/50 shadow-sm">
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

                {/* Main Canvas */}
                <main className="flex-1 mt-topbar-height p-gutter md:p-margin bg-surface min-w-0 max-w-full">
                    {header && (
                        <div className="mb-section-gap">
                            {header}
                        </div>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}
