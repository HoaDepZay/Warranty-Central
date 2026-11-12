import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';
import { useState } from 'react';

interface Part {
    id: number;
    sku: string;
    name: string;
    warehouses: {
        id: number;
        pivot?: { stock: number };
    }[];
}

interface Warehouse {
    id: number;
    name: string;
}

interface Props {
    warehouses: Warehouse[];
    parts: Part[];
}

export default function Create({ warehouses, parts }: Props) {
    const { t } = useTranslation();
    
    const { data, setData, post, processing, errors } = useForm({
        from_warehouse_id: '',
        to_warehouse_id: '',
        notes: '',
        items: [{ part_id: '', quantity: 1 }]
    });

    const addItem = () => {
        setData('items', [...data.items, { part_id: '', quantity: 1 }]);
    };

    const removeItem = (index: number) => {
        const newItems = [...data.items];
        newItems.splice(index, 1);
        setData('items', newItems);
    };

    const updateItem = (index: number, field: 'part_id' | 'quantity', value: string | number) => {
        const newItems = [...data.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setData('items', newItems);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('transfers.store'));
    };

    // Calculate max stock for a selected part in the selected from_warehouse
    const getMaxStock = (partId: string | number) => {
        if (!data.from_warehouse_id || !partId) return 0;
        const part = parts.find(p => p.id.toString() === partId.toString());
        if (!part) return 0;
        const w = part.warehouses.find(w => w.id.toString() === data.from_warehouse_id.toString());
        return w?.pivot?.stock || 0;
    };

    return (
        <AuthenticatedLayout>
            <Head title={t('inventory.create_transfer')} />

            <div className="max-w-4xl mx-auto flex flex-col gap-section-gap">
                <div>
                    <div className="flex items-center gap-2 text-secondary mb-2">
                        <Link href={route('inventory.index')} className="hover:text-primary transition-colors">{t('sidebar.inventory')}</Link>
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        <Link href={route('transfers.index')} className="hover:text-primary transition-colors">{t('inventory.transfer_tickets')}</Link>
                        <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                        <span className="text-on-surface font-medium">{t('inventory.create_transfer')}</span>
                    </div>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface">{t('inventory.create_transfer')}</h2>
                </div>

                <div className="bg-surface-container-lowest border border-surface-border rounded-lg p-6">
                    <form onSubmit={submit} className="flex flex-col gap-6">
                        {/* Warehouse Selection */}
                        <div className="grid grid-cols-2 gap-5 p-4 bg-surface rounded-lg border border-surface-border">
                            <div>
                                <label htmlFor="from_warehouse" className="block font-label-md text-secondary mb-1">{t('inventory.from')} *</label>
                                <SelectInput
                                    id="from_warehouse"
                                    value={data.from_warehouse_id}
                                    onChange={val => setData('from_warehouse_id', val.toString())}
                                    options={warehouses.map(w => ({ value: w.id.toString(), label: w.name }))}
                                />
                                {errors.from_warehouse_id && <div className="text-error-rose text-sm mt-1">{errors.from_warehouse_id}</div>}
                            </div>
                            <div>
                                <label htmlFor="to_warehouse" className="block font-label-md text-secondary mb-1">{t('inventory.to')} *</label>
                                <SelectInput
                                    id="to_warehouse"
                                    value={data.to_warehouse_id}
                                    onChange={val => setData('to_warehouse_id', val.toString())}
                                    options={warehouses.map(w => ({ 
                                        value: w.id.toString(), 
                                        label: w.name, 
                                        disabled: w.id.toString() === data.from_warehouse_id 
                                    }))}
                                />
                                {errors.to_warehouse_id && <div className="text-error-rose text-sm mt-1">{errors.to_warehouse_id}</div>}
                            </div>
                        </div>

                        {/* Items List */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-headline-md text-on-surface">{t('inventory.table.actions')} / Items</h3>
                                <button type="button" onClick={addItem} className="flex items-center gap-1 text-primary hover:text-primary-container font-medium text-sm">
                                    <span className="material-symbols-outlined text-[18px]">add_circle</span>
                                    {t('inventory.add_item')}
                                </button>
                            </div>
                            
                            {data.items.length === 0 && (
                                <div className="p-8 text-center text-secondary border border-dashed border-surface-border rounded">
                                    No items added.
                                </div>
                            )}

                            <div className="flex flex-col gap-3">
                                {data.items.map((item, index) => {
                                    const maxStock = getMaxStock(item.part_id);
                                    
                                    return (
                                        <div key={index} className="flex gap-3 items-start">
                                            <div className="flex-1">
                                                <SelectInput
                                                    id={`item_part_${index}`}
                                                    value={item.part_id}
                                                    onChange={val => updateItem(index, 'part_id', val.toString())}
                                                    placeholder={t('inventory.select_part')}
                                                    options={parts.map(p => ({
                                                        value: p.id.toString(),
                                                        label: `${p.sku} - ${p.name}`
                                                    }))}
                                                />
                                                {errors[`items.${index}.part_id`] && <div className="text-error-rose text-sm mt-1">{errors[`items.${index}.part_id`]}</div>}
                                            </div>
                                            <div className="w-32">
                                                <input 
                                                    id={`item_qty_${index}`}
                                                    type="number"
                                                    min="1"
                                                    max={maxStock || 1}
                                                    value={item.quantity}
                                                    onChange={e => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                                                    placeholder={t('inventory.quantity')}
                                                />
                                                <div className="text-[11px] text-secondary mt-1">Max: {maxStock}</div>
                                                {errors[`items.${index}.quantity`] && <div className="text-error-rose text-sm mt-1">{errors[`items.${index}.quantity`]}</div>}
                                            </div>
                                            <button 
                                                type="button" 
                                                onClick={() => removeItem(index)}
                                                className="p-2 text-secondary hover:text-error-rose transition-colors mt-0.5"
                                            >
                                                <span className="material-symbols-outlined text-[20px]">delete</span>
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                            {errors.items && <div className="text-error-rose text-sm mt-2">{errors.items}</div>}
                        </div>

                        <div>
                            <label htmlFor="transfer_notes" className="block font-label-md text-secondary mb-1">{t('inventory.notes')}</label>
                            <input 
                                id="transfer_notes"
                                type="text"
                                value={data.notes}
                                onChange={e => setData('notes', e.target.value)}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none"
                            />
                        </div>

                        <div className="flex justify-end pt-4 border-t border-surface-border">
                            <button 
                                type="submit" 
                                disabled={processing || data.items.length === 0}
                                className="px-6 py-2 bg-primary text-on-primary rounded hover:bg-primary-container transition-colors font-medium disabled:opacity-50"
                            >
                                {t('common.save')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
