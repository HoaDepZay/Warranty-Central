import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import { formatCurrency } from '@/utils/format';
import { useState } from 'react';

interface Ticket {
    id: number;
    ticket_code: string;
    device_name: string;
    status: string;
    created_at: string;
    user: { name: string };
}

interface Order {
    id: number;
    order_code: string;
    total_amount: string;
    status: string;
    created_at: string;
    warehouse: { name: string };
    user: { name: string };
}

interface Customer {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    address: string | null;
    created_at: string;
    tickets_count: number;
    orders_count: number;
    tickets: Ticket[];
    orders: Order[];
}

export default function Show({ customer, ownedSerials = [] }: PageProps<{ customer: Customer; ownedSerials?: any[] }>) {
    const [activeTab, setActiveTab] = useState<'orders' | 'tickets' | 'serials'>('orders');

    return (
        <AuthenticatedLayout>
            <Head title={`Khách hàng: ${customer.name}`} />

            <div className="mb-6 flex items-center gap-4">
                <Link href={route('customers.index')} className="text-secondary hover:text-on-surface transition-colors">
                    <span className="material-symbols-outlined">arrow_back</span>
                </Link>
                <h1 className="font-headline-sm text-headline-sm text-on-surface">Chi tiết Khách Hàng</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Thông tin khách hàng */}
                <div className="col-span-1 flex flex-col gap-6">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6 shadow-sm">
                        <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                            <span className="material-symbols-outlined text-3xl">person</span>
                        </div>
                        <h2 className="text-center font-headline-sm text-on-surface mb-6">{customer.name}</h2>
                        
                        <div className="flex flex-col gap-4 text-sm">
                            <div className="flex justify-between border-b border-surface-border pb-2">
                                <span className="text-secondary">Điện thoại</span>
                                <span className="font-medium text-on-surface">{customer.phone}</span>
                            </div>
                            <div className="flex justify-between border-b border-surface-border pb-2">
                                <span className="text-secondary">Email</span>
                                <span className="text-on-surface">{customer.email || '-'}</span>
                            </div>
                            <div className="flex justify-between border-b border-surface-border pb-2">
                                <span className="text-secondary">Địa chỉ</span>
                                <span className="text-right max-w-[200px]">{customer.address || '-'}</span>
                            </div>
                            <div className="flex justify-between border-b border-surface-border pb-2">
                                <span className="text-secondary">Ngày tạo</span>
                                <span>{dayjs(customer.created_at).format('DD/MM/YYYY')}</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mt-6">
                            <div className="bg-surface-container rounded p-4 text-center">
                                <div className="text-2xl font-bold text-primary">{customer.orders_count}</div>
                                <div className="text-xs text-secondary mt-1">Đơn mua lẻ</div>
                            </div>
                            <div className="bg-surface-container rounded p-4 text-center">
                                <div className="text-2xl font-bold text-primary">{customer.tickets_count}</div>
                                <div className="text-xs text-secondary mt-1">Đơn bảo hành</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Lịch sử giao dịch */}
                <div className="col-span-1 md:col-span-2">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
                        <div className="flex border-b border-surface-border">
                            <button
                                onClick={() => setActiveTab('orders')}
                                className={`flex-1 py-4 px-6 text-sm font-bold text-center transition-colors border-b-2 ${
                                    activeTab === 'orders' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-secondary hover:text-on-surface hover:bg-surface-container'
                                }`}
                            >
                                Lịch sử mua hàng ({customer.orders_count})
                            </button>
                            <button
                                onClick={() => setActiveTab('tickets')}
                                className={`flex-1 py-4 px-6 text-sm font-bold text-center transition-colors border-b-2 ${
                                    activeTab === 'tickets' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-secondary hover:text-on-surface hover:bg-surface-container'
                                }`}
                            >
                                Lịch sử bảo hành ({customer.tickets_count})
                            </button>
                            <button
                                onClick={() => setActiveTab('serials')}
                                className={`flex-1 py-4 px-6 text-sm font-bold text-center transition-colors border-b-2 ${
                                    activeTab === 'serials' ? 'border-primary text-primary bg-primary/5' : 'border-transparent text-secondary hover:text-on-surface hover:bg-surface-container'
                                }`}
                            >
                                Thiết bị / Serial ({ownedSerials.length})
                            </button>
                        </div>

                        <div className="p-0 overflow-x-auto flex-1">
                            {activeTab === 'orders' && (
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-surface-container-low text-secondary border-b border-surface-border">
                                            <th className="p-4 font-medium text-sm">Mã Đơn</th>
                                            <th className="p-4 font-medium text-sm">Ngày Mua</th>
                                            <th className="p-4 font-medium text-sm">Tổng Tiền</th>
                                            <th className="p-4 font-medium text-sm">Người Bán</th>
                                            <th className="p-4 font-medium text-sm text-center">Chi tiết</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {customer.orders.length === 0 ? (
                                            <tr><td colSpan={5} className="p-8 text-center text-secondary">Chưa có đơn hàng nào.</td></tr>
                                        ) : customer.orders.map(order => (
                                            <tr key={order.id} className="border-b border-surface-border hover:bg-row-hover">
                                                <td className="p-4 font-medium text-primary">{order.order_code}</td>
                                                <td className="p-4 text-secondary">{dayjs(order.created_at).format('DD/MM/YYYY HH:mm')}</td>
                                                <td className="p-4 font-bold text-on-surface">{formatCurrency(order.total_amount)}</td>
                                                <td className="p-4 text-secondary">{order.user?.name || 'Đơn Website'}</td>
                                                <td className="p-4 text-center">
                                                    <Link href={route('retail.show', order.id)} className="text-primary hover:underline p-1">
                                                        <span className="material-symbols-outlined text-[18px]">visibility</span>
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}

                            {activeTab === 'tickets' && (
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-surface-container-low text-secondary border-b border-surface-border">
                                            <th className="p-4 font-medium text-sm">Mã BH</th>
                                            <th className="p-4 font-medium text-sm">Thiết bị</th>
                                            <th className="p-4 font-medium text-sm">Ngày Tạo</th>
                                            <th className="p-4 font-medium text-sm">Trạng thái</th>
                                            <th className="p-4 font-medium text-sm text-center">Chi tiết</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {customer.tickets.length === 0 ? (
                                            <tr><td colSpan={5} className="p-8 text-center text-secondary">Chưa có đơn bảo hành nào.</td></tr>
                                        ) : customer.tickets.map(ticket => (
                                            <tr key={ticket.id} className="border-b border-surface-border hover:bg-row-hover">
                                                <td className="p-4 font-medium text-primary">{ticket.ticket_code}</td>
                                                <td className="p-4">{ticket.device_name}</td>
                                                <td className="p-4 text-secondary">{dayjs(ticket.created_at).format('DD/MM/YYYY')}</td>
                                                <td className="p-4">
                                                    <span className="px-2 py-1 bg-surface-container text-secondary text-xs rounded uppercase">{ticket.status}</span>
                                                </td>
                                                <td className="p-4 text-center">
                                                    <Link href={route('tickets.show', ticket.id)} className="text-primary hover:underline p-1">
                                                        <span className="material-symbols-outlined text-[18px]">visibility</span>
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}

                            {activeTab === 'serials' && (
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-surface-container-low text-secondary border-b border-surface-border">
                                            <th className="p-4 font-medium text-sm">Serial / IMEI</th>
                                            <th className="p-4 font-medium text-sm">Sản phẩm</th>
                                            <th className="p-4 font-medium text-sm">Đơn mua</th>
                                            <th className="p-4 font-medium text-sm">Hạn bảo hành</th>
                                            <th className="p-4 font-medium text-sm">Ticket liên quan</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {ownedSerials.length === 0 ? (
                                            <tr><td colSpan={5} className="p-8 text-center text-secondary">Chưa có thiết bị Serial nào được gắn cho khách hàng này.</td></tr>
                                        ) : ownedSerials.map((s: any) => (
                                            <tr key={s.id} className="border-b border-surface-border hover:bg-row-hover">
                                                <td className="p-4 font-mono font-bold text-primary">{s.serial_number}</td>
                                                <td className="p-4">{s.part?.name || '-'}</td>
                                                <td className="p-4 text-secondary">{s.sold_order?.order_code || '-'}</td>
                                                <td className="p-4">
                                                    {s.warranty_expires_at ? (
                                                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${dayjs(s.warranty_expires_at).isAfter(dayjs()) ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                                            {dayjs(s.warranty_expires_at).format('DD/MM/YYYY')}
                                                        </span>
                                                    ) : '-'}
                                                </td>
                                                <td className="p-4">
                                                    {s.tickets?.length > 0 ? (
                                                        <div className="flex flex-wrap gap-1">
                                                            {s.tickets.map((t: any) => (
                                                                <Link key={t.id} href={route('tickets.show', t.id)} className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:underline">
                                                                    {t.ticket_code}
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    ) : <span className="text-secondary text-xs">Chưa có</span>}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
