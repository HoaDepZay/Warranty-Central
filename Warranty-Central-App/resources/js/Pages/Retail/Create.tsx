import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePOSCart, Part } from './Hooks/usePOSCart';
import POSProductList from './Components/POSProductList';
import POSCart from './Components/POSCart';
import QuickAddCustomerModal from '@/Components/QuickAddCustomerModal';

interface Customer {
    id: number;
    name: string;
    phone: string;
}

interface Warehouse {
    id: number;
    name: string;
}

interface User {
    id: number;
    name: string;
}

export default function Create({ parts, customers, warehouses, users }: PageProps<{ parts: Part[], customers: Customer[], warehouses: Warehouse[], users: User[] }>) {
    const { t } = useTranslation();
    const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);

    const initialWarehouseId = warehouses.length > 0 ? warehouses[0].id.toString() : '';

    const {
        cart,
        selectedWarehouseId,
        handleWarehouseChange,
        addToCart,
        removeFromCart,
        updateQuantity,
        changeVariant,
        updateManualSerials,
        updateWarrantyMonths,
        totalAmount,
        data,
        setData,
        processing,
        errors,
        submitOrder
    } = usePOSCart(initialWarehouseId);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitOrder();
    };

    return (
        <AuthenticatedLayout>
            <Head title="Tạo Đơn Bán Lẻ" />

            <div className="flex gap-6 h-[calc(100vh-120px)]">
                <POSProductList 
                    parts={parts}
                    warehouses={warehouses}
                    selectedWarehouseId={selectedWarehouseId}
                    onWarehouseChange={handleWarehouseChange}
                    onAddToCart={addToCart}
                />

                <POSCart 
                    cart={cart}
                    customers={customers}
                    users={users}
                    data={data}
                    setData={setData}
                    errors={errors}
                    processing={processing}
                    totalAmount={totalAmount}
                    onUpdateQuantity={(id, qty) => updateQuantity(id, qty, parts)}
                    onRemoveFromCart={removeFromCart}
                    onChangeVariant={changeVariant}
                    onUpdateManualSerials={updateManualSerials}
                    onUpdateWarrantyMonths={updateWarrantyMonths}
                    onSubmit={handleSubmit}
                    onOpenAddCustomer={() => setIsAddCustomerOpen(true)}
                />
            </div>

            <QuickAddCustomerModal 
                isOpen={isAddCustomerOpen}
                onClose={() => setIsAddCustomerOpen(false)}
            />
        </AuthenticatedLayout>
    );
}
