import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function Index({ tickets, filters }: PageProps<{ tickets: any, filters: any }>) {
    const { t } = useTranslation();
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [type, setType] = useState(filters.type || '');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(route('tickets.index'), { search, status, type }, { preserveState: true });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Quản lý Đơn Bảo Hành / Sửa Chữa" />

            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="font-headline-lg text-on-surface">Đơn Bảo Hành & Sửa Chữa</h2>
                    <p className="text-secondary mt-1">Quản lý và điều phối các ca sửa chữa thiết bị</p>
                </div>
                <Link 
                    href={route('tickets.create')}
                    className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors"
                >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Thêm đơn mới
                </Link>
            </div>

            <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-4 mb-6">
                <form onSubmit={handleSearch} className="flex gap-4">
                    <div className="flex-1">
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Tìm theo mã đơn, SĐT khách, tên máy..."
                            className="w-full px-4 py-2 bg-surface border border-surface-border rounded outline-none focus:border-primary"
                        />
                    </div>
                    <select
                        value={status}
                        onChange={e => setStatus(e.target.value)}
                        className="px-4 py-2 bg-surface border border-surface-border rounded outline-none focus:border-primary"
                    >
                        <option value="">Tất cả trạng thái</option>
                        <option value="pending">Mới nhận</option>
                        <option value="diagnosing">Đang kiểm tra</option>
                        <option value="waiting_for_parts">Chờ linh kiện</option>
                        <option value="repairing">Đang sửa</option>
                        <option value="testing">Đang test</option>
                        <option value="completed">Hoàn thành</option>
                        <option value="returned">Đã trả khách</option>
                    </select>
                    <select
                        value={type}
                        onChange={e => setType(e.target.value)}
                        className="px-4 py-2 bg-surface border border-surface-border rounded outline-none focus:border-primary"
                    >
                        <option value="">Tất cả loại đơn</option>
                        <option value="warranty">Bảo hành</option>
                        <option value="repair">Sửa chữa dịch vụ</option>
                    </select>
                    <button type="submit" className="px-6 py-2 bg-primary/10 text-primary font-medium rounded hover:bg-primary/20">
                        Tìm kiếm
                    </button>
                </form>
            </div>

            <div className="bg-surface-container-lowest border border-surface-border rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-surface border-b border-surface-border">
                            <th className="p-4 text-secondary font-medium whitespace-nowrap">Mã đơn</th>
                            <th className="p-4 text-secondary font-medium whitespace-nowrap">Khách hàng</th>
                            <th className="p-4 text-secondary font-medium whitespace-nowrap">Thiết bị</th>
                            <th className="p-4 text-secondary font-medium whitespace-nowrap">Loại đơn</th>
                            <th className="p-4 text-secondary font-medium whitespace-nowrap">Trạng thái</th>
                            <th className="p-4 text-secondary font-medium whitespace-nowrap">Người phụ trách</th>
                            <th className="p-4 text-secondary font-medium whitespace-nowrap text-right">Chi phí</th>
                        </tr>
                    </thead>
                    <tbody>
                        {tickets.data.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="p-8 text-center text-secondary">
                                    Không tìm thấy đơn nào
                                </td>
                            </tr>
                        ) : (
                            tickets.data.map((ticket: any) => (
                                <tr 
                                    key={ticket.id} 
                                    onClick={() => router.visit(route('tickets.show', ticket.id))}
                                    className="border-b border-surface-border hover:bg-row-hover transition-colors cursor-pointer"
                                >
                                    <td className="p-4 font-medium text-primary">{ticket.ticket_code}</td>
                                    <td className="p-4">
                                        <div>{ticket.customer?.name}</div>
                                        <div className="text-sm text-secondary">{ticket.customer?.phone}</div>
                                    </td>
                                    <td className="p-4">
                                        <div>{ticket.device_name}</div>
                                        {ticket.device_serial && <div className="text-sm text-secondary">SN: {ticket.device_serial}</div>}
                                    </td>
                                    <td className="p-4">
                                        <span className={`px-2 py-1 rounded text-xs font-medium ${ticket.type === 'warranty' ? 'bg-success-mint/10 text-success-mint' : 'bg-primary/10 text-primary'}`}>
                                            {ticket.type === 'warranty' ? 'Bảo hành' : 'Dịch vụ'}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <span className="px-2 py-1 bg-surface-variant text-on-surface-variant rounded text-xs font-medium">
                                            {ticket.status}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex -space-x-2">
                                            {ticket.users?.map((user: any) => (
                                                <div key={user.id} className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold border-2 border-surface-container-lowest" title={user.name}>
                                                    {user.name.charAt(0)}
                                                </div>
                                            ))}
                                            {(!ticket.users || ticket.users.length === 0) && (
                                                <span className="text-sm text-secondary italic">Chưa phân công</span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-4 text-right font-medium">
                                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(ticket.actual_cost > 0 ? ticket.actual_cost : ticket.estimated_cost)}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
            
            {/* Pagination could go here */}
        </AuthenticatedLayout>
    );
}
