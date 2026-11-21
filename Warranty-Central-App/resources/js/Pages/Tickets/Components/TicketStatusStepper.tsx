import React from 'react';

interface TicketStatusStepperProps {
    status: string;
}

interface StepConfig {
    key: string;
    label: string;
    activeColor: string;     // Khi đang ở bước này
    completedColor: string;  // Khi đã vượt qua bước này
    activeBorder: string;
    textColor: string;
    icon: string;
}

const STEP_DEFINITIONS: StepConfig[] = [
    {
        key: 'pending',
        label: 'Tiếp nhận',
        activeColor: 'bg-amber-500 text-white shadow-amber-200',
        completedColor: 'bg-emerald-500 text-white border-emerald-500',
        activeBorder: 'border-amber-500 ring-2 ring-amber-200',
        textColor: 'text-amber-700 font-bold',
        icon: 'receipt_long',
    },
    {
        key: 'diagnosing',
        label: 'Kiểm tra',
        activeColor: 'bg-blue-600 text-white shadow-blue-200',
        completedColor: 'bg-emerald-500 text-white border-emerald-500',
        activeBorder: 'border-blue-600 ring-2 ring-blue-200',
        textColor: 'text-blue-700 font-bold',
        icon: 'troubleshoot',
    },
    {
        key: 'waiting_for_parts',
        label: 'Chờ linh kiện',
        activeColor: 'bg-orange-500 text-white shadow-orange-200',
        completedColor: 'bg-emerald-500 text-white border-emerald-500',
        activeBorder: 'border-orange-500 ring-2 ring-orange-200',
        textColor: 'text-orange-700 font-bold',
        icon: 'hourglass_top',
    },
    {
        key: 'repairing',
        label: 'Sửa chữa',
        activeColor: 'bg-purple-600 text-white shadow-purple-200',
        completedColor: 'bg-emerald-500 text-white border-emerald-500',
        activeBorder: 'border-purple-600 ring-2 ring-purple-200',
        textColor: 'text-purple-700 font-bold',
        icon: 'build',
    },
    {
        key: 'completed',
        label: 'Hoàn thành',
        activeColor: 'bg-emerald-600 text-white shadow-emerald-200',
        completedColor: 'bg-emerald-600 text-white border-emerald-600',
        activeBorder: 'border-emerald-600 ring-2 ring-emerald-200',
        textColor: 'text-emerald-700 font-bold',
        icon: 'check_circle',
    },
    {
        key: 'returned',
        label: 'Đã trả',
        activeColor: 'bg-teal-700 text-white shadow-teal-200',
        completedColor: 'bg-teal-700 text-white border-teal-700',
        activeBorder: 'border-teal-700 ring-2 ring-teal-200',
        textColor: 'text-teal-800 font-bold',
        icon: 'task_alt',
    },
];

// Thứ tự mức độ hoàn thành
const STATUS_RANKS: Record<string, number> = {
    pending: 0,
    diagnosing: 1,
    waiting_for_parts: 2,
    repairing: 3,
    testing: 3,
    completed: 4,
    returned: 5,
    cancelled: -1,
};

export default function TicketStatusStepper({ status }: TicketStatusStepperProps) {
    if (status === 'cancelled') {
        return (
            <div className="bg-red-50 border border-red-200 rounded-xl py-3 px-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-red-700">
                    <span className="material-symbols-outlined text-[20px]">cancel</span>
                    <span className="font-bold text-sm">Đơn hàng này đã bị hủy</span>
                </div>
                <span className="text-xs bg-red-100 text-red-800 font-bold px-3 py-1 rounded-full uppercase border border-red-300">
                    Đã hủy
                </span>
            </div>
        );
    }

    const currentRank = STATUS_RANKS[status] ?? 0;

    // Chi tiết bổ sung cho các trạng thái phụ
    const getSubStatusLabel = (stepKey: string) => {
        if (stepKey === 'repairing' && status === 'testing') {
            return 'Đang kiểm thử';
        }
        return null;
    };

    return (
        <div className="bg-white border border-neutral-200 rounded-xl py-3 px-6 shadow-sm">
            <div className="flex items-center justify-between relative">
                {/* Đường kết nối giữa các bước */}
                <div className="absolute left-6 right-6 top-[15px] h-[2px] bg-neutral-200 -z-0">
                    <div 
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, (currentRank / (STEP_DEFINITIONS.length - 1)) * 100)}%` }}
                    />
                </div>

                {STEP_DEFINITIONS.map((step, idx) => {
                    const isPassed = currentRank > idx;
                    const isCurrent = currentRank === idx;
                    const subLabel = getSubStatusLabel(step.key);

                    return (
                        <div key={step.key} className="flex flex-col items-center z-10 bg-white px-2">
                            {/* Circle icon / number */}
                            <div 
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 shadow-sm ${
                                    isCurrent
                                        ? `${step.activeColor} ${step.activeBorder} scale-110 shadow-md`
                                        : isPassed
                                        ? `${step.completedColor}`
                                        : 'bg-neutral-100 text-neutral-400 border border-neutral-300'
                                }`}
                            >
                                {isPassed ? (
                                    <span className="material-symbols-outlined text-[16px]">check</span>
                                ) : (
                                    <span>{idx + 1}</span>
                                )}
                            </div>

                            {/* Label */}
                            <span 
                                className={`text-[11px] md:text-xs mt-1.5 transition-colors whitespace-nowrap ${
                                    isCurrent
                                        ? step.textColor
                                        : isPassed
                                        ? 'text-neutral-700 font-semibold'
                                        : 'text-neutral-400 font-medium'
                                }`}
                            >
                                {subLabel || step.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
