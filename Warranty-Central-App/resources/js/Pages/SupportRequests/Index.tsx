import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import SelectInput from '@/Components/SelectInput';

interface SupportRequestRow {
    id: number;
    request_code: string;
    customer_id: number | null;
    customer_name: string;
    customer_phone: string;
    customer_email: string | null;
    category: string;
    subject: string | null;
    order_code: string | null;
    device_name: string | null;
    device_serial: string | null;
    service_mode: string | null;
    onsite_address: string | null;
    description: string;
    status: string;
    assigned_to: number | null;
    staff_reply: string | null;
    internal_note: string | null;
    converted_ticket_id: number | null;
    converted_ticket?: { id: number; ticket_code: string; status: string } | null;
    assignee?: { id: number; name: string } | null;
    created_at: string;
}

interface Props {
    supportRequests: {
        data: SupportRequestRow[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
    categories: Record<string, string>;
    statuses: Record<string, string>;
    staffUsers: { id: number; name: string; role: string }[];
    filters: { search: string; category: string; status: string };
}

const STATUS_BADGES: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    in_progress: 'bg-blue-100 text-blue-800',
    resolved: 'bg-emerald-100 text-emerald-800',
    closed: 'bg-slate-200 text-slate-700',
    cancelled: 'bg-rose-100 text-rose-700',
};

export default function Index({ supportRequests, categories, statuses, staffUsers, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [categoryFilter, setCategoryFilter] = useState(filters.category || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [activeRow, setActiveRow] = useState<SupportRequestRow | null>(null);
    const [editStatus, setEditStatus] = useState('in_progress');
    const [editAssignee, setEditAssignee] = useState<string>('');
    const [editReply, setEditReply] = useState('');
    const [editNote, setEditNote] = useState('');
    const [saving, setSaving] = useState(false);

    const applyFilter = (nextSearch = search, nextCat = categoryFilter, nextStatus = statusFilter) => {
        router.get(
            route('support-requests.index'),
            { search: nextSearch, category: nextCat, status: nextStatus },
            { preserveState: true, replace: true }
        );
    };

    const openModal = (row: SupportRequestRow) => {
        setActiveRow(row);
        setEditStatus(row.status);
        setEditAssignee(row.assigned_to ? String(row.assigned_to) : '');
        setEditReply(row.staff_reply || '');
        setEditNote(row.internal_note || '');
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeRow) return;
        setSaving(true);
        router.patch(
            route('support-requests.update', activeRow.id),
            {
                status: editStatus,
                assigned_to: editAssignee || null,
                staff_reply: editReply,
                internal_note: editNote,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Đã cập nhật ${activeRow.request_code}!`);
                    setActiveRow(null);
                },
                onError: (errs) => {
                    const first = Object.values(errs || {})[0];
                    toast.error(typeof first === 'string' ? first : 'Không thể cập nhật yêu cầu.');
                },
                onFinish: () => setSaving(false),
            }
        );
    };

    const buildConvertUrl = (row: SupportRequestRow) => {
        const isOnsite = row.service_mode === 'onsite';
        return route('tickets.create', {
            support_request_id: row.id,
            customer_id: row.customer_id || '',
            device_name: row.device_name || '',
            device_serial: row.device_serial || '',
            onsite_address: row.onsite_address || '',
            issue_description: row.description || '',
            type: isOnsite ? 'repair_onsite' : 'repair',
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Yêu cầu hỗ trợ khách hàng" />

            <div className="max-w-[1600px] mx-auto pb-16 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Yêu cầu hỗ trợ từ Khách hàng</h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Tiếp nhận và giải đáp các yêu cầu từ Website (đơn hàng, tra cứu bảo hành, hướng dẫn sử dụng...). Trường hợp cần sửa chữa/bảo hành kỹ thuật, chuyển sang tạo Phiếu bảo hành thủ công.
                        </p>
                    </div>
                </div>

                {/* Bộ lọc */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && applyFilter()}
                        placeholder="Tìm mã SUP-, tên khách, SĐT, mã đơn, thiết bị..."
                        className="flex-1 min-w-[240px] px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
                    />
                    <div className="w-56">
                        <SelectInput
                            value={categoryFilter}
                            onChange={(val) => {
                                const next = String(val);
                                setCategoryFilter(next);
                                applyFilter(search, next, statusFilter);
                            }}
                            options={[
                                { value: '', label: 'Tất cả phân loại' },
                                ...Object.entries(categories).map(([k, v]) => ({ value: k, label: v })),
                            ]}
                        />
                    </div>
                    <div className="w-44">
                        <SelectInput
                            value={statusFilter}
                            onChange={(val) => {
                                const next = String(val);
                                setStatusFilter(next);
                                applyFilter(search, categoryFilter, next);
                            }}
                            options={[
                                { value: '', label: 'Tất cả trạng thái' },
                                ...Object.entries(statuses).map(([k, v]) => ({ value: k, label: v })),
                            ]}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => applyFilter()}
                        className="px-4 py-2 rounded-xl bg-brand-navy text-white text-sm font-semibold hover:bg-brand-blue transition-colors"
                    >
                        Tìm kiếm
                    </button>
                </div>

                {/* Bảng danh sách */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                                <tr>
                                    <th className="py-3.5 px-4">Mã / Ngày gửi</th>
                                    <th className="py-3.5 px-4">Khách hàng</th>
                                    <th className="py-3.5 px-4">Phân loại &amp; Nội dung</th>
                                    <th className="py-3.5 px-4">Trạng thái</th>
                                    <th className="py-3.5 px-4">Phiếu kỹ thuật</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {supportRequests.data.map((row) => (
                                    <tr key={row.id} className="hover:bg-slate-50/70">
                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            <div className="font-mono font-bold text-brand-blue">{row.request_code}</div>
                                            <div className="text-xs text-slate-500 mt-0.5">
                                                {new Date(row.created_at).toLocaleString('vi-VN')}
                                            </div>
                                        </td>
                                        <td className="py-3.5 px-4 align-top">
                                            <div className="font-semibold text-slate-900">{row.customer_name}</div>
                                            <div className="text-xs text-slate-600">{row.customer_phone}</div>
                                            {row.customer_email && <div className="text-xs text-slate-400">{row.customer_email}</div>}
                                        </td>
                                        <td className="py-3.5 px-4 align-top max-w-md">
                                            <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 mb-1">
                                                {categories[row.category] || row.category}
                                            </span>
                                            {row.order_code && (
                                                <span className="ml-1.5 text-xs font-mono text-blue-700">Đơn: {row.order_code}</span>
                                            )}
                                            <div className="font-semibold text-slate-900 text-xs">{row.subject || row.device_name || '—'}</div>
                                            <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{row.description}</p>
                                            {row.staff_reply && (
                                                <div className="mt-1.5 text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg line-clamp-2">
                                                    Phản hồi: {row.staff_reply}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full ${STATUS_BADGES[row.status] || 'bg-slate-100 text-slate-700'}`}>
                                                {statuses[row.status] || row.status}
                                            </span>
                                            {row.assignee && (
                                                <div className="text-[11px] text-slate-500 mt-1">NV: {row.assignee.name}</div>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                                            {row.converted_ticket ? (
                                                <Link
                                                    href={route('tickets.show', row.converted_ticket.id)}
                                                    className="inline-flex items-center gap-1 text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100"
                                                >
                                                    {row.converted_ticket.ticket_code}
                                                </Link>
                                            ) : (
                                                <Link
                                                    href={buildConvertUrl(row)}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-100"
                                                >
                                                    + Tạo phiếu BH/SC
                                                </Link>
                                            )}
                                        </td>
                                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => openModal(row)}
                                                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-700"
                                            >
                                                Xử lý / Trả lời
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {supportRequests.data.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-400">
                                            Chưa có yêu cầu hỗ trợ nào phù hợp.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {supportRequests.links?.length > 3 && (
                        <div className="p-4 border-t border-slate-100 flex flex-wrap gap-1 justify-end">
                            {supportRequests.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveScroll
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                                        link.active
                                            ? 'bg-brand-blue text-white'
                                            : link.url
                                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                            : 'text-slate-400 pointer-events-none'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal xử lý & phản hồi */}
            {activeRow && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                            <div>
                                <div className="font-mono font-bold text-brand-blue text-sm">{activeRow.request_code}</div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    {categories[activeRow.category] || activeRow.category} — {activeRow.customer_name} ({activeRow.customer_phone})
                                </h2>
                            </div>
                            <button type="button" onClick={() => setActiveRow(null)} className="text-slate-400 hover:text-slate-700">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
                            {activeRow.order_code && <div><b>Mã đơn:</b> {activeRow.order_code}</div>}
                            {activeRow.device_name && <div><b>Thiết bị:</b> {activeRow.device_name} {activeRow.device_serial ? `(${activeRow.device_serial})` : ''}</div>}
                            {activeRow.onsite_address && <div><b>Địa chỉ:</b> {activeRow.onsite_address}</div>}
                            <div><b>Nội dung khách gửi:</b> {activeRow.description}</div>
                        </div>

                        <form onSubmit={handleSave} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Trạng thái xử lý</label>
                                    <SelectInput
                                        value={editStatus}
                                        onChange={(val) => setEditStatus(String(val))}
                                        options={Object.entries(statuses).map(([k, v]) => ({ value: k, label: v }))}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Nhân viên phụ trách</label>
                                    <SelectInput
                                        value={editAssignee}
                                        onChange={(val) => setEditAssignee(String(val))}
                                        options={[
                                            { value: '', label: 'Tự gán tôi' },
                                            ...staffUsers.map((u) => ({ value: String(u.id), label: u.name })),
                                        ]}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">
                                    Phản hồi cho khách hàng (hiển thị trên Website)
                                </label>
                                <textarea
                                    rows={4}
                                    value={editReply}
                                    onChange={(e) => setEditReply(e.target.value)}
                                    placeholder="Nhập câu trả lời, hướng dẫn hoặc kết quả kiểm tra bảo hành gửi khách..."
                                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Ghi chú nội bộ (chỉ nhân viên xem)</label>
                                <textarea
                                    rows={2}
                                    value={editNote}
                                    onChange={(e) => setEditNote(e.target.value)}
                                    placeholder="Ghi chú nội bộ..."
                                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
                                />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                                {!activeRow.converted_ticket ? (
                                    <Link
                                        href={buildConvertUrl(activeRow)}
                                        className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-100"
                                    >
                                        + Chuyển sang tạo Phiếu Sửa chữa / Bảo hành
                                    </Link>
                                ) : (
                                    <Link
                                        href={route('tickets.show', activeRow.converted_ticket.id)}
                                        className="text-xs font-bold text-emerald-700 hover:underline"
                                    >
                                        Đã tạo phiếu: {activeRow.converted_ticket.ticket_code} →
                                    </Link>
                                )}

                                <div className="flex gap-2">
                                    <button type="button" onClick={() => setActiveRow(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-600">
                                        Đóng
                                    </button>
                                    <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-brand-blue text-white text-sm font-bold hover:opacity-90 disabled:opacity-50">
                                        {saving ? 'Đang lưu...' : 'Lưu phản hồi'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
