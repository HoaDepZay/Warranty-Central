import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useForm } from '@inertiajs/react';

export interface Part {
    id: number;
    sku: string;
    name: string;
    price: string;
    image_url: string | null;
    brand: string | null;
    category: string | null;
    warehouses: { id: number; stock: number }[];
}

export interface CartItem extends Part {
    cart_quantity: number;
}

export function usePOSCart(initialWarehouseId: string) {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(initialWarehouseId);

    const { data, setData, post, processing, errors } = useForm({
        customer_id: '',
        warehouse_id: initialWarehouseId,
        user_id: '',
        address: '',
        notes: '',
        items: [] as { part_id: number; quantity: number }[]
    });

    const updateFormItems = (newCart: CartItem[]) => {
        setData('items', newCart.map(item => ({
            part_id: item.id,
            quantity: item.cart_quantity
        })));
    };

    const handleWarehouseChange = (val: string) => {
        setSelectedWarehouseId(val);
        setData('warehouse_id', val);
        setCart([]); // Reset cart when changing warehouse
        updateFormItems([]);
    };

    const addToCart = (part: Part) => {
        const warehouseStock = part.warehouses.find(w => w.id.toString() === selectedWarehouseId)?.stock || 0;
        
        const existing = cart.find(i => i.id === part.id);
        if (existing) {
            if (existing.cart_quantity + 1 > warehouseStock) {
                toast.error(`Không đủ tồn kho. Tối đa: ${warehouseStock}`);
                return;
            }
            const newCart = cart.map(i => i.id === part.id ? { ...i, cart_quantity: i.cart_quantity + 1 } : i);
            setCart(newCart);
            updateFormItems(newCart);
        } else {
            if (1 > warehouseStock) {
                toast.error(`Linh kiện này đã hết hàng tại kho đã chọn.`);
                return;
            }
            const newCart = [...cart, { ...part, cart_quantity: 1 }];
            setCart(newCart);
            updateFormItems(newCart);
        }
    };

    const removeFromCart = (id: number) => {
        const newCart = cart.filter(i => i.id !== id);
        setCart(newCart);
        updateFormItems(newCart);
    };

    const updateQuantity = (id: number, qty: number, parts: Part[]) => {
        if (qty < 1) return;
        const part = parts.find(p => p.id === id);
        const warehouseStock = part?.warehouses.find(w => w.id.toString() === selectedWarehouseId)?.stock || 0;
        
        if (qty > warehouseStock) {
            toast.error(`Không đủ tồn kho. Tối đa: ${warehouseStock}`);
            return;
        }

        const newCart = cart.map(i => i.id === id ? { ...i, cart_quantity: qty } : i);
        setCart(newCart);
        updateFormItems(newCart);
    };

    const totalAmount = cart.reduce((sum, item) => sum + (parseFloat(item.price) * item.cart_quantity), 0);

    const submitOrder = (onSuccess?: () => void) => {
        post(route('retail.store'), {
            onSuccess: () => {
                if (onSuccess) onSuccess();
            }
        });
    };

    return {
        cart,
        selectedWarehouseId,
        handleWarehouseChange,
        addToCart,
        removeFromCart,
        updateQuantity,
        totalAmount,
        data,
        setData,
        processing,
        errors,
        submitOrder
    };
}
