import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Swal from 'sweetalert2';

interface Warehouse {
    id: number;
    name: string;
    location: string | null;
    parts_count: number;
}

export default function Index({ warehouses, errors }: { warehouses: Warehouse[], errors: any }) {
    const { t } = useTranslation();
    const [editing, setEditing] = useState<Warehouse | null>(null);
    const { data, setData, post, put, delete: destroy, reset, clearErrors } = useForm({
        name: '',
        location: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(route('warehouses.update', editing.id), {
                onSuccess: () => { setEditing(null); reset(); }
            });
        } else {
            post(route('warehouses.store'), {
                onSuccess: () => reset()
            });
        }
    };

    const handleEdit = (w: Warehouse) => {
        setEditing(w);
        setData({ name: w.name, location: w.location || '' });
        clearErrors();
    };

    const handleDelete = (w: Warehouse) => {
        Swal.fire({
            title: 'Xác nhận xóa',
            text: t('inventory.delete_confirm'),
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Xóa',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                destroy(route('warehouses.destroy', w.id));
            }
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title={t('inventory.manage_warehouses')} />

            <div className="max-w-5xl mx-auto flex flex-col gap-section-gap">
                <div>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface">{t('inventory.manage_warehouses')}</h2>
                    <p className="font-body-md text-secondary mt-1">{t('inventory.warehouses_desc')}</p>
                </div>

                {errors.error && (
                    <div className="bg-error-container/20 text-error-rose p-4 rounded-lg border border-error-rose/30">
                        {errors.error}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
                    {/* Form */}
                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6">
                        <h3 className="font-headline-md mb-4 text-on-surface">
                            {editing ? t('inventory.edit_warehouse') : t('inventory.add_warehouse')}
                        </h3>
                        <form onSubmit={submit} className="flex flex-col gap-4">
                            <div>
                                <label htmlFor="warehouse_name" className="block text-label-md text-secondary mb-1">{t('inventory.warehouse_name')} *</label>
                                <input 
                                    id="warehouse_name"
                                    type="text" 
                                    value={data.name}
                                    onChange={e => setData('name', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded focus:border-primary outline-none"
                                    required
                                />
                                {errors.name && <div className="text-error-rose text-sm mt-1">{errors.name}</div>}
                            </div>
                            <div>
                                <label htmlFor="warehouse_location" className="block text-label-md text-secondary mb-1">{t('inventory.location')}</label>
                                <input 
                                    id="warehouse_location"
                                    type="text" 
                                    value={data.location}
                                    onChange={e => setData('location', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded focus:border-primary outline-none"
                                />
                            </div>
                            <div className="flex gap-2 mt-2">
                                <button type="submit" className="flex-1 bg-primary text-on-primary py-2 rounded hover:bg-primary-container transition-colors">
                                    {editing ? t('common.update') : t('common.save')}
                                </button>
                                {editing && (
                                    <button 
                                        type="button" 
                                        onClick={() => { setEditing(null); reset(); clearErrors(); }}
                                        className="flex-1 border border-surface-border text-secondary py-2 rounded hover:bg-row-hover transition-colors"
                                    >
                                        {t('common.cancel')}
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    {/* List */}
                    <div className="md:col-span-2 bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-surface border-b border-surface-border">
                                    <th className="p-4 text-label-caps font-medium text-secondary">{t('inventory.warehouse_name')}</th>
                                    <th className="p-4 text-label-caps font-medium text-secondary">{t('inventory.location')}</th>
                                    <th className="p-4 text-label-caps font-medium text-secondary">{t('inventory.parts_stored')}</th>
                                    <th className="p-4 text-right"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {warehouses.map(w => (
                                    <tr key={w.id} className="border-b border-surface-border hover:bg-row-hover transition-colors">
                                        <td className="p-4 font-medium text-on-surface">{w.name}</td>
                                        <td className="p-4 text-secondary">{w.location || '-'}</td>
                                        <td className="p-4 text-secondary">{w.parts_count} {t('inventory.distinct_parts')}</td>
                                        <td className="p-4 flex justify-end gap-2">
                                            <button onClick={() => handleEdit(w)} className="text-primary p-1 hover:bg-primary/10 rounded">
                                                <span className="material-symbols-outlined text-[20px]">edit</span>
                                            </button>
                                            <button onClick={() => handleDelete(w)} className="text-error-rose p-1 hover:bg-error-rose/10 rounded">
                                                <span className="material-symbols-outlined text-[20px]">delete</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
