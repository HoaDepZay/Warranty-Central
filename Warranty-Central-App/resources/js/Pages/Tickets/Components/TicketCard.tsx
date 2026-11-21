import React, { useState } from "react";
import { Link, router } from "@inertiajs/react";
import dayjs from "dayjs";
import Swal from "sweetalert2";

export interface TicketCardProps {
    ticket: any;
    variant?: "grid" | "kanban";
    draggable?: boolean;
    onDragStart?: (e: React.DragEvent, ticket: any) => void;
    onStatusChange?: (ticketId: number, newStatus: string) => void;
}

export const statusConfig: Record<
    string,
    {
        label: string;
        icon: string;
        badgeClass: string;
        borderClass: string;
        dotClass: string;
    }
> = {
    pending: {
        label: "Tiếp nhận",
        icon: "inbox",
        badgeClass:
            "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-700",
        borderClass: "border-l-amber-500",
        dotClass: "bg-amber-500",
    },
    diagnosing: {
        label: "Kiểm tra",
        icon: "manage_search",
        badgeClass:
            "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-700",
        borderClass: "border-l-blue-500",
        dotClass: "bg-blue-500",
    },
    waiting_for_parts: {
        label: "Chờ linh kiện",
        icon: "hourglass_top",
        badgeClass:
            "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-700",
        borderClass: "border-l-orange-500",
        dotClass: "bg-orange-500",
    },
    repairing: {
        label: "Sửa chữa",
        icon: "build",
        badgeClass:
            "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-700",
        borderClass: "border-l-purple-500",
        dotClass: "bg-purple-500",
    },
    testing: {
        label: "Đang test",
        icon: "science",
        badgeClass:
            "bg-indigo-100 text-indigo-800 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-700",
        borderClass: "border-l-indigo-500",
        dotClass: "bg-indigo-500",
    },
    completed: {
        label: "Hoàn thành",
        icon: "check_circle",
        badgeClass:
            "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-700",
        borderClass: "border-l-emerald-500",
        dotClass: "bg-emerald-500",
    },
    returned: {
        label: "Đã trả",
        icon: "assignment_turned_in",
        badgeClass:
            "bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
        borderClass: "border-l-slate-500",
        dotClass: "bg-slate-500",
    },
    cancelled: {
        label: "Đã hủy",
        icon: "cancel",
        badgeClass:
            "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-700",
        borderClass: "border-l-rose-500",
        dotClass: "bg-rose-500",
    },
};

const getAvatarColor = (index: number) => {
    const colors = [
        "bg-red-500 text-white",
        "bg-blue-600 text-white",
        "bg-emerald-600 text-white",
        "bg-amber-600 text-white",
        "bg-purple-600 text-white",
        "bg-indigo-600 text-white",
    ];
    return colors[index % colors.length];
};

