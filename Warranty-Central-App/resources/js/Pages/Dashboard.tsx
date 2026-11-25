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
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-gutter mb-6 md:mb-section-gap">
                {/* Metric 1 */}
                <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-3.5 sm:p-6 hover:bg-row-hover transition-colors shadow-xs">
                    <div className="flex items-center justify-between mb-2 sm:mb-4">
                        <span className="font-label-caps text-[10px] sm:text-label-caps text-secondary uppercase truncate">{t('dashboard.total_cases')}</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-DEFAULT bg-primary/10 flex items-center justify-center text-primary shrink-0">
                            <span className="material-symbols-outlined text-xs sm:text-sm">folder_open</span>
                        </div>
                    </div>
                    <div className="text-xl sm:text-display font-bold sm:font-display text-on-surface mb-0.5 sm:mb-1">{totalTickets}</div>
                    <div className="text-[10px] sm:text-label-sm text-success-mint flex items-center gap-1 truncate">
                        <span className="material-symbols-outlined text-xs sm:text-sm">trending_up</span> {t('dashboard.cases_trend')}
                    </div>
                </div>

                {/* Metric 2 */}
                <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-3.5 sm:p-6 hover:bg-row-hover transition-colors shadow-xs">
                    <div className="flex items-center justify-between mb-2 sm:mb-4">
                        <span className="font-label-caps text-[10px] sm:text-label-caps text-secondary uppercase truncate">{t('dashboard.pending_assignments')}</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-DEFAULT bg-warning-amber/10 flex items-center justify-center text-warning-amber shrink-0">
                            <span className="material-symbols-outlined text-xs sm:text-sm">pending_actions</span>
                        </div>
                    </div>
                    <div className="text-xl sm:text-display font-bold sm:font-display text-on-surface mb-0.5 sm:mb-1">0</div>
                    <div className="text-[10px] sm:text-label-sm text-secondary flex items-center gap-1 truncate">
                        {t('dashboard.pending_desc')}
                    </div>
                </div>

                {/* Metric 3 */}
                <div className="bg-surface-container-lowest border border-error-rose/30 rounded-xl p-3.5 sm:p-6 hover:bg-row-hover transition-colors relative overflow-hidden shadow-xs">
                    <div className="absolute top-0 right-0 w-12 h-12 sm:w-16 sm:h-16 bg-error-rose/5 rounded-bl-full"></div>
                    <div className="flex items-center justify-between mb-2 sm:mb-4 relative z-10">
                        <span className="font-label-caps text-[10px] sm:text-label-caps text-error-rose font-bold uppercase truncate">{t('dashboard.low_stock')}</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-DEFAULT bg-error-rose/10 flex items-center justify-center text-error-rose shrink-0">
                            <span className="material-symbols-outlined text-xs sm:text-sm">warning</span>
                        </div>
                    </div>
                    <div className="text-xl sm:text-display font-bold sm:font-display text-error-rose mb-0.5 sm:mb-1 relative z-10">0</div>
                    <div className="text-[10px] sm:text-label-sm text-error-rose flex items-center gap-1 relative z-10 truncate">
                        <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward</span> {t('dashboard.low_stock_desc')}
                    </div>
                </div>

                {/* Metric 4 */}
                <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-3.5 sm:p-6 hover:bg-row-hover transition-colors shadow-xs">
                    <div className="flex items-center justify-between mb-2 sm:mb-4">
                        <span className="font-label-caps text-[10px] sm:text-label-caps text-secondary uppercase truncate">{t('dashboard.active_employees')}</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-DEFAULT bg-success-mint/10 flex items-center justify-center text-success-mint shrink-0">
                            <span className="material-symbols-outlined text-xs sm:text-sm">engineering</span>
                        </div>
                    </div>
                    <div className="text-xl sm:text-display font-bold sm:font-display text-on-surface mb-0.5 sm:mb-1">{totalUsers}</div>
                    <div className="text-[10px] sm:text-label-sm text-secondary flex items-center gap-1 truncate">
                        {t('dashboard.employees_desc')}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
