import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import Swal from 'sweetalert2';
import TicketCard, { statusConfig } from './TicketCard';

interface TicketKanbanViewProps {
    tickets: any[];
    onStatusChange?: (ticketId: number, newStatus: string) => void;
}

const KANBAN_COLUMNS = [
    { key: 'pending', label: 'Tiếp nhận', icon: 'inbox', colorClass: 'border-t-amber-500 bg-amber-50/20', badgeClass: 'bg-amber-100 text-amber-800' },
    { key: 'diagnosing', label: 'Kiểm tra', icon: 'manage_search', colorClass: 'border-t-blue-500 bg-blue-50/20', badgeClass: 'bg-blue-100 text-blue-800' },
    { key: 'waiting_for_parts', label: 'Chờ linh kiện', icon: 'hourglass_top', colorClass: 'border-t-orange-500 bg-orange-50/20', badgeClass: 'bg-orange-100 text-orange-800' },
    { key: 'repairing', label: 'Sửa chữa', icon: 'build', colorClass: 'border-t-purple-500 bg-purple-50/20', badgeClass: 'bg-purple-100 text-purple-800' },
    { key: 'testing', label: 'Đang test', icon: 'science', colorClass: 'border-t-indigo-500 bg-indigo-50/20', badgeClass: 'bg-indigo-100 text-indigo-800' },
    { key: 'completed', label: 'Hoàn thành', icon: 'check_circle', colorClass: 'border-t-emerald-500 bg-emerald-50/20', badgeClass: 'bg-emerald-100 text-emerald-800' },
    { key: 'returned', label: 'Đã trả', icon: 'assignment_turned_in', colorClass: 'border-t-slate-500 bg-slate-50/20', badgeClass: 'bg-slate-200 text-slate-800' },
];

export default function TicketKanbanView({ tickets, onStatusChange }: TicketKanbanViewProps) {
    const [draggedTicket, setDraggedTicket] = useState<any | null>(null);
    const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

    const handleDragStart = (e: React.DragEvent, ticket: any) => {
        setDraggedTicket(ticket);
        e.dataTransfer.setData('text/plain', String(ticket.id));
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e: React.DragEvent, columnKey: string) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverColumn !== columnKey) {
            setDragOverColumn(columnKey);
        }
    };

    const handleDragLeave = (e: React.DragEvent, columnKey: string) => {
        e.preventDefault();
        if (dragOverColumn === columnKey) {
            setDragOverColumn(null);
        }
    };

    const handleDrop = (e: React.DragEvent, targetStatus: string) => {
        e.preventDefault();
        setDragOverColumn(null);

        if (!draggedTicket) return;
        if (draggedTicket.status === targetStatus) {
            setDraggedTicket(null);
            return;
        }

        const ticketId = draggedTicket.id;
        const ticketCode = draggedTicket.ticket_code;
        const targetLabel = statusConfig[targetStatus]?.label || targetStatus;

        setDraggedTicket(null);

        if (onStatusChange) {
            onStatusChange(ticketId, targetStatus);
            return;
        }

        router.put(
            route('tickets.updateStatus', ticketId),
            { status: targetStatus },
            {
                preserveScroll: true,
                onSuccess: () => {
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'success',
                        title: `Đã chuyển đơn ${ticketCode} sang "${targetLabel}"`,
                        showConfirmButton: false,
                        timer: 2000,
                    });
                },
                onError: (errors: any) => {
                    const errorMsg = errors?.status || errors?.error || (typeof errors === 'object' ? Object.values(errors)[0] : null) || 'Bạn không có quyền chuyển trạng thái đơn này.';
                    Swal.fire({
                        icon: 'error',
                        title: 'Không thể chuyển trạng thái',
                        text: String(errorMsg),
                        confirmButtonColor: '#000000',
                    });
                },
            }
        );
    };

    // Group tickets by column
    const groupedTickets: Record<string, any[]> = {};
    KANBAN_COLUMNS.forEach((col) => {
        groupedTickets[col.key] = [];
    });

    tickets.forEach((ticket) => {
        if (groupedTickets[ticket.status]) {
            groupedTickets[ticket.status].push(ticket);
        } else {
            // If unknown or cancelled, group under pending or last column
            if (!groupedTickets['other']) groupedTickets['other'] = [];
            groupedTickets['other'].push(ticket);
        }
    });

    return (
        <div className="w-full max-w-full min-w-0 overflow-x-auto pb-6">
            <div className="flex gap-4 min-w-max pb-2 items-start">
                {KANBAN_COLUMNS.map((col) => {
                    const columnTickets = groupedTickets[col.key] || [];
                    const isOver = dragOverColumn === col.key;

                    return (
                        <div
                            key={col.key}
                            onDragOver={(e) => handleDragOver(e, col.key)}
                            onDragLeave={(e) => handleDragLeave(e, col.key)}
                            onDrop={(e) => handleDrop(e, col.key)}
                            className={`w-80 shrink-0 bg-surface-container-lowest border border-surface-border rounded-xl shadow-xs flex flex-col max-h-[calc(100vh-270px)] transition-all border-t-4 ${
                                col.colorClass
                            } ${
                                isOver
                                    ? 'ring-2 ring-primary ring-offset-2 bg-primary/5 border-dashed border-primary scale-[1.01]'
                                    : ''
                            }`}
                        >
                            {/* Column Header */}
                            <div className="p-3.5 border-b border-surface-border/60 flex items-center justify-between sticky top-0 bg-surface-container-lowest/95 backdrop-blur-xs z-10 rounded-t-xl">
                                <div className="flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[20px] text-secondary">
                                        {col.icon}
                                    </span>
                                    <h3 className="font-bold text-on-surface text-sm">{col.label}</h3>
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${col.badgeClass}`}>
                                    {columnTickets.length}
                                </span>
                            </div>

                            {/* Column Cards Container */}
                            <div className="p-3 space-y-3 overflow-y-auto flex-1 min-h-[160px]">
                                {columnTickets.length === 0 ? (
                                    <div
                                        className={`h-32 border-2 border-dashed rounded-lg flex flex-col items-center justify-center p-4 text-center transition-colors ${
                                            isOver
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-surface-border/80 text-secondary/60'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-2xl mb-1 opacity-40">
                                            drag_indicator
                                        </span>
                                        <p className="text-xs">
                                            {isOver ? 'Thả vào đây để chuyển' : 'Kéo đơn vào đây'}
                                        </p>
                                    </div>
                                ) : (
                                    columnTickets.map((ticket) => (
                                        <TicketCard
                                            key={ticket.id}
                                            ticket={ticket}
                                            variant="kanban"
                                            draggable={true}
                                            onDragStart={handleDragStart}
                                            onStatusChange={onStatusChange}
                                        />
                                    ))
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
