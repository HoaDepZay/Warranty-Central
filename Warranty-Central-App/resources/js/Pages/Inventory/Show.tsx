import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';

dayjs.extend(relativeTime);

interface Warehouse {
    id: number;
    name: string;
    location: string;
    pivot?: {
        stock: number;
    };
}

interface PartTransaction {
    id: number;
    type: 'in' | 'out' | 'adjustment' | 'transfer';
    quantity: number;
    description: string | null;
    created_at: string;
    user: { id: number; name: string };
    ticket?: { id: number; ticket_code: string };
    warehouse?: { id: number; name: string };
    to_warehouse?: { id: number; name: string };
}

interface Part {
    id: number;
    sku: string;
    name: string;
    brand: string | null;
    image_url: string | null;
    price: string;
    cost_price: string;
    min_stock_level: number;
    warehouses: Warehouse[];
    transactions: PartTransaction[];
}

interface ShowProps extends PageProps {
    part: Part;
    warehouses: Warehouse[];
    errors?: Record<string, string>;
}

export default function Show({ part, warehouses, errors }: ShowProps) {
    const { t } = useTranslation();
    const totalStock = part.warehouses.reduce((sum, w) => sum + (w.pivot?.stock || 0), 0);
    const isOutOfStock = totalStock <= 0;
    const isLowStock = totalStock <= part.min_stock_level && !isOutOfStock;

    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const { data, setData, post, processing, reset, clearErrors } = useForm({
        type: 'in',
        quantity: 1,
        warehouse_id: warehouses.length > 0 ? warehouses[0].id : '',
        to_warehouse_id: '',
        description: ''
    });

    const handleAdjustSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('inventory.adjust-stock', part.id), {
            onSuccess: () => {
                setIsModalOpen(false);
                reset();
            }
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`${t('inventory.part_details')}: ${part.name}`} />

            <div className="max-w-5xl mx-auto flex flex-col gap-section-gap relative">
                {/* Header with Breadcrumb */}
                <div>
                    <div className="flex items-center gap-2 text-secondary mb-2">
                        <Link href={route('inventory.index')} className="hover:text-primary transition-colors">{t('sidebar.inventory')}</Link>
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        <span className="text-on-surface font-medium">{part.sku}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="font-headline-lg text-headline-lg text-on-surface">
                                {part.name}
                                {part.brand && <span className="ml-3 text-body-md text-secondary font-normal border border-surface-border px-2 py-1 rounded bg-surface">{part.brand}</span>}
                            </h2>
                        </div>
                        <div className="flex gap-3">
                            <Link href={route('inventory.edit', part.id)} className="flex items-center gap-2 px-4 py-2 border border-surface-border text-on-surface rounded hover:bg-row-hover transition-colors font-label-caps text-label-caps">
                                <span className="material-symbols-outlined text-[18px]">edit</span>
                                {t('inventory.edit_part')}
                            </Link>
                            <button 
                                onClick={() => { clearErrors(); setIsModalOpen(true); }}
                                className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-label-caps text-label-caps"
                            >
                                <span className="material-symbols-outlined text-[18px]">add</span>
                                {t('inventory.adjust_stock')}
                            </button>
                        </div>
                    </div>
                </div>

                {/* MODAL Overlay */}
                {isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                        <div className="bg-surface-container-lowest w-full max-w-md rounded-xl shadow-lg border border-surface-border p-6 relative">
                            <button 
                                onClick={() => setIsModalOpen(false)}
                                className="absolute top-4 right-4 text-secondary hover:text-on-surface transition-colors"
                            >
                                <span className="material-symbols-outlined">close</span>
                            </button>
                            
                            <h3 className="font-headline-md text-headline-md mb-6 text-on-surface">{t('inventory.adjust_stock')}</h3>
                            
                            <form onSubmit={handleAdjustSubmit} className="flex flex-col gap-4">
                                <div>
                                    <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.transaction_type')}</label>
                                    <SelectInput 
                                        value={data.type}
                                        onChange={val => setData('type', val as 'in' | 'out' | 'adjustment' | 'transfer')}
                                        options={[
                                            { value: 'in', label: t('inventory.stock_in') },
                                            { value: 'out', label: t('inventory.stock_out') },
                                            { value: 'transfer', label: t('inventory.transfer') },
                                            { value: 'adjustment', label: t('inventory.adjustment') },
                                        ]}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block font-label-md text-label-md text-secondary mb-1">
                                            {data.type === 'transfer' ? t('inventory.from_warehouse') : t('inventory.warehouse')}
                                        </label>
                                        <SelectInput 
                                            value={data.warehouse_id}
                                            onChange={val => setData('warehouse_id', val.toString())}
                                            options={warehouses.map(w => ({
                                                value: w.id.toString(),
                                                label: w.name
                                            }))}
                                        />
                                    </div>
                                    <div>
                                        <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.quantity')}</label>
                                        <input 
                                            type="number" 
                                            min="1"
                                            value={data.quantity}
                                            onChange={e => setData('quantity', parseInt(e.target.value) || 1)}
                                            className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                        />
                                    </div>
                                </div>

                                {data.type === 'transfer' && (
                                    <div>
                                        <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.to_warehouse')}</label>
                                        <SelectInput 
                                            value={data.to_warehouse_id}
                                            onChange={val => setData('to_warehouse_id', val.toString())}
                                            placeholder="Select destination..."
                                            options={warehouses.map(w => ({
                                                value: w.id.toString(),
                                                label: w.name,
                                                disabled: w.id.toString() === data.warehouse_id.toString()
                                            }))}
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.description')}</label>
                                    <input 
                                        type="text" 
                                        value={data.description}
                                        onChange={e => setData('description', e.target.value)}
                                        placeholder={t('inventory.reason_optional')}
                                        className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    />
                                </div>

                                {errors?.error && (
                                    <div className="text-error-rose text-sm bg-error-container/10 p-2 rounded">
                                        {errors.error}
                                    </div>
                                )}

                                <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-surface-border">
                                    <button 
                                        type="button" 
                                        onClick={() => setIsModalOpen(false)}
                                        className="px-4 py-2 border border-surface-border rounded hover:bg-row-hover transition-colors font-medium text-secondary"
                                    >
                                        {t('common.cancel')}
                                    </button>
                                    <button 
                                        type="submit" 
                                        disabled={processing}
                                        className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-medium disabled:opacity-50"
                                    >
                                        {t('inventory.confirm')}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
                    {/* Part Information Card */}
                    <div className="md:col-span-1 bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-6">
                        <div className="aspect-square bg-surface-container rounded-lg overflow-hidden flex items-center justify-center border border-surface-border">
                            {part.image_url ? (
                                <img src={part.image_url} alt={part.name} className="w-full h-full object-cover" />
                            ) : (
                                <span className="material-symbols-outlined text-gray-400 text-6xl">image</span>
                            )}
                        </div>

                        <div>
                            <h3 className="font-headline-md text-[18px] text-on-surface mb-4">{t('inventory.part_details')}</h3>
                            <div className="flex flex-col gap-3">
                                <div className="flex justify-between border-b border-surface-border pb-2">
                                    <span className="text-secondary">SKU</span>
                                    <span className="text-on-surface font-medium">{part.sku}</span>
                                </div>
                                <div className="flex justify-between border-b border-surface-border pb-2">
                                    <span className="text-secondary">{t('inventory.selling_price')}</span>
                                    <span className="text-on-surface font-medium">
                                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseFloat(part.price))}
                                    </span>
                                </div>
                                <div className="flex justify-between border-b border-surface-border pb-2">
                                    <span className="text-secondary">{t('inventory.cost_price')}</span>
                                    <span className="text-on-surface font-medium">
                                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(parseFloat(part.cost_price))}
                                    </span>
                                </div>
                                <div className="flex flex-col border-b border-surface-border pb-2">
                                    <div className="flex justify-between mb-2">
                                        <span className="text-secondary">{t('inventory.total_stock')}</span>
                                        <span className={`font-bold ${isOutOfStock ? 'text-error-rose' : isLowStock ? 'text-warning-amber' : 'text-success-mint'}`}>
                                            {totalStock} {t('inventory.units')}
                                        </span>
                                    </div>
                                    <div className="pl-2 border-l-2 border-surface-border flex flex-col gap-1 text-sm">
                                        {part.warehouses.map(w => (
                                            <div key={w.id} className="flex justify-between text-secondary">
                                                <span>{w.name}</span>
                                                <span className="text-on-surface font-medium">{w.pivot?.stock || 0}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex justify-between pb-2">
                                    <span className="text-secondary">{t('inventory.min_level_alert')}</span>
                                    <span className="text-on-surface">{part.min_stock_level} {t('inventory.units')}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Transaction History */}
                    <div className="md:col-span-2 bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden flex flex-col h-full">
                        <div className="p-6 border-b border-surface-border flex justify-between items-center bg-surface">
                            <h3 className="font-headline-md text-[18px] text-on-surface">{t('inventory.transaction_history')}</h3>
                            <button className="text-secondary hover:text-primary"><span className="material-symbols-outlined">filter_list</span></button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-surface-container-low border-b border-surface-border text-label-caps font-label-caps text-secondary">
                                        <th className="p-4 font-medium whitespace-nowrap">{t('inventory.date')}</th>
                                        <th className="p-4 font-medium whitespace-nowrap">{t('inventory.type_location')}</th>
                                        <th className="p-4 font-medium whitespace-nowrap">{t('inventory.qty')}</th>
                                        <th className="p-4 font-medium whitespace-nowrap">{t('inventory.by_user')}</th>
                                        <th className="p-4 font-medium whitespace-nowrap">{t('inventory.description')}</th>
                                    </tr>
                                </thead>
                                <tbody className="font-body-sm text-[13px]">
                                    {part.transactions.map(tx => {
                                        let badgeColor = 'bg-secondary text-white';
                                        let typeLabel = t('inventory.adjustment');

                                        if (tx.type === 'in') {
                                            badgeColor = 'bg-success-mint/10 text-success-mint border border-success-mint/20';
                                            typeLabel = t('inventory.stock_in');
                                        } else if (tx.type === 'out') {
                                            badgeColor = 'bg-error-rose/10 text-error-rose border border-error-rose/20';
                                            typeLabel = t('inventory.stock_out');
                                        } else if (tx.type === 'transfer') {
                                            badgeColor = 'bg-primary/10 text-primary border border-primary/20';
                                            typeLabel = t('inventory.transfer');
                                        }

                                        return (
                                            <tr key={tx.id} className="border-b border-surface-border hover:bg-row-hover transition-colors">
                                                <td className="p-4 text-secondary whitespace-nowrap">{dayjs(tx.created_at).format('MMM D, YYYY HH:mm')}</td>
                                                <td className="p-4 whitespace-nowrap">
                                                    <span className={`px-2 py-1 rounded text-[11px] font-bold uppercase tracking-wider ${badgeColor}`}>
                                                        {typeLabel}
                                                    </span>
                                                    <div className="text-[11px] text-secondary mt-1 max-w-[120px] truncate">
                                                        {tx.type === 'transfer' ? `${tx.warehouse?.name} → ${tx.to_warehouse?.name}` : tx.warehouse?.name}
                                                    </div>
                                                </td>
                                                <td className={`p-4 font-bold ${tx.quantity > 0 ? 'text-success-mint' : 'text-error-rose'}`}>
                                                    {tx.quantity > 0 ? '+' : ''}{tx.quantity}
                                                </td>
                                                <td className="p-4 text-on-surface font-medium whitespace-nowrap">{tx.user.name}</td>
                                                <td className="p-4 text-secondary">
                                                    {tx.description || '-'}
                                                    {tx.ticket && (
                                                        <span className="block text-[11px] text-primary mt-0.5">
                                                            Case #{tx.ticket.ticket_code}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}

                                    {part.transactions.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="p-8 text-center text-secondary">
                                                {t('inventory.no_transactions')}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
