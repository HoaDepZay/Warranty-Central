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
            <nav className="bg-surface dark:bg-inverse-surface border-r border-surface-border dark:border-outline-variant fixed left-0 top-0 h-full w-sidebar-width hidden md:flex flex-col py-6 z-50">
                <div className="px-6 mb-8 flex items-center gap-3">
                    <img
                        alt="WarrantyPro Logo"
                        className="w-8 h-8 rounded-DEFAULT object-contain"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAfiKBKgUb2eHIMWgepJ4PdRbWm4BfS69w7NVl-bour7JtGhuWVQe5nD1QBfUIlOBnpp3e_i2x6l9UVqI_etsR-PXLfaakjIe_BhMKYydBYDisJ2t7ypr87K5vahQgMOscxDKE_BqYR6Lfd7D5541dbaihsxIJlYtZW87-6jVAdyQnL9W8a3Xa6RKVh2K96Q8Zge39djkId_BIT4Icbm8FeEvD5i4E23fRJb8A4_F4V9N5tk3js6gzj"
                    />
                    <div>
                        <h1 className="font-headline-md text-headline-md font-bold text-primary dark:text-inverse-primary">
                            WarrantyPro
                        </h1>
                        <p className="font-label-sm text-label-sm text-secondary">Management System</p>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    <ul className="space-y-1 font-body-md text-body-md font-label-caps text-label-caps">
                        <li>
                            <Link
                                href={route('dashboard')}
                                className={`relative flex items-center gap-3 px-4 py-3 transition-all duration-200 ease-in-out ${
                                    url.startsWith('/dashboard')
                                        ? 'bg-primary/5 text-primary font-semibold border-l-4 border-primary'
                                        : 'text-secondary hover:bg-row-hover dark:hover:bg-on-surface-variant/10'
                                }`}
                            >
                                <span className="material-symbols-outlined">dashboard</span>
                                {t('sidebar.dashboard')}
                            </Link>
                        </li>
                        <li>
                            <Link
                                href={route('tickets.index')}
                                className={`flex items-center gap-3 px-4 py-3 transition-colors duration-200 ease-in-out ${
                                    url.startsWith('/tickets')
                                        ? 'bg-primary/10 text-primary font-medium'
                                        : 'text-on-surface-variant hover:bg-surface-variant hover:text-on-surface'
                                }`}
                            >
                                <span className={`material-symbols-outlined ${url.startsWith('/tickets') ? 'filled' : ''}`}>handyman</span>
                                <span>Đơn bảo hành</span>
                            </Link>
                        </li>
                        <li>
                            <div className="flex flex-col">
                                <div 
                                    className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors duration-200 ease-in-out ${
                                        isInventoryActive
                                            ? 'bg-primary/5 text-primary font-semibold border-l-4 border-primary'
                                            : 'text-secondary hover:bg-row-hover dark:hover:bg-on-surface-variant/10 border-l-4 border-transparent'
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
                                    <div className="flex flex-col bg-surface-container-lowest/50 py-1">
                                        <Link
                                            href={route('inventory.index')}
                                            className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                                url.startsWith('/inventory')
                                                    ? 'text-primary font-semibold'
                                                    : 'text-secondary hover:text-primary hover:bg-row-hover'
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
                                                            ? 'text-primary font-semibold'
                                                            : 'text-secondary hover:text-primary hover:bg-row-hover'
                                                    }`}
                                                >
                                                    Thương hiệu
                                                </Link>
                                                <Link
                                                    href={route('categories.index')}
                                                    className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                                        url.startsWith('/categories')
                                                            ? 'text-primary font-semibold'
                                                            : 'text-secondary hover:text-primary hover:bg-row-hover'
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
                                            ? 'bg-primary/5 text-primary font-semibold border-l-4 border-primary'
                                            : 'text-secondary hover:bg-row-hover dark:hover:bg-on-surface-variant/10 border-l-4 border-transparent'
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
                                    <div className="flex flex-col bg-surface-container-lowest/50 py-1">
                                        <Link
                                            href={route('retail.index')}
                                            className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                                url.startsWith('/retail')
                                                    ? 'text-primary font-semibold'
                                                    : 'text-secondary hover:text-primary hover:bg-row-hover'
                                            }`}
                                        >
                                            Danh sách đơn
                                        </Link>
                                        <Link
                                            href={route('customers.index')}
                                            className={`relative flex items-center gap-3 px-4 py-2 pl-12 transition-all duration-200 ease-in-out text-sm ${
                                                url.startsWith('/customers')
                                                    ? 'text-primary font-semibold'
                                                    : 'text-secondary hover:text-primary hover:bg-row-hover'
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
                                            ? 'bg-primary/5 text-primary font-semibold border-primary'
                                            : 'text-secondary hover:bg-row-hover dark:hover:bg-on-surface-variant/10 border-transparent'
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
                                className={`flex items-center gap-3 px-4 py-3 transition-colors duration-200 ease-in-out ${
                                    url.startsWith('/profile')
                                        ? 'bg-primary/5 text-primary font-semibold border-l-4 border-primary'
                                        : 'text-secondary hover:bg-row-hover dark:hover:bg-on-surface-variant/10'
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
            <div className="flex-1 flex flex-col md:ml-sidebar-width min-h-screen">
                {/* TopNavBar */}
                <header className="bg-surface/80 dark:bg-inverse-surface/80 backdrop-blur-md border-b border-surface-border dark:border-outline-variant fixed top-0 right-0 h-topbar-height z-40 flex items-center justify-between px-gutter w-full md:w-[calc(100%-260px)] ml-auto">
                    <div className="flex items-center gap-4 flex-1">
                        <div className="relative w-64 hidden sm:block">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-sm">
                                search
                            </span>
                            <input
                                type="text"
                                className="w-full pl-9 pr-4 py-1.5 bg-surface-container-low border border-surface-border rounded-DEFAULT font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                placeholder={t('topbar.search')}
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <button className="text-on-surface-variant dark:text-surface-variant hover:text-primary transition-colors">
                            <span className="material-symbols-outlined">notifications</span>
                        </button>
                        <button className="text-on-surface-variant dark:text-surface-variant hover:text-primary transition-colors">
                            <span className="material-symbols-outlined">help_outline</span>
                        </button>
                        
                        <div className="relative ml-2 flex items-center gap-2 cursor-pointer group" onClick={() => setShowingNavigationDropdown(!showingNavigationDropdown)}>
                            <div className="text-right hidden sm:block">
                                <div className="text-sm font-semibold">{user.name}</div>
                                <div className="text-xs text-gray-500 capitalize">{user.role}</div>
                            </div>
                            <div className="w-8 h-8 rounded-full overflow-hidden border border-surface-border">
                                <img
                                    alt="Profile"
                                    className="w-full h-full object-cover"
                                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuDNEqE5mCme7rdzYjbXQhUL3KHLHBbTKm5VXm3S65iFdFaRCn9CYPUUlbDfjcqIMByTUeP7xyvi5xHlsU-RGaWwF9AyQJm4Q9MAhiTvdyS-91ULKIlBQOTGk--RnbdeKxO1VfdI3aO4a_wtE1dkjbaxixVIOalhI40YB-vvrr5BgIEJQ4AG4V2HaXF40FBsXZ0GlzFUAInVL6H_puL0Wp49DqCqlOS8tQysr0HUUPOHwlYU0wlN3iQ1"
                                />
                            </div>
                            
                            {/* Dropdown Menu */}
                            {showingNavigationDropdown && (
                                <div className="absolute right-0 top-10 mt-2 w-48 bg-white border border-gray-200 rounded-md shadow-lg py-1 z-50">
                                    <Link href={route('profile.edit')} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                        Profile
                                    </Link>
                                    <Link method="post" as="button" href={route('logout')} className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                        Log Out
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                {/* Main Canvas */}
                <main className="flex-1 mt-topbar-height p-gutter md:p-margin bg-surface">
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
