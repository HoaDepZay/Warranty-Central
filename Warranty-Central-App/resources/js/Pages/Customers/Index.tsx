import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, Link } from '@inertiajs/react';
import { formatCurrency } from '@/utils/format';
import VietnamAddressSelect from '@/Components/VietnamAddressSelect';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import { useState } from 'react';
import Swal from 'sweetalert2';

interface Customer {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    address: string | null;
    created_at: string;
    tickets_count: number;
    orders_count: number;
}

export default function Index({ customers, flash, errors: pageErrors }: PageProps<{ customers: { data: Customer[] }, flash?: { success?: string }, errors?: { error?: string } }>) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        phone: '',
        email: '',
        address: ''
    });

    const openModal = (customer?: Customer) => {
        clearErrors();
        if (customer) {
            setEditingCustomer(customer);
            setData({
                name: customer.name,
                phone: customer.phone,
                email: customer.email || '',
                address: customer.address || ''
            });
        } else {
            setEditingCustomer(null);
            reset();
        }
        setIsModalOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCustomer) {
            put(route('customers.update', editingCustomer.id), {
                onSuccess: () => setIsModalOpen(false),
            });
        } else {
            post(route('customers.store'), {
                onSuccess: () => setIsModalOpen(false),
            });
        }
    };

    const handleDelete = (customer: Customer) => {
        if (customer.tickets_count > 0 || customer.orders_count > 0) {
            Swal.fire({
                title: 'Lỗi',
                text: 'Không thể xóa khách hàng đã có đơn hàng/bảo hành!',
                icon: 'error',
                confirmButtonColor: '#3b82f6',
            });
            return;
        }
        Swal.fire({
            title: 'Xác nhận xóa',
            text: `Bạn có chắc muốn xóa khách hàng ${customer.name}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Xóa',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('customers.destroy', customer.id));
            }
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Khách Hàng" />

            <div className="flex justify-between items-center mb-6">
                <h1 className="font-headline-sm text-headline-sm text-on-surface">Danh sách Khách Hàng</h1>
                <button
                    onClick={() => openModal()}
                    className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors flex items-center gap-2"
                >
                    <span className="material-symbols-outlined text-[18px]">person_add</span>
                    Thêm Khách Hàng
                </button>
            </div>

            {flash?.success && (
                <div className="mb-4 bg-success-mint/10 text-success-mint border border-success-mint/20 p-4 rounded">
                    {flash.success}
                </div>
            )}
            
            {pageErrors?.error && (
                <div className="mb-4 bg-error-rose/10 text-error-rose border border-error-rose/20 p-4 rounded">
                    {pageErrors.error}
                </div>
            )}

            <div className="bg-surface-container-lowest border border-surface-border rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-surface-container-low text-secondary border-b border-surface-border">
                                <th className="p-4 font-medium text-sm">Họ và tên</th>
                                <th className="p-4 font-medium text-sm">Điện thoại</th>
                                <th className="p-4 font-medium text-sm">Email</th>
                                <th className="p-4 font-medium text-sm text-center">Đơn BH</th>
                                <th className="p-4 font-medium text-sm text-center">Đơn Mua</th>
                                <th className="p-4 font-medium text-sm">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {customers.data.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="p-8 text-center text-secondary">
                                        Chưa có khách hàng nào.
                                    </td>
                                </tr>
                            )}
                            {customers.data.map(customer => (
                                <tr key={customer.id} className="border-b border-surface-border hover:bg-row-hover">
                                    <td className="p-4 font-medium text-primary">{customer.name}</td>
                                    <td className="p-4">{customer.phone}</td>
                                    <td className="p-4 text-secondary">{customer.email || '-'}</td>
                                    <td className="p-4 text-center">
                                        <span className="px-2 py-1 bg-primary/10 text-primary rounded-full text-xs font-bold">{customer.tickets_count}</span>
                                    </td>
                                    <td className="p-4 text-center">
                                        <span className="px-2 py-1 bg-success-mint/10 text-success-mint rounded-full text-xs font-bold">{customer.orders_count}</span>
                                    </td>
                                    <td className="p-4 flex gap-2">
                                        <Link href={route('customers.show', customer.id)} className="text-secondary hover:text-primary p-1 rounded" title="Chi tiết">
                                            <span className="material-symbols-outlined text-[18px]">visibility</span>
                                        </Link>
                                        <button onClick={() => openModal(customer)} className="text-secondary hover:text-primary p-1 rounded" title="Sửa">
                                            <span className="material-symbols-outlined text-[18px]">edit</span>
                                        </button>
                                        <button onClick={() => handleDelete(customer)} className="text-secondary hover:text-error-rose p-1 rounded" title="Xóa">
                                            <span className="material-symbols-outlined text-[18px]">delete</span>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-surface-container-lowest w-full max-w-md rounded-xl shadow-lg border border-surface-border p-6 relative">
                        <button 
                            onClick={() => setIsModalOpen(false)}
                            className="absolute top-4 right-4 text-secondary hover:text-on-surface transition-colors"
                        >
                            <span className="material-symbols-outlined">close</span>
                        </button>
                        
                        <h3 className="font-headline-md text-headline-md mb-6 text-on-surface">
                            {editingCustomer ? 'Sửa thông tin khách hàng' : 'Thêm khách hàng mới'}
                        </h3>
                        
                        <form onSubmit={submit} className="flex flex-col gap-4">
                            <div>
                                <label htmlFor="customer_name" className="block font-label-md text-label-md text-secondary mb-1">Tên khách hàng *</label>
                                <input 
                                    id="customer_name"
                                    type="text" 
                                    value={data.name}
                                    onChange={e => setData('name', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.name && <div className="text-error-rose text-sm mt-1">{errors.name}</div>}
                            </div>
                            <div>
                                <label htmlFor="customer_phone" className="block font-label-md text-label-md text-secondary mb-1">Số điện thoại *</label>
                                <input 
                                    id="customer_phone"
                                    type="text" 
                                    value={data.phone}
                                    onChange={e => setData('phone', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.phone && <div className="text-error-rose text-sm mt-1">{errors.phone}</div>}
                            </div>
                            <div>
                                <label htmlFor="customer_email" className="block font-label-md text-label-md text-secondary mb-1">Email</label>
                                <input 
                                    id="customer_email"
                                    type="email" 
                                    value={data.email}
                                    onChange={e => setData('email', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                />
                                {errors.email && <div className="text-error-rose text-sm mt-1">{errors.email}</div>}
                            </div>
                            <div>
                                <label className="block font-label-md text-label-md text-secondary mb-1">Địa chỉ</label>
                                <VietnamAddressSelect
                                    value={data.address}
                                    onChange={(addr) => setData('address', addr)}
                                />
                                {errors.address && <div className="text-error-rose text-sm mt-1">{errors.address}</div>}
                            </div>

                            <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-surface-border">
                                <button 
                                    type="button" 
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 border border-surface-border rounded hover:bg-row-hover transition-colors font-medium text-secondary"
                                >
                                    Hủy
                                </button>
                                <button 
                                    type="submit" 
                                    disabled={processing}
                                    className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-medium disabled:opacity-50"
                                >
                                    {processing ? 'Đang lưu...' : 'Lưu'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
