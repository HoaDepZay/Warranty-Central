import { useState } from 'react';
import toast from 'react-hot-toast';
import { useForm } from '@inertiajs/react';

export interface PartVariantOption {
    id: number;
    sku: string;
    variant_name: string;
    price: string;
    is_default: boolean;
    warehouses: { id: number; stock: number }[];
}

export interface Part {
    id: number;
    sku: string;
    name: string;
    price: string;
    image_url: string | null;
    brand: string | null;
    category: string | null;
    is_serialized?: boolean;
    warranty_months?: number;
    variants?: PartVariantOption[];
    warehouses: { id: number; stock: number }[];
}

export interface CartItem extends Part {
    cart_quantity: number;
    selected_variant_id: number | null;
    selected_variant_name: string;
    unit_price: string;
    manual_serials_text: string;
    warranty_months: number;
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
        payment_method: 'cod',
        items: [] as {
            part_id: number;
            part_variant_id: number | null;
            quantity: number;
            warranty_months: number;
            manual_serials: string[];
        }[],
    });

    const parseSerials = (text: string) =>
        text
            .split(/[\r\n,;]+/)
            .map((s) => s.trim())
            .filter(Boolean);

    const updateFormItems = (newCart: CartItem[]) => {
        setData(
            'items',
            newCart.map((item) => ({
                part_id: item.id,
                part_variant_id: item.selected_variant_id,
                quantity: item.cart_quantity,
                warranty_months: item.warranty_months || 12,
                manual_serials: parseSerials(item.manual_serials_text || ''),
            }))
        );
    };

    const handleWarehouseChange = (val: string) => {
        setSelectedWarehouseId(val);
        setData('warehouse_id', val);
        setCart([]);
        updateFormItems([]);
    };

    const addToCart = (part: Part) => {
        const defaultVariant = part.variants?.find((v) => v.is_default) || part.variants?.[0] || null;
        const warehouseStock = defaultVariant
            ? defaultVariant.warehouses.find((w) => w.id.toString() === selectedWarehouseId)?.stock ??
              (part.warehouses.find((w) => w.id.toString() === selectedWarehouseId)?.stock || 0)
            : part.warehouses.find((w) => w.id.toString() === selectedWarehouseId)?.stock || 0;

        const existing = cart.find((i) => i.id === part.id);
        if (existing) {
            if (existing.cart_quantity + 1 > warehouseStock) {
                toast.error(`Không đủ tồn kho. Tối đa: ${warehouseStock}`);
                return;
            }
            const newCart = cart.map((i) =>
                i.id === part.id ? { ...i, cart_quantity: i.cart_quantity + 1 } : i
            );
            setCart(newCart);
            updateFormItems(newCart);
        } else {
            if (1 > warehouseStock) {
                toast.error('Sản phẩm này đã hết hàng tại kho đã chọn.');
                return;
            }
            const newCart: CartItem[] = [
                ...cart,
                {
                    ...part,
                    cart_quantity: 1,
                    selected_variant_id: defaultVariant?.id ?? null,
                    selected_variant_name: defaultVariant?.variant_name ?? 'Tiêu chuẩn',
                    unit_price: defaultVariant?.price ?? part.price,
                    manual_serials_text: '',
                    warranty_months: part.warranty_months || 12,
                },
            ];
            setCart(newCart);
            updateFormItems(newCart);
        }
    };

    const removeFromCart = (id: number) => {
        const newCart = cart.filter((i) => i.id !== id);
        setCart(newCart);
        updateFormItems(newCart);
    };

    const updateQuantity = (id: number, qty: number, parts: Part[]) => {
        if (qty < 1) return;
        const part = parts.find((p) => p.id === id);
        const warehouseStock = part?.warehouses.find((w) => w.id.toString() === selectedWarehouseId)?.stock || 0;

        if (qty > warehouseStock) {
            toast.error(`Không đủ tồn kho. Tối đa: ${warehouseStock}`);
            return;
        }

        const newCart = cart.map((i) => (i.id === id ? { ...i, cart_quantity: qty } : i));
        setCart(newCart);
        updateFormItems(newCart);
    };

    const changeVariant = (partId: number, variantId: number) => {
        const newCart = cart.map((i) => {
            if (i.id !== partId) return i;
            const v = i.variants?.find((opt) => opt.id === variantId);
            if (!v) return i;
            return {
                ...i,
                selected_variant_id: v.id,
                selected_variant_name: v.variant_name,
                unit_price: v.price,
            };
        });
        setCart(newCart);
        updateFormItems(newCart);
    };

    const updateManualSerials = (partId: number, text: string) => {
        const newCart = cart.map((i) => (i.id === partId ? { ...i, manual_serials_text: text } : i));
        setCart(newCart);
        updateFormItems(newCart);
    };

    const updateWarrantyMonths = (partId: number, months: number) => {
        const clamped = Math.min(120, Math.max(1, months || 1));
        const newCart = cart.map((i) => (i.id === partId ? { ...i, warranty_months: clamped } : i));
        setCart(newCart);
        updateFormItems(newCart);
    };

    const totalAmount = cart.reduce((sum, item) => sum + parseFloat(item.unit_price || item.price) * item.cart_quantity, 0);

    const submitOrder = (onSuccess?: () => void) => {
        post(route('retail.store'), {
            onSuccess: () => {
                if (onSuccess) onSuccess();
            },
        });
    };

    return {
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
        submitOrder,
    };
}
