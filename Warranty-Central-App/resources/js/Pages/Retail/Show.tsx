import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import Swal from 'sweetalert2';
import toast from 'react-hot-toast';
import axios from 'axios';
import { formatCurrency } from '@/utils/format';
import { useState, useEffect, useRef } from 'react';
import Modal from '@/Components/Modal';
import TextInput from '@/Components/TextInput';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import SelectInput from '@/Components/SelectInput';
import VietnamAddressSelect from '@/Components/VietnamAddressSelect';

interface OrderDetail {
    id: number;
    part_id?: number;
    part_variant_id?: number | null;
    part: { id?: number; name: string; sku: string; warranty_months?: number; unit: { name: string } | null } | null;
    part_name?: string;
    variant_name?: string | null;
    sku?: string;
    warranty_months?: number | null;
    quantity: number;
    unit_price: string;
    subtotal: string;
    serials?: { serial_number: string; pivot?: { warranty_expires_at?: string | null } }[];
}

interface Customer {
    id: number;
    name: string;
    phone: string;
}

interface Order {
    id: number;
    order_code: string;
    total_amount: string;
    paid_amount?: string;
    status: string;
    channel?: string;
    payment_method?: string | null;
    payment_status?: string | null;
    shipping_fee?: string;
    shipping_name?: string | null;
    shipping_phone?: string | null;
    shipping_email?: string | null;
    created_at: string;
    address: string | null;
    notes: string | null;
    customer_id: number;
    customer: { name: string; phone: string; address: string | null };
    user: { name: string } | null;
    warehouse: { name: string };
    order_details: OrderDetail[];
}

