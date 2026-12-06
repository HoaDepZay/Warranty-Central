import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useTranslation } from 'react-i18next';
import { useState, FormEvent } from 'react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import SelectInput from '@/Components/SelectInput';

dayjs.extend(relativeTime);

interface Part {
    id: number;
    sku: string;
    name: string;
    item_type?: string;
    is_published?: boolean;
    brand: { id: number; name: string } | null;
    category: { id: number; name: string } | null;
    unit: { id: number; name: string; short_name: string | null } | null;
    image_url: string | null;
    price: string;
    cost_price: string;
    total_stock: number;
    min_stock_level: number;
    is_active: boolean;
    is_serialized: boolean;
}

interface PartTransaction {
    id: number;
    part_id: number;
    user_id: number;
    ticket_id: number | null;
    type: 'in' | 'out' | 'adjustment';
    quantity: number;
    description: string | null;
    created_at: string;
    part: Part;
    user: { id: number; name: string; role: string };
    ticket?: { id: number; ticket_code: string };
}

interface InventoryProps extends PageProps {
    parts: {
        data: Part[];
        links: { url: string | null; label: string; active: boolean }[];
        current_page?: number;
        last_page?: number;
        from?: number | null;
        to?: number | null;
        total?: number;
    };
    recentLogs: PartTransaction[];
    filters: { 
        search: string | null; 
        brand_id: string | null; 
        category_id: string | null;
        warehouse_id: string | null;
        price_range: string | null;
        item_type: string | null;
    };
    brands: { id: number; name: string }[];
    categories: { id: number; name: string }[];
    warehouses: { id: number; name: string }[];
}

const ITEM_TYPE_LABELS: Record<string, string> = {
    device: 'Thiết bị',
    component: 'Linh kiện',
    accessory: 'Phụ kiện',
    other: 'Khác',
};

