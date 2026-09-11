import React from 'react';

interface TicketStatusStepperProps {
    status: string;
}

export default function TicketStatusStepper({ status }: TicketStatusStepperProps) {
    const statuses = ['pending', 'diagnosing', 'waiting_for_parts', 'repairing', 'testing', 'completed', 'returned', 'cancelled'];
    const steps = ['pending', 'diagnosing', 'repairing', 'completed', 'returned'];
    const currentIndex = statuses.indexOf(status);

    const labels: Record<string, string> = {
        'pending': 'Tiếp nhận',
        'diagnosing': 'Kiểm tra',
        'repairing': 'Sửa chữa',
        'completed': 'Hoàn thành',
        'returned': 'Đã trả'
    };

    return (
        <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
            <div className="flex items-center justify-between relative">
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-surface-variant -z-10"></div>
                {steps.map((step, idx) => {
                    const stepIndex = statuses.indexOf(step);
                    const isCompleted = currentIndex >= stepIndex;
                    const isActive = status === step || (status === 'waiting_for_parts' && step === 'diagnosing') || (status === 'testing' && step === 'repairing');
                    
                    return (
                        <div key={step} className="flex flex-col items-center bg-surface-container-lowest px-2 z-10">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300
                                ${isActive ? 'border-primary bg-primary text-white shadow-[0_0_15px_rgba(59,130,246,0.5)] scale-110' : 
                                  isCompleted ? 'border-success-mint bg-success-mint text-white shadow-sm' : 'border-surface-border bg-surface text-secondary'}`}>
                                {isCompleted && !isActive ? <span className="material-symbols-outlined text-[18px]">check</span> : (idx + 1)}
                            </div>
                            <span className={`text-xs mt-3 font-medium transition-colors duration-300 ${isActive ? 'text-primary' : isCompleted ? 'text-success-mint' : 'text-secondary'}`}>
                                {labels[step]}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
