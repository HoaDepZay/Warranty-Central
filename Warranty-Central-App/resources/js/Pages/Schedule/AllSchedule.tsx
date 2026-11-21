import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

dayjs.locale('vi');

interface Task {
    id: number;
    scheduled_date: string;
    time_slot_start: string;
    time_slot_end: string;
    status: string;
    ticket: { ticket_code: string; customer: { name: string; phone?: string } };
    technician: { id: number; name: string };
}

type Props = {
    tasks: Task[];
    technicians: { id: number; name: string }[];
    week: string;
    [key: string]: unknown;
};

const STATUS_COLORS: Record<string, string> = {
    scheduled: 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600',
    confirmed: 'bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700',
    in_progress: 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700',
    completed: 'bg-zinc-700 text-white border-zinc-800 hover:bg-zinc-800',
    rejected: 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700',
    cancelled: 'bg-zinc-200 text-zinc-500 border-zinc-300 line-through',
};

const STATUS_LABELS: Record<string, string> = {
    scheduled: 'Chờ chốt đơn',
    confirmed: 'Đã nhận đơn',
    in_progress: 'Đang thực hiện',
    completed: 'Hoàn thành',
    rejected: 'Từ chối',
    cancelled: 'Đã hủy',
};

const HOURS = Array.from({ length: 10 }, (_, i) => i + 8);
const DAYS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const getTaskDateKey = (dateStr: string) => {
    if (!dateStr) return '';
    return dateStr.includes('T') ? dateStr.split('T')[0] : dateStr.substring(0, 10);
};

const getTaskHour = (timeStr: string) => {
    if (!timeStr) return 0;
    return parseInt(timeStr.split(':')[0], 10);
};

