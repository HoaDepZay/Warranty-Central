<?php

namespace App\Repositories\Eloquent;

use App\Models\Part;
use App\Models\PartTransaction;
use App\Repositories\Contracts\PartRepositoryInterface;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class PartRepository implements PartRepositoryInterface
{
    public function getPaginatedParts(?string $search, int $perPage = 12, ?int $brandId = null, ?int $categoryId = null, ?int $warehouseId = null, ?string $priceRange = null, ?string $itemType = null): LengthAwarePaginator
    {
        return Part::query()
            ->with(['brand', 'category', 'unit', 'supplier', 'primaryImage'])
            ->withSum('warehouses as total_stock', 'part_warehouse.stock')
            ->when($search, function ($query, $search) {
                $query->where(function($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->when($brandId, fn($q) => $q->where('brand_id', $brandId))
            ->when($categoryId, fn($q) => $q->where('category_id', $categoryId))
            ->when($itemType, fn($q) => $q->where('item_type', $itemType))
            ->when($warehouseId, function($query, $wId) {
                $query->whereHas('warehouses', function($q) use ($wId) {
                    $q->where('warehouses.id', $wId);
                });
            })
            ->when($priceRange, function($query, $range) {
                if ($range === '0-1m') $query->where('price', '<', 1000000);
                if ($range === '1m-5m') $query->whereBetween('price', [1000000, 5000000]);
                if ($range === '5m+') $query->where('price', '>=', 5000000);
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();
    }

    public function getRecentTransactions(int $limit = 10): Collection
    {
        return PartTransaction::with(['part', 'user', 'ticket', 'warehouse', 'toWarehouse'])
            ->latest()
            ->take($limit)
            ->get();
    }

    public function getPartWithTransactions(Part $part): Part
    {
        $part->load([
            'brand', 'category', 'warehouses', 'unit', 'supplier', 'images', 'primaryImage',
            'transactions' => function ($query) {
                $query->with(['user', 'ticket', 'warehouse', 'toWarehouse'])->latest();
            }
        ]);

        return $part;
    }
}
