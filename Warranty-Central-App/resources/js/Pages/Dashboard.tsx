import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { DonutChart, RevenueColumnChart } from '@/Components/DashboardCharts';
import { Head, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';

interface TicketStats {
    total: number;
    by_status: {
        pending: number;
        diagnosing: number;
        waiting_for_parts: number;
        repairing: number;
        testing: number;
        completed: number;
        returned: number;
        cancelled: number;
    };
    by_type: {
        repair: number;
        warranty: number;
        onsite: number;
    };
    new_today: number;
    new_this_week: number;
    new_this_month: number;
    completion_rate: number;
    active_in_progress: number;
}

interface OverdueItem {
    id: number;
    ticket_code: string;
    device_name: string;
    customer_name: string;
    customer_phone: string;
    priority: string;
    status: string;
    days_overdue: number;
    deadline: string;
    lead_name: string;
}

interface OverdueStats {
    total_overdue: number;
    by_priority: {
        urgent: number;
        high: number;
        medium: number;
        low: number;
    };
    top_list: OverdueItem[];
}

interface MyRecentTicket {
    id: number;
    ticket_code: string;
    device_name: string;
    customer_name: string;
    customer_phone: string;
    status: string;
    priority: string;
    updated_at: string;
    type: string;
}

interface MyCaseStats {
    total: number;
    active: number;
    completed: number;
    as_lead: number;
    as_technician: number;
    recent_tickets: MyRecentTicket[];
}

interface MonthlyRevenue {
    month: string;
    repair: number;
    retail: number;
    total: number;
}

interface RevenueStats {
    total_revenue: number;
    repair_revenue: number;
    retail_revenue: number;
    paid_revenue: number;
    unpaid_revenue: number;
    this_month_revenue: number;
    last_month_revenue: number;
    growth_rate: number;
    monthly_chart: MonthlyRevenue[];
}

interface UrgentPart {
    id: number;
    sku: string;
    name: string;
    stock: number;
    min_stock: number;
    price: number;
    status: 'out_of_stock' | 'low_stock';
    unit: string;
    brand: string;
    category: string;
}

interface InventoryStats {
    total_parts: number;
    out_of_stock_count: number;
    low_stock_count: number;
    healthy_stock_count: number;
    urgent_list: UrgentPart[];
}

interface TopTech {
    id: number;
    name: string;
    email: string;
    role: string;
    status: string;
    completed_count: number;
    active_count: number;
}

interface StaffStats {
    total_staff: number;
    by_role: {
        admin: number;
        lead: number;
        technician: number;
        staff: number;
    };
    by_status: {
        active: number;
        pending: number;
        inactive: number;
    };
    top_technicians: TopTech[];
}

interface DashboardProps extends PageProps {
    ticketStats: TicketStats;
    overdueStats: OverdueStats;
    myCaseStats: MyCaseStats;
    revenueStats: RevenueStats;
    inventoryStats: InventoryStats;
    staffStats: StaffStats;
}

export default function Dashboard({
    auth,
    ticketStats,
    overdueStats,
    myCaseStats,
    revenueStats,
    inventoryStats,
    staffStats,
}: DashboardProps) {
    const [activeTab, setActiveTab] = useState<'all' | 'cases' | 'revenue' | 'inventory'>('all');

    const formatCurrency = (amount: number) =>
        new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0,
        }).format(amount);

    const formatCompactNumber = (num: number) => {
        if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + ' tỷ';
        if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + ' tr';
        if (num >= 1_000) return (num / 1_000).toFixed(0) + ' k';
        return num.toLocaleString('vi-VN');
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">Mới tiếp nhận</span>;
            case 'diagnosing':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">Đang kiểm tra</span>;
            case 'waiting_for_parts':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200">Chờ linh kiện</span>;
            case 'repairing':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">Đang sửa chữa</span>;
            case 'testing':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-cyan-50 text-cyan-700 border border-cyan-200">Đang test</span>;
            case 'completed':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">Hoàn thành</span>;
            case 'returned':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-300">Đã giao khách</span>;
            case 'cancelled':
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200">Đã hủy</span>;
            default:
                return <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-50 text-gray-600">{status}</span>;
        }
    };

    const getPriorityBadge = (priority: string) => {
        switch (priority?.toLowerCase()) {
            case 'urgent':
                return <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">Hỏa tốc</span>;
            case 'high':
                return <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-orange-100 text-orange-700 border border-orange-200">Cao</span>;
            case 'medium':
                return <span className="px-1.5 py-0.5 rounded text-[10px] font-normal bg-yellow-50 text-yellow-700 border border-yellow-200">Bình thường</span>;
            default:
                return <span className="px-1.5 py-0.5 rounded text-[10px] font-normal bg-gray-100 text-gray-600">Thấp</span>;
        }
    };

    const completedTotal = ticketStats.by_status.completed + ticketStats.by_status.returned;
    const ticketDonutSegments = [
        { label: 'Chờ tiếp nhận', value: ticketStats.by_status.pending, color: '#f59e0b' },
        { label: 'Đang xử lý', value: ticketStats.active_in_progress - ticketStats.by_status.waiting_for_parts, color: '#3b82f6' },
        { label: 'Chờ linh kiện', value: ticketStats.by_status.waiting_for_parts, color: '#a855f7' },
        { label: 'Hoàn thành / Đã trả', value: completedTotal, color: '#10b981' },
        { label: 'Đã hủy', value: ticketStats.by_status.cancelled, color: '#f43f5e' },
    ];

    const serviceTypeTotal = Math.max(
        ticketStats.by_type.repair + ticketStats.by_type.warranty + ticketStats.by_type.onsite,
        1
    );

    const paymentCollectionSegments = [
        { label: 'Đã thu (Thực thu)', value: Math.round(revenueStats.paid_revenue), color: '#10b981' },
        { label: 'Chưa thu (Công nợ)', value: Math.round(revenueStats.unpaid_revenue), color: '#f59e0b' },
    ];
    const collectionRate =
        revenueStats.total_revenue > 0
            ? Math.round((revenueStats.paid_revenue / revenueStats.total_revenue) * 100)
            : 0;

    const inventoryDonutSegments = [
        { label: 'Tồn an toàn', value: inventoryStats.healthy_stock_count, color: '#10b981' },
        { label: 'Sắp hết hàng', value: inventoryStats.low_stock_count, color: '#f59e0b' },
        { label: 'Đã hết hàng', value: inventoryStats.out_of_stock_count, color: '#ef4444' },
    ];
    const healthyPct =
        inventoryStats.total_parts > 0
            ? Math.round((inventoryStats.healthy_stock_count / inventoryStats.total_parts) * 100)
            : 100;

    const maxTechLoad = Math.max(
        ...staffStats.top_technicians.map((t) => t.completed_count + t.active_count),
        1
    );

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 tracking-tight">
                            Bảng điều khiển trung tâm
                        </h1>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Xin chào, <span className="font-semibold text-gray-700">{auth.user.name}</span> — Theo dõi trực quan tiến độ sửa chữa, doanh thu và tồn kho.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Quick Actions */}
                        <div className="flex items-center gap-1.5">
                            <Link
                                href={route('tickets.create')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
                            >
                                <span className="material-symbols-outlined text-sm">add</span>
                                Tiếp nhận Case
                            </Link>
                            <Link
                                href={route('retail.index')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-xs font-semibold transition-colors"
                            >
                                <span className="material-symbols-outlined text-sm text-emerald-600">point_of_sale</span>
                                Đơn bán lẻ
                            </Link>
                        </div>

                        {/* View Tabs */}
                        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200 text-xs font-medium">
                            {[
                                { key: 'all', label: 'Tổng quan' },
                                { key: 'cases', label: 'Case' },
                                { key: 'revenue', label: 'Doanh thu' },
                                { key: 'inventory', label: 'Kho & KTV' },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    onClick={() => setActiveTab(tab.key as typeof activeTab)}
                                    className={`px-3 py-1 rounded-md transition-all ${
                                        activeTab === tab.key
                                            ? 'bg-white text-gray-900 shadow-xs font-semibold'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            }
        >
            <Head title="Bảng điều khiển" />

            <div className="space-y-6 pb-10">
                {/* ========================================================= */}
                {/* 6 KPI CARDS WITH VISUAL PROGRESS INDICATORS */}
                {/* ========================================================= */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                    {/* 1. Tổng Case */}
                    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs hover:border-blue-300 transition-all">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Tổng Case</span>
                            <span className="material-symbols-outlined text-base text-blue-600 p-1.5 bg-blue-50 rounded-lg">build</span>
                        </div>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-extrabold text-gray-900">{ticketStats.total}</span>
                            <span className="text-[11px] font-semibold text-blue-600">+{ticketStats.new_today} hôm nay</span>
                        </div>
                        <div className="mt-2.5">
                            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${ticketStats.completion_rate}%` }} />
                            </div>
                            <div className="text-[10px] text-gray-500 mt-1 flex justify-between">
                                <span>Tỷ lệ xong</span>
                                <span className="font-semibold text-emerald-600">{ticketStats.completion_rate}%</span>
                            </div>
                        </div>
                    </div>

                    {/* 2. Case trễ hạn */}
                    <div className={`rounded-xl border p-4 shadow-xs transition-all ${
                        overdueStats.total_overdue > 0 ? 'bg-red-50/40 border-red-200 hover:border-red-400' : 'bg-white border-gray-200'
                    }`}>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-red-600">Trễ hạn</span>
                            <span className="material-symbols-outlined text-base text-red-600 p-1.5 bg-red-100 rounded-lg">alarm_on</span>
                        </div>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-extrabold text-red-600">{overdueStats.total_overdue}</span>
                            {overdueStats.by_priority.urgent > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 animate-pulse">
                                    {overdueStats.by_priority.urgent} hỏa tốc
                                </span>
                            )}
                        </div>
                        <div className="mt-2.5 text-[10px] text-gray-500 flex items-center justify-between">
                            <span>Cao: <b className="text-orange-600">{overdueStats.by_priority.high}</b></span>
                            <span>Khác: <b>{overdueStats.by_priority.medium + overdueStats.by_priority.low}</b></span>
                        </div>
                    </div>

                    {/* 3. Case của tôi */}
                    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs hover:border-indigo-300 transition-all">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">Case của tôi</span>
                            <span className="material-symbols-outlined text-base text-indigo-600 p-1.5 bg-indigo-50 rounded-lg">person_pin</span>
                        </div>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-extrabold text-gray-900">{myCaseStats.total}</span>
                            <span className="text-[11px] font-semibold text-indigo-600">{myCaseStats.active} đang làm</span>
                        </div>
                        <div className="mt-2.5">
                            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-indigo-500 rounded-full"
                                    style={{ width: `${myCaseStats.total > 0 ? Math.round((myCaseStats.completed / myCaseStats.total) * 100) : 0}%` }}
                                />
                            </div>
                            <div className="text-[10px] text-gray-500 mt-1 flex justify-between">
                                <span>Trưởng: {myCaseStats.as_lead}</span>
                                <span className="text-emerald-600 font-semibold">{myCaseStats.completed} xong</span>
                            </div>
                        </div>
                    </div>

                    {/* 4. Tổng doanh thu */}
                    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs hover:border-emerald-300 transition-all">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Doanh thu</span>
                            <span className="material-symbols-outlined text-base text-emerald-600 p-1.5 bg-emerald-50 rounded-lg">payments</span>
                        </div>
                        <div className="flex items-baseline justify-between gap-1">
                            <span className="text-xl font-extrabold text-gray-900 truncate">{formatCompactNumber(revenueStats.total_revenue)}</span>
                            <span className={`text-[11px] font-bold shrink-0 ${revenueStats.growth_rate >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {revenueStats.growth_rate >= 0 ? '↑' : '↓'} {Math.abs(revenueStats.growth_rate)}%
                            </span>
                        </div>
                        <div className="mt-2.5">
                            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${collectionRate}%` }} />
                            </div>
                            <div className="text-[10px] text-gray-500 mt-1 flex justify-between">
                                <span>Tháng này: {formatCompactNumber(revenueStats.this_month_revenue)}</span>
                                <span className="text-emerald-600 font-semibold">{collectionRate}% thu</span>
                            </div>
                        </div>
                    </div>

                    {/* 5. Cảnh báo kho */}
                    <div className={`rounded-xl border p-4 shadow-xs transition-all ${
                        inventoryStats.out_of_stock_count > 0 ? 'bg-amber-50/30 border-amber-200 hover:border-amber-400' : 'bg-white border-gray-200'
                    }`}>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Cảnh báo kho</span>
                            <span className="material-symbols-outlined text-base text-amber-600 p-1.5 bg-amber-100 rounded-lg">inventory_2</span>
                        </div>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-extrabold text-amber-700">
                                {inventoryStats.out_of_stock_count + inventoryStats.low_stock_count}
                            </span>
                            <span className="text-[11px] font-semibold text-red-600">{inventoryStats.out_of_stock_count} hết</span>
                        </div>
                        <div className="mt-2.5">
                            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${healthyPct}%` }} />
                            </div>
                            <div className="text-[10px] text-gray-500 mt-1 flex justify-between">
                                <span>Sắp hết: {inventoryStats.low_stock_count}</span>
                                <span className="text-emerald-600 font-semibold">{healthyPct}% ổn</span>
                            </div>
                        </div>
                    </div>

                    {/* 6. Nhân sự */}
                    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs hover:border-purple-300 transition-all">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-700">Nhân sự</span>
                            <span className="material-symbols-outlined text-base text-purple-600 p-1.5 bg-purple-50 rounded-lg">badge</span>
                        </div>
                        <div className="flex items-baseline justify-between">
                            <span className="text-2xl font-extrabold text-gray-900">{staffStats.total_staff}</span>
                            <span className="text-[11px] font-semibold text-emerald-600">{staffStats.by_status.active} active</span>
                        </div>
                        <div className="mt-2.5 text-[10px] text-gray-500 flex justify-between">
                            <span>KTV: <b className="text-purple-700">{staffStats.by_role.technician + staffStats.by_role.lead}</b></span>
                            <span>Admin: <b>{staffStats.by_role.admin}</b></span>
                        </div>
                    </div>
                </div>

                {/* ========================================================= */}
                {/* SECTION 1: BIỂU ĐỒ TRẠNG THÁI CASE & PHIẾU VIỆC CỦA TÔI */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'cases') && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Cột trái (7 cols): Donut Chart Trạng thái + Thanh tỷ trọng Loại hình */}
                        <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-base text-blue-600">donut_large</span>
                                            Phân bổ trạng thái &amp; loại hình Case
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            Di chuột vào biểu đồ để xem chi tiết từng nhóm trạng thái
                                        </p>
                                    </div>
                                    <Link
                                        href={route('tickets.index')}
                                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-0.5"
                                    >
                                        Danh sách <span className="material-symbols-outlined text-xs">arrow_forward</span>
                                    </Link>
                                </div>

                                <DonutChart
                                    segments={ticketDonutSegments}
                                    centerLabel="Tổng Case"
                                    centerValue={ticketStats.total}
                                />
                            </div>

                            {/* Service Type Proportion Bars */}
                            <div className="mt-5 pt-4 border-t border-gray-100">
                                <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-2.5">
                                    Tỷ trọng theo loại hình dịch vụ
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {[
                                        { label: 'Sửa chữa thường', code: 'SC', count: ticketStats.by_type.repair, bar: 'bg-blue-500', badge: 'bg-blue-100 text-blue-700' },
                                        { label: 'Bảo hành hãng', code: 'BH', count: ticketStats.by_type.warranty, bar: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-700' },
                                        { label: 'Tại nhà (On-site)', code: 'TN', count: ticketStats.by_type.onsite, bar: 'bg-purple-500', badge: 'bg-purple-100 text-purple-700' },
                                    ].map((t) => {
                                        const pct = Math.round((t.count / serviceTypeTotal) * 100);
                                        return (
                                            <div key={t.code} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <span className="text-xs font-medium text-gray-700">{t.label}</span>
                                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${t.badge}`}>{t.count}</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                                    <div className={`h-full ${t.bar} rounded-full`} style={{ width: `${pct}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Cột phải (5 cols): Case của tôi */}
                        <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-base text-indigo-600">assignment_ind</span>
                                            Phiếu việc của tôi
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            Vai trò: <span className="font-semibold text-gray-700">{auth.user.role}</span>
                                        </p>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        {myCaseStats.active} đang nhận
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-2 mb-3.5">
                                    <div className="text-center p-2 rounded-lg bg-slate-50 border border-slate-100">
                                        <span className="text-[10px] text-gray-500 block uppercase">Tổng nhận</span>
                                        <span className="text-base font-bold text-gray-800">{myCaseStats.total}</span>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-indigo-50/70 border border-indigo-100">
                                        <span className="text-[10px] text-indigo-600 block uppercase">Trưởng ticket</span>
                                        <span className="text-base font-bold text-indigo-800">{myCaseStats.as_lead}</span>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-emerald-50/70 border border-emerald-100">
                                        <span className="text-[10px] text-emerald-600 block uppercase">Đã xong</span>
                                        <span className="text-base font-bold text-emerald-800">{myCaseStats.completed}</span>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    {myCaseStats.recent_tickets.length === 0 ? (
                                        <div className="text-center py-8 text-xs text-gray-400">
                                            Hiện tại bạn chưa được phân công case nào.
                                        </div>
                                    ) : (
                                        myCaseStats.recent_tickets.slice(0, 4).map((ticket) => (
                                            <Link
                                                key={ticket.id}
                                                href={route('tickets.show', ticket.id)}
                                                className="flex items-center justify-between p-2.5 rounded-lg border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all text-xs"
                                            >
                                                <div className="min-w-0 pr-2">
                                                    <div className="font-semibold text-gray-900 truncate flex items-center gap-1.5">
                                                        <span>{ticket.ticket_code}</span>
                                                        {getPriorityBadge(ticket.priority)}
                                                    </div>
                                                    <div className="text-[11px] text-gray-500 truncate mt-0.5">
                                                        {ticket.device_name} • {ticket.customer_name}
                                                    </div>
                                                </div>
                                                <div className="shrink-0 text-right">
                                                    {getStatusBadge(ticket.status)}
                                                    <div className="text-[10px] text-gray-400 mt-1">{ticket.updated_at}</div>
                                                </div>
                                            </Link>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="pt-3 mt-3 border-t border-gray-100 text-center">
                                <Link
                                    href={route('tickets.index')}
                                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                                >
                                    Xem tất cả phiếu bảo hành →
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* SECTION 2: BIỂU ĐỒ DOANH THU 6 THÁNG & TỶ LỆ THU HỒI CÔNG NỢ */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'revenue') && (
                    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 pb-3 border-b border-gray-100">
                            <div>
                                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-base text-emerald-600">monitoring</span>
                                    Biểu đồ doanh thu &amp; hiệu quả thu tiền
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    So sánh doanh thu sửa chữa và bán lẻ POS/Website trong 6 tháng gần nhất
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="text-right">
                                    <span className="text-[11px] text-gray-500 block">Tổng doanh thu ghi nhận</span>
                                    <span className="text-lg font-extrabold text-emerald-600">
                                        {formatCurrency(revenueStats.total_revenue)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                            {/* Cột trái (8 cols): Biểu đồ cột đứng 6 tháng */}
                            <div className="lg:col-span-8">
                                <RevenueColumnChart
                                    data={revenueStats.monthly_chart}
                                    formatCurrency={formatCurrency}
                                    formatCompact={formatCompactNumber}
                                />
                            </div>

                            {/* Cột phải (4 cols): Donut Thực thu / Công nợ + 2 thẻ nguồn thu */}
                            <div className="lg:col-span-4 flex flex-col justify-between gap-4 bg-slate-50/70 border border-slate-200/80 rounded-xl p-4">
                                <div>
                                    <div className="text-xs font-bold text-gray-800 mb-3">
                                        Tỷ lệ thanh toán (Thực thu vs Công nợ)
                                    </div>
                                    <DonutChart
                                        segments={paymentCollectionSegments}
                                        centerLabel="Đã thu"
                                        centerValue={`${collectionRate}%`}
                                        size={126}
                                        strokeWidth={16}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-200">
                                    <div className="p-2.5 rounded-lg bg-white border border-blue-100">
                                        <div className="text-[11px] text-blue-700 font-medium">Sửa chữa</div>
                                        <div className="text-sm font-bold text-blue-900 mt-0.5">
                                            {formatCompactNumber(revenueStats.repair_revenue)}
                                        </div>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-white border border-emerald-100">
                                        <div className="text-[11px] text-emerald-700 font-medium">Bán lẻ POS</div>
                                        <div className="text-sm font-bold text-emerald-900 mt-0.5">
                                            {formatCompactNumber(revenueStats.retail_revenue)}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* SECTION 3: CẢNH BÁO CASE TRỄ HẠN */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'cases') && (
                    <div className="bg-white rounded-xl border border-red-200 p-5 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3 pb-3 border-b border-red-100">
                            <div>
                                <h3 className="text-sm font-bold text-red-700 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-base text-red-600">warning</span>
                                    Cảnh báo Case trễ hạn ({overdueStats.total_overdue} phiếu)
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Các case quá ngày hẹn khách hoặc tiếp nhận quá 3 ngày chưa bàn giao
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800">
                                    {overdueStats.by_priority.urgent} Hỏa tốc
                                </span>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-orange-800">
                                    {overdueStats.by_priority.high} Cao
                                </span>
                            </div>
                        </div>

                        {overdueStats.top_list.length === 0 ? (
                            <div className="text-center py-6 text-xs text-emerald-600 font-medium">
                                Hiện tại không có phiếu bảo hành nào bị trễ hạn.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-red-50/50 text-gray-600 uppercase text-[10px] font-semibold tracking-wider border-b border-red-100">
                                        <tr>
                                            <th className="py-2 px-3">Mã phiếu</th>
                                            <th className="py-2 px-3">Thiết bị</th>
                                            <th className="py-2 px-3">Khách hàng</th>
                                            <th className="py-2 px-3">Phụ trách</th>
                                            <th className="py-2 px-3">Trạng thái</th>
                                            <th className="py-2 px-3 text-center">Quá hạn</th>
                                            <th className="py-2 px-3 text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {overdueStats.top_list.map((item) => (
                                            <tr key={item.id} className="hover:bg-red-50/20 transition-colors">
                                                <td className="py-2.5 px-3 font-semibold text-gray-900 whitespace-nowrap">
                                                    <Link href={route('tickets.show', item.id)} className="hover:text-blue-600 hover:underline">
                                                        {item.ticket_code}
                                                    </Link>
                                                    <div className="mt-0.5">{getPriorityBadge(item.priority)}</div>
                                                </td>
                                                <td className="py-2.5 px-3 max-w-[160px] truncate text-gray-700">{item.device_name}</td>
                                                <td className="py-2.5 px-3 text-gray-700 whitespace-nowrap">
                                                    <div className="font-medium">{item.customer_name}</div>
                                                    <div className="text-[11px] text-gray-400">{item.customer_phone}</div>
                                                </td>
                                                <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap">{item.lead_name}</td>
                                                <td className="py-2.5 px-3 whitespace-nowrap">{getStatusBadge(item.status)}</td>
                                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                                                        +{item.days_overdue} ngày
                                                    </span>
                                                    <div className="text-[10px] text-gray-400 mt-0.5">Hạn: {item.deadline}</div>
                                                </td>
                                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                    <Link
                                                        href={route('tickets.show', item.id)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-medium text-[11px] shadow-xs"
                                                    >
                                                        Xử lý ngay
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* ========================================================= */}
                {/* SECTION 4: SỨC KHỎE KHO LINH KIỆN & NĂNG SUẤT KỸ THUẬT VIÊN */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'inventory') && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Kho linh kiện (7 cols) */}
                        <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 p-5 shadow-xs">
                            <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                        <span className="material-symbols-outlined text-base text-amber-600">inventory</span>
                                        Sức khỏe kho linh kiện ({inventoryStats.total_parts} mã)
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Theo dõi tỷ lệ tồn an toàn và danh sách linh kiện cần nhập bổ sung
                                    </p>
                                </div>
                                <Link
                                    href={route('inventory.index')}
                                    className="text-xs text-amber-700 hover:text-amber-900 font-semibold flex items-center gap-0.5"
                                >
                                    Quản lý kho <span className="material-symbols-outlined text-xs">arrow_forward</span>
                                </Link>
                            </div>

                            <div className="mb-5 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                                <DonutChart
                                    segments={inventoryDonutSegments}
                                    centerLabel="An toàn"
                                    centerValue={`${healthyPct}%`}
                                    size={130}
                                    strokeWidth={16}
                                />
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-gray-50 text-gray-600 uppercase text-[10px] font-semibold border-b border-gray-100">
                                        <tr>
                                            <th className="py-2 px-2.5">Linh kiện</th>
                                            <th className="py-2 px-2">Mức tồn / Định mức</th>
                                            <th className="py-2 px-2 text-right">Giá bán</th>
                                            <th className="py-2 px-2 text-center">Trạng thái</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {inventoryStats.urgent_list.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="py-5 text-center text-gray-400">
                                                    Kho linh kiện đang ở trạng thái an toàn.
                                                </td>
                                            </tr>
                                        ) : (
                                            inventoryStats.urgent_list.map((part) => {
                                                const ratio =
                                                    part.min_stock > 0
                                                        ? Math.min(100, Math.round((part.stock / part.min_stock) * 100))
                                                        : 0;
                                                return (
                                                    <tr key={part.id} className="hover:bg-gray-50">
                                                        <td className="py-2 px-2.5">
                                                            <div className="font-semibold text-gray-900 truncate max-w-[180px]">{part.name}</div>
                                                            <div className="text-[10px] text-gray-400">{part.sku} • {part.unit}</div>
                                                        </td>
                                                        <td className="py-2 px-2 min-w-[130px]">
                                                            <div className="flex justify-between text-[11px] mb-1">
                                                                <span className={`font-bold ${part.stock <= 0 ? 'text-red-600' : 'text-amber-600'}`}>
                                                                    {part.stock}
                                                                </span>
                                                                <span className="text-gray-400">/ min {part.min_stock}</span>
                                                            </div>
                                                            <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full ${part.stock <= 0 ? 'bg-red-500' : 'bg-amber-500'}`}
                                                                    style={{ width: `${Math.max(ratio, part.stock > 0 ? 12 : 0)}%` }}
                                                                />
                                                            </div>
                                                        </td>
                                                        <td className="py-2 px-2 text-right text-gray-700 font-medium">
                                                            {formatCompactNumber(part.price)}
                                                        </td>
                                                        <td className="py-2 px-2 text-center">
                                                            {part.status === 'out_of_stock' ? (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">Hết hàng</span>
                                                            ) : (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700">Sắp hết</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Năng suất KTV (5 cols) */}
                        <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-base text-purple-600">groups</span>
                                            Nhân sự &amp; năng suất kỹ thuật viên
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                            So sánh số case đã hoàn thành và đang xử lý
                                        </p>
                                    </div>
                                    <Link
                                        href={route('users.index')}
                                        className="text-xs text-purple-700 hover:text-purple-900 font-semibold"
                                    >
                                        Danh sách →
                                    </Link>
                                </div>

                                <div className="grid grid-cols-3 gap-2 mb-4">
                                    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100 text-center">
                                        <div className="text-[10px] text-blue-700 uppercase font-semibold">Admin</div>
                                        <div className="text-base font-bold text-blue-900">{staffStats.by_role.admin}</div>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-100 text-center">
                                        <div className="text-[10px] text-purple-700 uppercase font-semibold">Kỹ thuật</div>
                                        <div className="text-base font-bold text-purple-900">
                                            {staffStats.by_role.technician + staffStats.by_role.lead}
                                        </div>
                                    </div>
                                    <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100 text-center">
                                        <div className="text-[10px] text-emerald-700 uppercase font-semibold">Đang active</div>
                                        <div className="text-base font-bold text-emerald-900">{staffStats.by_status.active}</div>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                                        <span>Top Kỹ thuật viên</span>
                                        <div className="flex items-center gap-3 text-[10px] text-gray-500 font-normal">
                                            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Đã xong</span>
                                            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400" /> Đang làm</span>
                                        </div>
                                    </div>
                                    {staffStats.top_technicians.map((tech, idx) => {
                                        const completedW = (tech.completed_count / maxTechLoad) * 100;
                                        const activeW = (tech.active_count / maxTechLoad) * 100;
                                        return (
                                            <div key={tech.id} className="p-2.5 rounded-lg bg-slate-50/80 border border-slate-100 text-xs">
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                                            idx === 0 ? 'bg-amber-400 text-amber-950' :
                                                            idx === 1 ? 'bg-slate-300 text-slate-800' :
                                                            idx === 2 ? 'bg-amber-600 text-white' : 'bg-slate-200 text-slate-600'
                                                        }`}>
                                                            {idx + 1}
                                                        </span>
                                                        <span className="font-semibold text-gray-900 truncate">{tech.name}</span>
                                                    </div>
                                                    <span className="text-[11px] font-semibold text-gray-700 shrink-0">
                                                        <span className="text-emerald-600">{tech.completed_count}</span> / {tech.active_count} đang làm
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden flex">
                                                    <div className="h-full bg-emerald-500" style={{ width: `${completedW}%` }} />
                                                    <div className="h-full bg-blue-400" style={{ width: `${activeW}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="pt-3 mt-4 border-t border-gray-100 text-center text-[11px] text-gray-400">
                                Năng suất tính theo thời gian thực dựa trên số phiếu đã bàn giao.
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
