import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import SelectInput from '@/Components/SelectInput';
import Swal from 'sweetalert2';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';

interface Task {
    id: number;
    ticket: {
        id: number;
        ticket_code: string;
        customer: { name: string; phone: string; address: string | null };
        onsite_address: string | null;
        service_fee: string;
        customer_desired_date?: string | null;
        customer_desired_time_start?: string | null;
        customer_desired_time_end?: string | null;
    };
    technician: { id: number; name: string };
    creator?: { id: number; name: string };
    scheduled_date: string;
    time_slot_start: string;
    time_slot_end: string;
    status: string;
    result: string | null;
    note_result: string | null;
    images_before: string[] | null;
    images_after: string[] | null;
    started_at: string | null;
    ended_at: string | null;
    rejection_reason: string | null;
}

type Props = {
    task: Task;
    canConfirm?: boolean;
    isAssignedTech?: boolean;
    currentUserId?: number;
    [key: string]: unknown;
};

const STATUS_LABELS: Record<string, { label: string; color: string; icon: string }> = {
    scheduled: { label: 'Chờ chốt đơn', color: 'bg-amber-100 text-amber-900 border-amber-300', icon: 'pending_actions' },
    confirmed: { label: 'Đã nhận đơn', color: 'bg-emerald-100 text-emerald-900 border-emerald-300', icon: 'check_circle' },
    rejected: { label: 'Đã từ chối', color: 'bg-red-100 text-red-800 border-red-300', icon: 'cancel' },
    in_progress: { label: 'Đang thực hiện', color: 'bg-blue-100 text-blue-900 border-blue-300', icon: 'directions_run' },
    completed: { label: 'Hoàn thành', color: 'bg-zinc-200 text-zinc-900 border-zinc-400', icon: 'task_alt' },
    cancelled: { label: 'Đã hủy', color: 'bg-slate-100 text-slate-500 border-slate-300 line-through', icon: 'block' },
};

const RESULT_OPTIONS = [
    { value: 'fixed', label: 'Đã sửa xong' },
    { value: 'partially_fixed', label: 'Sửa được một phần' },
    { value: 'cannot_fix', label: 'Không thể sửa' },
    { value: 'follow_up_needed', label: 'Cần hẹn thêm lần sau' },
];

