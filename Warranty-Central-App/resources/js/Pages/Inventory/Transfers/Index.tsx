import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';

interface StockTransfer {
    id: number;
    transfer_code: string;
    from_warehouse: { name: string };
    to_warehouse: { name: string };
    user: { name: string };
    notes: string | null;
    created_at: string;
    items: { part: { name: string, sku: string }, quantity: number }[];
}

export default function Index({ transfers }: { transfers: any }) {
    const { t } = useTranslation();

    return (
        <AuthenticatedLayout>
            <Head title={t('inventory.transfer_tickets')} />

            <div className="max-w-5xl mx-auto flex flex-col gap-section-gap">
                <div className="flex justify-between items-end">
                    <div>
                        <div className="flex items-center gap-2 text-secondary mb-2">
                            <Link href={route('inventory.index')} className="hover:text-primary transition-colors">{t('sidebar.inventory')}</Link>
                            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                            <span className="text-on-surface font-medium">{t('inventory.transfer_tickets')}</span>
                        </div>
                        <h2 className="font-headline-lg text-headline-lg text-on-surface">{t('inventory.transfer_tickets')}</h2>
                    </div>
                    <Link href={route('transfers.create')} className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-label-caps text-label-caps">
                        <span className="material-symbols-outlined text-[18px]">add</span>
                        {t('inventory.create_transfer')}
                    </Link>
                </div>

                <div className="bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-surface border-b border-surface-border">
                                <th className="p-4 text-label-caps font-medium text-secondary">{t('inventory.transfer_code')}</th>
                                <th className="p-4 text-label-caps font-medium text-secondary">{t('inventory.date')}</th>
                                <th className="p-4 text-label-caps font-medium text-secondary">Route</th>
                                <th className="p-4 text-label-caps font-medium text-secondary">{t('inventory.total_items')}</th>
                                <th className="p-4 text-label-caps font-medium text-secondary">{t('inventory.by_user')}</th>
                            </tr>
                        </thead>
                        <tbody className="font-body-md">
                            {transfers.data.map((tx: StockTransfer) => (
                                <tr key={tx.id} className="border-b border-surface-border hover:bg-row-hover transition-colors">
                                    <td className="p-4">
                                        <span className="font-medium text-primary bg-primary/10 px-2 py-1 rounded text-sm tracking-wider">
                                            {tx.transfer_code}
                                        </span>
                                    </td>
                                    <td className="p-4 text-secondary">{dayjs(tx.created_at).format('DD/MM/YYYY HH:mm')}</td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-secondary">{tx.from_warehouse.name}</span>
                                            <span className="material-symbols-outlined text-[16px] text-primary">arrow_forward</span>
                                            <span className="font-medium">{tx.to_warehouse.name}</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex flex-col text-sm">
                                            <span className="font-medium text-on-surface">
                                                {tx.items.reduce((sum, i) => sum + i.quantity, 0)} {t('inventory.units')}
                                            </span>
                                            <span className="text-[12px] text-secondary">{tx.items.length} {t('inventory.distinct_parts')}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 text-secondary">{tx.user.name}</td>
                                </tr>
                            ))}
                            
                            {transfers.data.length === 0 && (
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
        </AuthenticatedLayout>
    );
}
