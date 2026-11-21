import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState, useEffect, useMemo } from 'react';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import SelectInput from '@/Components/SelectInput';
import AppointmentDateTimePicker from '@/Components/AppointmentDateTimePicker';
import Swal from 'sweetalert2';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

dayjs.locale('vi');

interface ExistingTask {
    id: number;
    ticket_id: number;
    technician_id: number;
    scheduled_date: string;
    time_slot_start: string;
    time_slot_end: string;
    status: string;
    ticket?: {
        id: number;
        ticket_code: string;
        customer?: {
            id: number;
            name: string;
        };
    };
}

type Props = {
    ticket: {
        id: number;
        ticket_code: string;
        customer: { name: string; phone: string };
        onsite_address: string | null;
        customer_desired_date?: string | null;
        customer_desired_time_start?: string | null;
        customer_desired_time_end?: string | null;
    };
    technicians: { id: number; name: string; role: string }[];
    existingTasks: ExistingTask[];
    currentUserId?: number;
    isSelfAssign?: boolean;
    [key: string]: unknown;
};

const toMinutes = (timeStr: string) => {
    if (!timeStr) return 0;
    const parts = timeStr.split(':');
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1] || '0', 10);
};

const isTimeOverlap = (startA: string, endA: string, startB: string, endB: string) => {
    const sA = toMinutes(startA);
    const eA = toMinutes(endA);
    const sB = toMinutes(startB);
    const eB = toMinutes(endB);
    return sA < eB && eA > sB;
};

const getDateOnly = (d: string) => {
    if (!d) return '';
    return d.includes('T') ? d.split('T')[0] : d.substring(0, 10);
};