export default function Index({ parts, recentLogs, filters, brands, categories, warehouses }: InventoryProps) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search || '');
    const [brandId, setBrandId] = useState(filters.brand_id || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [warehouseId, setWarehouseId] = useState(filters.warehouse_id || '');
    const [priceRange, setPriceRange] = useState(filters.price_range || '');
    const [itemType, setItemType] = useState(filters.item_type || '');

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(route('inventory.index'), { 
            search, 
            brand_id: brandId, 
            category_id: categoryId,
            warehouse_id: warehouseId,
            price_range: priceRange,
            item_type: itemType,
        }, { preserveState: true });
    };

    const handleFilterChange = (field: 'brand_id' | 'category_id' | 'warehouse_id' | 'price_range' | 'item_type', val: string) => {
        if (field === 'brand_id') setBrandId(val);
        if (field === 'category_id') setCategoryId(val);
        if (field === 'warehouse_id') setWarehouseId(val);
        if (field === 'price_range') setPriceRange(val);
        if (field === 'item_type') setItemType(val);
        
        router.get(route('inventory.index'), { 
            search, 
            brand_id: field === 'brand_id' ? val : brandId,
            category_id: field === 'category_id' ? val : categoryId,
            warehouse_id: field === 'warehouse_id' ? val : warehouseId,
            price_range: field === 'price_range' ? val : priceRange,
            item_type: field === 'item_type' ? val : itemType,
        }, { preserveState: true });
    };

    return (
        <AuthenticatedLayout>
            <Head title={t('sidebar.inventory')} />

            <div className="max-w-[1600px] mx-auto flex flex-col gap-section-gap">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-margin">
                    <div>
                        <h2 className="font-headline-lg text-headline-lg text-on-surface">{t('inventory.title')}</h2>
                        <p className="font-body-md text-body-md text-secondary mt-1">{t('inventory.subtitle')}</p>
                    </div>
                    <div className="flex gap-3">
                        <button className="flex items-center gap-2 px-4 py-2 border border-primary text-primary rounded bg-transparent hover:bg-primary/5 transition-colors font-label-caps text-label-caps">
                            <span className="material-symbols-outlined text-[18px]">download</span>
                            {t('inventory.export')}
                        </button>
                        <Link href={route('transfers.index')} className="flex items-center gap-2 px-4 py-2 border border-surface-border text-on-surface rounded bg-transparent hover:bg-row-hover transition-colors font-label-caps text-label-caps">
                            <span className="material-symbols-outlined text-[18px]">local_shipping</span>
                            {t('inventory.transfer_tickets')}
                        </Link>
                        <Link href={route('warehouses.index')} className="flex items-center gap-2 px-4 py-2 border border-surface-border text-on-surface rounded bg-transparent hover:bg-row-hover transition-colors font-label-caps text-label-caps">
                            <span className="material-symbols-outlined text-[18px]">warehouse</span>
                            {t('inventory.manage_warehouses')}
                        </Link>
                        <Link href={route('inventory.create')} className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-label-caps text-label-caps">
                            <span className="material-symbols-outlined text-[18px]">add</span>
                            {t('inventory.add_part')}
                        </Link>
                    </div>
                </div>

                {/* Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-gutter">
                    {/* Main Table Area */}
                    <div className="lg:col-span-3 bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden flex flex-col h-[700px]">
                        <div className="p-4 border-b border-surface-border flex flex-col gap-3 bg-surface">
                            <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-3 w-full">
                                <div className="relative min-w-[200px] flex-1">
                                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-sm">
                                        search
                                    </span>
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="w-full pl-9 pr-4 py-2 bg-surface-container-low border border-surface-border rounded-DEFAULT font-body-md text-body-md focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all"
                                        placeholder={t('inventory.search_placeholder')}
                                    />
                                </div>
                                <div className="w-36">
                                    <SelectInput 
                                        value={itemType}
                                        onChange={val => handleFilterChange('item_type', val.toString())}
                                        placeholder="Nhóm hàng"
                                        className="w-full"
                                        options={[
                                            { value: '', label: 'Tất cả nhóm' },
                                            { value: 'device', label: 'Thiết bị' },
                                            { value: 'component', label: 'Linh kiện' },
                                            { value: 'accessory', label: 'Phụ kiện' },
                                            { value: 'other', label: 'Khác' },
                                        ]}
                                    />
                                </div>
                                <div className="w-36">
                                    <SelectInput 
                                        value={warehouseId}
                                        onChange={val => handleFilterChange('warehouse_id', val.toString())}
                                        placeholder="Kho hàng"
                                        className="w-full"
                                        options={[{ value: '', label: 'Tất cả kho' }, ...warehouses.map(w => ({ value: w.id.toString(), label: w.name }))]}
                                    />
                                </div>
                                <div className="w-36">
                                    <SelectInput 
                                        value={categoryId}
                                        onChange={val => handleFilterChange('category_id', val.toString())}
                                        placeholder="Danh mục"
                                        className="w-full"
                                        options={[{ value: '', label: 'Tất cả DM' }, ...categories.map(c => ({ value: c.id.toString(), label: c.name }))]}
                                    />
                                </div>
                                <div className="w-36">
                                    <SelectInput 
                                        value={brandId}
                                        onChange={val => handleFilterChange('brand_id', val.toString())}
                                        placeholder="Thương hiệu"
                                        className="w-full"
                                        options={[{ value: '', label: 'Tất cả hãng' }, ...brands.map(b => ({ value: b.id.toString(), label: b.name }))]}
                                    />
                                </div>
                                <div className="w-40">
                                    <SelectInput 
                                        value={priceRange}
                                        onChange={val => handleFilterChange('price_range', val.toString())}
                                        placeholder="Mức giá"
                                        className="w-full"
                                        options={[
                                            { value: '', label: 'Mọi mức giá' },
                                            { value: '0-1m', label: 'Dưới 1 triệu' },
                                            { value: '1m-5m', label: '1 - 5 triệu' },
                                            { value: '5m+', label: 'Trên 5 triệu' },
                                        ]}
                                    />
                                </div>
                            </form>
                        </div>
                        <div className="overflow-auto flex-1">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-surface border-b border-surface-border sticky top-0 z-10 shadow-sm">
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.image')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.sku')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.name')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">Thương hiệu</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.stock_level')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.price')}</th>
                                    </tr>
                                </thead>
                                <tbody className="font-data-tabular text-data-tabular">
                                    {parts.data.map(part => {
                                        const stock = part.total_stock || 0;
                                        const isOutOfStock = stock <= 0;
                                        const isLowStock = stock <= part.min_stock_level && !isOutOfStock;
                                        const isNormalStock = !isOutOfStock && !isLowStock;

                                        return (
                                            <tr 
                                                key={part.id} 
                                                onClick={() => router.visit(route('inventory.show', part.id))}
                                                className={`border-b border-surface-border transition-colors cursor-pointer ${isOutOfStock ? 'bg-error-container/10' : 'hover:bg-row-hover'}`}
                                            >
                                                <td className="p-4" onClick={(e) => e.stopPropagation()}>
                                                    <div className="w-10 h-10 rounded bg-gray-200 overflow-hidden flex items-center justify-center">
                                                        {part.image_url ? (
                                                            <img src={part.image_url} alt={part.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <span className="material-symbols-outlined text-gray-400">image</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className={`p-4 ${isOutOfStock ? 'text-on-surface-variant opacity-70' : 'text-on-surface-variant'}`}>{part.sku}</td>
                                                <td className={`p-4 font-medium flex flex-col justify-center h-[73px] ${isOutOfStock ? 'text-on-surface opacity-70' : 'text-on-surface'}`}>
                                                    <div className="flex items-center gap-2">
                                                        <span>{part.name} {!part.is_active && <span className="text-xs text-error-rose ml-1">(Ngừng KD)</span>}</span>
                                                        {isOutOfStock && <span className="px-2 py-0.5 rounded bg-error-rose/10 text-error-rose font-label-caps text-[10px]">{t('inventory.out_of_stock_badge')}</span>}
                                                    </div>
                                                    <div className="flex gap-1.5 items-center text-label-sm text-secondary font-normal mt-1 flex-wrap">
                                                        {part.item_type && (
                                                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded border border-blue-200/60 font-medium">
                                                                {ITEM_TYPE_LABELS[part.item_type] || part.item_type}
                                                            </span>
                                                        )}
                                                        {part.category && <span className="px-2 py-0.5 bg-surface-variant rounded">{part.category.name}</span>}
                                                        {part.is_serialized && <span className="px-2 py-0.5 bg-primary/10 text-primary rounded border border-primary/20">SN</span>}
                                                        {part.is_published && <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200/60">Web</span>}
                                                    </div>
                                                </td>
                                                <td className={`p-4 ${isOutOfStock ? 'text-on-surface-variant opacity-70' : 'text-on-surface-variant'}`}>
                                                    {part.brand ? part.brand.name : '-'}
                                                </td>
                                                <td className="p-4">
                                                    <div className={`flex items-center gap-2 ${isOutOfStock ? 'text-error-rose' : ''}`}>
                                                        {isOutOfStock && <span className="material-symbols-outlined text-[16px]">error</span>}
                                                        {isLowStock && <span className="w-2 h-2 rounded-full bg-warning-amber"></span>}
                                                        {isNormalStock && <span className="w-2 h-2 rounded-full bg-success-mint"></span>}
                                                        
                                                        <span className={isLowStock ? 'text-warning-amber font-medium' : ''}>
                                                            {stock} {part.unit?.name || t('inventory.units')}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className={`p-4 ${isOutOfStock ? 'text-on-surface-variant opacity-70' : 'text-on-surface-variant'}`}>
                                                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseFloat(part.price))}
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {parts.data.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="p-8 text-center text-secondary">
                                                {t('inventory.no_parts_found')}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Bar */}
                        {parts.links && parts.links.length > 3 && (
                            <div className="px-4 py-3 border-t border-surface-border bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                                <div className="text-xs text-secondary">
                                    Hiển thị <span className="font-semibold text-on-surface">{parts.from ?? 0}</span> – <span className="font-semibold text-on-surface">{parts.to ?? 0}</span> trong tổng số <span className="font-semibold text-on-surface">{parts.total ?? parts.data.length}</span> sản phẩm
                                </div>
                                <div className="flex items-center gap-1 flex-wrap">
                                    {parts.links.map((link, index) => {
                                        const label = link.label
                                            .replace('&laquo; Previous', '« Trước')
                                            .replace('Next &raquo;', 'Sau »');
                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={index}
                                                    className="px-2.5 py-1 text-xs rounded border border-surface-border text-secondary/50 bg-surface-container-low cursor-not-allowed"
                                                    dangerouslySetInnerHTML={{ __html: label }}
                                                />
                                            );
                                        }
                                        return (
                                            <Link
                                                key={index}
                                                href={link.url}
                                                preserveState
                                                className={`px-2.5 py-1 text-xs rounded border transition-colors ${
                                                    link.active
                                                        ? 'bg-primary text-on-primary border-primary font-semibold'
                                                        : 'bg-surface border-surface-border text-on-surface hover:bg-row-hover'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: label }}
                                            />
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Activity Log Side Panel */}
                    <div className="lg:col-span-1 bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col h-[700px] overflow-hidden">
                        <div className="flex items-center justify-between mb-6 shrink-0">
                            <h3 className="font-headline-md text-headline-md text-on-surface">{t('inventory.activity_log')}</h3>
                            <button className="text-secondary hover:text-primary"><span className="material-symbols-outlined">filter_list</span></button>
                        </div>
                        <div className="flex-1 flex flex-col gap-6 relative before:absolute before:inset-y-0 before:left-2 before:w-[2px] before:bg-surface-border overflow-y-auto pb-6">
                            {recentLogs.map(log => {
                                let badgeColor = 'bg-secondary';
                                let title = t('inventory.stock_adjusted');
                                let quantityStr = `${log.quantity > 0 ? '+' : ''}${log.quantity}`;

                                if (log.type === 'in') {
                                    badgeColor = 'bg-success-mint';
                                    title = t('inventory.stock_added');
                                } else if (log.type === 'out') {
                                    badgeColor = 'bg-error-rose';
                                    title = t('inventory.stock_depleted');
                                }

                                return (
                                    <div key={log.id} className="relative pl-8">
                                        <div className={`absolute left-[3px] top-1 w-[10px] h-[10px] rounded-full ${badgeColor} outline outline-4 outline-surface-container-lowest z-10`}></div>
                                        <p className="font-body-md text-body-md font-medium text-on-surface">{title}</p>
                                        <p className="font-body-sm text-body-sm text-secondary mt-1">
                                            {quantityStr} {log.part.name}
                                            {log.ticket && ` for Case #${log.ticket.ticket_code}`}
                                        </p>
                                        <p className="font-label-sm text-label-sm text-on-surface-variant mt-2">{dayjs(log.created_at).fromNow()}</p>
                                    </div>
                                );
                            })}

                            {recentLogs.length === 0 && (
                                <div className="pl-8 text-sm text-secondary">{t('inventory.no_recent_activity')}</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
