import { useState } from 'react';
import { useForm } from '@inertiajs/react';

interface Warehouse {
    id: number;
    name: string;
    location: string;
    pivot?: {
        stock: number;
    };
}

export function useStockAdjustment(partId: number, warehouses: Warehouse[]) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const { data, setData, post, processing, reset, clearErrors, errors } = useForm({
        type: 'in',
        quantity: 1,
        warehouse_id: warehouses.length > 0 ? warehouses[0].id.toString() : '',
        to_warehouse_id: '',
        description: ''
    });

    const openModal = () => {
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('inventory.adjust-stock', partId), {
            onSuccess: () => {
                closeModal();
            }
        });
    };

    return {
        isModalOpen,
        openModal,
        closeModal,
        data,
        setData,
        errors,
        processing,
        submit
    };
}