export default function Create({ ticket, technicians, existingTasks, currentUserId, isSelfAssign }: PageProps<Props>) {
    const [bypassConflict, setBypassConflict] = useState(false);

    // Mặc định chọn KTV hiện tại nếu là KTV tự nhận đơn hoặc danh sách chỉ có 1 người
    const defaultTechId = (isSelfAssign && currentUserId) 
        ? currentUserId.toString() 
        : technicians.length === 1 
            ? technicians[0].id.toString() 
            : '';

    const { data, setData, post, processing, errors } = useForm({
        technician_id: defaultTechId,
        scheduled_date: ticket.customer_desired_date || dayjs().format('YYYY-MM-DD'),
        time_slot_start: ticket.customer_desired_time_start ? ticket.customer_desired_time_start.substring(0, 5) : '08:00',
        time_slot_end: ticket.customer_desired_time_end ? ticket.customer_desired_time_end.substring(0, 5) : '09:00',
        note_internal: '',
    });

    // Reset xác nhận bỏ qua khi thay đổi KTV, ngày hoặc khung giờ
    useEffect(() => {
        setBypassConflict(false);
    }, [data.technician_id, data.scheduled_date, data.time_slot_start, data.time_slot_end]);

    // Kiểm tra danh sách các ca trùng lịch trong cùng khung giờ
    const conflictingTasks = useMemo(() => {
        if (!data.technician_id || !data.scheduled_date || !data.time_slot_start || !data.time_slot_end) {
            return [];
        }
        const techId = parseInt(data.technician_id);
        return existingTasks.filter((t) => {
            if (t.technician_id !== techId) return false;
            if (getDateOnly(t.scheduled_date) !== data.scheduled_date) return false;
            if (['rejected', 'cancelled'].includes(t.status)) return false;
            return isTimeOverlap(data.time_slot_start, data.time_slot_end, t.time_slot_start, t.time_slot_end);
        });
    }, [data.technician_id, data.scheduled_date, data.time_slot_start, data.time_slot_end, existingTasks]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Nếu phát hiện trùng lịch và KTV chưa tick xác nhận bỏ qua
        if (conflictingTasks.length > 0 && !bypassConflict) {
            const conflictDetails = conflictingTasks
                .map(
                    (ct) =>
                        `<div style="display:flex; justify-content:space-between; align-items:center; padding: 6px 0; border-bottom: 1px dashed #f59e0b; font-size: 13px;">` +
                        `  <span style="font-family: monospace; font-weight: bold; color: #78350f;">${ct.ticket?.ticket_code || `Đơn #${ct.ticket_id}`}</span>` +
                        `  <span style="color: #92400e;">${ct.ticket?.customer?.name ? `(${ct.ticket.customer.name})` : ''}</span>` +
                        `  <span style="font-family: monospace; font-weight: bold; background: #fef3c7; padding: 2px 6px; border-radius: 4px; color: #92400e;">${ct.time_slot_start.substring(0, 5)} - ${ct.time_slot_end.substring(0, 5)}</span>` +
                        `</div>`
                )
                .join('');

            Swal.fire({
                title: 'Phát hiện trùng lịch hẹn!',
                html: `
                    <div style="text-align: left; font-size: 14px; color: #374151;">
                        <p style="margin-bottom: 8px;">Kỹ thuật viên đã có lịch cho đơn khác trong khung giờ này:</p>
                        <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 10px; margin-bottom: 12px;">
                            ${conflictDetails}
                        </div>
                        <p style="font-weight: 600; color: #111827;">Bạn có chắc chắn muốn bỏ qua cảnh báo và tiếp tục đăng ký không?</p>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Vẫn đăng ký (Bỏ qua)',
                cancelButtonText: 'Chọn giờ khác',
                confirmButtonColor: '#000000',
                cancelButtonColor: '#6B7280',
                reverseButtons: true,
            }).then((result) => {
                if (result.isConfirmed) {
                    setBypassConflict(true);
                    post(route('tickets.onsite-tasks.store', ticket.id));
                }
            });
            return;
        }

        post(route('tickets.onsite-tasks.store', ticket.id));
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Tạo lịch hẹn - ${ticket.ticket_code}`} />

            <div className="max-w-3xl mx-auto pb-16">
                {/* Header */}
                <div className="mb-8 flex items-center gap-4">
                    <Link
                        href={route('tickets.show', ticket.id)}
                        className="text-brand-lavender hover:text-brand-blue transition-colors flex items-center justify-center bg-white border border-slate-200 rounded-xl w-11 h-11 shadow-sm hover:shadow-md"
                    >
                        <span className="material-symbols-outlined text-[24px]">arrow_back</span>
                    </Link>
                    <div>
                        <h2 className="text-3xl font-bold text-brand-navy">Tạo lịch hẹn on-site</h2>
                        <p className="text-brand-lavender font-medium mt-1">
                            Đơn:{' '}
                            <span className="text-brand-blue font-bold">{ticket.ticket_code}</span>
                        </p>
                    </div>
                </div>

                {/* Ticket Info Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
                    <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="bg-brand-blue/10 p-2.5 rounded-xl text-brand-blue">
                                <span className="material-symbols-outlined text-[22px]">receipt_long</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-lg">Thông tin đơn & Thời gian khách mong muốn</h3>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                            Khách yêu cầu tại nhà
                        </span>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                            <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Mã đơn</p>
                            <p className="font-bold text-brand-blue text-base">{ticket.ticket_code}</p>
                        </div>
                        <div>
                            <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Khách hàng</p>
                            <p className="font-semibold text-brand-navy">{ticket.customer.name}</p>
                            <p className="text-brand-lavender">{ticket.customer.phone}</p>
                        </div>
                        <div>
                            <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Địa chỉ hỗ trợ</p>
                            <p className="font-semibold text-brand-navy">
                                {ticket.onsite_address || <span className="text-slate-400 italic">Chưa có</span>}
                            </p>
                        </div>
                    </div>

                    {/* Box Thời gian khách hàng mong muốn */}
                    <div className="mx-6 mb-6 p-4 bg-amber-50/70 border border-amber-200/80 rounded-xl">
                        <div className="flex items-center gap-2 mb-2 text-amber-900 font-bold text-sm">
                            <span className="material-symbols-outlined text-[20px] text-amber-700">bookmark_star</span>
                            <span>Thời gian khách hàng mong muốn:</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                                <span className="text-amber-800/80 font-medium">Ngày hẹn: </span>
                                <strong className="text-amber-950 font-bold">
                                    {ticket.customer_desired_date ? dayjs(ticket.customer_desired_date).format('dddd, DD/MM/YYYY') : 'Chưa có ngày hẹn'}
                                </strong>
                            </div>
                            <div>
                                <span className="text-amber-800/80 font-medium">Khung giờ: </span>
                                <strong className="text-amber-950 font-bold font-mono">
                                    {ticket.customer_desired_time_start ? `${ticket.customer_desired_time_start.substring(0, 5)} – ${ticket.customer_desired_time_end?.substring(0, 5)}` : 'Chưa có giờ'}
                                </strong>
                            </div>
                        </div>
                        <p className="text-[11px] text-amber-800/80 mt-2.5 pt-2 border-t border-amber-200/60 italic">
                            * Vui lòng đăng ký khung giờ bạn có thể đi được bên dưới. Trưởng ticket sẽ trao đổi thống nhất lại với khách hàng và bấm "Chốt đơn".
                        </p>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center gap-3">
                        <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                            <span className="material-symbols-outlined text-[22px]">event_available</span>
                        </div>
                        <h3 className="font-bold text-brand-navy text-lg">Thông tin lịch hẹn</h3>
                    </div>

                    <div className="p-6 space-y-6">
                        {/* Technician */}
                        <div>
                            <InputLabel value="Kỹ thuật viên thực hiện" className="text-brand-navy uppercase tracking-wide mb-2" />
                            {isSelfAssign ? (
                                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-emerald-600 text-white rounded-lg flex items-center justify-center font-bold">
                                            <span className="material-symbols-outlined text-[20px]">person</span>
                                        </div>
                                        <div>
                                            <p className="font-bold text-brand-navy text-sm">
                                                {technicians.find(t => t.id === currentUserId)?.name || 'Bạn'}
                                            </p>
                                            <p className="text-xs text-emerald-700 font-medium">
                                                Bạn đang tự nhận đơn bảo hành tại nhà này
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-xs bg-emerald-200/60 text-emerald-800 font-semibold px-2.5 py-1 rounded-md">
                                        Thành viên Ticket
                                    </span>
                                </div>
                            ) : (
                                <SelectInput
                                    value={data.technician_id}
                                    onChange={(val) => setData('technician_id', String(val))}
                                    options={[
                                        { value: '', label: '-- Chọn kỹ thuật viên thuộc ticket --' },
                                        ...technicians.map((t) => ({
                                            value: t.id.toString(),
                                            label: `${t.name} (${t.role})`,
                                        })),
                                    ]}
                                    className="w-full text-brand-navy"
                                />
                            )}
                            <InputError message={errors.technician_id} className="mt-2" />
                        </div>

                        {/* Bộ chọn Ngày và Khung giờ hẹn chuẩn UX/UI */}
                        <AppointmentDateTimePicker
                            date={data.scheduled_date}
                            timeSlotStart={data.time_slot_start}
                            timeSlotEnd={data.time_slot_end}
                            onChangeDate={(d) => setData('scheduled_date', d)}
                            onChangeTimeSlotStart={(t) => setData('time_slot_start', t)}
                            onChangeTimeSlotEnd={(t) => setData('time_slot_end', t)}
                            errorDate={errors.scheduled_date}
                            errorTime={errors.time_slot_start || errors.time_slot_end}
                        />

                        {/* Cảnh báo trùng lịch chi tiết kèm xác nhận bỏ qua */}
                        {conflictingTasks.length > 0 && (
                            <div className="p-4 bg-amber-50/90 border-2 border-amber-300 rounded-2xl text-amber-900 shadow-sm transition-all">
                                <div className="flex items-start gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-amber-200/80 flex items-center justify-center shrink-0 text-amber-800 mt-0.5">
                                        <span className="material-symbols-outlined text-[22px]">warning</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h5 className="font-bold text-sm text-amber-950 flex items-center gap-2">
                                            Phát hiện trùng lịch hẹn ({conflictingTasks.length} ca trùng)
                                        </h5>
                                        <p className="text-xs text-amber-800/90 mt-1">
                                            Kỹ thuật viên đã có lịch trong khung giờ này vào ngày <strong>{dayjs(data.scheduled_date).format('DD/MM/YYYY')}</strong>:
                                        </p>
                                        
                                        <div className="mt-2.5 space-y-1.5">
                                            {conflictingTasks.map((ct) => (
                                                <div
                                                    key={ct.id}
                                                    className="p-2.5 bg-white/95 rounded-xl border border-amber-200/90 text-xs flex flex-wrap items-center justify-between gap-2 shadow-2xs"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-bold text-amber-950 bg-amber-100/80 px-2 py-0.5 rounded-md">
                                                            {ct.ticket?.ticket_code || `Đơn #${ct.ticket_id}`}
                                                        </span>
                                                        {ct.ticket?.customer?.name && (
                                                            <span className="text-amber-900 font-medium truncate max-w-[180px]">
                                                                Khách: {ct.ticket.customer.name}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="font-mono font-bold text-amber-900 flex items-center gap-1">
                                                        <span className="material-symbols-outlined text-[14px]">schedule</span>
                                                        <span>{ct.time_slot_start.substring(0, 5)} – {ct.time_slot_end.substring(0, 5)}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="mt-3.5 pt-3 border-t border-amber-200 flex items-center gap-2.5">
                                            <input
                                                type="checkbox"
                                                id="acknowledge-conflict"
                                                checked={bypassConflict}
                                                onChange={(e) => setBypassConflict(e.target.checked)}
                                                className="rounded border-amber-300 text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                                            />
                                            <label
                                                htmlFor="acknowledge-conflict"
                                                className="text-xs font-bold text-amber-950 cursor-pointer select-none"
                                            >
                                                Tôi đã biết và xác nhận bỏ qua cảnh báo trùng lịch để tiếp tục
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Internal Note */}
                        <div>
                            <InputLabel value="Ghi chú nội bộ (Tùy chọn)" className="text-brand-navy uppercase tracking-wide mb-2" />
                            <textarea
                                value={data.note_internal}
                                onChange={(e) => setData('note_internal', e.target.value)}
                                placeholder="Ghi chú thêm cho kỹ thuật viên..."
                                rows={3}
                                className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 transition-all text-brand-navy font-medium resize-y"
                            />
                            <InputError message={errors.note_internal} className="mt-2" />
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={processing || !data.technician_id || !data.scheduled_date || !data.time_slot_start || !data.time_slot_end}
                            className="w-full py-4 bg-black text-white rounded-2xl font-bold hover:bg-neutral-800 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 flex items-center justify-center gap-3 text-base shadow-sm cursor-pointer"
                        >
                            {processing ? (
                                <>
                                    <span className="material-symbols-outlined animate-spin text-[22px]">autorenew</span>
                                    ĐANG GỬI ĐĂNG KÝ...
                                </>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined text-[22px]">
                                        send
                                    </span>
                                    {conflictingTasks.length > 0 && !bypassConflict ? (
                                        <span>ĐĂNG KÝ KHUNG GIỜ (CÓ TRÙNG LỊCH)</span>
                                    ) : (
                                        <span>ĐĂNG KÝ KHUNG GIỜ ĐI ĐƯỢC (CHỜ CHỐT ĐƠN)</span>
                                    )}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