export default function TicketCard({
    ticket,
    variant = "grid",
    draggable = false,
    onDragStart,
    onStatusChange,
}: TicketCardProps) {
    const [isChangingStatus, setIsChangingStatus] = useState(false);
    const statusInfo = statusConfig[ticket.status] || {
        label: ticket.status,
        icon: "info",
        badgeClass: "bg-gray-100 text-gray-800 border-gray-300",
        borderClass: "border-l-gray-400",
        dotClass: "bg-gray-400",
    };

    const formatCurrency = (val: number | string | null | undefined) => {
        const num = Number(val) || 0;
        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(num);
    };

    const handleQuickStatusChange = (newStatus: string) => {
        if (newStatus === ticket.status) return;

        if (onStatusChange) {
            onStatusChange(ticket.id, newStatus);
            return;
        }

        setIsChangingStatus(true);
        router.put(
            route("tickets.updateStatus", ticket.id),
            { status: newStatus },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsChangingStatus(false);
                    Swal.fire({
                        toast: true,
                        position: "top-end",
                        icon: "success",
                        title: `Đã cập nhật trạng thái đơn ${ticket.ticket_code}`,
                        showConfirmButton: false,
                        timer: 2000,
                    });
                },
                onError: () => {
                    setIsChangingStatus(false);
                },
            },
        );
    };

    const effectiveCost =
        Number(ticket.actual_cost) > 0
            ? ticket.actual_cost
            : ticket.estimated_cost;

    return (
        <div
            draggable={draggable}
            onDragStart={
                onDragStart ? (e) => onDragStart(e, ticket) : undefined
            }
            className={`group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden border-l-[5px] ${statusInfo.borderClass} ${
                draggable
                    ? "cursor-grab active:cursor-grabbing hover:-translate-y-0.5"
                    : ""
            }`}
        >
            {/* Header: Mã đơn + Loại đơn + Trạng thái */}
            <div className="p-3 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    {/* Mã đơn */}
                    <Link
                        href={route("tickets.show", ticket.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-md font-bold text-xs hover:bg-blue-600 hover:text-white transition-all shadow-xs"
                        title="Xem chi tiết đơn này"
                    >
                        <span className="material-symbols-outlined text-[15px]">
                            receipt_long
                        </span>
                        {ticket.ticket_code}
                    </Link>

                    {/* Tag loại đơn & trạng thái */}
                    <div className="flex items-center gap-1.5 shrink-0">
                        <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border uppercase tracking-wider ${
                                ticket.type === "warranty"
                                    ? "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/30 dark:text-teal-300 dark:border-teal-800"
                                    : (ticket.type === "on-site" || ticket.type === "on_site" || ticket.type === "onsite")
                                    ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800"
                                    : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800"
                            }`}
                        >
                            {ticket.type === "warranty"
                                ? "Bảo hành"
                                : (ticket.type === "on-site" || ticket.type === "on_site" || ticket.type === "onsite")
                                  ? "Tại nhà"
                                  : "Sửa chữa"}
                        </span>

                        {variant !== "kanban" && (
                            <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusInfo.badgeClass}`}
                            >
                                <span
                                    className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`}
                                ></span>
                                {statusInfo.label}
                            </span>
                        )}
                    </div>
                </div>

                {/* Thiết bị & Số Serial */}
                <div className="mt-2.5 flex items-start gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-100/70 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[18px]">
                            {ticket.device_name
                                ?.toLowerCase()
                                .includes("laptop") ||
                            ticket.device_name
                                ?.toLowerCase()
                                .includes("macbook")
                                ? "laptop_mac"
                                : "smartphone"}
                        </span>
                    </div>
                    <div className="min-w-0 flex-1">
                        <h4
                            className="font-bold text-slate-900 dark:text-white text-sm leading-tight truncate group-hover:text-blue-600 transition-colors"
                            title={ticket.device_name}
                        >
                            {ticket.device_name}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                            {ticket.device_serial ? (
                                <span className="font-mono text-[11px] font-semibold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700">
                                    SN: {ticket.device_serial}
                                </span>
                            ) : (
                                <span className="text-[11px] text-slate-400 italic">
                                    Không có SN
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Body: Khách hàng + Lỗi mô tả + Ngoại quan */}
            <div className="p-3 space-y-2.5 flex-1 text-xs">
                {/* Thông tin Khách hàng */}
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-2 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <span className="material-symbols-outlined text-[16px] text-slate-500 shrink-0">
                            person
                        </span>
                        <div className="min-w-0">
                            <div
                                className="font-bold text-slate-800 dark:text-slate-200 truncate"
                                title={ticket.customer?.name}
                            >
                                {ticket.customer?.name || "Khách vãng lai"}
                            </div>
                            {ticket.customer?.address && (
                                <div
                                    className="text-[11px] text-slate-500 truncate"
                                    title={ticket.customer.address}
                                >
                                    {ticket.customer.address}
                                </div>
                            )}
                        </div>
                    </div>

                    {ticket.customer?.phone && (
                        <a
                            href={`tel:${ticket.customer.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-white dark:bg-slate-700 border border-blue-200 dark:border-slate-600 rounded-md text-blue-600 dark:text-blue-400 font-mono font-bold hover:bg-blue-50 transition-colors shrink-0"
                            title="Gọi điện cho khách hàng"
                        >
                            <span className="material-symbols-outlined text-[13px]">
                                call
                            </span>
                            <span>{ticket.customer.phone}</span>
                        </a>
                    )}
                </div>

                {/* Mô tả lỗi - Thiết kế nổi bật (Alert Box) */}
                <div className="bg-amber-500/10 dark:bg-amber-500/15 border-l-3 border-amber-500 dark:border-amber-400 rounded-r-lg p-2.5">
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wide mb-0.5">
                        <span className="material-symbols-outlined text-[14px]">
                            error_outline
                        </span>
                        <span>Hiện trạng / Lỗi:</span>
                    </div>
                    <p
                        className="text-xs text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed font-medium"
                        title={ticket.issue_description}
                    >
                        {ticket.issue_description ||
                            "Chưa có mô tả chi tiết lỗi."}
                    </p>
                </div>

                {/* Ngoại quan nhận máy */}
                {ticket.condition_received && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-100/70 dark:bg-slate-800/40 px-2 py-1 rounded">
                        <span className="material-symbols-outlined text-[13px] text-slate-500 shrink-0">
                            info
                        </span>
                        <span className="truncate">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                                Ngoại quan:
                            </span>{" "}
                            {ticket.condition_received}
                        </span>
                    </div>
                )}
            </div>

            {/* Footer: Kỹ thuật viên + Chi phí + Nút xem */}
            <div className="p-3 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5">
                {/* Hàng: Phụ trách & Chi phí */}
                <div className="flex items-center justify-between gap-2">
                    {/* Avatars Kỹ thuật viên */}
                    <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                            Xử lý:
                        </span>
                        <div className="flex -space-x-1.5 overflow-hidden">
                            {ticket.users && ticket.users.length > 0 ? (
                                ticket.users.map((user: any, idx: number) => (
                                    <div
                                        key={user.id}
                                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-white dark:border-slate-800 shadow-xs ${getAvatarColor(
                                            idx,
                                        )}`}
                                        title={`${user.name} (${user.pivot?.role || user.role || "Xử lý"})`}
                                    >
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                ))
                            ) : (
                                <span className="text-[10px] font-semibold text-slate-500 bg-slate-200/80 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                                    Chưa gán
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Chi phí nổi bật */}
                    <div className="text-right">
                        <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-extrabold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            title={
                                Number(ticket.actual_cost) > 0
                                    ? "Chi phí thực tế"
                                    : "Chi phí dự kiến"
                            }
                        >
                            {formatCurrency(effectiveCost)}
                        </span>
                    </div>
                </div>

                {/* Hàng: Ngày tạo & Nút hành động */}
                <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <span
                        className="flex items-center gap-1 text-[11px]"
                        title={`Tiếp nhận lúc: ${dayjs(ticket.created_at).format("DD/MM/YYYY HH:mm")}`}
                    >
                        <span className="material-symbols-outlined text-[13px]">
                            calendar_today
                        </span>
                        {dayjs(ticket.created_at).format("DD/MM/YYYY")}
                    </span>

                    <div className="flex items-center gap-1.5">
                        {/* Dropdown đổi trạng thái (chỉ hiện ở Grid view) */}
                        {variant !== "kanban" && (
                            <select
                                value={ticket.status}
                                disabled={isChangingStatus}
                                onChange={(e) =>
                                    handleQuickStatusChange(e.target.value)
                                }
                                onClick={(e) => e.stopPropagation()}
                                className="text-[11px] font-semibold py-1 pl-2 pr-6 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 hover:border-blue-500 focus:border-blue-500 focus:ring-0 cursor-pointer transition-all"
                                title="Đổi trạng thái nhanh"
                            >
                                {Object.entries(statusConfig).map(
                                    ([key, config]) => (
                                        <option key={key} value={key}>
                                            {config.label}
                                        </option>
                                    ),
                                )}
                            </select>
                        )}

                        {/* Nút Chi tiết */}
                        <Link
                            href={route("tickets.show", ticket.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-600 hover:text-white rounded-md transition-all shadow-2xs"
                            title="Xem chi tiết toàn bộ đơn"
                        >
                            <span>Chi tiết</span>
                            <span className="material-symbols-outlined text-[14px]">
                                arrow_forward
                            </span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
