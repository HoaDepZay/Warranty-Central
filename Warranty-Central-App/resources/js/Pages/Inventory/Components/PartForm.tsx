import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';
import QuickAddModal from '@/Components/QuickAddModal';

interface PartFormProps {
    mode: 'create' | 'edit';
    part?: any;
    brands: { id: number; name: string }[];
    categories: { id: number; name: string }[];
    units: { id: number; name: string }[];
    suppliers: { id: number; name: string }[];
    data: any;
    setData: (field: string, value: any) => void;
    errors: any;
    processing: boolean;
    onSubmit: (e: React.FormEvent) => void;
}

export default function PartForm({
    mode, part, brands, categories, units, suppliers,
    data, setData, errors, processing, onSubmit
}: PartFormProps) {
    const { t } = useTranslation();
    const [showBrandModal, setShowBrandModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showUnitModal, setShowUnitModal] = useState(false);
    const [showSupplierModal, setShowSupplierModal] = useState(false);

    return (
        <div className="w-full max-w-[1680px] mx-auto flex flex-col gap-section-gap">
            <QuickAddModal 
                show={showBrandModal} 
                onClose={() => setShowBrandModal(false)} 
                title="Thêm thương hiệu mới" 
                label="Tên thương hiệu" 
                submitUrl={route('brands.store')} 
            />
            
            <QuickAddModal 
                show={showCategoryModal} 
                onClose={() => setShowCategoryModal(false)} 
                title="Thêm danh mục mới" 
                label="Tên danh mục" 
                submitUrl={route('categories.store')} 
            />

            <QuickAddModal 
                show={showUnitModal} 
                onClose={() => setShowUnitModal(false)} 
                title="Thêm đơn vị tính mới" 
                label="Tên đơn vị tính (vd: Cái, Hộp)" 
                submitUrl={route('units.store')} 
            />

            <QuickAddModal 
                show={showSupplierModal} 
                onClose={() => setShowSupplierModal(false)} 
                title="Thêm nhà cung cấp mới" 
                label="Tên nhà cung cấp" 
                submitUrl={route('suppliers.store')} 
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 text-secondary mb-2">
                        <Link href={route('inventory.index')} className="hover:text-primary transition-colors">{t('sidebar.inventory')}</Link>
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        {mode === 'edit' && part ? (
                            <>
                                <Link href={route('inventory.show', part.id)} className="hover:text-primary transition-colors">{part.sku}</Link>
                                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                            </>
                        ) : null}
                        <span className="text-on-surface font-medium">{mode === 'edit' ? t('inventory.edit_part') : t('inventory.add_part')}</span>
                    </div>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface">
                        {mode === 'edit' && part ? `${t('inventory.edit_part')}: ${part.name}` : t('inventory.add_part')}
                    </h2>
                </div>
                <div className="flex gap-3">
                    <Link 
                        href={mode === 'edit' && part ? route('inventory.show', part.id) : route('inventory.index')}
                        className="px-4 py-2 border border-surface-border rounded hover:bg-row-hover transition-colors font-medium text-secondary"
                    >
                        {t('common.cancel')}
                    </Link>
                    <button 
                        type="button" 
                        onClick={onSubmit}
                        disabled={processing}
                        className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-medium flex items-center gap-2 disabled:opacity-50"
                    >
                        <span className="material-symbols-outlined text-[18px]">save</span>
                        {mode === 'edit' ? t('common.update') : t('common.save')}
                    </button>
                </div>
            </div>

            <form onSubmit={onSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-8 flex flex-col gap-6">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-5">
                        <h3 className="font-headline-md text-[18px] text-on-surface border-b border-surface-border pb-3">Thông tin chung</h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label htmlFor="part_sku" className="block font-label-md text-label-md text-secondary mb-1">{mode === 'edit' ? 'SKU' : 'SKU (Tự động tạo nếu để trống)'}</label>
                                <input 
                                    id="part_sku"
                                    type="text" 
                                    value={data.sku}
                                    onChange={e => mode === 'create' ? setData('sku', e.target.value) : undefined}
                                    placeholder={mode === 'create' ? "Ví dụ: ASUS-20260830-ABCD" : ""}
                                    className={`w-full px-3 py-2 border border-surface-border rounded ${mode === 'edit' ? 'bg-surface-container text-secondary cursor-not-allowed' : 'bg-surface focus:border-primary'} outline-none`}
                                    readOnly={mode === 'edit'}
                                />
                                {errors.sku && <div className="text-error-rose text-sm mt-1">{errors.sku}</div>}
                            </div>
                            <div>
                                <label htmlFor="part_name" className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.table.name')} *</label>
                                <input 
                                    id="part_name"
                                    type="text" 
                                    value={data.name}
                                    onChange={e => setData('name', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.name && <div className="text-error-rose text-sm mt-1">{errors.name}</div>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label htmlFor="item_type" className="block font-label-md text-label-md text-secondary mb-1">Nhóm hàng *</label>
                                <SelectInput
                                    value={data.item_type}
                                    onChange={val => setData('item_type', val.toString())}
                                    options={[
                                        { value: 'component', label: 'Linh kiện' },
                                        { value: 'device', label: 'Thiết bị' },
                                        { value: 'accessory', label: 'Phụ kiện' },
                                        { value: 'other', label: 'Khác' },
                                    ]}
                                />
                                {errors.item_type && <div className="text-error-rose text-sm mt-1">{errors.item_type}</div>}
                            </div>
                            <div>
                                <label htmlFor="warranty_months" className="block font-label-md text-label-md text-secondary mb-1">Bảo hành (tháng)</label>
                                <input id="warranty_months" type="number" min="0" max="1200" value={data.warranty_months} onChange={e => setData('warranty_months', e.target.value)} className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none" />
                                {errors.warranty_months && <div className="text-error-rose text-sm mt-1">{errors.warranty_months}</div>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <label className="flex items-center gap-3 cursor-pointer p-3 border border-surface-border rounded bg-surface hover:bg-surface-variant transition-colors">
                                <input type="checkbox" checked={Boolean(data.is_sellable)} onChange={e => setData('is_sellable', e.target.checked)} className="rounded border-surface-border text-primary w-5 h-5" />
                                <span className="font-medium text-on-surface">Cho phép bán</span>
                            </label>
                            <label className="flex items-center gap-3 cursor-pointer p-3 border border-surface-border rounded bg-surface hover:bg-surface-variant transition-colors">
                                <input type="checkbox" checked={Boolean(data.is_repairable)} onChange={e => setData('is_repairable', e.target.checked)} className="rounded border-surface-border text-primary w-5 h-5" />
                                <span className="font-medium text-on-surface">Dùng trong sửa chữa</span>
                            </label>
                        </div>
                        {errors.is_sellable && <div className="text-error-rose text-sm">{errors.is_sellable}</div>}
                        {errors.is_repairable && <div className="text-error-rose text-sm">{errors.is_repairable}</div>}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="block font-label-md text-label-md text-secondary mb-1">Mô tả</label>
                                <textarea 
                                    value={data.description}
                                    onChange={e => setData('description', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    rows={6}
                                ></textarea>
                                {errors.description && <div className="text-error-rose text-sm mt-1">{errors.description}</div>}
                            </div>

                            <div>
                                <label htmlFor="specifications" className="block font-label-md text-label-md text-secondary mb-1">Thông số kỹ thuật (JSON)</label>
                                <textarea id="specifications" rows={6} value={data.specifications} onChange={e => setData('specifications', e.target.value)} placeholder={'{\n  "CPU": "...",\n  "RAM": "..."\n}'} className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none font-mono text-sm" />
                                {errors.specifications && <div className="text-error-rose text-sm mt-1">Nhập JSON hợp lệ, tối đa 10.000 ký tự.</div>}
                            </div>
                        </div>
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-5">
                        <h3 className="font-headline-md text-[18px] text-on-surface border-b border-surface-border pb-3">Giá & Tồn kho</h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div>
                                <label htmlFor="part_price" className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.selling_price')} *</label>
                                <input 
                                    id="part_price"
                                    type="number" 
                                    step="0.01"
                                    value={data.price}
                                    onChange={e => setData('price', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.price && <div className="text-error-rose text-sm mt-1">{errors.price}</div>}
                            </div>
                            <div>
                                <label htmlFor="part_cost_price" className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.cost_price')} *</label>
                                <input 
                                    id="part_cost_price"
                                    type="number" 
                                    step="0.01"
                                    value={data.cost_price}
                                    onChange={e => setData('cost_price', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.cost_price && <div className="text-error-rose text-sm mt-1">{errors.cost_price}</div>}
                            </div>
                            <div>
                                <label htmlFor="part_min_stock" className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.min_level_alert')} *</label>
                                <input 
                                    id="part_min_stock"
                                    type="number" 
                                    value={data.min_stock_level}
                                    onChange={e => setData('min_stock_level', parseInt(e.target.value))}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.min_stock_level && <div className="text-error-rose text-sm mt-1">{errors.min_stock_level}</div>}
                            </div>
                        </div>
                    </div>

                    {/* Biến thể sản phẩm (Màu sắc / Cấu hình) */}
                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between border-b border-surface-border pb-3">
                            <div>
                                <h3 className="font-headline-md text-[18px] text-on-surface">Biến thể sản phẩm (Màu sắc / Cấu hình)</h3>
                                <p className="text-xs text-secondary mt-0.5">Nếu bỏ trống, hệ thống tự giữ 1 biến thể Tiêu chuẩn theo SKU và giá mặc định.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    const current = Array.isArray(data.variants) ? [...data.variants] : [];
                                    current.push({
                                        sku: data.sku ? `${data.sku}-V${current.length + 1}` : '',
                                        variant_name: '',
                                        price: data.price || 0,
                                        original_price: '',
                                        cost_price: data.cost_price || 0,
                                        is_default: current.length === 0,
                                        is_active: true,
                                    });
                                    setData('variants', current);
                                }}
                                className="px-3 py-1.5 rounded bg-primary text-white text-xs font-semibold hover:opacity-90 flex items-center gap-1"
                            >
                                <span className="material-symbols-outlined text-[16px]">add</span>
                                Thêm biến thể
                            </button>
                        </div>

                        {Array.isArray(data.variants) && data.variants.length > 0 ? (
                            <div className="space-y-3">
                                {data.variants.map((v: any, idx: number) => (
                                    <div key={idx} className="p-3 rounded-lg border border-surface-border bg-surface grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                                        <div className="md:col-span-4">
                                            <label className="block text-xs text-secondary mb-1">Tên biến thể *</label>
                                            <input
                                                type="text"
                                                required
                                                value={v.variant_name}
                                                onChange={(e) => {
                                                    const next = [...data.variants];
                                                    next[idx] = { ...next[idx], variant_name: e.target.value };
                                                    setData('variants', next);
                                                }}
                                                placeholder="VD: 16GB / 512GB / Xám"
                                                className="w-full px-2.5 py-1.5 border border-surface-border rounded text-sm"
                                            />
                                        </div>
                                        <div className="md:col-span-3">
                                            <label className="block text-xs text-secondary mb-1">SKU biến thể</label>
                                            <input
                                                type="text"
                                                value={v.sku}
                                                onChange={(e) => {
                                                    const next = [...data.variants];
                                                    next[idx] = { ...next[idx], sku: e.target.value };
                                                    setData('variants', next);
                                                }}
                                                placeholder="Tự sinh nếu trống"
                                                className="w-full px-2.5 py-1.5 border border-surface-border rounded text-sm font-mono"
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-xs text-secondary mb-1">Giá bán *</label>
                                            <input
                                                type="number"
                                                min="0"
                                                required
                                                value={v.price}
                                                onChange={(e) => {
                                                    const next = [...data.variants];
                                                    next[idx] = { ...next[idx], price: e.target.value };
                                                    setData('variants', next);
                                                }}
                                                className="w-full px-2.5 py-1.5 border border-surface-border rounded text-sm"
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-xs text-secondary mb-1">Giá vốn</label>
                                            <input
                                                type="number"
                                                min="0"
                                                value={v.cost_price}
                                                onChange={(e) => {
                                                    const next = [...data.variants];
                                                    next[idx] = { ...next[idx], cost_price: e.target.value };
                                                    setData('variants', next);
                                                }}
                                                className="w-full px-2.5 py-1.5 border border-surface-border rounded text-sm"
                                            />
                                        </div>
                                        <div className="md:col-span-1 flex items-center justify-end gap-2">
                                            <label className="flex items-center gap-1 text-xs cursor-pointer" title="Biến thể mặc định">
                                                <input
                                                    type="radio"
                                                    name="default_variant"
                                                    checked={Boolean(v.is_default)}
                                                    onChange={() => {
                                                        const next = data.variants.map((item: any, i: number) => ({
                                                            ...item,
                                                            is_default: i === idx,
                                                        }));
                                                        setData('variants', next);
                                                    }}
                                                />
                                                MĐ
                                            </label>
                                            {data.variants.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const next = data.variants.filter((_: any, i: number) => i !== idx);
                                                        setData('variants', next);
                                                    }}
                                                    className="text-error-rose hover:opacity-75"
                                                    title="Xóa biến thể"
                                                >
                                                    <span className="material-symbols-outlined text-[18px]">delete</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-xs text-secondary italic">Chưa cấu hình biến thể riêng — đang dùng biến thể Tiêu chuẩn.</div>
                        )}
                    </div>
                </div>

                <div className="xl:col-span-4 w-full flex flex-col gap-6 xl:sticky xl:top-6">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-4">
                        <h3 className="font-headline-md text-[18px] text-on-surface border-b border-surface-border pb-3">Trạng thái & Quản lý</h3>
                        
                        <label className="flex items-center gap-3 cursor-pointer p-3 border border-surface-border rounded bg-surface hover:bg-surface-variant transition-colors">
                            <input 
                                type="checkbox" 
                                checked={data.is_active}
                                onChange={e => setData('is_active', e.target.checked)}
                                className="rounded border-surface-border text-primary focus:ring-primary w-5 h-5"
                            />
                            <span className="text-on-surface font-medium">Đang kinh doanh</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer p-3 border border-surface-border rounded bg-surface hover:bg-surface-variant transition-colors">
                            <input
                                type="checkbox"
                                checked={Boolean(data.is_published)}
                                onChange={e => setData('is_published', e.target.checked)}
                                className="rounded border-surface-border text-primary focus:ring-primary w-5 h-5"
                            />
                            <span className="text-on-surface font-medium">Hiển thị trên website bán hàng</span>
                        </label>
                        
                        <label className="flex items-center gap-3 cursor-pointer p-3 border border-surface-border rounded bg-surface hover:bg-surface-variant transition-colors">
                            <input 
                                type="checkbox" 
                                checked={data.is_serialized}
                                onChange={e => setData('is_serialized', e.target.checked)}
                                className="rounded border-surface-border text-primary focus:ring-primary w-5 h-5"
                            />
                            <div>
                                <span className="text-on-surface font-medium block">Quản lý bằng Serial</span>
                                <span className="text-secondary text-sm">Bắt buộc nhập Serial khi xuất/nhập kho</span>
                            </div>
                        </label>
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-5">
                        <h3 className="font-headline-md text-[18px] text-on-surface border-b border-surface-border pb-3">Phân loại</h3>
                        
                        <div>
                            <label className="block font-label-md text-label-md text-secondary mb-1">Thương hiệu</label>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <SelectInput
                                        value={data.brand_id}
                                        onChange={val => setData('brand_id', val.toString())}
                                        options={[{ value: '', label: 'Chưa rõ' }, ...brands.map(b => ({ value: b.id.toString(), label: b.name }))]}
                                    />
                                </div>
                                <button type="button" onClick={() => setShowBrandModal(true)} className="px-3 border border-surface-border rounded bg-surface hover:bg-surface-variant flex items-center justify-center text-secondary transition-colors" title="Thêm thương hiệu nhanh">
                                    <span className="material-symbols-outlined text-[20px]">add</span>
                                </button>
                            </div>
                            {errors.brand_id && <div className="text-error-rose text-sm mt-1">{errors.brand_id}</div>}
                        </div>
                        
                        <div>
                            <label className="block font-label-md text-label-md text-secondary mb-1">Danh mục</label>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <SelectInput
                                        value={data.category_id}
                                        onChange={val => setData('category_id', val.toString())}
                                        options={[{ value: '', label: 'Chưa phân loại' }, ...categories.map(c => ({ value: c.id.toString(), label: c.name }))]}
                                    />
                                </div>
                                <button type="button" onClick={() => setShowCategoryModal(true)} className="px-3 border border-surface-border rounded bg-surface hover:bg-surface-variant flex items-center justify-center text-secondary transition-colors" title="Thêm danh mục nhanh">
                                    <span className="material-symbols-outlined text-[20px]">add</span>
                                </button>
                            </div>
                            {errors.category_id && <div className="text-error-rose text-sm mt-1">{errors.category_id}</div>}
                        </div>

                        <div>
                            <label className="block font-label-md text-label-md text-secondary mb-1">Đơn vị tính</label>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <SelectInput
                                        value={data.unit_id}
                                        onChange={val => setData('unit_id', val.toString())}
                                        options={[{ value: '', label: 'Không xác định' }, ...units.map(u => ({ value: u.id.toString(), label: u.name }))]}
                                    />
                                </div>
                                <button type="button" onClick={() => setShowUnitModal(true)} className="px-3 border border-surface-border rounded bg-surface hover:bg-surface-variant flex items-center justify-center text-secondary transition-colors" title="Thêm đơn vị tính nhanh">
                                    <span className="material-symbols-outlined text-[20px]">add</span>
                                </button>
                            </div>
                            {errors.unit_id && <div className="text-error-rose text-sm mt-1">{errors.unit_id}</div>}
                        </div>
                        
                        <div>
                            <label className="block font-label-md text-label-md text-secondary mb-1">Nhà cung cấp (mặc định)</label>
                            <div className="flex gap-2">
                                <div className="flex-1">
                                    <SelectInput
                                        value={data.supplier_id}
                                        onChange={val => setData('supplier_id', val.toString())}
                                        options={[{ value: '', label: 'Không chọn' }, ...suppliers.map(s => ({ value: s.id.toString(), label: s.name }))]}
                                    />
                                </div>
                                <button type="button" onClick={() => setShowSupplierModal(true)} className="px-3 border border-surface-border rounded bg-surface hover:bg-surface-variant flex items-center justify-center text-secondary transition-colors" title="Thêm nhà cung cấp nhanh">
                                    <span className="material-symbols-outlined text-[20px]">add</span>
                                </button>
                            </div>
                            {errors.supplier_id && <div className="text-error-rose text-sm mt-1">{errors.supplier_id}</div>}
                        </div>
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6 flex flex-col gap-5">
                        <h3 className="font-headline-md text-[18px] text-on-surface border-b border-surface-border pb-3">Hình ảnh linh kiện</h3>
                        <div>
                            {mode === 'edit' && part?.images && part.images.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {part.images.filter((img: any) => !data.deleted_images?.includes(img.id)).map((img: any) => (
                                        <div key={img.id} className="relative w-24 h-24 border border-surface-border rounded overflow-hidden">
                                            <img src={img.image_url} alt="Current" className="w-full h-full object-cover" />
                                            {img.is_primary && (
                                                <span className="absolute top-1 left-1 bg-primary text-on-primary text-[10px] px-1 rounded">Ảnh đại diện</span>
                                            )}
                                            <button type="button" onClick={() => {
                                                setData('deleted_images', [...(data.deleted_images || []), img.id]);
                                            }} className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-5 h-5 flex items-center justify-center hover:bg-error-rose">
                                                <span className="material-symbols-outlined text-[14px]">close</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {data.images?.length > 0 && (
                                <div className={`flex flex-wrap gap-2 mb-4 ${mode === 'edit' ? 'border-t border-surface-border pt-4 mt-2' : ''}`}>
                                    {mode === 'edit' && <p className="w-full text-sm text-secondary font-medium mb-1">Ảnh mới thêm:</p>}
                                    {data.images.map((file: File, idx: number) => (
                                        <div key={idx} className="relative w-24 h-24 border border-surface-border rounded overflow-hidden">
                                            <img src={URL.createObjectURL(file)} alt="preview" className="w-full h-full object-cover" />
                                            {mode === 'create' && idx === 0 && (
                                                <span className="absolute top-1 left-1 bg-primary text-on-primary text-[10px] px-1 rounded">Ảnh đại diện</span>
                                            )}
                                            <button type="button" onClick={() => {
                                                const newImages = [...data.images];
                                                newImages.splice(idx, 1);
                                                setData('images', newImages);
                                            }} className="absolute top-1 right-1 bg-black/50 text-white rounded-full w-5 h-5 flex items-center justify-center hover:bg-error-rose">
                                                <span className="material-symbols-outlined text-[14px]">close</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <input 
                                type="file" 
                                accept="image/*" 
                                multiple
                                onChange={e => {
                                    if (e.target.files) {
                                        setData('images', [...(data.images || []), ...Array.from(e.target.files)]);
                                    }
                                }}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                            />
                            {errors.images && <div className="text-error-rose text-sm mt-1">{errors.images}</div>}
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}
