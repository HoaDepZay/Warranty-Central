import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';
import QuickAddModal from '@/Components/QuickAddModal';
import { useState } from 'react';

interface Part {
    id: number;
    sku: string;
    name: string;
    brand_id: number | null;
    category_id: number | null;
    description: string | null;
    image_url: string | null;
    price: string;
    cost_price: string;
    min_stock_level: number;
}

interface EditProps extends PageProps {
    part: Part;
    brands: { id: number; name: string }[];
    categories: { id: number; name: string }[];
}

export default function Edit({ auth, part, brands, categories }: EditProps) {
    const { t } = useTranslation();
    const [showBrandModal, setShowBrandModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        _method: 'put',
        sku: part.sku,
        name: part.name,
        brand_id: part.brand_id?.toString() || '',
        category_id: part.category_id?.toString() || '',
        description: part.description || '',
        image: null as File | null,
        image_url: part.image_url || '',
        price: part.price,
        cost_price: part.cost_price,
        min_stock_level: part.min_stock_level,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('inventory.update', part.id));
    };

    return (
        <AuthenticatedLayout>
            <Head title={`${t('inventory.edit_part')}: ${part.name}`} />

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

            <div className="max-w-3xl mx-auto flex flex-col gap-section-gap">
                <div>
                    <div className="flex items-center gap-2 text-secondary mb-2">
                        <Link href={route('inventory.index')} className="hover:text-primary transition-colors">{t('sidebar.inventory')}</Link>
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        <Link href={route('inventory.show', part.id)} className="hover:text-primary transition-colors">{part.sku}</Link>
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        <span className="text-on-surface font-medium">{t('inventory.edit_part')}</span>
                    </div>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface">{t('inventory.edit_part')}: {part.name}</h2>
                </div>

                <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6">
                    <form onSubmit={submit} className="flex flex-col gap-5">
                        <div className="grid grid-cols-2 gap-5">
                            <div>
                                <label className="block font-label-md text-label-md text-secondary mb-1">SKU</label>
                                <input 
                                    type="text" 
                                    value={data.sku}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface-container text-secondary outline-none cursor-not-allowed"
                                    readOnly
                                />
                                {errors.sku && <div className="text-error-rose text-sm mt-1">{errors.sku}</div>}
                            </div>
                            <div>
                                <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.table.name')} *</label>
                                <input 
                                    type="text" 
                                    value={data.name}
                                    onChange={e => setData('name', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.name && <div className="text-error-rose text-sm mt-1">{errors.name}</div>}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-5">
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
                        </div>

                        <div>
                            <label className="block font-label-md text-label-md text-secondary mb-1">Mô tả</label>
                            <textarea 
                                value={data.description}
                                onChange={e => setData('description', e.target.value)}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                rows={3}
                            ></textarea>
                            {errors.description && <div className="text-error-rose text-sm mt-1">{errors.description}</div>}
                        </div>

                        <div>
                            <label className="block font-label-md text-label-md text-secondary mb-1">Hình ảnh linh kiện</label>
                            {part.image_url && !data.image && (
                                <div className="mb-2">
                                    <img src={part.image_url} alt="Current" className="h-32 object-contain bg-surface-container-low border border-surface-border rounded" />
                                </div>
                            )}
                            <input 
                                type="file" 
                                accept="image/*"
                                onChange={e => setData('image', e.target.files ? e.target.files[0] : null)}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-medium file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                            />
                            {errors.image && <div className="text-error-rose text-sm mt-1">{errors.image}</div>}
                        </div>

                        <div className="grid grid-cols-3 gap-5">
                            <div>
                                <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.selling_price')} *</label>
                                <input 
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
                                <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.cost_price')} *</label>
                                <input 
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
                                <label className="block font-label-md text-label-md text-secondary mb-1">{t('inventory.min_level_alert')} *</label>
                                <input 
                                    type="number" 
                                    value={data.min_stock_level}
                                    onChange={e => setData('min_stock_level', parseInt(e.target.value.toString()))}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                    required
                                />
                                {errors.min_stock_level && <div className="text-error-rose text-sm mt-1">{errors.min_stock_level}</div>}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-surface-border">
                            <Link 
                                href={route('inventory.show', part.id)}
                                className="px-4 py-2 border border-surface-border rounded hover:bg-row-hover transition-colors font-medium text-secondary"
                            >
                                {t('common.cancel')}
                            </Link>
                            <button 
                                type="submit" 
                                disabled={processing}
                                className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-medium disabled:opacity-50"
                            >
                                {t('common.update')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
