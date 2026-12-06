import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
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

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const formatCompactNumber = (num: number) => {
        if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + ' tỷ';
        if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + ' tr';
        if (num >= 1_000) return (num / 1_000).toFixed(0) + ' k';
        return num.toLocaleString('vi-VN');
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">Mới tiếp nhận</span>;
            case 'diagnosing':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">Đang kiểm tra</span>;
            case 'waiting_for_parts':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">Chờ linh kiện</span>;
            case 'repairing':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">Đang sửa chữa</span>;
            case 'testing':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-cyan-50 text-cyan-700 border border-cyan-200">Đang test</span>;
            case 'completed':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">Hoàn thành</span>;
            case 'returned':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 border border-gray-300">Đã giao khách</span>;
            case 'cancelled':
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">Đã hủy</span>;
            default:
                return <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-50 text-gray-600">{status}</span>;
        }
    };

    const getPriorityBadge = (priority: string) => {
        switch (priority?.toLowerCase()) {
            case 'urgent':
                return <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-700 border border-red-300">Hỏa tốc</span>;
            case 'high':
                return <span className="px-1.5 py-0.5 rounded text-[11px] font-semibold bg-orange-100 text-orange-700 border border-orange-200">Cao</span>;
            case 'medium':
                return <span className="px-1.5 py-0.5 rounded text-[11px] font-normal bg-yellow-50 text-yellow-700 border border-yellow-200">Bình thường</span>;
            default:
                return <span className="px-1.5 py-0.5 rounded text-[11px] font-normal bg-gray-100 text-gray-600">Thấp</span>;
        }
    };

    // Tìm giá trị max doanh thu trong chart để vẽ tỷ lệ thanh bar
    const maxChartValue = Math.max(...revenueStats.monthly_chart.map((m) => m.total), 1);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900 tracking-tight">
                            Bảng điều khiển trung tâm
                        </h1>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Xin chào, <span className="font-semibold text-gray-700">{auth.user.name}</span>! Tổng quan tình hình hoạt động bảo hành & kho vận.
                        </p>
                    </div>

                    {/* Filter quick tabs */}
                    <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg border border-gray-200 self-start sm:self-auto text-xs font-medium">
                        <button
                            onClick={() => setActiveTab('all')}
                            className={`px-3 py-1.5 rounded-md transition-all ${
                                activeTab === 'all' ? 'bg-white text-gray-900 shadow-sm font-semibold' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Tất cả chỉ số
                        </button>
                        <button
                            onClick={() => setActiveTab('cases')}
                            className={`px-3 py-1.5 rounded-md transition-all ${
                                activeTab === 'cases' ? 'bg-white text-gray-900 shadow-sm font-semibold' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Quản lý Case
                        </button>
                        <button
                            onClick={() => setActiveTab('revenue')}
                            className={`px-3 py-1.5 rounded-md transition-all ${
                                activeTab === 'revenue' ? 'bg-white text-gray-900 shadow-sm font-semibold' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Doanh thu
                        </button>
                        <button
                            onClick={() => setActiveTab('inventory')}
                            className={`px-3 py-1.5 rounded-md transition-all ${
                                activeTab === 'inventory' ? 'bg-white text-gray-900 shadow-sm font-semibold' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Kho & Nhân sự
                        </button>
                    </div>
                </div>
            }
        >
            <Head title="Bảng điều khiển" />

            <div className="space-y-6 pb-10">
                {/* ========================================================= */}
                {/* 6 TOP METRIC CARDS (HIGH LEVEL KPI) */}
                {/* ========================================================= */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                    {/* 1. Tổng Case */}
                    <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs hover:border-blue-400 transition-colors">
                        <div className="flex items-center justify-between text-gray-500 mb-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-gray-600">Tổng Case</span>
                            <span className="material-symbols-outlined text-base text-blue-600 p-1.5 bg-blue-50 rounded-lg">build</span>
                        </div>
                        <div className="text-xl font-bold text-gray-900">{ticketStats.total}</div>
                        <div className="text-[11px] text-gray-500 mt-1 flex items-center justify-between">
                            <span>Hôm nay: <strong className="text-blue-600">+{ticketStats.new_today}</strong></span>
                            <span className="text-emerald-600 font-medium">{ticketStats.completion_rate}% xong</span>
                        </div>
                    </div>

                    {/* 2. Case trễ hạn */}
                    <div className={`bg-white rounded-xl border p-3.5 shadow-xs transition-colors ${
                        overdueStats.total_overdue > 0 ? 'border-red-200 hover:border-red-400 bg-red-50/20' : 'border-gray-200'
                    }`}>
                        <div className="flex items-center justify-between text-gray-500 mb-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-red-600 font-semibold">Trễ hạn</span>
                            <span className="material-symbols-outlined text-base text-red-600 p-1.5 bg-red-100/70 rounded-lg">alarm_on</span>
                        </div>
                        <div className="text-xl font-bold text-red-600">{overdueStats.total_overdue}</div>
                        <div className="text-[11px] text-gray-500 mt-1 flex items-center gap-1.5">
                            <span className="inline-block w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                            <span>{overdueStats.by_priority.urgent} case khẩn cấp</span>
                        </div>
                    </div>

                    {/* 3. Case của tôi */}
                    <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs hover:border-indigo-400 transition-colors">
                        <div className="flex items-center justify-between text-gray-500 mb-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-indigo-700">Case của tôi</span>
                            <span className="material-symbols-outlined text-base text-indigo-600 p-1.5 bg-indigo-50 rounded-lg">person_pin</span>
                        </div>
                        <div className="text-xl font-bold text-gray-900">{myCaseStats.total}</div>
                        <div className="text-[11px] text-gray-500 mt-1 flex items-center justify-between">
                            <span>Đang làm: <strong className="text-indigo-600">{myCaseStats.active}</strong></span>
                            <span>Xong: <strong className="text-emerald-600">{myCaseStats.completed}</strong></span>
                        </div>
                    </div>

                    {/* 4. Doanh thu */}
                    <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs hover:border-emerald-400 transition-colors">
                        <div className="flex items-center justify-between text-gray-500 mb-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-emerald-700">Tổng doanh thu</span>
                            <span className="material-symbols-outlined text-base text-emerald-600 p-1.5 bg-emerald-50 rounded-lg">payments</span>
                        </div>
                        <div className="text-xl font-bold text-gray-900">{formatCompactNumber(revenueStats.total_revenue)}</div>
                        <div className="text-[11px] text-gray-500 mt-1 flex items-center justify-between">
                            <span>Tháng này: {formatCompactNumber(revenueStats.this_month_revenue)}</span>
                            {revenueStats.growth_rate >= 0 ? (
                                <span className="text-emerald-600 font-semibold">+{revenueStats.growth_rate}%</span>
                            ) : (
                                <span className="text-rose-600 font-semibold">{revenueStats.growth_rate}%</span>
                            )}
                        </div>
                    </div>

                    {/* 5. Cảnh báo tồn kho */}
                    <div className={`bg-white rounded-xl border p-3.5 shadow-xs transition-colors ${
                        inventoryStats.out_of_stock_count > 0 ? 'border-amber-200 hover:border-amber-400 bg-amber-50/20' : 'border-gray-200'
                    }`}>
                        <div className="flex items-center justify-between text-gray-500 mb-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-amber-700">Cảnh báo kho</span>
                            <span className="material-symbols-outlined text-base text-amber-600 p-1.5 bg-amber-100/70 rounded-lg">inventory_2</span>
                        </div>
                        <div className="text-xl font-bold text-amber-700">
                            {inventoryStats.out_of_stock_count + inventoryStats.low_stock_count}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-1 flex items-center justify-between">
                            <span className="text-red-600 font-medium">{inventoryStats.out_of_stock_count} hết</span>
                            <span className="text-amber-600">{inventoryStats.low_stock_count} sắp hết</span>
                        </div>
                    </div>

                    {/* 6. Nhân sự */}
                    <div className="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs hover:border-purple-400 transition-colors">
                        <div className="flex items-center justify-between text-gray-500 mb-2">
                            <span className="text-xs font-medium uppercase tracking-wider text-purple-700">Nhân sự</span>
                            <span className="material-symbols-outlined text-base text-purple-600 p-1.5 bg-purple-50 rounded-lg">badge</span>
                        </div>
                        <div className="text-xl font-bold text-gray-900">{staffStats.total_staff}</div>
                        <div className="text-[11px] text-gray-500 mt-1 flex items-center justify-between">
                            <span>{staffStats.by_role.technician + staffStats.by_role.lead} KTV</span>
                            <span className="text-emerald-600 font-medium">{staffStats.by_status.active} online</span>
                        </div>
                    </div>
                </div>

                {/* ========================================================= */}
                {/* SECTION 1 & 2: THỐNG KÊ CASE & CASE CỦA TÔI */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'cases') && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Cột trái (7 cols): Phân bổ trạng thái & Loại hình Case */}
                        <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
                            <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-gray-100">
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                        <span className="material-symbols-outlined text-base text-blue-600">donut_small</span>
                                        Thống kê trạng thái & loại hình Case
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-0.5">Phân bổ {ticketStats.total} phiếu tiếp nhận trên toàn hệ thống</p>
                                </div>
                                <Link
                                    href={route('tickets.index')}
                                    className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-0.5"
                                >
                                    Xem tất cả <span className="material-symbols-outlined text-xs">arrow_forward</span>
                                </Link>
                            </div>

                            {/* Status Pipeline Cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                                <div className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200/80">
                                    <div className="text-[11px] font-medium text-amber-700">Chờ tiếp nhận</div>
                                    <div className="text-lg font-bold text-amber-800 mt-0.5">{ticketStats.by_status.pending}</div>
                                    <div className="text-[10px] text-amber-600/90 mt-0.5">Mới tạo trên hệ thống</div>
                                </div>

                                <div className="p-2.5 rounded-lg bg-blue-50/60 border border-blue-200/80">
                                    <div className="text-[11px] font-medium text-blue-700">Đang xử lý</div>
                                    <div className="text-lg font-bold text-blue-800 mt-0.5">{ticketStats.active_in_progress}</div>
                                    <div className="text-[10px] text-blue-600/90 mt-0.5">Kiểm tra, sửa & test</div>
                                </div>

                                <div className="p-2.5 rounded-lg bg-purple-50/60 border border-purple-200/80">
                                    <div className="text-[11px] font-medium text-purple-700">Chờ linh kiện</div>
                                    <div className="text-lg font-bold text-purple-800 mt-0.5">{ticketStats.by_status.waiting_for_parts}</div>
                                    <div className="text-[10px] text-purple-600/90 mt-0.5">Tạm dừng đợi vật tư</div>
                                </div>

                                <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-200/80">
                                    <div className="text-[11px] font-medium text-emerald-700">Đã hoàn thành</div>
                                    <div className="text-lg font-bold text-emerald-800 mt-0.5">
                                        {ticketStats.by_status.completed + ticketStats.by_status.returned}
                                    </div>
                                    <div className="text-[10px] text-emerald-600/90 mt-0.5">Sẵn sàng bàn giao</div>
                                </div>
                            </div>

                            {/* Service Type Distribution & Quick Stats */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-100">
                                <div className="flex items-center gap-3 p-2 rounded-lg bg-gray-50 border border-gray-100">
                                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                                        SC
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500">Sửa chữa thường</div>
                                        <div className="text-sm font-bold text-gray-800">{ticketStats.by_type.repair} đơn</div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 p-2 rounded-lg bg-gray-50 border border-gray-100">
                                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0">
                                        BH
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500">Bảo hành hãng</div>
                                        <div className="text-sm font-bold text-gray-800">{ticketStats.by_type.warranty} đơn</div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 p-2 rounded-lg bg-gray-50 border border-gray-100">
                                    <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs shrink-0">
                                        TN
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500">Tại nhà (On-site)</div>
                                        <div className="text-sm font-bold text-gray-800">{ticketStats.by_type.onsite} đơn</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Cột phải (5 cols): Case của tôi (Cá nhân hóa) */}
                        <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-4 shadow-xs flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-base text-indigo-600">assignment_ind</span>
                                            Phiếu việc của tôi
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-0.5">Vai trò: <span className="font-semibold text-gray-700">{auth.user.role}</span></p>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        {myCaseStats.active} case đang nhận
                                    </span>
                                </div>

                                {/* Mini summary badges */}
                                <div className="grid grid-cols-3 gap-2 mb-3">
                                    <div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-100">
                                        <span className="text-[10px] text-gray-500 block uppercase">Tổng nhận</span>
                                        <span className="text-base font-bold text-gray-800">{myCaseStats.total}</span>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-indigo-50/70 border border-indigo-100">
                                        <span className="text-[10px] text-indigo-600 block uppercase">Trưởng ticket</span>
                                        <span className="text-base font-bold text-indigo-800">{myCaseStats.as_lead}</span>
                                    </div>
                                    <div className="text-center p-2 rounded-lg bg-emerald-50/70 border border-emerald-100">
                                        <span className="text-[10px] text-emerald-600 block uppercase">Đã xử lý xong</span>
                                        <span className="text-base font-bold text-emerald-800">{myCaseStats.completed}</span>
                                    </div>
                                </div>

                                {/* Danh sách 4 case gần nhất của tôi */}
                                <div className="space-y-2">
                                    {myCaseStats.recent_tickets.length === 0 ? (
                                        <div className="text-center py-6 text-xs text-gray-400">
                                            Hiện tại bạn chưa được phân công case nào.
                                        </div>
                                    ) : (
                                        myCaseStats.recent_tickets.slice(0, 4).map((ticket) => (
                                            <Link
                                                key={ticket.id}
                                                href={route('tickets.show', ticket.id)}
                                                className="flex items-center justify-between p-2 rounded-lg border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all text-xs"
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

                            <div className="pt-2 mt-2 border-t border-gray-100 text-center">
                                <Link
                                    href={route('tickets.index')}
                                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                                >
                                    Vào danh sách phiếu bảo hành để nhận đơn →
                                </Link>
                            </div>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* SECTION 3: CẢNH BÁO CASE TRỄ HẠN (OVERDUE TICKETS) */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'cases') && (
                    <div className="bg-white rounded-xl border border-red-200 p-4 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3 pb-2.5 border-b border-red-100">
                            <div>
                                <h3 className="text-sm font-bold text-red-700 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-base text-red-600">warning</span>
                                    Cảnh báo danh sách Case trễ hạn ({overdueStats.total_overdue} phiếu)
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Các case quá ngày hẹn khách hoặc tiếp nhận quá 3 ngày chưa bàn giao xong
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500">Mức khẩn:</span>
                                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800">
                                    {overdueStats.by_priority.urgent} Hỏa tốc
                                </span>
                                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-orange-100 text-orange-800">
                                    {overdueStats.by_priority.high} Cao
                                </span>
                            </div>
                        </div>

                        {overdueStats.top_list.length === 0 ? (
                            <div className="text-center py-6 text-xs text-emerald-600 font-medium">
                                🎉 Tuyệt vời! Hiện tại không có phiếu bảo hành nào bị trễ hạn.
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
                                                <td className="py-2.5 px-3 max-w-[160px] truncate text-gray-700">
                                                    {item.device_name}
                                                </td>
                                                <td className="py-2.5 px-3 text-gray-700 whitespace-nowrap">
                                                    <div className="font-medium">{item.customer_name}</div>
                                                    <div className="text-[11px] text-gray-400">{item.customer_phone}</div>
                                                </td>
                                                <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap">
                                                    {item.lead_name}
                                                </td>
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    {getStatusBadge(item.status)}
                                                </td>
                                                <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                                                        +{item.days_overdue} ngày
                                                    </span>
                                                    <div className="text-[10px] text-gray-400 mt-0.5">Hạn: {item.deadline}</div>
                                                </td>
                                                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                    <Link
                                                        href={route('tickets.show', item.id)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-medium text-[11px] shadow-xs"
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
                {/* SECTION 4: THỐNG KÊ DOANH THU (REVENUE) */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'revenue') && (
                    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 pb-2.5 border-b border-gray-100">
                            <div>
                                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-base text-emerald-600">monitoring</span>
                                    Thống kê doanh thu & tài chính
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">Tổng hợp từ dịch vụ sửa chữa và đơn hàng bán lẻ linh kiện POS</p>
                            </div>
                            <div className="text-right">
                                <span className="text-xs text-gray-500">Tổng thực thu: </span>
                                <span className="text-base font-bold text-emerald-600">{formatCurrency(revenueStats.total_revenue)}</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5 mb-5">
                            {/* Card 1: Dịch vụ sửa chữa */}
                            <div className="p-3 rounded-lg bg-blue-50/50 border border-blue-100">
                                <div className="text-xs text-blue-700 font-medium">Doanh thu sửa chữa</div>
                                <div className="text-lg font-bold text-blue-900 mt-1">{formatCurrency(revenueStats.repair_revenue)}</div>
                                <div className="text-[11px] text-gray-500 mt-1">Từ các phiếu bảo hành/sửa chữa</div>
                            </div>

                            {/* Card 2: Bán lẻ linh kiện */}
                            <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-100">
                                <div className="text-xs text-emerald-700 font-medium">Bán lẻ linh kiện (POS)</div>
                                <div className="text-lg font-bold text-emerald-900 mt-1">{formatCurrency(revenueStats.retail_revenue)}</div>
                                <div className="text-[11px] text-gray-500 mt-1">Từ các đơn hàng bán lẻ</div>
                            </div>

                            {/* Card 3: Đã thanh toán */}
                            <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                                <div className="text-xs text-gray-700 font-medium">Đã thanh toán (Thực thu)</div>
                                <div className="text-lg font-bold text-emerald-600 mt-1">{formatCurrency(revenueStats.paid_revenue)}</div>
                                <div className="text-[11px] text-gray-500 mt-1">Tiền mặt / chuyển khoản xong</div>
                            </div>

                            {/* Card 4: Công nợ / Chưa thanh toán */}
                            <div className="p-3 rounded-lg bg-amber-50/50 border border-amber-100">
                                <div className="text-xs text-amber-700 font-medium">Chưa thanh toán (Công nợ)</div>
                                <div className="text-lg font-bold text-amber-700 mt-1">{formatCurrency(revenueStats.unpaid_revenue)}</div>
                                <div className="text-[11px] text-gray-500 mt-1">Cần thu khi khách lấy máy</div>
                            </div>
                        </div>

                        {/* Visual Revenue Bars - 6 Months Trend */}
                        <div>
                            <div className="text-xs font-semibold text-gray-700 mb-2 flex items-center justify-between">
                                <span>Biểu đồ doanh thu 6 tháng gần nhất:</span>
                                <div className="flex items-center gap-3 text-[11px] text-gray-500">
                                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-blue-500 inline-block"></span> Sửa chữa</span>
                                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-emerald-500 inline-block"></span> Bán lẻ POS</span>
                                </div>
                            </div>

                            <div className="space-y-2.5 bg-gray-50 p-3 rounded-lg border border-gray-100">
                                {revenueStats.monthly_chart.map((m, idx) => {
                                    const percent = maxChartValue > 0 ? (m.total / maxChartValue) * 100 : 0;
                                    const repairPercent = m.total > 0 ? (m.repair / m.total) * 100 : 0;
                                    const retailPercent = m.total > 0 ? (m.retail / m.total) * 100 : 0;

                                    return (
                                        <div key={idx} className="flex items-center gap-3 text-xs">
                                            <span className="w-14 font-medium text-gray-600 shrink-0 text-right">{m.month}</span>
                                            <div className="flex-1 bg-gray-200 rounded-full h-3.5 overflow-hidden flex">
                                                <div
                                                    className="bg-blue-500 h-full transition-all duration-500"
                                                    style={{ width: `${(percent * repairPercent) / 100}%` }}
                                                    title={`Sửa chữa: ${formatCurrency(m.repair)}`}
                                                ></div>
                                                <div
                                                    className="bg-emerald-500 h-full transition-all duration-500"
                                                    style={{ width: `${(percent * retailPercent) / 100}%` }}
                                                    title={`Bán lẻ: ${formatCurrency(m.retail)}`}
                                                ></div>
                                            </div>
                                            <span className="w-24 text-right font-semibold text-gray-800 shrink-0">
                                                {formatCompactNumber(m.total)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* ========================================================= */}
                {/* SECTION 5 & 6: CẢNH BÁO TỒN KHO & THỐNG KÊ NHÂN SỰ */}
                {/* ========================================================= */}
                {(activeTab === 'all' || activeTab === 'inventory') && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* 5. Cảnh báo tồn kho linh kiện (7 cols) */}
                        <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 p-4 shadow-xs">
                            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-100">
                                <div>
                                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                        <span className="material-symbols-outlined text-base text-amber-600">inventory</span>
                                        Cảnh báo tồn kho linh kiện ({inventoryStats.out_of_stock_count + inventoryStats.low_stock_count} mục)
                                    </h3>
                                    <p className="text-xs text-gray-500 mt-0.5">Tổng {inventoryStats.total_parts} mã vật tư trong kho</p>
                                </div>
                                <Link
                                    href={route('inventory.index')}
                                    className="text-xs text-amber-700 hover:text-amber-900 font-semibold flex items-center gap-0.5"
                                >
                                    Quản lý kho <span className="material-symbols-outlined text-xs">arrow_forward</span>
                                </Link>
                            </div>

                            {/* 3 Trạng thái kho */}
                            <div className="grid grid-cols-3 gap-2.5 mb-3.5">
                                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200">
                                    <div className="text-[11px] font-medium text-red-700">Đã hết hàng</div>
                                    <div className="text-lg font-bold text-red-800 mt-0.5">{inventoryStats.out_of_stock_count}</div>
                                    <div className="text-[10px] text-red-600">Tồn kho = 0</div>
                                </div>
                                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                                    <div className="text-[11px] font-medium text-amber-700">Sắp hết hàng</div>
                                    <div className="text-lg font-bold text-amber-800 mt-0.5">{inventoryStats.low_stock_count}</div>
                                    <div className="text-[10px] text-amber-600">Dưới định mức min</div>
                                </div>
                                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200">
                                    <div className="text-[11px] font-medium text-emerald-700">Tồn an toàn</div>
                                    <div className="text-lg font-bold text-emerald-800 mt-0.5">{inventoryStats.healthy_stock_count}</div>
                                    <div className="text-[10px] text-emerald-600">Đủ cung ứng</div>
                                </div>
                            </div>

                            {/* Bảng Top linh kiện cần nhập gấp */}
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-gray-50 text-gray-600 uppercase text-[10px] font-semibold border-b border-gray-100">
                                        <tr>
                                            <th className="py-2 px-2.5">Linh kiện</th>
                                            <th className="py-2 px-2 text-center">Tồn kho</th>
                                            <th className="py-2 px-2 text-center">Định mức</th>
                                            <th className="py-2 px-2 text-right">Giá bán</th>
                                            <th className="py-2 px-2 text-center">Trạng thái</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {inventoryStats.urgent_list.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="py-4 text-center text-gray-400">
                                                    Kho linh kiện đang ở trạng thái an toàn.
                                                </td>
                                            </tr>
                                        ) : (
                                            inventoryStats.urgent_list.map((part) => (
                                                <tr key={part.id} className="hover:bg-gray-50">
                                                    <td className="py-2 px-2.5">
                                                        <div className="font-semibold text-gray-900 truncate max-w-[170px]">{part.name}</div>
                                                        <div className="text-[10px] text-gray-400">{part.sku} • {part.unit}</div>
                                                    </td>
                                                    <td className="py-2 px-2 text-center font-bold">
                                                        <span className={part.stock <= 0 ? 'text-red-600' : 'text-amber-600'}>
                                                            {part.stock}
                                                        </span>
                                                    </td>
                                                    <td className="py-2 px-2 text-center text-gray-500">
                                                        {part.min_stock}
                                                    </td>
                                                    <td className="py-2 px-2 text-right text-gray-700 font-medium">
                                                        {formatCompactNumber(part.price)}
                                                    </td>
                                                    <td className="py-2 px-2 text-center">
                                                        {part.status === 'out_of_stock' ? (
                                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700">Hết hàng</span>
                                                        ) : (
                                                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-700">Sắp hết</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* 6. Thống kê nhân sự (5 cols) */}
                        <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-4 shadow-xs flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-gray-100">
                                    <div>
                                        <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-base text-purple-600">groups</span>
                                            Thống kê nhân sự & năng suất
                                        </h3>
                                        <p className="text-xs text-gray-500 mt-0.5">Tổng {staffStats.total_staff} nhân sự trong hệ thống</p>
                                    </div>
                                    <Link
                                        href={route('users.index')}
                                        className="text-xs text-purple-700 hover:text-purple-900 font-semibold"
                                    >
                                        Danh sách →
                                    </Link>
                                </div>

                                {/* Mini Role Counters */}
                                <div className="grid grid-cols-3 gap-2 mb-3.5">
                                    <div className="p-2 rounded-lg bg-blue-50 border border-blue-100 text-center">
                                        <div className="text-[10px] text-blue-700 uppercase font-semibold">Admin</div>
                                        <div className="text-base font-bold text-blue-900">{staffStats.by_role.admin}</div>
                                    </div>
                                    <div className="p-2 rounded-lg bg-purple-50 border border-purple-100 text-center">
                                        <div className="text-[10px] text-purple-700 uppercase font-semibold">Kỹ thuật</div>
                                        <div className="text-base font-bold text-purple-900">
                                            {staffStats.by_role.technician + staffStats.by_role.lead}
                                        </div>
                                    </div>
                                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-center">
                                        <div className="text-[10px] text-emerald-700 uppercase font-semibold">Đang active</div>
                                        <div className="text-base font-bold text-emerald-900">{staffStats.by_status.active}</div>
                                    </div>
                                </div>

                                {/* Top Technicians */}
                                <div>
                                    <div className="text-xs font-semibold text-gray-700 mb-2">
                                        🏆 Top Kỹ thuật viên hoàn thành nhiều case nhất:
                                    </div>
                                    <div className="space-y-2">
                                        {staffStats.top_technicians.map((tech, idx) => (
                                            <div
                                                key={tech.id}
                                                className="flex items-center justify-between p-2 rounded-lg bg-gray-50/70 border border-gray-100 text-xs"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                                        idx === 0 ? 'bg-amber-400 text-amber-950' :
                                                        idx === 1 ? 'bg-gray-300 text-gray-800' :
                                                        idx === 2 ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-600'
                                                    }`}>
                                                        {idx + 1}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-gray-900 truncate">{tech.name}</div>
                                                        <div className="text-[10px] text-gray-400 truncate">{tech.role}</div>
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <span className="text-emerald-700 font-bold">{tech.completed_count}</span>{' '}
                                                    <span className="text-[10px] text-gray-500">đã xong</span>
                                                    <div className="text-[10px] text-blue-600">{tech.active_count} đang làm</div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2.5 mt-3 border-t border-gray-100 text-center text-[11px] text-gray-400">
                                Năng suất được tính toán theo thời gian thực dựa trên các phiếu đã bàn giao.
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
