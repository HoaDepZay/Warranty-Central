import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useTranslation } from 'react-i18next';

interface DashboardProps extends PageProps {
    totalUsers: number;
    totalTickets: number;
    totalParts: number;
}

export default function Dashboard({ totalUsers, totalTickets, totalParts }: DashboardProps) {
    const { t } = useTranslation();
    
    return (
        <AuthenticatedLayout
            header={
                <>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface mb-2">{t('dashboard.title')}</h2>
                    <p className="font-body-md text-body-md text-secondary">{t('dashboard.subtitle')}</p>
                </>
            }
        >
            <Head title={t('dashboard.title')} />

            {/* Bento Grid - High Level Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter mb-section-gap">
                {/* Metric 1 */}
                <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 hover:bg-row-hover transition-colors">
                    <div className="flex items-center justify-between mb-4">
                        <span className="font-label-caps text-label-caps text-secondary uppercase">{t('dashboard.total_cases')}</span>
                        <div className="w-8 h-8 rounded-DEFAULT bg-primary/10 flex items-center justify-center text-primary">
                            <span className="material-symbols-outlined text-sm">folder_open</span>
                        </div>
                    </div>
                    <div className="font-display text-display text-on-surface mb-1">{totalTickets}</div>
                    <div className="font-label-sm text-label-sm text-success-mint flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">trending_up</span> {t('dashboard.cases_trend')}
                    </div>
                </div>

                {/* Metric 2 */}
                <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 hover:bg-row-hover transition-colors">
                    <div className="flex items-center justify-between mb-4">
                        <span className="font-label-caps text-label-caps text-secondary uppercase">{t('dashboard.pending_assignments')}</span>
                        <div className="w-8 h-8 rounded-DEFAULT bg-warning-amber/10 flex items-center justify-center text-warning-amber">
                            <span className="material-symbols-outlined text-sm">pending_actions</span>
                        </div>
                    </div>
                    <div className="font-display text-display text-on-surface mb-1">0</div>
                    <div className="font-label-sm text-label-sm text-secondary flex items-center gap-1">
                        {t('dashboard.pending_desc')}
                    </div>
                </div>

                {/* Metric 3 */}
                <div className="bg-surface-container-lowest border border-error-rose/30 rounded-lg p-6 hover:bg-row-hover transition-colors relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-16 h-16 bg-error-rose/5 rounded-bl-full"></div>
                    <div className="flex items-center justify-between mb-4 relative z-10">
                        <span className="font-label-caps text-label-caps text-error-rose font-bold uppercase">{t('dashboard.low_stock')}</span>
                        <div className="w-8 h-8 rounded-DEFAULT bg-error-rose/10 flex items-center justify-center text-error-rose">
                            <span className="material-symbols-outlined text-sm">warning</span>
                        </div>
                    </div>
                    <div className="font-display text-display text-error-rose mb-1 relative z-10">0</div>
                    <div className="font-label-sm text-label-sm text-error-rose flex items-center gap-1 relative z-10">
                        <span className="material-symbols-outlined text-sm">arrow_forward</span> {t('dashboard.low_stock_desc')}
                    </div>
                </div>

                {/* Metric 4 */}
                <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 hover:bg-row-hover transition-colors">
                    <div className="flex items-center justify-between mb-4">
                        <span className="font-label-caps text-label-caps text-secondary uppercase">{t('dashboard.active_employees')}</span>
                        <div className="w-8 h-8 rounded-DEFAULT bg-success-mint/10 flex items-center justify-center text-success-mint">
                            <span className="material-symbols-outlined text-sm">engineering</span>
                        </div>
                    </div>
                    <div className="font-display text-display text-on-surface mb-1">{totalUsers}</div>
                    <div className="font-label-sm text-label-sm text-secondary flex items-center gap-1">
                        {t('dashboard.employees_desc')}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
