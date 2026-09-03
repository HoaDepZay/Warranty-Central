import { useMemo } from 'react';

interface Warehouse {
    id: number;
    name: string;
    location: string;
    pivot?: {
        stock: number;
    };
}

interface Part {
    min_stock_level: number;
    warehouses: Warehouse[];
}

export function useInventoryComputed(part: Part) {
    const totalStock = useMemo(() => {
        return part.warehouses.reduce((sum, w) => sum + (w.pivot?.stock || 0), 0);
    }, [part.warehouses]);

    const isOutOfStock = totalStock <= 0;
    const isLowStock = totalStock <= part.min_stock_level && !isOutOfStock;

    return {
        totalStock,
        isOutOfStock,
        isLowStock
    };
}
