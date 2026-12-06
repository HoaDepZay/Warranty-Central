import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import dayjs from 'dayjs';
import Swal from 'sweetalert2';
import { formatCurrency } from '@/utils/format';
import { useState, useEffect } from 'react';
import Modal from '@/Components/Modal';
import TextInput from '@/Components/TextInput';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import SelectInput from '@/Components/SelectInput';
import VietnamAddressSelect from '@/Components/VietnamAddressSelect';

interface OrderDetail {
    id: number;
    part: { name: string; sku: string; unit: { name: string } | null } | null;
    part_name?: string;
    sku?: string;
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

export default function Show({ order, customers, sepayQr, flash, errors: pageErrors }: PageProps<{ order: Order, customers: Customer[], sepayQr?: { qr_url?: string | null; bank_name?: string | null; bank_code?: string; account_name?: string | null; account_number?: string | null }, flash?: { success?: string }, errors?: { error?: string } }>) {
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    useEffect(() => {
        if ((order.payment_method === 'bank_qr' || order.payment_method === 'bank_transfer') && order.payment_status !== 'paid') {
            const timer = setInterval(() => {
                router.reload({ only: ['order', 'sepayQr'] });
            }, 5000);
            return () => clearInterval(timer);
        }
    }, [order.payment_method, order.payment_status]);
    const { data, setData, put, errors, processing, reset } = useForm({
        customer_id: order.customer_id,
        address: order.address || '',
        note: order.notes || ''
    });
    const statusForm = useForm({ status: order.status });
    const paymentForm = useForm({ payment_status: order.payment_status === 'refund_pending' ? 'refunded' : 'paid' });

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
                <div className="lg:col-span-2">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl overflow-hidden mb-6">
                        <div className="p-4 border-b border-surface-border bg-surface-container-low font-medium">Danh sách sản phẩm</div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-surface text-secondary text-sm">
                                    <tr>
                                        <th className="p-4 font-medium border-b border-surface-border">Linh kiện</th>
                                        <th className="p-4 font-medium border-b border-surface-border">ĐVT</th>
                                        <th className="p-4 font-medium border-b border-surface-border">Số lượng</th>
                                        <th className="p-4 font-medium border-b border-surface-border">Đơn giá</th>
                                        <th className="p-4 font-medium border-b border-surface-border text-right">Thành tiền</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {order.order_details.map(detail => (
                                        <tr key={detail.id} className="border-b border-surface-border">
                                            <td className="p-4">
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
                                            </td>
                                            <td className="p-4 text-secondary">{detail.part?.unit?.name || '-'}</td>
                                            <td className="p-4 font-medium">{detail.quantity}</td>
                                            <td className="p-4">{formatCurrency(detail.unit_price)}</td>
                                            <td className="p-4 text-right font-medium text-primary">{formatCurrency(detail.subtotal)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot className="bg-surface-container-low">
                                    <tr>
                                        <td colSpan={4} className="p-4 text-right font-medium text-on-surface">Tổng cộng:</td>
                                        <td className="p-4 text-right font-bold text-lg text-primary">{formatCurrency(order.total_amount)}</td>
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

                    {(order.payment_method === 'bank_qr' || order.payment_method === 'bank_transfer') && (
                        <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6 space-y-3">
                            <div className="flex items-center justify-between border-b border-surface-border pb-2">
                                <h3 className="font-medium">Thanh toán QR Ngân hàng (SePay)</h3>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                    {order.payment_status === 'paid' ? 'Đã thanh toán' : 'Chờ thanh toán'}
                                </span>
                            </div>
                            {order.payment_status === 'paid' ? (
                                <div className="p-3 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-medium">
                                    ✓ Hệ thống đã xác nhận thanh toán thành công cho đơn {order.order_code}.
                                </div>
                            ) : sepayQr?.qr_url ? (
                                <div className="text-center space-y-2">
                                    <img src={sepayQr.qr_url} alt="QR Thanh toán SePay" className="w-52 h-52 mx-auto rounded-lg border border-slate-200 bg-white p-1" />
                                    <div className="text-xs text-slate-600 space-y-0.5">
                                        <div className="font-bold text-slate-900">{sepayQr.bank_name || sepayQr.bank_code}</div>
                                        <div>STK: <span className="font-mono font-bold">{sepayQr.account_number}</span></div>
                                        <div>Chủ TK: {sepayQr.account_name}</div>
                                        <div>Nội dung CK: <span className="font-mono font-bold text-blue-700">{order.order_code}</span></div>
                                        <div>Số tiền: <span className="font-bold text-emerald-700">{formatCurrency(order.total_amount)}</span></div>
                                    </div>
                                    <p className="text-[11px] text-slate-400">Trang tự động cập nhật mỗi 5 giây khi SePay báo về.</p>
                                </div>
                            ) : (
                                <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg">
                                    Chưa cấu hình số tài khoản ngân hàng trong mục Cấu hình cửa hàng.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {order.channel === 'website' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                    <form onSubmit={submitWebsiteStatus} className="bg-surface-container-lowest border border-surface-border rounded-xl p-6 space-y-4">
                        <h3 className="font-medium">Xử lý đơn website</h3>
                        <p className="text-sm text-secondary">Thanh toán: {order.payment_method === 'cod' ? 'COD' : 'Chuyển khoản'} · Trạng thái: {{ pending: 'Chưa thanh toán', paid: 'Đã thanh toán', refund_pending: 'Chờ hoàn tiền', partially_refunded: 'Đã hoàn một phần', refunded: 'Đã hoàn tiền' }[order.payment_status || 'pending']}</p>
                        <div className="flex gap-3">
                            <select value={statusForm.data.status} onChange={e => statusForm.setData('status', e.target.value)} className="flex-1 rounded border-slate-300">
                                <option value="pending">Chờ xác nhận</option>
                                <option value="processing">Đang chuẩn bị</option>
                                <option value="shipped">Đang giao</option>
                                <option value="completed">Hoàn tất</option>
                                {['pending', 'processing'].includes(order.status) && <option value="cancelled">Hủy đơn</option>}
                            </select>
                            <button disabled={statusForm.processing} className="px-4 py-2 bg-blue-700 text-white rounded">Cập nhật</button>
                        </div>
                        {statusForm.errors.status && <p className="text-sm text-red-600">{statusForm.errors.status}</p>}
                    </form>
                    <form onSubmit={submitWebsitePayment} className="bg-surface-container-lowest border border-surface-border rounded-xl p-6 space-y-4">
                        <h3 className="font-medium">Thanh toán & hoàn tiền</h3>
                        <div className="flex gap-3">
                            <select value={paymentForm.data.payment_status} onChange={e => paymentForm.setData('payment_status', e.target.value)} className="flex-1 rounded border-slate-300">
                                <option value="paid">Đã thanh toán</option>
                                <option value="refunded">Đã hoàn tiền</option>
                            </select>
                            <button disabled={paymentForm.processing} className="px-4 py-2 bg-blue-700 text-white rounded">Lưu</button>
                        </div>
                        {paymentForm.errors.payment_status && <p className="text-sm text-red-600">{paymentForm.errors.payment_status}</p>}
                        {order.payment_status === 'refund_pending' && <p className="text-sm text-amber-700">Đơn đã hủy và đang chờ nhân viên hoàn tiền thủ công.</p>}
                    </form>
                </div>
            )}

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
