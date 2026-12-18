import { useState } from 'react';
import SelectInput from '@/Components/SelectInput';
import VietnamAddressSelect from '@/Components/VietnamAddressSelect';
import { formatCurrency } from '@/utils/format';
import { Part, CartItem } from '../Hooks/usePOSCart';

interface Customer {
    id: number;
    name: string;
    phone: string;
}

interface User {
    id: number;
    name: string;
}

interface POSCartProps {
    cart: CartItem[];
    customers: Customer[];
    users: User[];
    data: any;
    setData: (key: string, value: any) => void;
    errors: any;
    processing: boolean;
    totalAmount: number;
    onUpdateQuantity: (id: number, qty: number) => void;
    onRemoveFromCart: (id: number) => void;
    onChangeVariant?: (partId: number, variantId: number) => void;
    onUpdateManualSerials?: (partId: number, text: string) => void;
    onUpdateWarrantyMonths?: (partId: number, months: number) => void;
    onSubmit: (e: React.FormEvent) => void;
    onOpenAddCustomer: () => void;
}

export default function POSCart({
    cart,
    customers,
    users,
    data,
    setData,
    errors,
    processing,
    totalAmount,
    onUpdateQuantity,
    onRemoveFromCart,
    onChangeVariant,
    onUpdateManualSerials,
    onUpdateWarrantyMonths,
    onSubmit,
    onOpenAddCustomer
}: POSCartProps) {
    const [showAddress, setShowAddress] = useState(Boolean(data.address));

    return (
        <div className="w-[58%] bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold shadow-xs">
                        <span className="material-symbols-outlined text-[22px]">shopping_cart</span>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-slate-900">Đơn Hàng</h2>
                        <p className="text-xs text-slate-500 font-medium">Thông tin khách hàng & Chi tiết thanh toán</p>
                    </div>
                </div>
                {cart.length > 0 && (
                    <span className="px-3 py-1 bg-blue-50 text-blue-600 border border-blue-200/60 rounded-full text-xs font-bold font-mono">
                        {cart.length} món
                    </span>
                )}
            </div>
            
            <form onSubmit={onSubmit} className="flex flex-col h-full overflow-hidden">
                <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4">
                    {/* Customer & Staff & Shipping Info */}
                    <div className="flex flex-col gap-3 shrink-0 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* Customer */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="block text-xs font-semibold text-slate-800">
                                        Khách hàng <span className="text-rose-500">*</span>
                                    </label>
                                    <button 
                                        type="button" 
                                        onClick={onOpenAddCustomer}
                                        className="text-blue-600 hover:text-blue-700 text-xs font-semibold hover:underline flex items-center gap-0.5 transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-[14px]">add</span> Thêm mới
                                    </button>
                                </div>
                                <SelectInput 
                                    value={data.customer_id}
                                    onChange={val => setData('customer_id', val.toString())}
                                    options={[
                                        { value: '', label: '-- Chọn Khách Hàng --' },
                                        ...customers.map(c => ({ value: c.id.toString(), label: `${c.name} (${c.phone})` }))
                                    ]}
                                />
                                {errors.customer_id && <div className="text-rose-600 font-medium text-xs mt-1">{errors.customer_id}</div>}
                            </div>
                            
                            {/* Staff */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    Nhân viên phụ trách <span className="text-rose-500">*</span>
                                </label>
                                <SelectInput 
                                    value={data.user_id}
                                    onChange={val => setData('user_id', val.toString())}
                                    options={[
                                        { value: '', label: '-- Chọn Nhân Viên --' },
                                        ...users.map(u => ({ value: u.id.toString(), label: u.name }))
                                    ]}
                                />
                                {errors.user_id && <div className="text-rose-600 font-medium text-xs mt-1">{errors.user_id}</div>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
                            {/* Notes + optional address toggle */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-semibold text-slate-800">
                                        Ghi chú <span className="text-xs font-normal text-slate-400">(Tùy chọn)</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddress(!showAddress)}
                                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                                    >
                                        {showAddress ? 'Ẩn địa chỉ giao' : '+ Nhập địa chỉ giao hàng'}
                                    </button>
                                </div>
                                <input 
                                    type="text"
                                    value={data.notes}
                                    onChange={e => setData('notes', e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-300 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 rounded-xl bg-white text-slate-900 placeholder-slate-400 outline-none text-xs font-medium transition-all"
                                    placeholder="Ghi chú thêm cho đơn hàng..."
                                />
                                {errors.notes && <div className="text-rose-600 font-medium text-xs mt-1">{errors.notes}</div>}
                            </div>

                            {/* Phương thức thanh toán */}
                            <div>
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    Phương thức thanh toán
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setData('payment_method', 'cod')}
                                        className={`px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-1.5 ${
                                            (data.payment_method || 'cod') === 'cod'
                                                ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[16px]">payments</span>
                                        <div className="text-[11px] leading-tight">
                                            <div>COD</div>
                                            <div className="font-normal opacity-75">Tiền mặt</div>
                                        </div>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('payment_method', 'bank_qr')}
                                        className={`px-2.5 py-1.5 rounded-xl border text-left transition-all flex items-center gap-1.5 ${
                                            data.payment_method === 'bank_qr'
                                                ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold'
                                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                                        <div className="text-[11px] leading-tight">
                                            <div>QR SePay</div>
                                            <div className="font-normal opacity-75">Tự động</div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {showAddress && (
                            <div className="pt-2 border-t border-slate-200/70">
                                <label className="block text-xs font-semibold text-slate-800 mb-1">
                                    Địa chỉ giao hàng <span className="text-xs font-normal text-slate-400">(Bỏ trống để dùng ĐC khách hàng)</span>
                                </label>
                                <VietnamAddressSelect
                                    value={data.address}
                                    onChange={(addr) => setData('address', addr)}
                                    placeholder="Bỏ trống để dùng ĐC khách hàng"
                                />
                                {errors.address && <div className="text-rose-600 font-medium text-xs mt-1">{errors.address}</div>}
                            </div>
                        )}
                    </div>

                    {/* Cart Items Box */}
                    <div className="flex-1 min-h-[260px] bg-slate-50/60 rounded-xl border border-slate-200/80 p-3.5 flex flex-col">
                        <div className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2.5 px-1 flex items-center justify-between">
                            <span>Linh kiện trong giỏ</span>
                            <span className="text-slate-400 font-normal lowercase">({cart.length} sản phẩm)</span>
                        </div>

                        {cart.length === 0 ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-sm py-8">
                                <span className="material-symbols-outlined text-[36px] text-slate-300 mb-1">production_quantity_limits</span>
                                Chưa có linh kiện nào trong đơn
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3">
                                {cart.map(item => (
                                    <div key={item.id} className="flex flex-col gap-2.5 p-3 bg-white border border-slate-200/90 rounded-xl shadow-2xs hover:border-slate-300 transition-all">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <div className="font-semibold text-sm text-slate-900 truncate">{item.name}</div>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="text-xs font-bold text-blue-600 font-mono">{formatCurrency(item.unit_price || item.price)}</span>
                                                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                                        BH {item.warranty_months || 12}T
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-slate-50 shadow-2xs">
                                                    <button 
                                                        type="button" 
                                                        onClick={() => onUpdateQuantity(item.id, Math.max(1, item.cart_quantity - 1))}
                                                        className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-sm"
                                                    >
                                                        -
                                                    </button>
                                                    <input 
                                                        type="number" 
                                                        value={item.cart_quantity}
                                                        onChange={e => onUpdateQuantity(item.id, Math.max(1, parseInt(e.target.value) || 1))}
                                                        className="w-12 h-7 text-center font-bold text-slate-900 text-xs border-0 bg-transparent p-0 focus:ring-0"
                                                        min="1"
                                                    />
                                                    <button 
                                                        type="button" 
                                                        onClick={() => onUpdateQuantity(item.id, item.cart_quantity + 1)}
                                                        className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors font-bold text-sm"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                                <button 
                                                    type="button" 
                                                    onClick={() => onRemoveFromCart(item.id)}
                                                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                                    title="Xóa khỏi đơn"
                                                >
                                                    <span className="material-symbols-outlined text-[18px]">delete</span>
                                                </button>
                                            </div>
                                        </div>

                                        {/* Chọn biến thể + Thời gian bảo hành */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Biến thể / Phiên bản</label>
                                                {onChangeVariant && (
                                                    <SelectInput
                                                        value={String(item.selected_variant_id ?? 'default')}
                                                        onChange={(val) => {
                                                            if (val !== 'default') {
                                                                onChangeVariant(item.id, Number(val));
                                                            }
                                                        }}
                                                        options={
                                                            item.variants && item.variants.length > 0
                                                                ? item.variants.map((v) => ({
                                                                      value: String(v.id),
                                                                      label: `${v.variant_name} — ${formatCurrency(v.price)}`,
                                                                  }))
                                                                : [
                                                                      {
                                                                          value: 'default',
                                                                          label: `${item.selected_variant_name || 'Tiêu chuẩn'} — ${formatCurrency(item.unit_price || item.price)}`,
                                                                      },
                                                                  ]
                                                        }
                                                    />
                                                )}
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Thời gian bảo hành</label>
                                                {onUpdateWarrantyMonths && (
                                                    <SelectInput
                                                        value={String(item.warranty_months || 12)}
                                                        onChange={(val) => onUpdateWarrantyMonths(item.id, Number(val))}
                                                        options={[
                                                            { value: '1', label: '1 tháng' },
                                                            { value: '3', label: '3 tháng' },
                                                            { value: '6', label: '6 tháng' },
                                                            { value: '12', label: '12 tháng (1 năm)' },
                                                            { value: '24', label: '24 tháng (2 năm)' },
                                                            { value: '36', label: '36 tháng (3 năm)' },
                                                            { value: '60', label: '60 tháng (5 năm)' },
                                                            { value: '120', label: '120 tháng (10 năm)' },
                                                        ]}
                                                    />
                                                )}
                                            </div>
                                        </div>

                                        {/* Nhập thủ công Serial / IMEI */}
                                        {onUpdateManualSerials && (
                                            <div>
                                                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                                    Nhập Serial / IMEI thủ công (tùy chọn — mỗi dòng hoặc dấu phẩy 1 mã)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={item.manual_serials_text || ''}
                                                    onChange={(e) => onUpdateManualSerials(item.id, e.target.value)}
                                                    placeholder="VD: SN-LAP-001, SN-LAP-002..."
                                                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:border-blue-500 outline-none"
                                                />
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                        {errors.items && <div className="text-rose-600 font-medium text-xs mt-2 text-center">{errors.items}</div>}
                    </div>
                </div>

                {/* Footer / Summary */}
                <div className="shrink-0 mt-4 border-t border-slate-200 pt-4">
                    <div className="flex justify-between items-center mb-4 px-1">
                        <span className="text-slate-700 font-semibold text-base">Tổng thanh toán:</span>
                        <span className="text-2xl font-black text-blue-600 font-mono tracking-tight">{formatCurrency(totalAmount)}</span>
                    </div>

                    {(errors as any).error && (
                        <div className="mb-4 text-rose-700 text-sm bg-rose-50 border border-rose-200 p-3 rounded-xl font-medium flex items-center gap-2">
                            <span className="material-symbols-outlined text-[20px] text-rose-500 shrink-0">error</span>
                            <span>{(errors as any).error}</span>
                        </div>
                    )}

                    <button 
                        type="submit" 
                        disabled={processing || cart.length === 0 || !data.customer_id || !data.user_id}
                        className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2 text-base tracking-wide"
                    >
                        {processing ? (
                            <>
                                <span className="material-symbols-outlined animate-spin text-[20px]">autorenew</span>
                                ĐANG XỬ LÝ...
                            </>
                        ) : (
                            <>
                                <span className="material-symbols-outlined text-[20px]">point_of_sale</span>
                                THANH TOÁN
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
