import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useTranslation } from 'react-i18next';
import { useState, FormEvent } from 'react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

interface Part {
    id: number;
    sku: string;
    name: string;
    image_url: string | null;
    price: string;
    cost_price: string;
    stock: number;
    min_stock_level: number;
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
        links: any[];
    };
    recentLogs: PartTransaction[];
    filters: { search: string | null };
}

export default function Index({ parts, recentLogs, filters }: InventoryProps) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search || '');

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(route('inventory.index'), { search }, { preserveState: true, preserveScroll: true });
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
                        <button className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-label-caps text-label-caps">
                            <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
                            {t('inventory.request_stock')}
                        </button>
                    </div>
                </div>

                {/* Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-gutter">
                    {/* Main Table Area */}
                    <div className="lg:col-span-3 bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden flex flex-col h-[700px]">
                        <div className="p-4 border-b border-surface-border flex justify-between items-center bg-surface">
                            <form onSubmit={handleSearch} className="relative w-64">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary">search</span>
                                <input 
                                    className="w-full pl-10 pr-4 py-2 border border-surface-border rounded text-body-md focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all outline-none bg-surface-container-lowest" 
                                    placeholder={t('inventory.search_placeholder')} 
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </form>
                            <div className="flex gap-2">
                                <button className="p-2 text-secondary hover:bg-row-hover rounded transition-colors"><span className="material-symbols-outlined">filter_list</span></button>
                            </div>
                        </div>
                        <div className="overflow-auto flex-1">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-surface border-b border-surface-border sticky top-0 z-10 shadow-sm">
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.image')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.sku')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.name')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.stock_level')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium whitespace-nowrap">{t('inventory.table.price')}</th>
                                        <th className="p-4 font-label-caps text-label-caps text-secondary font-medium text-right whitespace-nowrap">{t('inventory.table.actions')}</th>
                                    </tr>
                                </thead>
                                <tbody className="font-data-tabular text-data-tabular">
                                    {parts.data.map(part => {
                                        const isOutOfStock = part.stock <= 0;
                                        const isLowStock = part.stock <= part.min_stock_level && !isOutOfStock;
                                        const isNormalStock = !isOutOfStock && !isLowStock;

                                        return (
                                            <tr key={part.id} className={`border-b border-surface-border transition-colors ${isOutOfStock ? 'bg-error-container/10' : 'hover:bg-row-hover'}`}>
                                                <td className="p-4">
                                                    <div className="w-10 h-10 rounded bg-gray-200 overflow-hidden flex items-center justify-center">
                                                        {part.image_url ? (
                                                            <img src={part.image_url} alt={part.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <span className="material-symbols-outlined text-gray-400">image</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className={`p-4 ${isOutOfStock ? 'text-on-surface-variant opacity-70' : 'text-on-surface-variant'}`}>{part.sku}</td>
                                                <td className={`p-4 font-medium flex items-center gap-2 ${isOutOfStock ? 'text-on-surface opacity-70' : 'text-on-surface'}`}>
                                                    <Link href={route('inventory.show', part.id)} className="hover:text-primary transition-colors underline-offset-2 hover:underline">
                                                        {part.name}
                                                    </Link>
                                                    {isOutOfStock && <span className="px-2 py-0.5 rounded bg-error-rose/10 text-error-rose font-label-caps text-[10px]">{t('inventory.out_of_stock_badge')}</span>}
                                                </td>
                                                <td className="p-4">
                                                    <div className={`flex items-center gap-2 ${isOutOfStock ? 'text-error-rose' : ''}`}>
                                                        {isOutOfStock && <span className="material-symbols-outlined text-[16px]">error</span>}
                                                        {isLowStock && <span className="w-2 h-2 rounded-full bg-warning-amber"></span>}
                                                        {isNormalStock && <span className="w-2 h-2 rounded-full bg-success-mint"></span>}
                                                        
                                                        <span className={isLowStock ? 'text-warning-amber font-medium' : ''}>
                                                            {part.stock} {t('inventory.units')}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className={`p-4 ${isOutOfStock ? 'text-on-surface-variant opacity-70' : 'text-on-surface-variant'}`}>${parseFloat(part.price).toFixed(2)}</td>
                                                <td className="p-4 text-right">
                                                    <button className="text-primary hover:text-primary-container p-1"><span className="material-symbols-outlined text-[20px]">more_vert</span></button>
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
