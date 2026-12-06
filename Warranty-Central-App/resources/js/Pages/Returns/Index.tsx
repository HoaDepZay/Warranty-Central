import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';

interface Props { returns: { data: any[]; links: any[] }; filters: { status?: string } }

const RETURN_STATUS_LABELS: Record<string, string> = {
    requested: 'Chờ duyệt',
    approved: 'Đã duyệt',
    rejected: 'Từ chối',
    received: 'Đã nhận hàng',
    refunded: 'Đã hoàn tiền',
    cancelled: 'Đã hủy',
};

export default function ReturnsIndex({ returns, filters }: Props) {
    return <AuthenticatedLayout>
        <Head title="Yêu cầu trả hàng" />
        <div className="max-w-6xl mx-auto space-y-5">
            <div className="flex items-center justify-between"><div><h1 className="text-2xl font-semibold">Yêu cầu trả hàng</h1><p className="text-secondary mt-1">Duyệt yêu cầu, kiểm tra hàng nhận lại và ghi nhận hoàn tiền thủ công.</p></div><Link href={route('retail.index')} className="text-primary">Đơn hàng bán lẻ</Link></div>
            <form method="get" className="flex gap-3"><select name="status" defaultValue={filters.status ?? ''} className="rounded border-slate-300 bg-white pr-8"><option value="">Tất cả trạng thái</option>{Object.entries(RETURN_STATUS_LABELS).map(([val, label]) => <option key={val} value={val}>{label}</option>)}</select><button className="px-4 py-2 rounded bg-slate-800 text-white">Lọc</button></form>
            <div className="bg-white border rounded-xl overflow-hidden"><table className="w-full text-left"><thead className="bg-slate-50"><tr><th className="p-3">Mã yêu cầu</th><th className="p-3">Đơn hàng</th><th className="p-3">Khách hàng</th><th className="p-3">Ngày gửi</th><th className="p-3">Trạng thái</th><th className="p-3"></th></tr></thead><tbody>
                {returns.data.map(row => <tr key={row.id} className="border-t"><td className="p-3 font-medium">{row.return_code}</td><td className="p-3">{row.order?.order_code}</td><td className="p-3">{row.customer_account?.customer?.name ?? row.customer_account?.email}</td><td className="p-3">{new Date(row.created_at).toLocaleString('vi-VN')}</td><td className="p-3">{RETURN_STATUS_LABELS[row.status] ?? row.status}</td><td className="p-3"><Link className="text-primary" href={route('storefront.returns.show', row.id)}>Xử lý →</Link></td></tr>)}
                {returns.data.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-secondary">Chưa có yêu cầu trả hàng.</td></tr>}
            </tbody></table></div>
        </div>
    </AuthenticatedLayout>;
}
