import React from 'react';
import TicketMembersLog from './TicketMembersLog';

interface TicketLogTabProps {
    ticket: any;
}

export default function TicketLogTab({ ticket }: TicketLogTabProps) {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[700px]">
            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                <div className="bg-brand-blue/10 p-2.5 rounded-xl text-brand-blue">
                    <span className="material-symbols-outlined text-[24px]">history</span>
                </div>
                <h3 className="font-bold text-brand-navy text-xl">Lịch sử xử lý đơn</h3>
            </div>
            <div className="flex-1 overflow-y-auto bg-slate-50/30">
                <TicketMembersLog ticket={ticket} />
            </div>
        </div>
    );
}
