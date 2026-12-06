import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { formatCurrency } from '@/utils/format';
import { TICKET_TYPE_LABELS, TICKET_TYPE_BADGES } from '@/utils/ticketTypes';
import SelectInput from '@/Components/SelectInput';

interface Props {
    commissions: any[];
    summary: any[];
    users: { id: number; name: string; role: string }[];
    filters: {
        month: string;
        user_id: string;
        status: string;
    };
    isAdmin: boolean;
}

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
    pending: { label: 'Chờ duyệt', className: 'bg-amber-50 text-amber-700 border-amber-200' },
    approved: { label: 'Đã duyệt', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    paid: { label: 'Đã chi trả', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export default function Index({ commissions, summary, users, filters, isAdmin }: Props) {
    const [month, setMonth] = useState(filters.month);
    const [userId, setUserId] = useState(filters.user_id);
    const [status, setStatus] = useState(filters.status);

    const applyFilters = (next: { month?: string; user_id?: string; status?: string }) => {
        const params = {
            month: next.month ?? month,
            user_id: next.user_id ?? userId,
            status: next.status ?? status,
        };
        router.get(route('commissions.index'), params, { preserveState: true, replace: true });
    };

    const totalPayroll = summary.reduce((s, r) => s + Number(r.total_income || 0), 0);
    const totalCommission = summary.reduce((s, r) => s + Number(r.total_commission || 0), 0);
    const totalTickets = summary.reduce((s, r) => s + Number(r.ticket_count || 0), 0);

    return (
        <AuthenticatedLayout>
            <Head title="Lương & Hoa hồng KTV" />

            <div className="max-w-[1400px] mx-auto pb-16 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Lương & Hoa hồng Kỹ thuật viên</h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Tổng hợp lương cứng, hoa hồng sửa chữa và thưởng bảo hành theo tháng.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            type="month"
                            value={month}
                            onChange={(e) => {
                                setMonth(e.target.value);
                                applyFilters({ month: e.target.value });
                            }}
                            className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-medium bg-white"
                        />
                        {isAdmin && (
                            <div className="w-52">
                                <SelectInput
                                    value={userId}
                                    onChange={(val) => {
                                        const v = String(val);
                                        setUserId(v);
                                        applyFilters({ user_id: v });
                                    }}
                                    options={[
                                        { value: '', label: 'Tất cả nhân viên' },
                                        ...users.map((u) => ({ value: String(u.id), label: u.name })),
                                    ]}
                                />
                            </div>
                        )}
                        <div className="w-44">
                            <SelectInput
                                value={status}
                                onChange={(val) => {
                                    const v = String(val);
                                    setStatus(v);
                                    applyFilters({ status: v });
                                }}
                                options={[
                                    { value: '', label: 'Tất cả trạng thái' },
                                    { value: 'pending', label: 'Chờ duyệt' },
                                    { value: 'approved', label: 'Đã duyệt' },
                                    { value: 'paid', label: 'Đã chi trả' },
                                ]}
                            />
                        </div>
                    </div>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Tổng thu nhập kỳ {month}</div>
                        <div className="text-2xl font-bold text-slate-900 mt-2">{formatCurrency(totalPayroll)}</div>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Tổng hoa hồng & thưởng</div>
                        <div className="text-2xl font-bold text-emerald-600 mt-2">{formatCurrency(totalCommission)}</div>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">Tổng lượt ticket tính thưởng</div>
                        <div className="text-2xl font-bold text-brand-blue mt-2">{totalTickets} lượt</div>
                    </div>
                </div>

                {/* Staff Payroll Summary */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                        <h2 className="font-bold text-slate-900">Bảng tổng hợp theo nhân viên ({month})</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                                <tr>
                                    <th className="px-5 py-3 text-left">Nhân viên</th>
                                    <th className="px-5 py-3 text-right">Lương cứng</th>
                                    <th className="px-5 py-3 text-center">Số ca</th>
                                    <th className="px-5 py-3 text-right">HH Sửa chữa</th>
                                    <th className="px-5 py-3 text-right">Thưởng BH</th>
                                    <th className="px-5 py-3 text-right">Tổng hoa hồng</th>
                                    <th className="px-5 py-3 text-right">Tổng thu nhập</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {summary.map((row) => (
                                    <tr key={row.user_id} className="hover:bg-slate-50/70">
                                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                                            <div>{row.name}</div>
                                            <div className="text-xs text-slate-400 font-normal">
                                                Tỉ lệ sửa: {row.commission_rate}% · Thưởng BH: {formatCurrency(row.warranty_bonus_rate)}
                                            </div>
                                        </td>
                                        <td className="px-5 py-3.5 text-right font-mono">{formatCurrency(row.base_salary)}</td>
                                        <td className="px-5 py-3.5 text-center font-semibold">{row.ticket_count}</td>
                                        <td className="px-5 py-3.5 text-right font-mono text-blue-600">{formatCurrency(row.repair_commission)}</td>
                                        <td className="px-5 py-3.5 text-right font-mono text-teal-600">{formatCurrency(row.warranty_bonus)}</td>
                                        <td className="px-5 py-3.5 text-right font-mono font-bold text-emerald-600">{formatCurrency(row.total_commission)}</td>
                                        <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-900">{formatCurrency(row.total_income)}</td>
                                    </tr>
                                ))}
                                {summary.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                                            Chưa có dữ liệu nhân viên trong kỳ này.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Detailed Ticket Commissions */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                        <h2 className="font-bold text-slate-900">Chi tiết hoa hồng từng Ticket</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                                <tr>
                                    <th className="px-5 py-3 text-left">Ticket</th>
                                    <th className="px-5 py-3 text-left">Loại đơn</th>
                                    <th className="px-5 py-3 text-left">Nhân viên</th>
                                    <th className="px-5 py-3 text-left">Vai trò</th>
                                    <th className="px-5 py-3 text-right">Cơ sở tính</th>
                                    <th className="px-5 py-3 text-right">Hoa hồng</th>
                                    <th className="px-5 py-3 text-center">Trạng thái</th>
                                    {isAdmin && <th className="px-5 py-3 text-right">Thao tác</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {commissions.map((item) => {
                                    const st = STATUS_BADGES[item.status] || STATUS_BADGES.pending;
                                    return (
                                        <tr key={item.id} className="hover:bg-slate-50/70">
                                            <td className="px-5 py-3.5">
                                                {item.ticket ? (
                                                    <Link href={route('tickets.show', item.ticket.id)} className="font-bold text-brand-blue hover:underline">
                                                        {item.ticket.ticket_code}
                                                    </Link>
                                                ) : (
                                                    '#' + item.ticket_id
                                                )}
                                                <div className="text-xs text-slate-500">{item.ticket?.device_name}</div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${TICKET_TYPE_BADGES[item.ticket?.type] || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                                                    {TICKET_TYPE_LABELS[item.ticket?.type] || item.ticket?.type}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 font-medium text-slate-900">{item.user?.name}</td>
                                            <td className="px-5 py-3.5 text-xs uppercase text-slate-500">{item.role === 'lead' ? 'Trưởng nhóm' : 'Kỹ thuật'}</td>
                                            <td className="px-5 py-3.5 text-right font-mono text-slate-600">{formatCurrency(item.base_amount)}</td>
                                            <td className="px-5 py-3.5 text-right font-mono font-bold text-emerald-600">{formatCurrency(item.commission_amount)}</td>
                                            <td className="px-5 py-3.5 text-center">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${st.className}`}>
                                                    {st.label}
                                                </span>
                                            </td>
                                            {isAdmin && (
                                                <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                                                    {item.status === 'pending' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => router.post(route('commissions.approve', item.id), {}, { preserveScroll: true })}
                                                            className="px-3 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                                                        >
                                                            Duyệt
                                                        </button>
                                                    )}
                                                    {item.status === 'approved' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => router.post(route('commissions.pay', item.id), {}, { preserveScroll: true })}
                                                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                                                        >
                                                            Chi trả
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                                {commissions.length === 0 && (
                                    <tr>
                                        <td colSpan={isAdmin ? 8 : 7} className="px-5 py-8 text-center text-slate-400">
                                            Chưa có hoa hồng nào được ghi nhận trong tháng {month}.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
