import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import dayjs from 'dayjs';
import Swal from 'sweetalert2';

export interface TicketCardProps {
    ticket: any;
    variant?: 'grid' | 'kanban';
    draggable?: boolean;
    onDragStart?: (e: React.DragEvent, ticket: any) => void;
    onStatusChange?: (ticketId: number, newStatus: string) => void;
}

export const statusConfig: Record<string, { label: string; icon: string; badgeClass: string; borderClass: string; dotClass: string }> = {
    pending: {
        label: 'Mới nhận',
        icon: 'inbox',
        badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800',
        borderClass: 'border-l-amber-500',
        dotClass: 'bg-amber-500',
    },
    diagnosing: {
        label: 'Đang kiểm tra',
        icon: 'manage_search',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800',
        borderClass: 'border-l-blue-500',
        dotClass: 'bg-blue-500',
    },
    waiting_for_parts: {
        label: 'Chờ linh kiện',
        icon: 'hourglass_top',
        badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-300 dark:border-orange-800',
        borderClass: 'border-l-orange-500',
        dotClass: 'bg-orange-500',
    },
    repairing: {
        label: 'Đang sửa',
        icon: 'build',
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800',
        borderClass: 'border-l-purple-500',
        dotClass: 'bg-purple-500',
    },
    testing: {
        label: 'Đang test',
        icon: 'science',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-300 dark:border-indigo-800',
        borderClass: 'border-l-indigo-500',
        dotClass: 'bg-indigo-500',
    },
    completed: {
        label: 'Hoàn thành',
        icon: 'check_circle',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800',
        borderClass: 'border-l-emerald-500',
        dotClass: 'bg-emerald-500',
    },
    returned: {
        label: 'Đã trả khách',
        icon: 'assignment_turned_in',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        borderClass: 'border-l-slate-400',
        dotClass: 'bg-slate-400',
    },
    cancelled: {
        label: 'Đã hủy',
        icon: 'cancel',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800',
        borderClass: 'border-l-rose-500',
        dotClass: 'bg-rose-500',
    },
};

const getAvatarColor = (index: number) => {
    const colors = [
        'bg-red-100 text-red-700 border-red-200',
        'bg-green-100 text-green-700 border-green-200',
        'bg-blue-100 text-blue-700 border-blue-200',
        'bg-amber-100 text-amber-700 border-amber-200',
        'bg-purple-100 text-purple-700 border-purple-200',
        'bg-pink-100 text-pink-700 border-pink-200',
    ];
    return colors[index % colors.length];
};

