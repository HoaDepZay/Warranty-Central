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
        <div className="w-3/5 bg-surface-container-lowest border border-surface-border rounded-xl p-6 flex flex-col">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">Danh Sách Linh Kiện</h2>
            
            <div className="flex gap-4 mb-6">
                <input 
                    type="text" 
                    placeholder="Tìm kiếm linh kiện theo tên, SKU..." 
                    className="flex-1 px-4 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                />
                <div className="w-64">
                    <SelectInput 
                        value={selectedWarehouseId}
                        onChange={(val) => onWarehouseChange(val.toString())}
                        options={warehouses.map(w => ({ value: w.id.toString(), label: w.name }))}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-surface border border-surface-border rounded">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-container-low sticky top-0 z-10 border-b border-surface-border">
                        <tr>
                            <th className="p-3 text-sm font-medium text-secondary">Linh kiện</th>
                            <th className="p-3 text-sm font-medium text-secondary">Tồn kho</th>
                            <th className="p-3 text-sm font-medium text-secondary text-right">Đơn giá</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredParts.map(part => {
                            const stock = part.warehouses.find(w => w.id.toString() === selectedWarehouseId)?.stock || 0;
                            return (
                                <tr 
                                    key={part.id} 
                                    onClick={() => stock > 0 && onAddToCart(part)}
                                    className={`border-b border-surface-border last:border-0 transition-colors ${stock > 0 ? 'hover:bg-row-hover cursor-pointer' : 'opacity-50 cursor-not-allowed bg-surface-container-lowest'}`}
                                >
                                    <td className="p-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 shrink-0 bg-surface-container-lowest border border-surface-border rounded flex items-center justify-center overflow-hidden">
                                                {part.image_url ? (
                                                    <img 
                                                        src={part.image_url.startsWith('http') ? part.image_url : `/storage/${part.image_url}`} 
                                                        alt={part.name} 
                                                        className="object-cover w-full h-full" 
                                                    />
                                                ) : (
                                                    <span className="material-symbols-outlined text-secondary">image</span>
                                                )}
                                            </div>
                                            <div>
                                                <div className="font-medium text-on-surface line-clamp-1">{part.name}</div>
                                                <div className="text-xs text-secondary mt-0.5">{part.sku}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        <span className={`px-2 py-1 text-xs font-bold rounded ${stock > 0 ? 'bg-success-mint/10 text-success-mint' : 'bg-error-rose/10 text-error-rose'}`}>
                                            {stock > 0 ? stock : 'Hết hàng'}
                                        </span>
                                    </td>
                                    <td className="p-3 text-right font-bold text-primary">
                                        {formatCurrency(part.price)}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
