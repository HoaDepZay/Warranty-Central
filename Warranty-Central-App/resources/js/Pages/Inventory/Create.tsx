import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useTranslation } from 'react-i18next';
import PartForm from './Components/PartForm';

interface Props extends PageProps {
    brands: { id: number; name: string }[];
    categories: { id: number; name: string }[];
    units: { id: number; name: string }[];
    suppliers: { id: number; name: string }[];
}

export default function Create({ auth, brands, categories, units, suppliers }: Props) {
    const { t } = useTranslation();

    const { data, setData, post, processing, errors } = useForm({
        sku: '',
        name: '',
        brand_id: '',
        category_id: '',
        unit_id: '',
        supplier_id: '',
        description: '',
        item_type: 'component',
        is_sellable: true,
        is_repairable: true,
        warranty_months: '',
        specifications: '',
        images: [] as File[],
        price: '',
        cost_price: '',
        min_stock_level: 0,
        is_active: true,
        is_published: false,
        is_serialized: false,
        variants: [] as any[],
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('inventory.store'));
    };

    return (
        <AuthenticatedLayout>
            <Head title={t('inventory.add_part')} />
            
            <PartForm 
                mode="create"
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