export default function AllSchedule({ tasks, technicians, week }: PageProps<Props>) {
    const [selectedTech, setSelectedTech] = useState<string>('all');

    const weekStart = dayjs(week);
    const weekDays = Array.from({ length: 7 }, (_, i) => weekStart.add(i, 'day'));

    const prevWeek = weekStart.subtract(7, 'day').format('YYYY-MM-DD');
    const nextWeek = weekStart.add(7, 'day').format('YYYY-MM-DD');

    const navigate = (w: string) => {
        router.get(route('schedule.all'), { week: w }, { preserveState: false });
    };

    const filteredTasks = selectedTech === 'all'
        ? tasks
        : tasks.filter((t) => t.technician?.id?.toString() === selectedTech);

    // Map: "YYYY-MM-DD|HH" -> Task[]
    const taskMap: Record<string, Task[]> = {};
    filteredTasks.forEach((task) => {
        const dateKey = getTaskDateKey(task.scheduled_date);
        const hour = getTaskHour(task.time_slot_start);
        const key = `${dateKey}|${hour}`;
        if (!taskMap[key]) taskMap[key] = [];
        taskMap[key].push(task);
    });

    return (
        <AuthenticatedLayout>
            <Head title="Lịch tổng KTV" />

            <div className="max-w-[1400px] mx-auto pb-16">
                {/* Header */}
                <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                        <h2 className="text-3xl font-bold text-neutral-900 tracking-tight">Lịch tổng kỹ thuật viên</h2>
                        <p className="text-neutral-500 font-medium mt-1">
                            Tuần:{' '}
                            <span className="text-black font-bold">
                                {weekStart.format('DD/MM')} – {weekStart.add(6, 'day').format('DD/MM/YYYY')}
                            </span>
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Technician filter */}
                        <select
                            value={selectedTech}
                            onChange={(e) => setSelectedTech(e.target.value)}
                            className="px-4 py-2 border border-neutral-300 rounded-lg text-neutral-900 bg-white focus:border-black focus:ring-1 focus:ring-black outline-none font-semibold text-sm"
                        >
                            <option value="all">Tất cả KTV</option>
                            {technicians.map((t) => (
                                <option key={t.id} value={t.id.toString()}>{t.name}</option>
                            ))}
                        </select>

                        <button
                            onClick={() => navigate(prevWeek)}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-neutral-300 text-neutral-800 rounded-lg hover:bg-neutral-50 transition-all shadow-sm font-semibold text-sm"
                        >
                            <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                            Trước
                        </button>
                        <button
                            onClick={() => navigate(dayjs().startOf('week').add(1, 'day').format('YYYY-MM-DD'))}
                            className="px-4 py-2 bg-black text-white rounded-lg hover:bg-neutral-800 transition-all shadow-sm font-semibold text-sm"
                        >
                            Hôm nay
                        </button>
                        <button
                            onClick={() => navigate(nextWeek)}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-neutral-300 text-neutral-800 rounded-lg hover:bg-neutral-50 transition-all shadow-sm font-semibold text-sm"
                        >
                            Sau
                            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                        </button>
                    </div>
                </div>

                {filteredTasks.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-16 flex flex-col items-center justify-center gap-4">
                        <div className="bg-neutral-100 p-5 rounded-xl text-neutral-700">
                            <span className="material-symbols-outlined text-[48px]">event_busy</span>
                        </div>
                        <h3 className="font-bold text-neutral-900 text-xl">Không có lịch hẹn trong tuần này</h3>
                        <p className="text-neutral-500 text-sm">Chưa có lịch hẹn nào được tạo cho tuần này.</p>
                    </div>
                ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-auto">
                        <div className="grid min-w-[800px]" style={{ gridTemplateColumns: '70px repeat(7, 1fr)' }}>
                            {/* Header */}
                            <div className="border-b border-neutral-200 p-3 bg-neutral-50" />
                            {weekDays.map((day, i) => (
                                <div
                                    key={i}
                                    className={`border-b border-l border-neutral-200 p-3 text-center ${
                                        day.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD') ? 'bg-neutral-100' : 'bg-neutral-50'
                                    }`}
                                >
                                    <p className="text-xs text-neutral-500 font-semibold uppercase">{DAYS_VI[i]}</p>
                                    <p className={`font-bold text-lg ${
                                        day.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD') ? 'text-black' : 'text-neutral-700'
                                    }`}>
                                        {day.format('DD')}
                                    </p>
                                    <p className="text-xs text-neutral-400">{day.format('MM/YYYY')}</p>
                                </div>
                            ))}

                            {/* Hour rows */}
                            {HOURS.map((hour) => (
                                <>
                                    <div key={`h-${hour}`} className="border-b border-neutral-200 p-2 bg-neutral-50/50 flex items-start justify-center">
                                        <span className="text-xs text-neutral-500 font-semibold">{hour}:00</span>
                                    </div>
                                    {weekDays.map((day, dayIdx) => {
                                        const key = `${day.format('YYYY-MM-DD')}|${hour}`;
                                        const cellTasks = taskMap[key] || [];
                                        return (
                                            <div key={`${hour}-${dayIdx}`} className="border-b border-l border-neutral-200 p-1.5 min-h-[76px] bg-white hover:bg-neutral-50/50 transition-colors">
                                                {cellTasks.map((task) => (
                                                    <Link
                                                        key={task.id}
                                                        href={route('onsite-tasks.show', task.id)}
                                                        title={`${task.ticket?.ticket_code} - ${task.ticket?.customer?.name || ''} - ${task.ticket?.customer?.phone || ''} - KTV: ${task.technician?.name || 'Chưa gán'} (${STATUS_LABELS[task.status] || task.status})`}
                                                        className={`block mb-1.5 p-2 rounded-lg border text-xs font-semibold shadow-sm hover:shadow-md hover:scale-[1.01] transition-all ${
                                                            STATUS_COLORS[task.status] || 'bg-neutral-600 text-white border-neutral-700'
                                                        }`}
                                                    >
                                                        <div className="font-bold font-mono tracking-tight text-xs truncate">
                                                            {task.ticket?.ticket_code}
                                                        </div>
                                                        <div className="font-semibold text-[11px] truncate mt-1">
                                                            {task.ticket?.customer?.name || 'Khách hàng'}
                                                        </div>
                                                        <div className="text-[10px] opacity-90 truncate font-mono mt-0.5 flex items-center gap-1">
                                                            <span className="material-symbols-outlined text-[12px] opacity-80">call</span>
                                                            <span>{task.ticket?.customer?.phone || 'Chưa có SĐT'}</span>
                                                        </div>
                                                    </Link>
                                                ))}
                                            </div>
                                        );
                                    })}
                                </>
                            ))}
                        </div>
                    </div>
                )}

                {/* Legend */}
                <div className="mt-6 flex flex-wrap gap-2.5">
                    {Object.entries(STATUS_LABELS).map(([status, label]) => (
                        <div key={status} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${STATUS_COLORS[status]}`}>
                            <span className="w-2 h-2 rounded-full bg-current opacity-70" />
                            {label}
                        </div>
                    ))}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
