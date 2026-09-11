import React from 'react';
import dayjs from 'dayjs';

interface TicketMembersLogProps {
    ticket: any;
}

export default function TicketMembersLog({ ticket }: TicketMembersLogProps) {
    return (
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6 bg-surface">
            <div>
                <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium text-sm text-on-surface">Thành viên phụ trách</h4>
                    <button className="text-primary text-xs hover:underline flex items-center">Thêm</button>
                </div>
                <div className="flex flex-col gap-2">
                    {ticket.users?.map((user: any) => (
                        <div key={user.id} className="flex justify-between items-center bg-surface border border-surface-border p-2 rounded">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">{user.name.charAt(0)}</div>
                                <div className="text-sm font-medium">{user.name}</div>
                            </div>
                            <button className="text-secondary hover:text-error-rose transition-colors">
                                <span className="material-symbols-outlined text-[16px]">person_remove</span>
                            </button>
                        </div>
                    ))}
                    {(!ticket.users || ticket.users.length === 0) && (
                        <p className="text-xs text-secondary italic">Đơn chưa được giao cho ai.</p>
                    )}
                </div>
            </div>

            <div>
                <h4 className="font-medium text-sm text-on-surface mb-3">Nhật ký hệ thống (Logs)</h4>
                <div className="flex flex-col gap-3 border-l-2 border-surface-border ml-2 pl-4">
                    {ticket.logs?.map((log: any, idx: number) => (
                        <div key={idx} className="relative">
                            <div className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full bg-surface-variant border-2 border-surface"></div>
                            <div className="text-xs font-bold text-secondary">{dayjs(log.created_at).format('DD/MM/YYYY HH:mm')}</div>
                            <div className="text-sm text-on-surface mt-0.5">{log.note}</div>
                            {log.user && <div className="text-xs text-primary mt-1">- Bởi {log.user.name}</div>}
                        </div>
                    ))}
                    {(!ticket.logs || ticket.logs.length === 0) && (
                        <p className="text-xs text-secondary italic">Chưa có ghi nhận nào.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
