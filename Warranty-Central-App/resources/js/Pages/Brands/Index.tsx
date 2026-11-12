import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Swal from 'sweetalert2';

interface Brand {
    id: number;
    name: string;
    description: string | null;
}

export default function Index({ brands, errors }: { brands: Brand[], errors: any }) {
    const { t } = useTranslation();
    const [editing, setEditing] = useState<Brand | null>(null);
    const { data, setData, post, put, delete: destroy, reset, clearErrors } = useForm({
        name: '',
        description: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            put(route('brands.update', editing.id), {
                onSuccess: () => { setEditing(null); reset(); }
            });
        } else {
            post(route('brands.store'), {
                onSuccess: () => reset()
            });
        }
    };

    const handleEdit = (b: Brand) => {
        setEditing(b);
        setData({ name: b.name, description: b.description || '' });
        clearErrors();
    };

    const handleDelete = (b: Brand) => {
        Swal.fire({
            title: 'Xác nhận xóa',
            text: 'Bạn có chắc chắn muốn xóa thương hiệu này?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Xóa',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                destroy(route('brands.destroy', b.id));
            }
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Quản lý thương hiệu" />

            <div className="max-w-5xl mx-auto flex flex-col gap-section-gap">
                <div>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface">Quản lý thương hiệu</h2>
                    <p className="font-body-md text-secondary mt-1">Thêm và cập nhật danh sách thương hiệu linh kiện</p>
                </div>

                {errors.error && (
                    <div className="bg-error-container/20 text-error-rose p-4 rounded-lg border border-error-rose/30">
                        {errors.error}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
                    {/* Form */}
                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 h-fit">
                        <h3 className="font-headline-md mb-4 text-on-surface">
                            {editing ? 'Sửa thương hiệu' : 'Thêm thương hiệu mới'}
                        </h3>
                        <form onSubmit={submit} className="flex flex-col gap-4">
                            <div>
                                <label htmlFor="brand_name" className="block text-label-md text-secondary mb-1">Tên thương hiệu *</label>
                                <input 
                                    id="brand_name"
                                    type="text" 
                                    value={data.name}
                                    onChange={e => setData('name', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded focus:border-primary outline-none"
                                    required
                                />
                                {errors.name && <div className="text-error-rose text-sm mt-1">{errors.name}</div>}
                            </div>
                            <div>
                                <label htmlFor="brand_description" className="block text-label-md text-secondary mb-1">Ghi chú</label>
                                <textarea 
                                    id="brand_description"
                                    value={data.description}
                                    onChange={e => setData('description', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded focus:border-primary outline-none"
                                    rows={3}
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
                    <div className="md:col-span-2 bg-surface-container-lowest border border-surface-border rounded-lg overflow-hidden h-fit max-h-[600px] flex flex-col">
                        <div className="overflow-y-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-surface border-b border-surface-border sticky top-0">
                                        <th className="p-4 text-label-caps font-medium text-secondary">Tên thương hiệu</th>
                                        <th className="p-4 text-label-caps font-medium text-secondary">Ghi chú</th>
                                        <th className="p-4 text-right"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {brands.map(b => (
                                        <tr key={b.id} className="border-b border-surface-border hover:bg-row-hover transition-colors">
                                            <td className="p-4 font-medium text-on-surface">{b.name}</td>
                                            <td className="p-4 text-secondary">{b.description || '-'}</td>
                                            <td className="p-4 flex justify-end gap-2">
                                                <button onClick={() => handleEdit(b)} className="text-primary p-1 hover:bg-primary/10 rounded">
                                                    <span className="material-symbols-outlined text-[20px]">edit</span>
                                                </button>
                                                <button onClick={() => handleDelete(b)} className="text-error-rose p-1 hover:bg-error-rose/10 rounded">
                                                    <span className="material-symbols-outlined text-[20px]">delete</span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {brands.length === 0 && (
                                        <tr>
                                            <td colSpan={3} className="p-8 text-center text-secondary">
                                                Chưa có thương hiệu nào.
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
