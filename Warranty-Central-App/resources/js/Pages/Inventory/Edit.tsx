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
    is_serialized: boolean;
    images?: { id: number; image_url: string; is_primary: boolean }[];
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
        images: [] as File[],
        deleted_images: [] as number[],
        price: part.price,
        cost_price: part.cost_price,
        min_stock_level: part.min_stock_level,
        is_active: part.is_active !== undefined ? part.is_active : true,
        is_serialized: part.is_serialized || false,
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