export default function Show({ order, customers, warrantySerials = [], sepayQr, flash, errors: pageErrors }: PageProps<{ order: Order, customers: Customer[], warrantySerials?: { id: number; serial_number: string; part_id?: number | null; part_variant_id?: number | null; warranty_months?: number; warranty_expires_at?: string | null; status?: string }[], sepayQr?: { qr_url?: string | null; bank_name?: string | null; bank_code?: string; account_name?: string | null; account_number?: string | null; remaining_amount?: number; expires_at?: string | null; ttl_minutes?: number }, flash?: { success?: string }, errors?: { error?: string } }>) {
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [serialInputs, setSerialInputs] = useState<Record<number, string>>({});
    const [savingSerialId, setSavingDetailId] = useState<number | null>(null);
    const [secondsLeft, setSecondsLeft] = useState<number>(() => {
        if (!sepayQr?.expires_at) return 900;
        return Math.max(0, Math.floor((new Date(sepayQr.expires_at).getTime() - Date.now()) / 1000));
    });

    useEffect(() => {
        if (!sepayQr?.expires_at) return;
        const updateTimer = () => {
            const diff = Math.max(0, Math.floor((new Date(sepayQr.expires_at!).getTime() - Date.now()) / 1000));
            setSecondsLeft(diff);
        };
        updateTimer();
        const t = setInterval(updateTimer, 1000);
        return () => clearInterval(t);
    }, [sepayQr?.expires_at]);

    const secondsLeftRef = useRef(secondsLeft);
    secondsLeftRef.current = secondsLeft;

    useEffect(() => {
        if ((order.payment_method === 'bank_qr' || order.payment_method === 'bank_transfer') && order.payment_status !== 'paid') {
            const checkPayment = async () => {
                if (secondsLeftRef.current <= 0) return;
                try {
                    const res = await axios.get(route('retail.payment-status', order.id));
                    const nextStatus = res.data?.payment_status;
                    const nextPaid = Number(res.data?.paid_amount ?? 0);
                    if (nextStatus === 'paid' || nextStatus !== order.payment_status || nextPaid !== Number(order.paid_amount ?? 0)) {
                        toast.success(nextStatus === 'paid' ? 'Đã nhận đủ thanh toán chuyển khoản!' : 'Đã ghi nhận tiền đặt cọc chuyển khoản!');
                        router.reload({ only: ['order', 'sepayQr'] });
                    }
                } catch {
                    // ignore transient network errors during polling
                }
            };
            const timer = setInterval(checkPayment, 3000);
            return () => clearInterval(timer);
        }
    }, [order.id, order.payment_method, order.payment_status, order.paid_amount]);

    const formatCountdown = (sec: number) => {
        const m = Math.floor(sec / 60).toString().padStart(2, '0');
        const s = (sec % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const copyText = (text: string, label: string) => {
        navigator.clipboard?.writeText(text);
        toast.success(`Đã sao chép ${label}`);
    };
    const { data, setData, put, errors, processing, reset } = useForm({
        customer_id: order.customer_id,
        address: order.address || '',
        note: order.notes || ''
    });
    const statusForm = useForm({ status: order.status });
    const paymentForm = useForm({
        payment_status: order.payment_status === 'refund_pending' ? 'refunded' : (order.payment_status || 'paid'),
        paid_amount: order.paid_amount ?? '0',
    });

    const handleCancel = () => {
        Swal.fire({
            title: 'CẢNH BÁO: Hủy đơn hàng',
            text: 'Bạn có chắc muốn HỦY đơn hàng này? Thao tác này sẽ hoàn lại số lượng tồn kho và KHÔNG THỂ hoàn tác.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Hủy đơn hàng',
            cancelButtonText: 'Đóng'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('retail.cancel', order.id));
            }
        });
    };

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        put(route('retail.update', order.id), {
            onSuccess: () => setIsEditModalOpen(false)
        });
    };

    const submitWebsiteStatus = (e: React.FormEvent) => {
        e.preventDefault();
        statusForm.patch(route('retail.website-status', order.id));
    };

    const submitWebsitePayment = (e: React.FormEvent) => {
        e.preventDefault();
        paymentForm.patch(route('retail.website-payment', order.id));
    };

    const statusColor = order.status === 'cancelled' 
        ? 'bg-error-rose/10 text-error-rose' 
        : order.status === 'pending'
            ? 'bg-warning-amber/10 text-warning-amber'
            : 'bg-success-mint/10 text-success-mint';

    const statusText: Record<string, string> = { pending: 'Chờ xác nhận', processing: 'Đang chuẩn bị', shipped: 'Đang giao', completed: 'Hoàn tất', cancelled: 'Đã hủy' };

    return (
        <AuthenticatedLayout>
            <Head title={`Đơn hàng: ${order.order_code}`} />

            <div className="mb-6 flex gap-4 items-center justify-between">
                <div className="flex gap-4 items-center">
                    <Link href={route('retail.index')} className="text-secondary hover:text-on-surface">
                        <span className="material-symbols-outlined">arrow_back</span>
                    </Link>
                    <h1 className="font-headline-sm text-headline-sm text-on-surface">Chi tiết đơn hàng {order.order_code}</h1>
                </div>
                <div className="flex gap-3">
                    {order.status !== 'cancelled' && (
                        <>
                            <button onClick={() => setIsEditModalOpen(true)} className="px-4 py-2 bg-surface text-secondary border border-surface-border rounded hover:bg-surface-variant transition-colors flex items-center gap-2">
                                <span className="material-symbols-outlined text-[18px]">edit</span>
                                Sửa thông tin
                            </button>
                            <button onClick={handleCancel} className="px-4 py-2 bg-error-rose text-white rounded hover:opacity-90 transition-colors flex items-center gap-2">
                                <span className="material-symbols-outlined text-[18px]">cancel</span>
                                Hủy đơn
                            </button>
                        </>
                    )}
                </div>
            </div>

            {flash?.success && (
                <div className="mb-4 bg-success-mint/10 text-success-mint border border-success-mint/20 p-4 rounded">
                    {flash.success}
                </div>
            )}
            
            {pageErrors?.error && (
                <div className="mb-4 bg-error-rose/10 text-error-rose border border-error-rose/20 p-4 rounded">
                    {pageErrors.error}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    {(order.payment_method === 'bank_qr' || order.payment_method === 'bank_transfer') && (
                        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="material-symbols-outlined text-brand-blue">qr_code_2</span>
                                    <div>
                                        <h2 className="font-bold text-slate-900">Thanh toán chuyển khoản QR (SePay)</h2>
                                        <p className="text-xs text-slate-500">Quét mã bằng ứng dụng ngân hàng bất kỳ — tự động xác nhận sau khi chuyển khoản.</p>
                                    </div>
                                </div>
                                {order.payment_status === 'paid' ? (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        <span className="material-symbols-outlined text-[16px]">check_circle</span>
                                        Đã thanh toán
                                    </span>
                                ) : secondsLeft > 0 ? (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 font-mono">
                                        <span className="material-symbols-outlined text-[16px]">timer</span>
                                        Còn {formatCountdown(secondsLeft)}
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                        Hết hạn phiên QR
                                    </span>
                                )}
                            </div>

                            {order.payment_status === 'paid' ? (
                                <div className="p-6 flex items-center gap-3 text-emerald-800 bg-emerald-50/50">
                                    <span className="material-symbols-outlined text-[28px] text-emerald-600">verified</span>
                                    <div>
                                        <div className="font-bold text-sm">Đã nhận thanh toán thành công cho đơn {order.order_code}</div>
                                        <div className="text-xs text-emerald-700 mt-0.5">Số tiền: {formatCurrency(order.total_amount)}</div>
                                    </div>
                                </div>
                            ) : sepayQr?.qr_url ? (
                                <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                                    <div className="md:col-span-5 flex flex-col items-center">
                                        <div className={`relative p-3 rounded-2xl border-2 bg-white shadow-sm ${secondsLeft > 0 ? 'border-blue-200' : 'border-slate-200 opacity-40'}`}>
                                            <img src={sepayQr.qr_url} alt="QR Thanh toán SePay" className="w-56 h-56 object-contain rounded-lg" />
                                        </div>
                                        {secondsLeft === 0 && (
                                            <button
                                                type="button"
                                                onClick={() => router.post(route('retail.refresh-qr', order.id), {}, { preserveScroll: true })}
                                                className="mt-3 px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold hover:opacity-90 flex items-center gap-1.5"
                                            >
                                                <span className="material-symbols-outlined text-[16px]">refresh</span>
                                                Gia hạn QR (+15 phút)
                                            </button>
                                        )}
                                    </div>

                                    <div className="md:col-span-7 space-y-3 text-sm">
                                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                                            <div>
                                                <div className="text-[11px] uppercase font-bold text-slate-400">Ngân hàng</div>
                                                <div className="font-bold text-slate-900">{sepayQr.bank_name || sepayQr.bank_code}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-[11px] uppercase font-bold text-slate-400">Chủ tài khoản</div>
                                                <div className="font-bold text-slate-900">{sepayQr.account_name}</div>
                                            </div>
                                        </div>

                                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                                            <div>
                                                <div className="text-[11px] uppercase font-bold text-slate-400">Số tài khoản</div>
                                                <div className="font-mono font-bold text-base text-slate-900">{sepayQr.account_number}</div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => copyText(sepayQr.account_number || '', 'số tài khoản')}
                                                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold hover:bg-slate-100"
                                            >
                                                Sao chép
                                            </button>
                                        </div>

                                        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-2">
                                            <div>
                                                <div className="text-[11px] uppercase font-bold text-blue-700">Nội dung chuyển khoản (Bắt buộc)</div>
                                                <div className="font-mono font-bold text-base text-blue-900">{order.order_code}</div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => copyText(order.order_code, 'nội dung chuyển khoản')}
                                                className="px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                            >
                                                Sao chép
                                            </button>
                                        </div>

                                        <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between gap-2">
                                            <div>
                                                <div className="text-[11px] uppercase font-bold text-emerald-700">
                                                    {Number(order.paid_amount ?? 0) > 0 ? 'Số tiền còn lại cần chuyển' : 'Số tiền cần chuyển'}
                                                </div>
                                                <div className="font-mono font-bold text-lg text-emerald-800">
                                                    {formatCurrency(sepayQr.remaining_amount ?? order.total_amount)}
                                                </div>
                                                {Number(order.paid_amount ?? 0) > 0 && (
                                                    <div className="text-[11px] text-amber-800 font-semibold mt-0.5">
                                                        Đã đặt cọc: {formatCurrency(order.paid_amount ?? 0)} / {formatCurrency(order.total_amount)}
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => router.reload({ only: ['order', 'sepayQr'] })}
                                                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 flex items-center gap-1"
                                            >
                                                <span className="material-symbols-outlined text-[15px]">sync</span>
                                                Kiểm tra ngay
                                            </button>
                                        </div>

                                        {secondsLeft > 0 && (
                                            <div className="px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2 text-xs font-semibold text-blue-700">
                                                <span className="w-3.5 h-3.5 border-2 border-blue-300 border-t-blue-700 rounded-full animate-spin shrink-0"></span>
                                                <span>Đang chờ thanh toán — tự động cập nhật mỗi 3 giây...</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="p-5 text-xs text-amber-800 bg-amber-50">
                                    Chưa cấu hình số tài khoản ngân hàng trong mục Cấu hình cửa hàng (`/storefront/settings`).
                                </div>
                            )}
                        </div>
                    )}

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-5">
                        <form onSubmit={submitWebsitePayment} className="bg-gradient-to-br from-emerald-50/90 via-white to-blue-50/80 border-2 border-emerald-400 shadow-sm rounded-2xl p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-200/70">
                                <div className="flex items-center gap-2">
                                    <span className="material-symbols-outlined text-emerald-700 text-[20px]">payments</span>
                                    <h3 className="font-bold text-slate-900 text-sm">Thanh toán / Đặt cọc &amp; hoàn tiền</h3>
                                </div>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    Đã trả: {formatCurrency(order.paid_amount ?? 0)} / {formatCurrency(order.total_amount)}
                                </span>
                            </div>
                            <div className="text-xs text-slate-600 flex flex-wrap gap-4">
                                <span>Còn lại: <strong className="text-rose-600">{formatCurrency(Math.max(0, Number(order.total_amount) - Number(order.paid_amount ?? 0)))}</strong></span>
                                <span>Phương thức: <strong className="text-slate-900">{order.payment_method === 'cod' ? 'COD / Tiền mặt' : 'Chuyển khoản QR'}</strong></span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                                <SelectInput
                                    value={paymentForm.data.payment_status}
                                    onChange={(val) => {
                                        const nextVal = String(val);
                                        paymentForm.setData(prev => ({
                                            ...prev,
                                            payment_status: nextVal,
                                            paid_amount: nextVal === 'paid' ? String(order.total_amount) : nextVal === 'pending' ? '0' : prev.paid_amount,
                                        }));
                                    }}
                                    options={[
                                        { value: 'pending', label: 'Chưa thanh toán' },
                                        { value: 'partial', label: 'Thanh toán 1 phần (Đặt cọc)' },
                                        { value: 'paid', label: 'Hoàn thành thanh toán' },
                                        { value: 'refunded', label: 'Đã hoàn tiền' },
                                    ]}
                                    className="sm:col-span-5"
                                />
                                <input
                                    type="number"
                                    min="0"
                                    step="1000"
                                    value={paymentForm.data.paid_amount}
                                    onChange={e => paymentForm.setData('paid_amount', e.target.value)}
                                    disabled={paymentForm.data.payment_status !== 'partial'}
                                    placeholder="Số tiền đã trả..."
                                    className="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-300 disabled:bg-slate-100 text-sm font-semibold"
                                />
                                <button disabled={paymentForm.processing} className="sm:col-span-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm">Lưu</button>
                            </div>
                            {paymentForm.errors.payment_status && <p className="text-xs text-red-600">{paymentForm.errors.payment_status}</p>}
                            {(paymentForm.errors as any).paid_amount && <p className="text-xs text-red-600">{(paymentForm.errors as any).paid_amount}</p>}
                            {order.payment_status === 'refund_pending' && <p className="text-xs text-amber-700">Đơn đã hủy và đang chờ nhân viên hoàn tiền thủ công.</p>}
                        </form>

                        {order.channel === 'website' && (
                            <form onSubmit={submitWebsiteStatus} className="bg-surface-container-lowest border border-surface-border rounded-2xl p-4 space-y-3">
                                <h3 className="font-bold text-slate-900 text-sm">Xử lý đơn website</h3>
                                <p className="text-xs text-secondary">
                                    Thanh toán: {order.payment_method === 'cod' ? 'COD' : 'Chuyển khoản'} · Trạng thái: {{ pending: 'Chưa thanh toán', partial: 'Thanh toán 1 phần (Đã đặt cọc)', paid: 'Hoàn thành thanh toán', refund_pending: 'Chờ hoàn tiền', partially_refunded: 'Đã hoàn một phần', refunded: 'Đã hoàn tiền' }[order.payment_status || 'pending']}
                                </p>
                                <div className="flex gap-2 items-center">
                                    <SelectInput
                                        value={statusForm.data.status}
                                        onChange={(val) => statusForm.setData('status', String(val))}
                                        options={[
                                            { value: 'pending', label: 'Chờ xác nhận' },
                                            { value: 'processing', label: 'Đang chuẩn bị' },
                                            { value: 'shipped', label: 'Đang giao' },
                                            { value: 'completed', label: 'Hoàn tất' },
                                            ...(['pending', 'processing'].includes(order.status) ? [{ value: 'cancelled', label: 'Hủy đơn' }] : []),
                                        ]}
                                        className="flex-1"
                                    />
                                    <button disabled={statusForm.processing} className="px-4 py-2 bg-blue-700 text-white rounded-xl text-sm font-semibold hover:bg-blue-800">Cập nhật</button>
                                </div>
                                {statusForm.errors.status && <p className="text-xs text-red-600">{statusForm.errors.status}</p>}
                            </form>
                        )}
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl overflow-hidden mb-6">
                        <div className="px-4 py-3 border-b border-surface-border bg-surface-container-low font-medium text-sm">Danh sách sản phẩm</div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-surface text-secondary text-xs">
                                    <tr>
                                        <th className="py-2.5 px-3 font-medium border-b border-surface-border">Linh kiện</th>
                                        <th className="py-2.5 px-3 font-medium border-b border-surface-border">ĐVT</th>
                                        <th className="py-2.5 px-3 font-medium border-b border-surface-border">SL</th>
                                        <th className="py-2.5 px-3 font-medium border-b border-surface-border">Đơn giá</th>
                                        <th className="py-2.5 px-3 font-medium border-b border-surface-border text-right">Thành tiền</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {order.order_details.map(detail => (
                                        <tr key={detail.id} className="border-b border-surface-border">
                                            <td className="py-2.5 px-3">
                                                <div className="font-medium text-on-surface">{detail.part?.name || detail.part_name || 'Thiết bị / Sản phẩm đã xóa'}</div>
                                                <div className="text-xs text-secondary">{detail.part?.sku || detail.sku || '-'}</div>
                                                {detail.serials?.map(serial => (
                                                    <div key={serial.serial_number} className="mt-1 flex flex-wrap items-center gap-2 text-xs text-secondary">
                                                        <span>
                                                            IMEI/Serial: <strong className="text-on-surface">{serial.serial_number}</strong>
                                                            {serial.pivot?.warranty_expires_at ? ` · Bảo hành đến ${dayjs(serial.pivot.warranty_expires_at).format('DD/MM/YYYY')}` : ''}
                                                        </span>
                                                        {order.status === 'completed' && (
                                                            <Link
                                                                href={route('tickets.create', {
                                                                    type: 'warranty',
                                                                    customer_id: order.customer_id,
                                                                    device_name: detail.part?.name || detail.part_name || '',
                                                                    device_serial: serial.serial_number,
                                                                })}
                                                                className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/20"
                                                            >
                                                                Tạo phiếu bảo hành
                                                            </Link>
                                                        )}
                                                    </div>
                                                ))}
                                                {(!detail.serials || detail.serials.length === 0) && order.status === 'completed' && (
                                                    <div className="mt-1">
                                                        <Link
                                                            href={route('tickets.create', {
                                                                type: 'warranty',
                                                                customer_id: order.customer_id,
                                                                device_name: detail.part?.name || detail.part_name || '',
                                                            })}
                                                            className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/20"
                                                        >
                                                            Tạo phiếu bảo hành
                                                        </Link>
                                                    </div>
                                                )}
                                                {warrantySerials
                                                    .filter(ws => !ws.part_id || Number(ws.part_id) === Number(detail.part_id || detail.part?.id))
                                                    .map(ws => (
                                                        <div key={ws.id} className="mt-1 inline-flex items-center gap-1.5 mr-2 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
                                                            <span>🛡 SN: <strong className="font-mono">{ws.serial_number}</strong></span>
                                                            {ws.warranty_expires_at && <span>· BH đến {dayjs(ws.warranty_expires_at).format('DD/MM/YYYY')}</span>}
                                                        </div>
                                                    ))}
                                                {order.channel === 'website' && order.status !== 'cancelled' && (
                                                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                                        <input
                                                            type="text"
                                                            value={serialInputs[detail.id] || ''}
                                                            onChange={e => setSerialInputs(prev => ({ ...prev, [detail.id]: e.target.value }))}
                                                            placeholder="Nhập Serial/IMEI kích hoạt BH..."
                                                            className="px-2.5 py-1 border border-slate-300 rounded-lg font-mono text-xs w-52 focus:border-blue-600 focus:ring-blue-600/20"
                                                        />
                                                        <button
                                                            type="button"
                                                            disabled={savingSerialId === detail.id}
                                                            onClick={() => {
                                                                const sn = (serialInputs[detail.id] || '').trim();
                                                                if (!sn) {
                                                                    toast.error('Vui lòng nhập số Serial / IMEI.');
                                                                    return;
                                                                }
                                                                setSavingDetailId(detail.id);
                                                                router.post(
                                                                    route('warranty-serials.store'),
                                                                    {
                                                                        serial_number: sn,
                                                                        order_code: order.order_code,
                                                                        part_id: detail.part_id || detail.part?.id || '',
                                                                        part_variant_id: detail.part_variant_id || '',
                                                                        device_name: detail.part?.name || detail.part_name || '',
                                                                        variant_name: detail.variant_name || '',
                                                                        warranty_months: Math.min(120, Math.max(1, Number(detail.warranty_months || detail.part?.warranty_months || 12))),
                                                                        entry_date: dayjs().format('YYYY-MM-DD'),
                                                                        redirect_back: true,
                                                                    },
                                                                    {
                                                                        preserveScroll: true,
                                                                        onSuccess: () => {
                                                                            toast.success('Đã đăng ký Serial bảo hành cho sản phẩm!');
                                                                            setSerialInputs(prev => ({ ...prev, [detail.id]: '' }));
                                                                            router.reload({ only: ['order', 'warrantySerials'] });
                                                                        },
                                                                        onError: (errs) => {
                                                                            const firstErr = Object.values(errs || {})[0];
                                                                            toast.error(typeof firstErr === 'string' ? firstErr : 'Không thể lưu Serial bảo hành.');
                                                                        },
                                                                        onFinish: () => setSavingDetailId(null),
                                                                    }
                                                                );
                                                            }}
                                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
                                                        >
                                                            {savingSerialId === detail.id ? 'Đang lưu...' : 'Lưu Serial BH'}
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 text-secondary">{detail.part?.unit?.name || '-'}</td>
                                            <td className="py-2.5 px-3 font-medium">{detail.quantity}</td>
                                            <td className="py-2.5 px-3">{formatCurrency(detail.unit_price)}</td>
                                            <td className="py-2.5 px-3 text-right font-medium text-primary">{formatCurrency(detail.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot className="bg-surface-container-low">
                                    <tr>
                                        <td colSpan={4} className="py-2.5 px-3 text-right font-medium text-on-surface">Tổng cộng:</td>
                                        <td className="py-2.5 px-3 text-right font-bold text-base text-primary">{formatCurrency(order.total_amount)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-1 flex flex-col gap-6">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <h3 className="font-medium mb-4 pb-2 border-b border-surface-border">Thông tin khách hàng</h3>
                        <div className="flex flex-col gap-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-secondary">Tên:</span>
                                <span className="font-medium text-on-surface">{order.customer.name}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-secondary">SĐT:</span>
                                <span>{order.customer.phone}</span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <h3 className="font-medium mb-4 pb-2 border-b border-surface-border">Thông tin chứng từ</h3>
                        <div className="flex flex-col gap-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-secondary">Trạng thái:</span>
                                <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${statusColor}`}>{statusText[order.status] || order.status}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-secondary">Ngày bán:</span>
                                <span>{dayjs(order.created_at).format('DD/MM/YYYY HH:mm')}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-secondary">Nhân viên:</span>
                                <span>{order.user?.name || (order.channel === 'website' ? 'Website' : '—')}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-secondary">Xuất từ kho:</span>
                                <span>{order.warehouse.name}</span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <h3 className="font-medium mb-4 pb-2 border-b border-surface-border">Giao hàng & Ghi chú</h3>
                        <div className="flex flex-col gap-3 text-sm">
                            <div className="flex flex-col gap-1">
                                <span className="text-secondary">Địa chỉ giao hàng:</span>
                                <span className="font-medium">{order.address || order.customer.address || '-'}</span>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-secondary">Ghi chú:</span>
                                <span>{order.notes || '-'}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <Modal show={isEditModalOpen} onClose={() => setIsEditModalOpen(false)}>
                <div className="p-6 bg-surface">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-lg font-medium text-on-surface">Sửa thông tin đơn hàng</h3>
                        <button onClick={() => setIsEditModalOpen(false)} className="text-secondary hover:text-on-surface">
                            <span className="material-symbols-outlined">close</span>
                        </button>
                    </div>

                    <form onSubmit={submitEdit}>
                        <div className="space-y-4">
                            <div>
                                <InputLabel value="Khách hàng *" />
                                <SelectInput
                                    value={data.customer_id}
                                    onChange={(val) => setData('customer_id', Number(val))}
                                    options={customers.map(c => ({ value: c.id, label: `${c.name} - ${c.phone}` }))}
                                    className="w-full mt-1"
                                />
                                <InputError message={errors.customer_id} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel value="Địa chỉ giao hàng (Tùy chọn)" />
                                <VietnamAddressSelect
                                    value={data.address}
                                    onChange={(addr) => setData('address', addr)}
                                    className="w-full mt-1"
                                    placeholder="Để trống nếu dùng địa chỉ mặc định của khách hàng"
                                />
                                <InputError message={errors.address} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel value="Ghi chú" />
                                <textarea
                                    value={data.note}
                                    onChange={e => setData('note', e.target.value)}
                                    className="w-full mt-1 border-surface-border rounded-md shadow-sm focus:border-primary focus:ring-primary bg-surface text-on-surface p-3"
                                    rows={3}
                                />
                                <InputError message={errors.note} className="mt-2" />
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-3">
                            <button type="button" onClick={() => setIsEditModalOpen(false)} className="px-4 py-2 border border-surface-border text-secondary rounded hover:bg-surface-variant">
                                Hủy
                            </button>
                            <button type="submit" disabled={processing} className="px-4 py-2 bg-primary text-white rounded hover:opacity-90 disabled:opacity-50">
                                Lưu Thay Đổi
                            </button>
                        </div>
                    </form>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}
