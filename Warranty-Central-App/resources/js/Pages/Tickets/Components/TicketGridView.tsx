import React from 'react';
import { Link } from '@inertiajs/react';
import TicketCard from './TicketCard';

interface TicketGridViewProps {
    tickets: any[];
    pagination?: {
        links: any[];
        from: number;
        to: number;
        total: number;
    };
    onStatusChange?: (ticketId: number, newStatus: string) => void;
}

export default function TicketGridView({ tickets, pagination, onStatusChange }: TicketGridViewProps) {
    if (!tickets || tickets.length === 0) {
        return (
            <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-12 text-center text-secondary shadow-sm">
                <div className="flex flex-col items-center justify-center">
                    <span className="material-symbols-outlined text-5xl mb-3 text-secondary/60">
                        grid_view
                    </span>
                    <h3 className="text-lg font-bold text-on-surface mb-1">Không tìm thấy đơn nào</h3>
                    <p className="text-sm max-w-md text-secondary">
                        Không có đơn bảo hành hoặc sửa chữa nào phù hợp với bộ lọc tìm kiếm hiện tại của bạn.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Grid container */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
                {tickets.map((ticket) => (
                    <TicketCard
                        key={ticket.id}
                        ticket={ticket}
                        variant="grid"
                        onStatusChange={onStatusChange}
                    />
                ))}
            </div>

            {/* Pagination */}
            {pagination && pagination.links && pagination.links.length > 3 && (
                <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                    <div className="text-sm text-secondary">
                        Hiển thị <span className="font-semibold text-on-surface">{pagination.from || 0}</span> -{' '}
                        <span className="font-semibold text-on-surface">{pagination.to || 0}</span> trên tổng số{' '}
                        <span className="font-semibold text-on-surface">{pagination.total || 0}</span> đơn
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                        {pagination.links.map((link: any, index: number) => {
                            if (!link.url) {
                                return (
                                    <span
                                        key={index}
                                        className="px-3 py-1.5 text-xs text-secondary opacity-50 border border-surface-border rounded"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                );
                            }
                            return (
                                <Link
                                    key={index}
                                    href={link.url}
                                    preserveState
                                    preserveScroll
                                    className={`px-3 py-1.5 text-xs rounded border transition-colors ${
                                        link.active
                                            ? 'bg-primary text-white border-primary font-bold'
                                            : 'bg-surface border-surface-border text-on-surface hover:bg-surface-variant'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
