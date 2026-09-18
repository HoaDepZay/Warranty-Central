import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps, User } from '@/types';
import { useTranslation } from 'react-i18next';

export default function Index({ users }: PageProps<{ users: User[] }>) {
    const { t } = useTranslation();

    return (
        <AuthenticatedLayout>
            <Head title={t('employee_management.title')} />

            <div className="max-w-7xl mx-auto flex flex-col gap-section-gap">
                {/* Page Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h1 className="font-headline-lg text-headline-lg text-on-surface">{t('employee_management.title')}</h1>
                        <p className="font-body-md text-body-md text-secondary mt-1">
                            {t('employee_management.subtitle')}
                        </p>
                    </div>
                    <Link
                        href={route('users.create')}
                        className="bg-primary hover:bg-primary-container text-on-primary font-label-caps text-label-caps px-4 py-2 rounded transition-colors flex items-center gap-2"
                    >
                        <span className="material-symbols-outlined text-[18px]">add</span>
                        {t('employee_management.add_employee')}
                    </Link>
                </div>

                {/* Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter">
                    {users.map((user) => (
                        <div key={user.id} className="md:col-span-4 bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-6 hover:bg-row-hover transition-colors">
                            <div className="flex items-start justify-between">
                                <div className="flex gap-4 items-center">
                                    <div className="w-12 h-12 rounded-full overflow-hidden border border-surface-border bg-gray-200 flex items-center justify-center text-xl font-bold text-gray-500 uppercase">
                                        {user.name.charAt(0)}
                                    </div>
                                    <div>
                                        <h3 className="font-headline-md text-[16px] leading-[24px] text-on-surface truncate max-w-[150px]">
                                            {user.name}
                                        </h3>
                                        <p className="font-body-md text-[13px] text-secondary capitalize">
                                            {t(`roles.${user.role}`)}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2 items-end">
                                    <span className={`font-label-caps text-[10px] px-2 py-1 rounded-full flex items-center gap-1 ${
                                        user.role === 'admin' ? 'bg-error-rose/10 text-error-rose' :
                                        user.role === 'receptionist' ? 'bg-primary/10 text-primary' :
                                        'bg-success-mint/10 text-success-mint'
                                    }`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${
                                            user.role === 'admin' ? 'bg-error-rose' :
                                            user.role === 'receptionist' ? 'bg-primary' :
                                            'bg-success-mint'
                                        }`}></span> {t(`roles.${user.role}`)}
                                    </span>

                                    <span className={`font-label-caps text-[10px] px-2 py-1 rounded-full flex items-center gap-1 ${
                                        user.status === 'active' ? 'bg-success-mint/10 text-success-mint' :
                                        user.status === 'pending' ? 'bg-yellow-500/10 text-yellow-600' :
                                        'bg-gray-500/10 text-gray-600'
                                    }`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${
                                            user.status === 'active' ? 'bg-success-mint' :
                                            user.status === 'pending' ? 'bg-yellow-500' :
                                            'bg-gray-500'
                                        }`}></span> {
                                            user.status === 'active' ? 'Đã kích hoạt' :
                                            user.status === 'pending' ? 'Chờ kích hoạt' :
                                            'Ngưng kích hoạt'
                                        }
                                    </span>
                                </div>
                            </div>
                            
                            <div className="flex flex-col gap-2">
                                <div className="flex justify-between font-label-sm text-label-sm">
                                    <span className="text-secondary">{t('employee_management.current_workload')}</span>
                                    <span className="text-on-surface font-semibold">0%</span>
                                </div>
                                <div className="h-1 w-full bg-surface-container rounded-full overflow-hidden">
                                    <div className="h-full bg-success-mint w-[0%] rounded-full"></div>
                                </div>
                                <p className="font-body-md text-[12px] text-secondary mt-1">
                                    {t('employee_management.active_cases', { count: 0 })}
                                </p>
                            </div>
                            
                            <div className="mt-auto pt-4 border-t border-surface-border flex gap-2">
                                <Link 
                                    href={route('users.toggle-status', user.id)}
                                    method="patch"
                                    as="button"
                                    className={`flex-1 border font-label-caps text-[11px] py-1.5 rounded transition-colors text-center ${
                                        user.status === 'inactive' 
                                            ? 'border-success-mint text-success-mint hover:bg-success-mint/5'
                                            : 'border-error-rose text-error-rose hover:bg-error-rose/5'
                                    }`}
                                >
                                    {user.status === 'inactive' ? 'Kích hoạt lại' : 'Ngừng kích hoạt'}
                                </Link>
                                <Link
                                    href={route('users.edit', user.id)}
                                    className="flex-1 bg-primary/10 hover:bg-primary/20 text-primary font-label-caps text-[11px] py-1.5 rounded transition-colors text-center"
                                >
                                    Chỉnh sửa
                                </Link>
                            </div>
                        </div>
                    ))}
                    
                    {users.length === 0 && (
                        <div className="md:col-span-12 text-center py-10 text-secondary">
                            {t('employee_management.no_employees')}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