export default function TicketCard({
    ticket,
    variant = 'grid',
    draggable = false,
    onDragStart,
    onStatusChange,
}: TicketCardProps) {
    const [isChangingStatus, setIsChangingStatus] = useState(false);
    const statusInfo = statusConfig[ticket.status] || {
        label: ticket.status,
        icon: 'info',
        badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
        borderClass: 'border-l-gray-400',
        dotClass: 'bg-gray-400',
    };

    const formatCurrency = (val: number | string | null | undefined) => {
        const num = Number(val) || 0;
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
    };

    const handleQuickStatusChange = (newStatus: string) => {
        if (newStatus === ticket.status) return;

        if (onStatusChange) {
            onStatusChange(ticket.id, newStatus);
            return;
        }

        setIsChangingStatus(true);
        router.put(
            route('tickets.updateStatus', ticket.id),
            { status: newStatus },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsChangingStatus(false);
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'success',
                        title: `Đã cập nhật trạng thái đơn ${ticket.ticket_code}`,
                        showConfirmButton: false,
                        timer: 2000,
                    });
                },
                onError: () => {
                    setIsChangingStatus(false);
                },
            }
        );
    };

    const effectiveCost = Number(ticket.actual_cost) > 0 ? ticket.actual_cost : ticket.estimated_cost;

    return (
        <div
            draggable={draggable}
            onDragStart={onDragStart ? (e) => onDragStart(e, ticket) : undefined}
            className={`group bg-surface-container-lowest border border-surface-border rounded-xl shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden border-l-4 ${statusInfo.borderClass} ${
                draggable ? 'cursor-grab active:cursor-grabbing hover:-translate-y-0.5' : ''
            }`}
        >
            {/* Header: Mã đơn + Loại đơn + Trạng thái */}
            <div className="p-4 border-b border-surface-border/60 bg-surface/30">
                <div className="flex items-center justify-between gap-1.5 mb-2 flex-wrap">
                    <Link
                        href={route('tickets.show', ticket.id)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded font-bold text-xs hover:bg-primary hover:text-white transition-colors shrink-0"
                        title="Xem chi tiết đơn này"
                    >
                        <span className="material-symbols-outlined text-[15px]">receipt_long</span>
                        {ticket.ticket_code}
                    </Link>

                    <div className="flex items-center gap-1 shrink-0">
                        <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${
                                ticket.type === 'warranty'
                                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                        >
                            {ticket.type === 'warranty' ? 'Bảo hành' : 'Dịch vụ'}
                        </span>

                        {variant !== 'kanban' && (
                            <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusInfo.badgeClass}`}
                            >
                                <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`}></span>
                                {statusInfo.label}
                            </span>
                        )}
                    </div>
                </div>

                {/* Thiết bị & Serial */}
                <div className="mt-2">
                    <div className="flex items-start gap-2">
                        <span className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5">
                            smartphone
                        </span>
                        <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-on-surface text-base truncate group-hover:text-primary transition-colors" title={ticket.device_name}>
                                {ticket.device_name}
                            </h4>
                            {ticket.device_serial ? (
                                <div className="text-xs text-secondary mt-0.5 flex items-center gap-1">
                                    <span className="font-mono bg-surface-variant px-1.5 py-0.5 rounded border border-surface-border">
                                        SN: {ticket.device_serial}
                                    </span>
                                </div>
                            ) : (
                                <div className="text-[11px] text-secondary/70 italic mt-0.5">Không có số Serial</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Body: Khách hàng + Lỗi mô tả + Ngoại quan */}
            <div className="p-4 space-y-3 flex-1 text-sm">
                {/* Thông tin Khách hàng */}
                <div className="bg-surface/60 rounded-lg p-2.5 border border-surface-border/60">
                    <div className="flex items-center justify-between text-xs text-secondary mb-1">
                        <span className="font-semibold flex items-center gap-1 uppercase tracking-wider text-[11px]">
                            <span className="material-symbols-outlined text-[14px] text-secondary">person</span>
                            Khách hàng
                        </span>
                        {ticket.customer?.phone && (
                            <a
                                href={`tel:${ticket.customer.phone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="text-primary hover:underline flex items-center gap-1 font-mono font-medium"
                                title="Gọi cho khách"
                            >
                                <span className="material-symbols-outlined text-[13px]">call</span>
                                {ticket.customer.phone}
                            </a>
                        )}
                    </div>
                    <div className="font-medium text-on-surface truncate" title={ticket.customer?.name}>
                        {ticket.customer?.name || 'Khách vãng lai'}
                    </div>
                    {ticket.customer?.address && (
                        <div className="text-xs text-secondary truncate mt-0.5 flex items-center gap-1" title={ticket.customer.address}>
                            <span className="material-symbols-outlined text-[13px] shrink-0">location_on</span>
                            <span className="truncate">{ticket.customer.address}</span>
                        </div>
                    )}
                </div>

                {/* Mô tả lỗi thiết bị */}
                <div>
                    <div className="text-[11px] font-semibold text-secondary uppercase tracking-wider flex items-center gap-1 mb-1">
                        <span className="material-symbols-outlined text-[14px] text-amber-600">report_problem</span>
                        Mô tả lỗi
                    </div>
                    <p
                        className="text-xs text-on-surface bg-amber-50/40 dark:bg-amber-950/20 p-2 rounded border border-amber-200/50 line-clamp-2 leading-relaxed"
                        title={ticket.issue_description}
                    >
                        {ticket.issue_description || 'Không có mô tả chi tiết.'}
                    </p>
                </div>

                {/* Tình trạng khi nhận (nếu có) */}
                {ticket.condition_received && (
                    <div className="text-xs text-secondary flex items-start gap-1">
                        <span className="material-symbols-outlined text-[14px] text-secondary shrink-0 mt-0.5">info</span>
                        <span className="truncate" title={`Ngoại quan: ${ticket.condition_received}`}>
                            <span className="font-medium">Ngoại quan:</span> {ticket.condition_received}
                        </span>
                    </div>
                )}
            </div>

            {/* Footer: Kỹ thuật viên + Chi phí + Ngày tạo */}
            <div className="p-4 border-t border-surface-border/60 bg-surface/40 flex flex-col gap-3">
                {/* Hàng: Phụ trách & Chi phí */}
                <div className="flex items-center justify-between gap-2">
                    {/* Danh sách kỹ thuật viên */}
                    <div className="flex items-center gap-2">
                        <div className="flex -space-x-2 overflow-hidden">
                            {ticket.users && ticket.users.length > 0 ? (
                                ticket.users.map((user: any, idx: number) => (
                                    <div
                                        key={user.id}
                                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 border-white shadow-sm ${getAvatarColor(
                                            idx
                                        )}`}
                                        title={`${user.name} (${user.pivot?.role || user.role || 'Xử lý'})`}
                                    >
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                ))
                            ) : (
                                <span className="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                                    Chưa gán kỹ thuật
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Chi phí */}
                    <div className="text-right">
                        <div className="text-[10px] text-secondary uppercase font-semibold">
                            {Number(ticket.actual_cost) > 0 ? 'Thực tế' : 'Dự kiến'}
                        </div>
                        <div className="font-bold text-primary text-sm">
                            {formatCurrency(effectiveCost)}
                        </div>
                    </div>
                </div>

                {/* Hàng: Thời gian & Thao tác nhanh */}
                <div className="flex items-center justify-between text-xs text-secondary pt-2 border-t border-surface-border/40">
                    <span className="flex items-center gap-1 text-[11px]" title={dayjs(ticket.created_at).format('DD/MM/YYYY HH:mm')}>
                        <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                        {dayjs(ticket.created_at).format('DD/MM/YYYY')}
                    </span>

                    <div className="flex items-center gap-2">
                        {/* Dropdown đổi trạng thái nhanh (chỉ hiển thị ở Grid View, ở Kanban dùng kéo thả) */}
                        {variant !== 'kanban' && (
                            <div className="relative inline-block">
                                <select
                                    value={ticket.status}
                                    disabled={isChangingStatus}
                                    onChange={(e) => handleQuickStatusChange(e.target.value)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-[11px] font-semibold py-1 pl-2 pr-6 bg-surface border border-surface-border rounded-md shadow-xs text-secondary hover:text-on-surface hover:border-primary focus:border-primary focus:ring-0 cursor-pointer transition-all"
                                    title="Đổi trạng thái nhanh"
                                >
                                    {Object.entries(statusConfig).map(([key, config]) => (
                                        <option key={key} value={key}>
                                            {config.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {/* Link xem chi tiết */}
                        <Link
                            href={route('tickets.show', ticket.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary hover:text-white rounded-md transition-colors"
                            title="Mở toàn bộ đơn"
                        >
                            <span>Chi tiết</span>
                            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