export default function Show({ task, canConfirm, isAssignedTech }: PageProps<Props>) {
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');

    // Form for check-in (upload before images)
    const checkinForm = useForm({
        images_before: [] as File[],
    });

    // Form for check-out
    const checkoutForm = useForm({
        result: '',
        note_result: '',
        images_after: [] as File[],
        service_fee: task.ticket.service_fee || '',
    });

    // Before image previews
    const [beforePreviews, setBeforePreviews] = useState<string[]>([]);
    const [afterPreviews, setAfterPreviews] = useState<string[]>([]);

    const handleConfirm = () => {
        Swal.fire({
            title: 'Xác nhận chốt đơn?',
            text: `Bạn xác nhận chốt đơn ca bảo hành tại nhà cho KTV ${task.technician?.name || 'KTV'} vào ngày ${dayjs(task.scheduled_date).format('DD/MM/YYYY')} (${task.time_slot_start?.substring(0, 5)} - ${task.time_slot_end?.substring(0, 5)})?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Đồng ý chốt đơn',
            cancelButtonText: 'Hủy bỏ',
            confirmButtonColor: '#000000',
            cancelButtonColor: '#6B7280',
            reverseButtons: true,
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('onsite-tasks.confirm', task.id), {}, {
                    preserveScroll: true,
                    onSuccess: () => toast.success('Đã chốt đơn thành công! Trạng thái chuyển sang Nhận đơn.'),
                    onError: () => toast.error('Có lỗi xảy ra khi chốt đơn.'),
                });
            }
        });
    };

    const handleReject = () => {
        if (!rejectionReason.trim()) {
            toast.error('Vui lòng nhập lý do từ chối.');
            return;
        }
        router.put(route('onsite-tasks.reject', task.id), { rejection_reason: rejectionReason }, {
            onSuccess: () => {
                toast.success('Đã từ chối lịch hẹn.');
                setShowRejectModal(false);
            },
            onError: () => toast.error('Có lỗi xảy ra.'),
        });
    };

    const handleBeforeImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            checkinForm.setData('images_before', [...checkinForm.data.images_before, ...files]);
            const previews = files.map((f) => URL.createObjectURL(f));
            setBeforePreviews((prev) => [...prev, ...previews]);
        }
        e.target.value = '';
    };

    const handleAfterImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            checkoutForm.setData('images_after', [...checkoutForm.data.images_after, ...files]);
            const previews = files.map((f) => URL.createObjectURL(f));
            setAfterPreviews((prev) => [...prev, ...previews]);
        }
        e.target.value = '';
    };

    const handleCheckin = (e: React.FormEvent) => {
        e.preventDefault();
        checkinForm.post(route('onsite-tasks.checkin', task.id), {
            onSuccess: () => toast.success('Check-in thành công!'),
            onError: () => toast.error('Có lỗi xảy ra.'),
        });
    };

    const handleCheckout = (e: React.FormEvent) => {
        e.preventDefault();
        checkoutForm.post(route('onsite-tasks.checkout', task.id), {
            onSuccess: () => toast.success('Đã hoàn tất! Check-out thành công.'),
            onError: () => toast.error('Có lỗi xảy ra.'),
        });
    };

    const statusInfo = STATUS_LABELS[task.status] || { label: task.status, color: 'bg-slate-100 text-slate-600 border-slate-200' };

    return (
        <AuthenticatedLayout>
            <Head title={`Chi tiết lịch hẹn - ${task.ticket.ticket_code}`} />

            <div className="max-w-3xl mx-auto pb-16">
                {/* Header */}
                <div className="mb-8 flex items-center gap-4">
                    <Link
                        href={route('schedule.mine')}
                        className="text-brand-lavender hover:text-brand-blue transition-colors flex items-center justify-center bg-white border border-slate-200 rounded-xl w-11 h-11 shadow-sm hover:shadow-md"
                    >
                        <span className="material-symbols-outlined text-[24px]">arrow_back</span>
                    </Link>
                    <div>
                        <h2 className="text-3xl font-bold text-brand-navy">Chi tiết lịch hẹn</h2>
                        <p className="text-brand-lavender font-medium mt-1">
                            Đơn:{' '}
                            <Link href={route('tickets.show', task.ticket.id)} className="text-brand-blue font-bold hover:underline">
                                {task.ticket.ticket_code}
                            </Link>
                        </p>
                    </div>
                </div>

                {/* Info Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
                    <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="bg-brand-blue/10 p-2.5 rounded-xl text-brand-blue">
                                <span className="material-symbols-outlined text-[22px]">event_note</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-lg">Thông tin lịch hẹn</h3>
                        </div>
                        <span className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 ${statusInfo.color}`}>
                            <span className="material-symbols-outlined text-[16px]">{statusInfo.icon}</span>
                            {statusInfo.label}
                        </span>
                    </div>
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                        <div>
                            <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Khách hàng</p>
                            <p className="font-bold text-brand-navy text-base">{task.ticket.customer.name}</p>
                            <p className="text-brand-lavender font-mono">{task.ticket.customer.phone}</p>
                        </div>
                        <div>
                            <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Địa chỉ hỗ trợ</p>
                            <p className="font-semibold text-brand-navy">
                                {task.ticket.onsite_address || task.ticket.customer.address || (
                                    <span className="text-slate-400 italic">Chưa có</span>
                                )}
                            </p>
                        </div>
                        <div>
                            <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Kỹ thuật viên thực hiện</p>
                            <p className="font-bold text-brand-navy flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-[18px] text-brand-blue">person</span>
                                {task.technician?.name || 'Chưa gán'}
                            </p>
                        </div>
                        <div>
                            <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Khung giờ KTV đăng ký đi</p>
                            <p className="font-semibold text-brand-navy font-mono">
                                {dayjs(task.scheduled_date).format('DD/MM/YYYY')} ({task.time_slot_start?.substring(0, 5)} – {task.time_slot_end?.substring(0, 5)})
                            </p>
                        </div>
                        {task.ticket?.customer_desired_date && (
                            <div className="md:col-span-2 p-3.5 bg-amber-50/80 rounded-xl border border-amber-200/90 text-xs">
                                <div className="flex items-center gap-1.5 text-amber-900 font-bold mb-1">
                                    <span className="material-symbols-outlined text-[16px] text-amber-700">bookmark_star</span>
                                    <span>Thời gian khách hàng mong muốn:</span>
                                </div>
                                <p className="text-amber-950 font-bold font-mono ml-5">
                                    {dayjs(task.ticket.customer_desired_date).format('dddd, DD/MM/YYYY')}
                                    {task.ticket.customer_desired_time_start ? ` (${task.ticket.customer_desired_time_start.substring(0, 5)} – ${task.ticket.customer_desired_time_end?.substring(0, 5)})` : ''}
                                </p>
                            </div>
                        )}
                        {task.started_at && (
                            <div>
                                <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Check-in lúc</p>
                                <p className="font-semibold text-brand-navy">{dayjs(task.started_at).format('HH:mm - DD/MM/YYYY')}</p>
                            </div>
                        )}
                        {task.ended_at && (
                            <div>
                                <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Check-out lúc</p>
                                <p className="font-semibold text-brand-navy">{dayjs(task.ended_at).format('HH:mm - DD/MM/YYYY')}</p>
                            </div>
                        )}
                        {task.rejection_reason && (
                            <div className="md:col-span-2">
                                <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Lý do từ chối</p>
                                <p className="text-red-600 font-semibold">{task.rejection_reason}</p>
                            </div>
                        )}
                        {task.result && (
                            <div className="md:col-span-2">
                                <p className="text-brand-lavender uppercase tracking-wide font-semibold text-xs mb-1">Kết quả</p>
                                <p className="font-semibold text-brand-navy">
                                    {RESULT_OPTIONS.find((r) => r.value === task.result)?.label || task.result}
                                </p>
                                {task.note_result && (
                                    <p className="text-brand-lavender mt-1">{task.note_result}</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Images Before */}
                {task.images_before && task.images_before.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
                        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center gap-3">
                            <div className="bg-blue-50 p-2.5 rounded-xl text-blue-500">
                                <span className="material-symbols-outlined text-[22px]">photo_camera</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-lg">Ảnh trước khi thực hiện</h3>
                        </div>
                        <div className="p-5 flex flex-wrap gap-3">
                            {task.images_before.map((url, i) => (
                                <a key={i} href={`/storage/${url}`} target="_blank" rel="noreferrer">
                                    <img
                                        src={`/storage/${url}`}
                                        alt={`Before ${i + 1}`}
                                        className="w-32 h-32 object-cover rounded-xl border border-slate-200 hover:scale-105 transition-transform cursor-pointer"
                                    />
                                </a>
                            ))}
                        </div>
                    </div>
                )}

                {/* Images After */}
                {task.images_after && task.images_after.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
                        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center gap-3">
                            <div className="bg-green-50 p-2.5 rounded-xl text-green-500">
                                <span className="material-symbols-outlined text-[22px]">photo_camera</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-lg">Ảnh sau khi thực hiện</h3>
                        </div>
                        <div className="p-5 flex flex-wrap gap-3">
                            {task.images_after.map((url, i) => (
                                <a key={i} href={`/storage/${url}`} target="_blank" rel="noreferrer">
                                    <img
                                        src={`/storage/${url}`}
                                        alt={`After ${i + 1}`}
                                        className="w-32 h-32 object-cover rounded-xl border border-slate-200 hover:scale-105 transition-transform cursor-pointer"
                                    />
                                </a>
                            ))}
                        </div>
                    </div>
                )}

                {/* Actions based on status */}

                {/* STATUS: scheduled — Chờ chốt đơn */}
                {task.status === 'scheduled' && (
                    canConfirm ? (
                        <div className="bg-white rounded-2xl shadow-sm border border-amber-300 overflow-hidden mb-6">
                            <div className="border-b border-amber-100 p-5 bg-amber-50/70 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="bg-amber-100 p-2.5 rounded-xl text-amber-800">
                                        <span className="material-symbols-outlined text-[24px]">pending_actions</span>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-neutral-900 text-lg">Duyệt & Chốt đơn ca hỗ trợ tại nhà</h3>
                                        <p className="text-xs text-amber-800 mt-0.5">
                                            KTV <strong>{task.technician?.name || 'KTV'}</strong> đã đăng ký khung giờ có thể đi. Sau khi trao đổi thống nhất thời gian với khách, Trưởng ticket bấm Chốt đơn.
                                        </p>
                                    </div>
                                </div>
                                <span className="text-xs font-bold px-3 py-1 bg-amber-200/90 text-amber-900 rounded-full border border-amber-300">
                                    Trưởng ticket
                                </span>
                            </div>
                            <div className="p-6">
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <button
                                        onClick={handleConfirm}
                                        className="flex-1 py-3.5 bg-black hover:bg-neutral-800 text-white rounded-xl font-bold transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 text-sm cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-[20px]">check_circle</span>
                                        CHỐT ĐƠN CHO KTV NÀY (ĐÃ THỐNG NHẤT VỚI KHÁCH)
                                    </button>
                                    <button
                                        onClick={() => setShowRejectModal(true)}
                                        className="px-5 py-3.5 bg-red-50 text-red-700 border border-red-200 rounded-xl font-bold hover:bg-red-100 transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-[20px]">cancel</span>
                                        Từ chối ca này
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl shadow-sm border border-amber-200 overflow-hidden mb-6">
                            <div className="p-6">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0 mt-0.5">
                                        <span className="material-symbols-outlined text-[28px]">hourglass_top</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h3 className="font-bold text-neutral-900 text-lg">
                                                Lịch hẹn đang chờ Trưởng ticket chốt đơn
                                            </h3>
                                            <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 text-amber-900 rounded-full border border-amber-300">
                                                Chờ chốt đơn
                                            </span>
                                        </div>
                                        <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                                            Bạn đã đăng ký khung giờ có thể đi vào ngày <strong className="text-neutral-900">{dayjs(task.scheduled_date).format('DD/MM/YYYY')} ({task.time_slot_start?.substring(0, 5)} – {task.time_slot_end?.substring(0, 5)})</strong>.
                                        </p>
                                        <div className="text-xs text-neutral-600 mt-3 bg-amber-50/70 p-3.5 rounded-xl border border-amber-200/80 leading-relaxed">
                                            <p className="font-semibold text-amber-950 mb-0.5">ℹ️ Quy trình xử lý:</p>
                                            <p>Trưởng ticket đang liên hệ trao đổi với khách hàng để chốt lịch. Khi trưởng ticket bấm <strong>"Chốt đơn"</strong>, ca này sẽ chuyển sang trạng thái <strong>"Đã nhận đơn"</strong> và bạn có thể tiến hành check-in khi tới nơi hỗ trợ.</p>
                                        </div>

                                        {isAssignedTech && (
                                            <div className="mt-4 pt-3 border-t border-neutral-100 flex justify-end">
                                                <button
                                                    onClick={() => setShowRejectModal(true)}
                                                    className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">cancel</span>
                                                    Rút lại / Hủy đăng ký ca này
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                )}

                {/* STATUS: confirmed — Check-in with before photos */}
                {task.status === 'confirmed' && (
                    <form onSubmit={handleCheckin} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
                        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center gap-3">
                            <div className="bg-blue-50 p-2.5 rounded-xl text-blue-500">
                                <span className="material-symbols-outlined text-[22px]">login</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-lg">Check-in - Bắt đầu thực hiện</h3>
                        </div>
                        <div className="p-6 space-y-4">
                            <p className="text-brand-lavender text-sm">Chụp ảnh thiết bị / môi trường trước khi thực hiện (tùy chọn)</p>
                            <div className="flex flex-wrap gap-3">
                                {beforePreviews.map((src, i) => (
                                    <div key={i} className="relative w-28 h-28">
                                        <img src={src} className="w-full h-full object-cover rounded-xl border border-slate-200" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const newPreviews = [...beforePreviews];
                                                newPreviews.splice(i, 1);
                                                setBeforePreviews(newPreviews);
                                                const newFiles = [...checkinForm.data.images_before];
                                                newFiles.splice(i, 1);
                                                checkinForm.setData('images_before', newFiles);
                                            }}
                                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5"
                                        >
                                            <span className="material-symbols-outlined text-[14px] block">close</span>
                                        </button>
                                    </div>
                                ))}
                                <label className="w-28 h-28 border-2 border-dashed border-brand-blue/30 rounded-xl flex flex-col items-center justify-center text-brand-blue hover:bg-brand-blue/5 cursor-pointer transition-all">
                                    <span className="material-symbols-outlined text-[28px]">add_a_photo</span>
                                    <span className="text-xs font-bold mt-1">Thêm ảnh</span>
                                    <input type="file" accept="image/*" multiple onChange={handleBeforeImageChange} className="hidden" />
                                </label>
                            </div>
                            <button
                                type="submit"
                                disabled={checkinForm.processing}
                                className="w-full py-3.5 bg-brand-blue text-white rounded-xl font-bold hover:bg-brand-navy transition-all flex items-center justify-center gap-2 text-base"
                            >
                                {checkinForm.processing ? (
                                    <><span className="material-symbols-outlined animate-spin text-[20px]">autorenew</span> ĐANG XỬ LÝ...</>
                                ) : (
                                    <><span className="material-symbols-outlined text-[20px]">login</span> XÁC NHẬN CHECK-IN</>
                                )}
                            </button>
                        </div>
                    </form>
                )}

                {/* STATUS: in_progress — Check-out form */}
                {task.status === 'in_progress' && (
                    <form onSubmit={handleCheckout} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-6">
                        <div className="border-b border-slate-100 p-5 bg-slate-50/50 flex items-center gap-3">
                            <div className="bg-green-50 p-2.5 rounded-xl text-green-500">
                                <span className="material-symbols-outlined text-[22px]">logout</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-lg">Check-out - Hoàn tất công việc</h3>
                        </div>
                        <div className="p-6 space-y-6">
                            {/* Result */}
                            <div>
                                <InputLabel value="Kết quả xử lý" className="text-brand-navy uppercase tracking-wide mb-2" />
                                <SelectInput
                                    value={checkoutForm.data.result}
                                    onChange={(val) => checkoutForm.setData('result', String(val))}
                                    options={[
                                        { value: '', label: '-- Chọn kết quả --' },
                                        ...RESULT_OPTIONS,
                                    ]}
                                    className="w-full text-brand-navy"
                                />
                                <InputError message={checkoutForm.errors.result} className="mt-2" />
                            </div>

                            {/* Note */}
                            <div>
                                <InputLabel value="Ghi chú kết quả" className="text-brand-navy uppercase tracking-wide mb-2" />
                                <textarea
                                    value={checkoutForm.data.note_result}
                                    onChange={(e) => checkoutForm.setData('note_result', e.target.value)}
                                    placeholder="Mô tả chi tiết những gì đã thực hiện..."
                                    rows={3}
                                    className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 transition-all text-brand-navy font-medium resize-y"
                                />
                                <InputError message={checkoutForm.errors.note_result} className="mt-2" />
                            </div>

                            {/* Service Fee */}
                            <div>
                                <InputLabel value="Phí dịch vụ đề xuất (VNĐ)" className="text-brand-navy uppercase tracking-wide mb-2" />
                                <input
                                    type="number"
                                    value={checkoutForm.data.service_fee}
                                    onChange={(e) => checkoutForm.setData('service_fee', e.target.value)}
                                    placeholder="Nhập phí dịch vụ..."
                                    className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 transition-all text-brand-navy font-medium"
                                />
                                <InputError message={checkoutForm.errors.service_fee} className="mt-2" />
                            </div>

                            {/* After Images */}
                            <div>
                                <InputLabel value="Ảnh sau khi thực hiện" className="text-brand-navy uppercase tracking-wide mb-2" />
                                <div className="flex flex-wrap gap-3">
                                    {afterPreviews.map((src, i) => (
                                        <div key={i} className="relative w-28 h-28">
                                            <img src={src} className="w-full h-full object-cover rounded-xl border border-slate-200" />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const newPreviews = [...afterPreviews];
                                                    newPreviews.splice(i, 1);
                                                    setAfterPreviews(newPreviews);
                                                    const newFiles = [...checkoutForm.data.images_after];
                                                    newFiles.splice(i, 1);
                                                    checkoutForm.setData('images_after', newFiles);
                                                }}
                                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5"
                                            >
                                                <span className="material-symbols-outlined text-[14px] block">close</span>
                                            </button>
                                        </div>
                                    ))}
                                    <label className="w-28 h-28 border-2 border-dashed border-brand-blue/30 rounded-xl flex flex-col items-center justify-center text-brand-blue hover:bg-brand-blue/5 cursor-pointer transition-all">
                                        <span className="material-symbols-outlined text-[28px]">add_a_photo</span>
                                        <span className="text-xs font-bold mt-1">Thêm ảnh</span>
                                        <input type="file" accept="image/*" multiple onChange={handleAfterImageChange} className="hidden" />
                                    </label>
                                </div>
                                <InputError message={checkoutForm.errors.images_after} className="mt-2" />
                            </div>

                            <button
                                type="submit"
                                disabled={checkoutForm.processing}
                                className="w-full py-3.5 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2 text-base"
                            >
                                {checkoutForm.processing ? (
                                    <><span className="material-symbols-outlined animate-spin text-[20px]">autorenew</span> ĐANG XỬ LÝ...</>
                                ) : (
                                    <><span className="material-symbols-outlined text-[20px]">task_alt</span> HOÀN TẤT CHECK-OUT</>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* Reject Modal */}
            {showRejectModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                            <h3 className="font-bold text-brand-navy text-xl">Từ chối lịch hẹn</h3>
                            <button onClick={() => setShowRejectModal(false)} className="text-slate-400 hover:text-brand-navy">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <InputLabel value="Lý do từ chối (Bắt buộc)" className="text-brand-navy uppercase tracking-wide mb-2" />
                                <textarea
                                    value={rejectionReason}
                                    onChange={(e) => setRejectionReason(e.target.value)}
                                    placeholder="Nhập lý do từ chối lịch hẹn..."
                                    rows={4}
                                    className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 transition-all text-brand-navy font-medium resize-y"
                                />
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowRejectModal(false)}
                                    className="flex-1 py-3 bg-slate-100 text-brand-navy rounded-xl font-bold hover:bg-slate-200 transition-all"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleReject}
                                    className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                                >
                                    <span className="material-symbols-outlined text-[18px]">cancel</span>
                                    Từ chối
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
