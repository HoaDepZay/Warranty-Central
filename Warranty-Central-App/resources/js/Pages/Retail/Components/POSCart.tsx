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
    onSubmit,
    onOpenAddCustomer
}: POSCartProps) {
    return (
        <div className="w-1/2 bg-surface-container-lowest border border-surface-border rounded-xl p-6 flex flex-col">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">Đơn Hàng</h2>
            
            <form onSubmit={onSubmit} className="flex flex-col h-full overflow-hidden">
                <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4">
                    <div className="flex flex-col gap-3 shrink-0">
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="block text-sm text-secondary">Khách hàng</label>
                                <button 
                                    type="button" 
                                    onClick={onOpenAddCustomer}
                                    className="text-primary text-xs hover:underline flex items-center"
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
                            {errors.customer_id && <div className="text-error-rose text-xs mt-1">{errors.customer_id}</div>}
                        </div>
                        
                        <div>
                            <label className="block text-sm text-secondary mb-1">Nhân viên phụ trách</label>
                            <SelectInput 
                                value={data.user_id}
                                onChange={val => setData('user_id', val.toString())}
                                options={[
                                    { value: '', label: '-- Chọn Nhân Viên --' },
                                    ...users.map(u => ({ value: u.id.toString(), label: u.name }))
                                ]}
                            />
                            {errors.user_id && <div className="text-error-rose text-xs mt-1">{errors.user_id}</div>}
                        </div>

                        <div>
                            <label className="block text-sm text-secondary mb-1">Địa chỉ giao hàng (Tùy chọn)</label>
                            <VietnamAddressSelect
                                value={data.address}
                                onChange={(addr) => setData('address', addr)}
                                placeholder="Bỏ trống để dùng ĐC khách hàng"
                            />
                            {errors.address && <div className="text-error-rose text-xs mt-1">{errors.address}</div>}
                        </div>

                        <div>
                            <label className="block text-sm text-secondary mb-1">Ghi chú (Tùy chọn)</label>
                            <textarea 
                                value={data.notes}
                                onChange={e => setData('notes', e.target.value)}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none text-sm"
                                rows={2}
                            ></textarea>
                            {errors.notes && <div className="text-error-rose text-xs mt-1">{errors.notes}</div>}
                        </div>
                    </div>

                    <div className="flex-1 min-h-[200px] bg-surface rounded border border-surface-border p-2">
                    {cart.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-secondary text-sm">
                            Chưa có linh kiện nào
                        </div>
                    ) : (
                        <div className="flex flex-col gap-2">
                            {cart.map(item => (
                                <div key={item.id} className="flex gap-2 p-2 border-b border-surface-border last:border-0">
                                    <div className="flex-1">
                                        <div className="font-medium text-sm line-clamp-1">{item.name}</div>
                                        <div className="text-primary text-sm">{formatCurrency(item.price)}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <input 
                                            type="number" 
                                            value={item.cart_quantity}
                                            onChange={e => onUpdateQuantity(item.id, parseInt(e.target.value))}
                                            className="w-16 px-2 py-1 border border-surface-border rounded text-center"
                                            min="1"
                                        />
                                        <button 
                                            type="button" 
                                            onClick={() => onRemoveFromCart(item.id)}
                                            className="text-error-rose hover:bg-error-rose/10 p-1 rounded"
                                        >
                                            <span className="material-symbols-outlined text-[18px]">delete</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {errors.items && <div className="text-error-rose text-xs mt-2 text-center">{errors.items}</div>}
                </div>
                </div>

                <div className="shrink-0 mt-4 border-t border-surface-border pt-4">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-on-surface font-medium">Tổng thanh toán:</span>
                        <span className="text-xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
                    </div>

                    {(errors as any).error && (
                        <div className="mb-4 text-error-rose text-sm bg-error-container/10 p-2 rounded">
                            {(errors as any).error}
                        </div>
                    )}

                    <button 
                        type="submit" 
                        disabled={processing || cart.length === 0 || !data.customer_id || !data.user_id}
                        className="w-full py-3 bg-primary text-on-primary rounded font-bold hover:bg-primary-container transition-colors disabled:opacity-50"
                    >
                        {processing ? 'ĐANG XỬ LÝ...' : 'THANH TOÁN'}
                    </button>
                </div>
            </form>
        </div>
    );
}
