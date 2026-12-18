import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '@/utils/format';
import { useState } from 'react';
import SelectInput from '@/Components/SelectInput';

interface Order {
    id: number;
    order_code: string;
    total_amount: string;
    paid_amount?: string;
    payment_status?: string | null;
    status: string;
    created_at: string;
    customer: { name: string; phone: string };
    user: { name: string } | null;
    channel?: string;
    warehouse: { name: string };
    order_details_count: number;
}

const PAYMENT_STATUS_BADGES: Record<string, { label: string; className: string }> = {
    pending: { label: 'Chưa thanh toán', className: 'bg-slate-100 text-slate-700' },
    partial: { label: 'Thanh toán 1 phần', className: 'bg-amber-50 text-amber-800 border border-amber-200' },
    paid: { label: 'Hoàn thành', className: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
    refund_pending: { label: 'Chờ hoàn tiền', className: 'bg-orange-50 text-orange-700' },
    partially_refunded: { label: 'Hoàn 1 phần', className: 'bg-purple-50 text-purple-700' },
    refunded: { label: 'Đã hoàn tiền', className: 'bg-rose-50 text-rose-700' },
};

interface RetailIndexProps extends PageProps {
    orders: { data: Order[], links: any[] };
    warehouses: { id: number; name: string }[];
    users: { id: number; name: string }[];
    filters: { search: string | null; status: string | null; warehouse_id: string | null; user_id: string | null };
    flash?: { success?: string };
    errors?: { error?: string };
}

export default function Index({ orders, warehouses, users, filters, flash, errors }: RetailIndexProps) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [warehouseId, setWarehouseId] = useState(filters.warehouse_id || '');
    const [userId, setUserId] = useState(filters.user_id || '');

    const handleFilter = (field: string, val: string | number) => {
        if (field === 'status') setStatus(val.toString());
        if (field === 'warehouse_id') setWarehouseId(val.toString());
        if (field === 'user_id') setUserId(val.toString());
        
        router.get(route('retail.index'), {
            search,
            status: field === 'status' ? val : status,
            warehouse_id: field === 'warehouse_id' ? val : warehouseId,
            user_id: field === 'user_id' ? val : userId
        }, { preserveState: true });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(route('retail.index'), { search, status, warehouse_id: warehouseId, user_id: userId }, { preserveState: true });
    };

    const statusOptions = [
        { value: '', label: 'Tất cả trạng thái' },
        { value: 'pending', label: 'Đang xử lý' },
        { value: 'completed', label: 'Hoàn thành' },
        { value: 'cancelled', label: 'Đã hủy' }
    ];

    const warehouseOptions = [
        { value: '', label: 'Tất cả kho' },
        ...warehouses.map(w => ({ value: w.id, label: w.name }))
    ];

    const userOptions = [
        { value: '', label: 'Tất cả nhân viên' },
        ...users.map(u => ({ value: u.id, label: u.name }))
    ];

    return (
        <AuthenticatedLayout>
            <Head title="Đơn Bán Lẻ" />

            <div className="flex justify-between items-center mb-6">
                <h1 className="font-headline-sm text-headline-sm text-on-surface">Đơn Bán Lẻ</h1>
                <Link
                    href={route('retail.create')}
                    className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors flex items-center gap-2"
                >
                    <span className="material-symbols-outlined text-[18px]">add_shopping_cart</span>
                    Tạo Đơn Mới
                </Link>
            </div>

            {flash?.success && (
                <div className="mb-4 bg-success-mint/10 text-success-mint border border-success-mint/20 p-4 rounded">
                    {flash.success}
                </div>
            )}
            
            {errors?.error && (
                <div className="mb-4 bg-error-rose/10 text-error-rose border border-error-rose/20 p-4 rounded">
                    {errors.error}
                </div>
            )}

            {/* Filter Header */}
            <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-4 mb-6 shadow-sm">
                <div className="flex flex-col md:flex-row gap-4">
                    <form onSubmit={handleSearch} className="flex-1">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Tìm theo mã đơn, tên hoặc SĐT khách hàng..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 border border-surface-border rounded-md bg-surface text-on-surface focus:ring-primary focus:border-primary"
                            />
                            <span className="material-symbols-outlined absolute left-3 top-2.5 text-secondary text-[20px]">
                                search
                            </span>
                        </div>
                    </form>
                    
                    <div className="flex-1">
                        <SelectInput
                            value={status}
                            onChange={val => handleFilter('status', val)}
                            options={statusOptions}
                            className="w-full"
                        />
                    </div>

                    <div className="flex-1">
                        <SelectInput
                            value={warehouseId}
                            onChange={val => handleFilter('warehouse_id', val)}
                            options={warehouseOptions}
                            className="w-full"
                        />
                    </div>

                    <div className="flex-1">
                        <SelectInput
                            value={userId}
                            onChange={val => handleFilter('user_id', val)}
                            options={userOptions}
                            className="w-full"
                        />
                    </div>
                </div>
            </div>

            <div className="bg-surface-container-lowest border border-surface-border rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-surface-container-low text-secondary border-b border-surface-border">
                                <th className="p-4 font-medium text-sm">Mã Đơn</th>
                                <th className="p-4 font-medium text-sm">Khách Hàng</th>
                                <th className="p-4 font-medium text-sm">Ngày Tạo</th>
                                <th className="p-4 font-medium text-sm">Tổng Tiền</th>
                                <th className="p-4 font-medium text-sm">Đã Thanh Toán</th>
                                <th className="p-4 font-medium text-sm">TT Thanh Toán</th>
                                <th className="p-4 font-medium text-sm">Người Bán</th>
                                <th className="p-4 font-medium text-sm">Trạng Thái</th>
                                <th className="p-4 font-medium text-sm">Kho Hàng</th>
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {orders.data.length === 0 && (
                                <tr>
                                    <td colSpan={9} className="p-8 text-center text-secondary">
                                        Chưa có đơn bán lẻ nào.
                                    </td>
                                </tr>
                            )}
                            {orders.data.map(order => {
                                const payBadge = PAYMENT_STATUS_BADGES[order.payment_status || 'pending'] || PAYMENT_STATUS_BADGES.pending;
                                return (
                                <tr 
                                    key={order.id} 
                                    className="border-b border-surface-border hover:bg-row-hover cursor-pointer"
                                    onClick={() => router.get(route('retail.show', order.id))}
                                >
                                    <td className="p-4 font-medium text-primary">{order.order_code}</td>
                                    <td className="p-4">
                                        <div>{order.customer.name}</div>
                                        <div className="text-xs text-secondary">{order.customer.phone}</div>
                                    </td>
                                    <td className="p-4 text-secondary">{dayjs(order.created_at).format('DD/MM/YYYY HH:mm')}</td>
                                    <td className="p-4 font-bold text-on-surface">{formatCurrency(order.total_amount)}</td>
                                    <td className="p-4 font-mono font-semibold text-emerald-700">{formatCurrency(order.paid_amount ?? 0)}</td>
                                    <td className="p-4">
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${payBadge.className}`}>
                                            {payBadge.label}
                                        </span>
                                    </td>
                                    <td className="p-4 text-secondary">{order.user?.name || (order.channel === 'website' ? 'Website' : '—')}</td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                                            order.status === 'cancelled' 
                                                ? 'bg-error-rose/10 text-error-rose' 
                                                : order.status === 'pending'
                                                    ? 'bg-warning-amber/10 text-warning-amber'
                                                    : 'bg-success-mint/10 text-success-mint'
                                        }`}>
                                            {order.status === 'cancelled' ? 'Đã Hủy' : order.status === 'pending' ? 'Đang xử lý' : 'Hoàn thành'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-secondary">{order.warehouse.name}</td>
                                </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
