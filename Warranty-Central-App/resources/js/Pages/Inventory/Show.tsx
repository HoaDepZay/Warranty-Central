import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';
import { formatCurrency } from '@/utils/format';
import { useStockAdjustment } from './Hooks/useStockAdjustment';
import { useInventoryComputed } from './Hooks/useInventoryComputed';
import { usePartGallery } from './Hooks/usePartGallery';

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
    brand: { id: number; name: string } | null;
    category: { id: number; name: string } | null;
    image_url: string | null;
    price: string;
    cost_price: string;
    min_stock_level: number;
    is_active: boolean;
    is_serialized: boolean;
    description: string | null;
    unit: { id: number; name: string; short_name: string | null } | null;
    supplier: { id: number; name: string } | null;
    warehouses: Warehouse[];
    transactions: PartTransaction[];
    images?: { id: number; image_url: string; is_primary: boolean }[];
}

interface ShowProps extends PageProps {
    part: Part;
    warehouses: Warehouse[];
    errors?: Record<string, string>;
}

export default function Show({ part, warehouses }: ShowProps) {
    const { t } = useTranslation();
    
    // -- Custom Hooks for Business Logic --
    const { totalStock, isOutOfStock, isLowStock } = useInventoryComputed(part);
    const { selectedImage, setSelectedImage } = usePartGallery(part.images, part.image_url);
    const { 
        data, setData, submit, processing, errors: formErrors, 
        isModalOpen, openModal, closeModal 
    } = useStockAdjustment(part.id, warehouses);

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
                            <h2 className="font-headline-lg text-headline-lg text-on-surface flex items-center gap-2">
                                {part.name}
                                {part.is_serialized && <span className="px-2 py-0.5 bg-primary/10 text-primary rounded border border-primary/20 text-sm">Quản lý theo Serial</span>}
                                {!part.is_active && <span className="text-sm text-error-rose font-medium ml-2">(Ngừng kinh doanh)</span>}
                            </h2>
                        </div>
                        <div className="flex gap-3">
                            <Link href={route('inventory.edit', part.id)} className="flex items-center gap-2 px-4 py-2 border border-surface-border text-on-surface rounded hover:bg-row-hover transition-colors font-label-caps text-label-caps">
                                <span className="material-symbols-outlined text-[18px]">edit</span>
                                {t('inventory.edit_part')}
                            </Link>
                            <button 
                                onClick={openModal}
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
                                onClick={closeModal}
                                className="absolute top-4 right-4 text-secondary hover:text-on-surface transition-colors"
                            >
                                <span className="material-symbols-outlined">close</span>
                            </button>
                            
                            <h3 className="font-headline-md text-headline-md mb-6 text-on-surface">{t('inventory.adjust_stock')}</h3>
                            
                            <form onSubmit={submit} className="flex flex-col gap-4">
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
                                            onChange={val => setData('warehouse_id', val as string)}
                                            options={warehouses.map(w => ({ value: w.id.toString(), label: w.name }))}
                                        />
                                        {formErrors?.warehouse_id && <div className="text-error-rose text-sm mt-1">{formErrors.warehouse_id}</div>}
                                    </div>
                                    <div>
                                        <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.qty')}</label>
                                        <input 
                                            type="number" 
                                            value={data.quantity}
                                            onChange={e => setData('quantity', parseInt(e.target.value))}
                                            className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                            min="1"
                                            required
                                        />
                                        {formErrors?.quantity && <div className="text-error-rose text-sm mt-1">{formErrors.quantity}</div>}
                                    </div>
                                </div>

                                {data.type === 'transfer' && (
                                    <div>
                                        <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.to_warehouse')}</label>
                                        <SelectInput 
                                            value={data.to_warehouse_id}
                                            onChange={val => setData('to_warehouse_id', val as string)}
                                            options={warehouses.filter(w => w.id.toString() !== data.warehouse_id).map(w => ({ value: w.id.toString(), label: w.name }))}
                                        />
                                        {formErrors?.to_warehouse_id && <div className="text-error-rose text-sm mt-1">{formErrors.to_warehouse_id}</div>}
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

                                {(formErrors as any)?.error && (
                                    <div className="text-error-rose text-sm bg-error-container/10 p-2 rounded">
                                        {(formErrors as any).error}
                                    </div>
                                )}

                                <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-surface-border">
                                    <button 
                                        type="button" 
                                        onClick={closeModal}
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

                <div className="flex flex-col lg:flex-row gap-6 items-start">
                    {/* Left Column: Images */}
                    <div className="w-full lg:w-[350px] shrink-0 flex flex-col gap-6">
                        <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-4">
                            <div className="aspect-square bg-surface-container rounded-lg overflow-hidden flex items-center justify-center border border-surface-border relative">
                                {selectedImage ? (
                                    <img src={selectedImage} alt={part.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="material-symbols-outlined text-gray-400 text-6xl">image</span>
                                )}
                                {part.images?.length && part.images.find(img => img.image_url === selectedImage)?.is_primary ? (
                                    <span className="absolute top-2 left-2 bg-primary text-on-primary text-xs px-2 py-1 rounded">Ảnh đại diện</span>
                                ) : null}
                            </div>

                            {part.images && part.images.length > 1 && (
                                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                    {part.images.map(img => (
                                        <div 
                                            key={img.id} 
                                            onClick={() => setSelectedImage(img.image_url)}
                                            className={`w-16 h-16 shrink-0 rounded border-2 ${selectedImage === img.image_url ? 'border-primary' : 'border-surface-border border-opacity-50'} overflow-hidden cursor-pointer hover:border-primary transition-colors`}
                                        >
                                            <img src={img.image_url} alt="Gallery" className="w-full h-full object-cover" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Tồn kho chi nhánh Card */}
                        <div className="bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden flex flex-col">
                            <div className="p-5 border-b border-surface-border flex justify-between items-center bg-surface">
                                <h3 className="font-headline-sm text-on-surface">Tồn kho tại chi nhánh</h3>
                                <span className={`px-2 py-0.5 rounded font-bold text-sm ${isOutOfStock ? 'bg-error-rose/10 text-error-rose' : isLowStock ? 'bg-warning-amber/10 text-warning-amber' : 'bg-success-mint/10 text-success-mint'}`}>
                                    Tổng: {totalStock}
                                </span>
                            </div>
                            <div className="p-5 flex flex-col gap-3">
                                {part.warehouses.length > 0 ? part.warehouses.map(w => {
                                    const stock = w.pivot?.stock || 0;
                                    return (
                                        <div key={w.id} className="flex justify-between items-center">
                                            <span className="text-secondary">{w.name}</span>
                                            <span className={`font-medium ${stock <= 0 ? 'text-error-rose' : 'text-on-surface'}`}>{stock} {part.unit ? (part.unit.short_name || part.unit.name) : ''}</span>
                                        </div>
                                    )
                                }) : (
                                    <div className="text-secondary text-sm text-center">Chưa có thông tin tồn kho.</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Info & History */}
                    <div className="flex-1 w-full flex flex-col gap-6">
                        {/* Thông tin chung */}
                        <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-5">
                            <h3 className="font-headline-sm text-[18px] text-on-surface border-b border-surface-border pb-3">Thông tin chung</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6">
                                <div className="flex flex-col">
                                    <span className="text-secondary text-sm mb-1">Thương hiệu</span>
                                    <span className="text-on-surface font-medium">{part.brand ? part.brand.name : '-'}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-secondary text-sm mb-1">Danh mục</span>
                                    <span className="text-on-surface font-medium">{part.category ? part.category.name : '-'}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-secondary text-sm mb-1">Nhà cung cấp</span>
                                    <span className="text-on-surface font-medium">{part.supplier ? part.supplier.name : '-'}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-secondary text-sm mb-1">Đơn vị tính</span>
                                    <span className="text-on-surface font-medium">{part.unit ? (part.unit.name + (part.unit.short_name ? ` (${part.unit.short_name})` : '')) : '-'}</span>
                                </div>
                            </div>
                            <div className="flex flex-col pt-2">
                                <span className="text-secondary text-sm mb-1">Mô tả chi tiết</span>
                                <span className="text-on-surface text-sm whitespace-pre-wrap">{part.description || 'Không có mô tả.'}</span>
                            </div>
                        </div>

                        {/* Giá & Cảnh báo */}
                        <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-5">
                            <h3 className="font-headline-sm text-[18px] text-on-surface border-b border-surface-border pb-3">Giá bán & Nhập kho</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                <div className="flex flex-col">
                                    <span className="text-secondary text-sm mb-1">{t('inventory.selling_price')}</span>
                                    <span className="text-primary font-bold text-lg">
                                        {formatCurrency(part.price)}
                                    </span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-secondary text-sm mb-1">{t('inventory.cost_price')}</span>
                                    <span className="text-on-surface font-medium text-lg">
                                        {formatCurrency(part.cost_price)}
                                    </span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-secondary text-sm mb-1">{t('inventory.min_level_alert')}</span>
                                    <span className="text-warning-amber font-medium text-lg">
                                        {part.min_stock_level} {part.unit ? (part.unit.short_name || part.unit.name) : ''}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Lịch sử giao dịch */}
                        <div className="bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden flex flex-col h-full">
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
            </div>
        </AuthenticatedLayout>
    );
}
