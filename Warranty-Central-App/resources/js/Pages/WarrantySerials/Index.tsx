import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import axios from 'axios';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import TextInput from '@/Components/TextInput';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import DatePickerInput from '@/Components/DatePickerInput';
import { formatCurrency } from '@/utils/format';

interface Props {
    warrantySerials: {
        data: any[];
        links: any[];
        total: number;
    };
    recentOrders: {
        id: number;
        order_code: string;
        channel?: string;
        customer?: { id: number; name: string; phone: string } | null;
    }[];
    filters: {
        search: string;
        status: string;
    };
}

const WARRANTY_PRESETS = [
    { months: 1, label: '1 tháng' },
    { months: 3, label: '3 tháng' },
    { months: 6, label: '6 tháng' },
    { months: 12, label: '12T (1 năm)' },
    { months: 24, label: '24T (2 năm)' },
    { months: 36, label: '36T (3 năm)' },
    { months: 60, label: '60T (5 năm)' },
    { months: 120, label: '120T (10 năm)' },
];

export default function Index({ warrantySerials, recentOrders = [], filters }: Props) {
    const page = usePage<any>();
    const isAdmin = page.props.auth?.user?.role === 'admin';

    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [lookupLoading, setLookupLoading] = useState(false);
    const [orderInfo, setOrderInfo] = useState<any>(null);
    const [rowSerials, setRowSerials] = useState<Record<number, string>>({});
    const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
    const [savingRowId, setSavingRowId] = useState<number | null>(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        serial_number: '',
        order_code: '',
        part_id: '' as string | number,
        part_variant_id: '' as string | number,
        device_name: '',
        variant_name: '',
        warranty_months: 12,
        entry_date: dayjs().format('YYYY-MM-DD'),
        notes: '',
    });

    const handleLookupOrder = async (codeOverride?: string) => {
        const code = (codeOverride ?? data.order_code).trim();
        if (!code) {
            toast.error('Vui lòng nhập mã đơn hàng để tra cứu.');
            return;
        }
        setLookupLoading(true);
        try {
            const res = await axios.get(route('warranty-serials.lookup-order'), {
                params: { order_code: code },
            });
            if (!res.data?.found) {
                setOrderInfo(null);
                toast.error(res.data?.message || 'Không tìm thấy đơn hàng.');
                return;
            }
            setOrderInfo(res.data);
            const firstItem = res.data.items?.[0];
            if (firstItem) {
                setData((prev) => ({
                    ...prev,
                    order_code: res.data.order.order_code,
                    part_id: firstItem.part_id || '',
                    part_variant_id: firstItem.part_variant_id || '',
                    device_name: firstItem.part_name || '',
                    variant_name: firstItem.variant_name || '',
                    warranty_months: Math.min(120, Math.max(1, Number(firstItem.warranty_months || 12))),
                }));
            }
            toast.success('Đã tải thông tin đơn hàng & khách hàng.');
        } catch {
            setOrderInfo(null);
            toast.error('Không tìm thấy mã đơn hàng hoặc lỗi kết nối.');
        } finally {
            setLookupLoading(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.serial_number.trim()) {
            toast.error('Vui lòng nhập số Serial / IMEI.');
            return;
        }
        if (!data.order_code.trim()) {
            toast.error('Vui lòng nhập mã đơn hàng.');
            return;
        }
        post(route('warranty-serials.store'), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Đã xác nhận xuất kho & lưu Serial bảo hành!');
                reset('serial_number', 'notes');
                if (data.order_code) {
                    handleLookupOrder(data.order_code);
                }
            },
            onError: (errs) => {
                const firstErr = Object.values(errs || {})[0];
                toast.error(typeof firstErr === 'string' ? firstErr : 'Không thể lưu Serial bảo hành.');
            },
        });
    };

    const applyFilter = (nextSearch?: string, nextStatus?: string) => {
        router.get(
            route('warranty-serials.index'),
            {
                search: nextSearch ?? search,
                status: nextStatus ?? statusFilter,
            },
            { preserveState: true, replace: true }
        );
    };

    const previewExpiresAt = data.entry_date
        ? dayjs(data.entry_date).add(Number(data.warranty_months || 1), 'month').format('DD/MM/YYYY')
        : '—';

    return (
        <AuthenticatedLayout>
            <Head title="Quản lý Serial Bảo hành" />

            <div className="max-w-[1440px] mx-auto pb-16 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Quản lý Serial Bảo hành Thiết bị</h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Ghi nhận Serial/IMEI theo mã đơn hàng khi xuất kho, liên kết trực tiếp khách hàng và kích hoạt thời hạn bảo hành (1 tháng – 10 năm).
                        </p>
                    </div>
                </div>

                {/* Form Xuất kho & Kích hoạt Serial Bảo hành */}
                <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
                    <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-brand-blue flex items-center justify-center">
                            <span className="material-symbols-outlined">qr_code_scanner</span>
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900 text-lg">Xuất kho & Lưu Serial Bảo hành</h2>
                            <p className="text-xs text-slate-500">Bước 1: Chọn hoặc tra cứu Mã đơn hàng → Bước 2: Nhập Serial cho từng sản phẩm trong đơn để kích hoạt bảo hành.</p>
                        </div>
                    </div>

                    {/* Bước 1: Mã đơn hàng & Ngày nhập/xuất kho */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                        <div className="md:col-span-8">
                            <InputLabel className="text-xs font-bold uppercase text-slate-700 mb-1.5">
                                1. Mã đơn hàng <span className="text-red-500">*</span>
                            </InputLabel>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    list="recent-orders-list"
                                    required
                                    value={data.order_code}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setData('order_code', val);
                                        setOrderInfo(null);
                                        if (recentOrders.some((o) => o.order_code === val.trim())) {
                                            handleLookupOrder(val.trim());
                                        }
                                    }}
                                    placeholder="Chọn hoặc nhập mã đơn (VD: WEB-... hoặc RET-...)"
                                    className="flex-1 px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:border-brand-blue focus:ring-brand-blue/20"
                                />
                                <datalist id="recent-orders-list">
                                    {recentOrders.map((o) => (
                                        <option key={o.id} value={o.order_code}>
                                            {o.order_code} {o.customer ? `- ${o.customer.name} (${o.customer.phone})` : ''}
                                        </option>
                                    ))}
                                </datalist>
                                <button
                                    type="button"
                                    onClick={() => handleLookupOrder()}
                                    disabled={lookupLoading}
                                    className="px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-bold hover:bg-brand-blue transition-colors whitespace-nowrap disabled:opacity-50"
                                >
                                    {lookupLoading ? 'Đang tra...' : 'Tra cứu đơn'}
                                </button>
                            </div>
                            <InputError message={errors.order_code} className="mt-1" />
                        </div>

                        <div className="md:col-span-4">
                            <InputLabel className="text-xs font-bold uppercase text-slate-700 mb-1.5">
                                Ngày nhập / xuất kho <span className="text-red-500">*</span>
                            </InputLabel>
                            <DatePickerInput
                                value={data.entry_date}
                                onChange={(val) => setData('entry_date', val)}
                            />
                            <InputError message={errors.entry_date} className="mt-1" />
                        </div>
                    </div>

                    {/* Bước 2 (Khi đã tra cứu ra đơn hàng): Bố cục 2 cột Thông tin đơn/Khách (trái) + Danh sách sản phẩm nhập Serial (phải) */}
                    {orderInfo?.found && (
                        <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                            {/* Cột trái: Thông tin đơn & Khách hàng + Ghi chú */}
                            <div className="lg:col-span-5 space-y-4">
                                <div className="p-3.5 rounded-xl bg-white border border-emerald-200/80 space-y-3 text-sm">
                                    <div>
                                        <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">Thông tin đơn hàng</div>
                                        <div className="font-bold text-slate-900 mt-0.5 text-base">{orderInfo.order.order_code}</div>
                                        <div className="text-xs text-slate-600 mt-0.5">
                                            Kênh: <span className="uppercase font-semibold">{orderInfo.order.channel || 'pos'}</span> · Tổng: <span className="font-semibold text-slate-900">{formatCurrency(orderInfo.order.total_amount)}</span>
                                        </div>
                                        <div className="text-xs text-slate-500">Ngày tạo: {orderInfo.order.created_at}</div>
                                    </div>
                                    <div className="border-t border-emerald-100 pt-2.5">
                                        <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">Khách hàng</div>
                                        <div className="font-bold text-slate-900 mt-0.5">
                                            {orderInfo.customer?.customer_code && (
                                                <span className="font-mono text-xs bg-emerald-50 border border-emerald-300 px-1.5 py-0.5 rounded mr-1.5">
                                                    {orderInfo.customer.customer_code}
                                                </span>
                                            )}
                                            {orderInfo.customer?.name || 'Khách lẻ'}
                                        </div>
                                        <div className="text-xs text-slate-700 mt-0.5">SĐT: {orderInfo.customer?.phone || '—'}</div>
                                        <div className="text-xs text-slate-500">{orderInfo.customer?.address || '—'}</div>
                                    </div>
                                </div>

                                <div>
                                    <InputLabel className="text-xs font-bold uppercase text-emerald-900 mb-1.5">
                                        Ghi chú xuất kho (áp dụng khi lưu)
                                    </InputLabel>
                                    <TextInput
                                        type="text"
                                        value={data.notes}
                                        onChange={(e) => setData('notes', e.target.value)}
                                        placeholder="Ghi chú thêm (tùy chọn)..."
                                        className="w-full px-3.5 py-2 border border-emerald-200 bg-white rounded-xl text-sm"
                                    />
                                </div>
                            </div>

                            {/* Cột phải: Danh sách sản phẩm trong đơn để nhập Serial trực tiếp */}
                            <div className="lg:col-span-7 space-y-2.5">
                                <div className="text-xs font-bold uppercase tracking-wide text-emerald-900">
                                    2. Danh sách sản phẩm trong đơn — Nhập Serial trực tiếp
                                </div>
                                {orderInfo.items?.length > 0 ? (
                                    <div className="space-y-2.5">
                                        {orderInfo.items.map((item: any) => {
                                            const active = String(data.part_id) === String(item.part_id) && String(data.part_variant_id) === String(item.part_variant_id || '');
                                            const doneAll = (item.registered_count || 0) >= (item.quantity || 1);
                                            const rowSerial = rowSerials[item.order_detail_id] || '';
                                            return (
                                                <div
                                                    key={item.order_detail_id}
                                                    className={`p-3.5 rounded-xl border transition-colors bg-white ${
                                                        active ? 'border-emerald-600 ring-1 ring-emerald-500/30' : 'border-emerald-200'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setData((prev) => ({
                                                                    ...prev,
                                                                    part_id: item.part_id || '',
                                                                    part_variant_id: item.part_variant_id || '',
                                                                    device_name: item.part_name || '',
                                                                    variant_name: item.variant_name || '',
                                                                    warranty_months: Math.min(120, Math.max(1, Number(item.warranty_months || 12))),
                                                                }));
                                                            }}
                                                            className="text-left flex-1"
                                                        >
                                                            <div className="text-sm font-bold text-slate-900">
                                                                {item.part_name} {item.variant_name ? `(${item.variant_name})` : ''}
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs">
                                                                <span className={`px-2 py-0.5 rounded-full font-semibold ${doneAll ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                                                    Đã nhập: {item.registered_count || 0}/{item.quantity}
                                                                </span>
                                                                <span className="text-slate-500 font-mono">SKU: {item.sku || '—'}</span>
                                                                <span className="text-slate-500">· Bảo hành: <b>{item.warranty_months || 12} tháng</b></span>
                                                            </div>
                                                        </button>
                                                    </div>
                                                    {!doneAll && (
                                                        <div className="mt-3 space-y-1.5">
                                                            <div className="flex gap-2">
                                                                <input
                                                                    type="text"
                                                                    value={rowSerial}
                                                                    onChange={(e) => {
                                                                        setRowSerials((prev) => ({ ...prev, [item.order_detail_id]: e.target.value }));
                                                                        if (rowErrors[item.order_detail_id]) {
                                                                            setRowErrors((prev) => ({ ...prev, [item.order_detail_id]: '' }));
                                                                        }
                                                                    }}
                                                                    placeholder="Quét hoặc nhập Serial / IMEI cho sản phẩm này..."
                                                                    className={`flex-1 px-3 py-2 border rounded-xl font-mono text-sm focus:ring-emerald-500/20 ${
                                                                        rowErrors[item.order_detail_id]
                                                                            ? 'border-red-400 focus:border-red-500 bg-red-50/40'
                                                                            : 'border-slate-300 focus:border-emerald-600'
                                                                    }`}
                                                                />
                                                                <button
                                                                    type="button"
                                                                    disabled={savingRowId === item.order_detail_id}
                                                                    onClick={() => {
                                                                        if (!rowSerial.trim()) {
                                                                            const msg = 'Vui lòng nhập Serial / IMEI.';
                                                                            setRowErrors((prev) => ({ ...prev, [item.order_detail_id]: msg }));
                                                                            toast.error(msg);
                                                                            return;
                                                                        }
                                                                        setRowErrors((prev) => ({ ...prev, [item.order_detail_id]: '' }));
                                                                        setSavingRowId(item.order_detail_id);
                                                                        router.post(
                                                                            route('warranty-serials.store'),
                                                                            {
                                                                                serial_number: rowSerial.trim(),
                                                                                order_code: orderInfo.order.order_code,
                                                                                part_id: item.part_id || '',
                                                                                part_variant_id: item.part_variant_id || '',
                                                                                device_name: item.part_name || '',
                                                                                variant_name: item.variant_name || '',
                                                                                warranty_months: Math.min(120, Math.max(1, Number(item.warranty_months || data.warranty_months || 12))),
                                                                                entry_date: data.entry_date,
                                                                                notes: data.notes,
                                                                            },
                                                                            {
                                                                                preserveScroll: true,
                                                                                onSuccess: () => {
                                                                                    toast.success(`Đã lưu Serial cho ${item.part_name}!`);
                                                                                    setRowSerials((prev) => ({ ...prev, [item.order_detail_id]: '' }));
                                                                                    setRowErrors((prev) => ({ ...prev, [item.order_detail_id]: '' }));
                                                                                    handleLookupOrder(orderInfo.order.order_code);
                                                                                },
                                                                                onError: (errs) => {
                                                                                    const firstErr = Object.values(errs || {})[0];
                                                                                    const msg = typeof firstErr === 'string' ? firstErr : 'Serial/IMEI không hợp lệ hoặc đã tồn tại.';
                                                                                    setRowErrors((prev) => ({ ...prev, [item.order_detail_id]: msg }));
                                                                                    toast.error(msg);
                                                                                },
                                                                                onFinish: () => setSavingRowId(null),
                                                                            }
                                                                        );
                                                                    }}
                                                                    className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 whitespace-nowrap disabled:opacity-50"
                                                                >
                                                                    {savingRowId === item.order_detail_id ? 'Đang lưu...' : 'Lưu Serial'}
                                                                </button>
                                                            </div>
                                                            {rowErrors[item.order_detail_id] && (
                                                                <p className="text-xs font-medium text-red-600">{rowErrors[item.order_detail_id]}</p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <span className="text-xs text-slate-500">Không có dòng sản phẩm chi tiết</span>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Form nhập thủ công chỉ hiển thị khi chưa tra cứu đơn (hoặc đơn không có chi tiết sản phẩm) */}
                    {(!orderInfo?.found || !orderInfo?.items?.length) && (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                <div>
                                    <InputLabel className="text-xs font-bold uppercase text-slate-700 mb-1.5">
                                        Số Serial / IMEI <span className="text-red-500">*</span>
                                    </InputLabel>
                                    <TextInput
                                        type="text"
                                        required
                                        value={data.serial_number}
                                        onChange={(e) => setData('serial_number', e.target.value)}
                                        placeholder="Quét hoặc nhập Serial / IMEI..."
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-mono text-sm"
                                    />
                                    <InputError message={errors.serial_number} className="mt-1" />
                                </div>

                                <div>
                                    <InputLabel className="text-xs font-bold uppercase text-slate-700 mb-1.5">
                                        Tên thiết bị
                                    </InputLabel>
                                    <TextInput
                                        type="text"
                                        value={data.device_name}
                                        onChange={(e) => setData('device_name', e.target.value)}
                                        placeholder="Tự động điền từ đơn hàng (hoặc nhập thủ công)..."
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                                    />
                                </div>

                                <div>
                                    <InputLabel className="text-xs font-bold uppercase text-slate-700 mb-1.5">
                                        Ghi chú xuất kho
                                    </InputLabel>
                                    <TextInput
                                        type="text"
                                        value={data.notes}
                                        onChange={(e) => setData('notes', e.target.value)}
                                        placeholder="Ghi chú thêm (tùy chọn)..."
                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm"
                                    />
                                </div>
                            </div>

                            {/* Thời gian bảo hành (1 tháng - 10 năm) */}
                            <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
                                <InputLabel className="text-xs font-bold uppercase text-slate-700">
                                    Thời gian bảo hành (1 tháng – 10 năm / 120 tháng) <span className="text-red-500">*</span>
                                </InputLabel>
                                <div className="flex flex-wrap gap-2">
                                    {WARRANTY_PRESETS.map((p) => (
                                        <button
                                            key={p.months}
                                            type="button"
                                            onClick={() => setData('warranty_months', p.months)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                                Number(data.warranty_months) === p.months
                                                    ? 'bg-brand-blue text-white border-brand-blue'
                                                    : 'bg-white text-slate-700 border-slate-200 hover:border-brand-blue'
                                            }`}
                                        >
                                            {p.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <input
                                        type="number"
                                        min={1}
                                        max={120}
                                        required
                                        value={data.warranty_months}
                                        onChange={(e) => setData('warranty_months', Math.min(120, Math.max(1, parseInt(e.target.value || '1', 10))))}
                                        className="w-28 px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold text-center bg-white"
                                    />
                                    <span className="text-sm text-slate-600">
                                        tháng · Hết hạn dự kiến: <strong className="text-emerald-700">{previewExpiresAt}</strong>
                                    </span>
                                </div>
                                <InputError message={errors.warranty_months} className="mt-1" />
                            </div>

                            <div className="flex justify-end pt-2 border-t border-slate-100">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm flex items-center gap-2 disabled:opacity-50"
                                >
                                    <span className="material-symbols-outlined text-[18px]">check_circle</span>
                                    {processing ? 'Đang lưu...' : 'Xác nhận xuất kho & Lưu Serial bảo hành'}
                                </button>
                            </div>
                        </>
                    )}
                </form>

                {/* Danh sách Serial bảo hành */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
                        <h2 className="font-bold text-slate-900">
                            Danh sách Serial Bảo hành ({warrantySerials.total})
                        </h2>
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilter()}
                                placeholder="Tìm Serial, Mã đơn, Mã KH, Tên/SĐT..."
                                className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm w-64 bg-white"
                            />
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    applyFilter(search, e.target.value);
                                }}
                                className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                            >
                                <option value="">Tất cả trạng thái</option>
                                <option value="active">Còn bảo hành</option>
                                <option value="expired">Hết hạn bảo hành</option>
                            </select>
                            <button
                                type="button"
                                onClick={() => applyFilter()}
                                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                            >
                                Tìm
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                                <tr>
                                    <th className="px-4 py-3 text-left">Serial / IMEI</th>
                                    <th className="px-4 py-3 text-left">Mã đơn hàng</th>
                                    <th className="px-4 py-3 text-left">Mã KH & Khách hàng</th>
                                    <th className="px-4 py-3 text-left">Thiết bị</th>
                                    <th className="px-4 py-3 text-center">Thời gian BH</th>
                                    <th className="px-4 py-3 text-center">Ngày nhập</th>
                                    <th className="px-4 py-3 text-center">Hạn bảo hành</th>
                                    <th className="px-4 py-3 text-center">Trạng thái</th>
                                    <th className="px-4 py-3 text-left">NV xác nhận</th>
                                    {isAdmin && <th className="px-4 py-3 text-right">Thao tác</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {warrantySerials.data.map((row) => {
                                    const isActive = row.status === 'active' && row.warranty_expires_at && dayjs(row.warranty_expires_at).isAfter(dayjs());
                                    return (
                                        <tr key={row.id} className="hover:bg-slate-50/70">
                                            <td className="px-4 py-3 font-mono font-bold text-brand-blue">{row.serial_number}</td>
                                            <td className="px-4 py-3">
                                                {row.order_id ? (
                                                    <Link href={route('retail.show', row.order_id)} className="font-semibold text-slate-900 hover:text-brand-blue hover:underline">
                                                        {row.order_code}
                                                    </Link>
                                                ) : (
                                                    row.order_code
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5">
                                                    {row.customer_code && (
                                                        <span className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded font-semibold">
                                                            {row.customer_code}
                                                        </span>
                                                    )}
                                                    {row.customer_id ? (
                                                        <Link href={route('customers.show', row.customer_id)} className="font-semibold text-slate-900 hover:underline">
                                                            {row.customer_name || row.customer?.name}
                                                        </Link>
                                                    ) : (
                                                        <span>{row.customer_name || '—'}</span>
                                                    )}
                                                </div>
                                                <div className="text-xs text-slate-500">{row.customer_phone || row.customer?.phone || ''}</div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-800">
                                                <div>{row.device_name || row.part?.name || '—'}</div>
                                                {row.variant_name && (
                                                    <div className="text-xs text-slate-500">Biến thể: {row.variant_name}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center font-semibold">{row.warranty_months} tháng</td>
                                            <td className="px-4 py-3 text-center text-slate-600">{row.entry_date ? dayjs(row.entry_date).format('DD/MM/YYYY') : '—'}</td>
                                            <td className="px-4 py-3 text-center font-semibold">
                                                {row.warranty_expires_at ? dayjs(row.warranty_expires_at).format('DD/MM/YYYY') : '—'}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                                    isActive
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                                }`}>
                                                    {isActive ? 'Còn bảo hành' : 'Hết hạn'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600">{row.creator?.name || '—'}</td>
                                            {isAdmin && (
                                                <td className="px-4 py-3 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (confirm(`Xóa Serial bảo hành ${row.serial_number}?`)) {
                                                                router.delete(route('warranty-serials.destroy', row.id), { preserveScroll: true });
                                                            }
                                                        }}
                                                        className="text-rose-600 hover:text-rose-800 text-xs font-semibold"
                                                    >
                                                        Xóa
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                                {warrantySerials.data.length === 0 && (
                                    <tr>
                                        <td colSpan={isAdmin ? 10 : 9} className="px-5 py-10 text-center text-slate-400">
                                            Chưa có bản ghi Serial bảo hành nào.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {warrantySerials.links && warrantySerials.links.length > 3 && (
                        <div className="px-5 py-3 border-t border-slate-100 flex flex-wrap gap-1 justify-end">
                            {warrantySerials.links.map((link, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    disabled={!link.url}
                                    onClick={() => link.url && router.visit(link.url, { preserveState: true })}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                                        link.active
                                            ? 'bg-brand-navy text-white border-brand-navy'
                                            : 'bg-white text-slate-700 border-slate-200 disabled:opacity-40'
                                    }`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
