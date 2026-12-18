import { useState } from 'react';
import SelectInput from '@/Components/SelectInput';
import { formatCurrency } from '@/utils/format';
import { Part } from '../Hooks/usePOSCart';

interface POSProductListProps {
    parts: Part[];
    warehouses: { id: number; name: string }[];
    selectedWarehouseId: string;
    onWarehouseChange: (id: string) => void;
    onAddToCart: (part: Part) => void;
}

export default function POSProductList({
    parts,
    warehouses,
    selectedWarehouseId,
    onWarehouseChange,
    onAddToCart
}: POSProductListProps) {
    const [searchQuery, setSearchQuery] = useState('');

    const filteredParts = parts.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="w-[42%] bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-3 pb-3 mb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold shadow-xs">
                    <span className="material-symbols-outlined text-[22px]">inventory_2</span>
                </div>
                <div>
                    <h2 className="text-xl font-bold text-slate-900">Danh Sách Linh Kiện</h2>
                    <p className="text-xs text-slate-500 font-medium">Tìm và chọn linh kiện trong kho để thêm vào đơn bán</p>
                </div>
            </div>
            
            {/* Search & Warehouse filter */}
            <div className="flex gap-3 mb-5">
                <div className="relative flex-1">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[20px] pointer-events-none">
                        search
                    </span>
                    <input 
                        type="text" 
                        placeholder="Tìm kiếm linh kiện theo tên, SKU..." 
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-100 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition-all"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="w-44 shrink-0">
                    <SelectInput 
                        value={selectedWarehouseId}
                        onChange={(val) => onWarehouseChange(val.toString())}
                        options={warehouses.map(w => ({ value: w.id.toString(), label: w.name }))}
                    />
                </div>
            </div>

            {/* Product Table */}
            <div className="flex-1 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xs">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
                        <tr>
                            <th className="py-3 px-4 text-xs font-bold text-slate-700 uppercase tracking-wider">Linh kiện</th>
                            <th className="py-3 px-4 text-xs font-bold text-slate-700 uppercase tracking-wider text-center">Tồn kho</th>
                            <th className="py-3 px-4 text-xs font-bold text-slate-700 uppercase tracking-wider text-right">Đơn giá</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredParts.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="text-center py-12 text-slate-400 text-sm">
                                    <span className="material-symbols-outlined text-[36px] text-slate-300 block mb-2">search_off</span>
                                    Không tìm thấy linh kiện phù hợp
                                </td>
                            </tr>
                        ) : (
                            filteredParts.map(part => {
                                const stock = part.warehouses.find(w => w.id.toString() === selectedWarehouseId)?.stock || 0;
                                return (
                                    <tr 
                                        key={part.id} 
                                        onClick={() => stock > 0 && onAddToCart(part)}
                                        className={`transition-colors ${
                                            stock > 0 
                                                ? 'hover:bg-blue-50/50 cursor-pointer active:bg-blue-100/50' 
                                                : 'opacity-50 cursor-not-allowed bg-slate-50/40'
                                        }`}
                                    >
                                        <td className="py-3 px-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 shrink-0 bg-slate-100 border border-slate-200 rounded-xl flex items-center justify-center overflow-hidden shadow-2xs">
                                                    {part.image_url ? (
                                                        <img 
                                                            src={part.image_url.startsWith('http') ? part.image_url : `/storage/${part.image_url}`} 
                                                            alt={part.name} 
                                                            className="object-cover w-full h-full" 
                                                        />
                                                    ) : (
                                                        <span className="material-symbols-outlined text-slate-400 text-[22px]">image</span>
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-semibold text-sm text-slate-900 line-clamp-1">{part.name}</div>
                                                    <div className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded mt-1 inline-block border border-slate-200/60">
                                                        {part.sku}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-lg border ${
                                                stock > 0 
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                                    : 'bg-rose-50 text-rose-600 border-rose-200'
                                            }`}>
                                                {stock > 0 ? `${stock}` : 'Hết hàng'}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-right font-bold text-sm text-blue-600 font-mono">
                                            {formatCurrency(part.price)}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
