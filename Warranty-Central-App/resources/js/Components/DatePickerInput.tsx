import { useState, useMemo, useRef, useEffect } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

dayjs.locale('vi');

interface DatePickerInputProps {
    value: string; // YYYY-MM-DD
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
}

export default function DatePickerInput({
    value,
    onChange,
    placeholder = 'Chọn ngày...',
    className = '',
}: DatePickerInputProps) {
    const [open, setOpen] = useState(false);
    const [viewMonth, setViewMonth] = useState(() => (value ? dayjs(value) : dayjs()).startOf('month'));
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (value) {
            setViewMonth(dayjs(value).startOf('month'));
        }
    }, [value]);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        if (open) document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [open]);

    const days = useMemo(() => {
        const startOfMonth = viewMonth.startOf('month');
        const startWeekday = (startOfMonth.day() + 6) % 7; // Mon=0..Sun=6
        const totalDays = viewMonth.daysInMonth();
        const cells: { date: string; day: number; inMonth: boolean }[] = [];

        const prevMonth = viewMonth.subtract(1, 'month');
        const prevTotal = prevMonth.daysInMonth();
        for (let i = startWeekday - 1; i >= 0; i--) {
            const d = prevTotal - i;
            cells.push({
                date: prevMonth.date(d).format('YYYY-MM-DD'),
                day: d,
                inMonth: false,
            });
        }
        for (let d = 1; d <= totalDays; d++) {
            cells.push({
                date: viewMonth.date(d).format('YYYY-MM-DD'),
                day: d,
                inMonth: true,
            });
        }
        const remaining = 42 - cells.length;
        const nextMonth = viewMonth.add(1, 'month');
        for (let d = 1; d <= remaining; d++) {
            cells.push({
                date: nextMonth.date(d).format('YYYY-MM-DD'),
                day: d,
                inMonth: false,
            });
        }
        return cells;
    }, [viewMonth]);

    const formatted = value ? dayjs(value).format('DD/MM/YYYY') : placeholder;

    return (
        <div ref={ref} className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 bg-white border rounded-xl text-sm font-medium transition-all ${
                    open ? 'border-brand-blue ring-2 ring-brand-blue/20' : 'border-slate-300 hover:border-slate-400'
                }`}
            >
                <span className={value ? 'text-slate-900' : 'text-slate-400'}>{formatted}</span>
                <span className="material-symbols-outlined text-[18px] text-slate-500">calendar_month</span>
            </button>

            {open && (
                <div className="absolute z-50 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-3.5">
                    <div className="flex items-center justify-between mb-3">
                        <button
                            type="button"
                            onClick={() => setViewMonth((m) => m.subtract(1, 'month'))}
                            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
                        >
                            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                        </button>
                        <span className="text-sm font-bold text-slate-900 capitalize">
                            Tháng {viewMonth.format('MM / YYYY')}
                        </span>
                        <button
                            type="button"
                            onClick={() => setViewMonth((m) => m.add(1, 'month'))}
                            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600"
                        >
                            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 mb-1.5">
                        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
                            <div key={w}>{w}</div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                        {days.map((cell) => {
                            const isSelected = cell.date === value;
                            const isToday = cell.date === dayjs().format('YYYY-MM-DD');
                            return (
                                <button
                                    key={cell.date}
                                    type="button"
                                    onClick={() => {
                                        onChange(cell.date);
                                        setOpen(false);
                                    }}
                                    className={`h-8 rounded-lg text-xs font-semibold transition-colors ${
                                        isSelected
                                            ? 'bg-brand-blue text-white'
                                            : isToday
                                                ? 'bg-blue-50 text-brand-blue border border-blue-200'
                                                : cell.inMonth
                                                    ? 'text-slate-800 hover:bg-slate-100'
                                                    : 'text-slate-300 hover:bg-slate-50'
                                    }`}
                                >
                                    {cell.day}
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex justify-between">
                        <button
                            type="button"
                            onClick={() => {
                                onChange(dayjs().format('YYYY-MM-DD'));
                                setOpen(false);
                            }}
                            className="text-xs font-semibold text-brand-blue hover:underline"
                        >
                            Hôm nay
                        </button>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                            Đóng
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
