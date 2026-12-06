import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useTranslation } from 'react-i18next';
import PartForm from './Components/PartForm';

interface Part {
    id: number;
    sku: string;
    name: string;
    brand_id: number | null;
    category_id: number | null;
    description: string | null;
    price: string;
    cost_price: string;
    min_stock_level: number;
    unit_id: number | null;
    supplier_id: number | null;
    is_active: boolean;
    is_published?: boolean;
    is_serialized: boolean;
    item_type: string;
    is_sellable: boolean;
    is_repairable: boolean;
    warranty_months: number | null;
    specifications: Record<string, string> | null;
    images?: { id: number; image_url: string; is_primary: boolean }[];
    variants?: any[];
}

interface EditProps extends PageProps {
    part: Part;
    brands: { id: number; name: string }[];
    categories: { id: number; name: string }[];
    units: { id: number; name: string }[];
    suppliers: { id: number; name: string }[];
}

export default function Edit({ auth, part, brands, categories, units, suppliers }: EditProps) {
    const { t } = useTranslation();

    const { data, setData, post, processing, errors } = useForm({
        _method: 'put',
        sku: part.sku,
        name: part.name,
        brand_id: part.brand_id?.toString() || '',
        category_id: part.category_id?.toString() || '',
        unit_id: part.unit_id?.toString() || '',
        supplier_id: part.supplier_id?.toString() || '',
        description: part.description || '',
        item_type: part.item_type || 'component',
        is_sellable: part.is_sellable ?? true,
        is_repairable: part.is_repairable ?? true,
        warranty_months: part.warranty_months?.toString() || '',
        specifications: part.specifications ? JSON.stringify(part.specifications, null, 2) : '',
        images: [] as File[],
        deleted_images: [] as number[],
        price: part.price,
        cost_price: part.cost_price,
        min_stock_level: part.min_stock_level,
        is_active: part.is_active !== undefined ? part.is_active : true,
        is_published: part.is_published ?? false,
        is_serialized: part.is_serialized || false,
        variants: (part.variants || []).map((v: any) => ({
            id: v.id,
            sku: v.sku || '',
            variant_name: v.variant_name || 'Tiêu chuẩn',
            price: v.price ?? part.price,
            original_price: v.original_price ?? '',
            cost_price: v.cost_price ?? part.cost_price,
            is_default: Boolean(v.is_default),
            is_active: v.is_active !== undefined ? Boolean(v.is_active) : true,
        })),
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('inventory.update', part.id));
    };

    return (
        <AuthenticatedLayout>
            <Head title={`${t('inventory.edit_part')}: ${part.name}`} />
            
            <PartForm 
                mode="edit"
                part={part}
                brands={brands}
                categories={categories}
                units={units}
                suppliers={suppliers}
                data={data}
                setData={setData as any}
                errors={errors}
                processing={processing}
                onSubmit={submit}
            />
        </AuthenticatedLayout>
    );
}
