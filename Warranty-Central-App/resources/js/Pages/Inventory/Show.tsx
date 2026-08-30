import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

interface PartTransaction {
    id: number;
    type: 'in' | 'out' | 'adjustment';
    quantity: number;
    description: string | null;
    created_at: string;
    user: { id: number; name: string };
    ticket?: { id: number; ticket_code: string };
}

interface Part {
    id: number;
    sku: string;
    name: string;
    image_url: string | null;
    price: string;
    cost_price: string;
    stock: number;
    min_stock_level: number;
    transactions: PartTransaction[];
}

interface ShowProps extends PageProps {
    part: Part;
}

export default function Show({ part }: ShowProps) {
    const isOutOfStock = part.stock <= 0;
    const isLowStock = part.stock <= part.min_stock_level && !isOutOfStock;

    return (
        <AuthenticatedLayout>
            <Head title={`Part Details: ${part.name}`} />

            <div className="max-w-5xl mx-auto flex flex-col gap-section-gap">
                {/* Header with Breadcrumb */}
                <div>
                    <div className="flex items-center gap-2 text-secondary mb-2">
                        <Link href={route('inventory.index')} className="hover:text-primary transition-colors">Inventory</Link>
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        <span className="text-on-surface font-medium">{part.sku}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="font-headline-lg text-headline-lg text-on-surface">{part.name}</h2>
                        </div>
                        <div className="flex gap-3">
                            <button className="flex items-center gap-2 px-4 py-2 border border-surface-border text-on-surface rounded hover:bg-row-hover transition-colors font-label-caps text-label-caps">
                                <span className="material-symbols-outlined text-[18px]">edit</span>
                                Edit Part
                            </button>
                            <button className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-label-caps text-label-caps">
                                <span className="material-symbols-outlined text-[18px]">add</span>
                                Add Stock
                            </button>
                        </div>
                    </div>
                </div>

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
                            <h3 className="font-headline-md text-[18px] text-on-surface mb-4">Details</h3>
                            <div className="flex flex-col gap-3">
                                <div className="flex justify-between border-b border-surface-border pb-2">
                                    <span className="text-secondary">SKU</span>
                                    <span className="text-on-surface font-medium">{part.sku}</span>
                                </div>
                                <div className="flex justify-between border-b border-surface-border pb-2">
                                    <span className="text-secondary">Selling Price</span>
                                    <span className="text-on-surface font-medium">${parseFloat(part.price).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between border-b border-surface-border pb-2">
                                    <span className="text-secondary">Cost Price</span>
                                    <span className="text-on-surface font-medium">${parseFloat(part.cost_price).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between border-b border-surface-border pb-2">
                                    <span className="text-secondary">Stock Level</span>
                                    <span className={`font-bold ${isOutOfStock ? 'text-error-rose' : isLowStock ? 'text-warning-amber' : 'text-success-mint'}`}>
                                        {part.stock} units
                                    </span>
                                </div>
                                <div className="flex justify-between pb-2">
                                    <span className="text-secondary">Min Level Alert</span>
                                    <span className="text-on-surface">{part.min_stock_level} units</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Transaction History */}
                    <div className="md:col-span-2 bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden flex flex-col h-full">
                        <div className="p-6 border-b border-surface-border flex justify-between items-center bg-surface">
                            <h3 className="font-headline-md text-[18px] text-on-surface">Transaction History</h3>
                            <button className="text-secondary hover:text-primary"><span className="material-symbols-outlined">filter_list</span></button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-surface-container-low border-b border-surface-border text-label-caps font-label-caps text-secondary">
                                        <th className="p-4 font-medium whitespace-nowrap">Date</th>
                                        <th className="p-4 font-medium whitespace-nowrap">Type</th>
                                        <th className="p-4 font-medium whitespace-nowrap">Qty</th>
                                        <th className="p-4 font-medium whitespace-nowrap">By User</th>
                                        <th className="p-4 font-medium whitespace-nowrap">Description</th>
                                    </tr>
                                </thead>
                                <tbody className="font-body-sm text-[13px]">
                                    {part.transactions.map(tx => {
                                        let badgeColor = 'bg-secondary text-white';
                                        let typeLabel = 'Adjustment';

                                        if (tx.type === 'in') {
                                            badgeColor = 'bg-success-mint/10 text-success-mint border border-success-mint/20';
                                            typeLabel = 'Stock In';
                                        } else if (tx.type === 'out') {
                                            badgeColor = 'bg-error-rose/10 text-error-rose border border-error-rose/20';
                                            typeLabel = 'Stock Out';
                                        }

                                        return (
                                            <tr key={tx.id} className="border-b border-surface-border hover:bg-row-hover transition-colors">
                                                <td className="p-4 text-secondary whitespace-nowrap">{dayjs(tx.created_at).format('MMM D, YYYY HH:mm')}</td>
                                                <td className="p-4 whitespace-nowrap">
                                                    <span className={`px-2 py-1 rounded text-[11px] font-bold uppercase tracking-wider ${badgeColor}`}>
                                                        {typeLabel}
                                                    </span>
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
                                                No transaction history found for this part.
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
