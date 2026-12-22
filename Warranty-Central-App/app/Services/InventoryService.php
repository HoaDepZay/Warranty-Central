<?php

namespace App\Services;

use App\Models\Part;
use App\Repositories\Contracts\PartRepositoryInterface;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class InventoryService
{
    public function __construct(
        protected PartRepositoryInterface $partRepository
    ) {}

    /**
     * Lấy danh sách linh kiện có phân trang và tìm kiếm
     */
    public function getPartsList(?string $search, int $perPage = 12, ?int $brandId = null, ?int $categoryId = null, ?int $warehouseId = null, ?string $priceRange = null, ?string $itemType = null): LengthAwarePaginator
    {
        return $this->partRepository->getPaginatedParts($search, $perPage, $brandId, $categoryId, $warehouseId, $priceRange, $itemType);
    }

    /**
     * Lấy 10 giao dịch gần nhất
     */
    public function getRecentTransactions(int $limit = 10): Collection
    {
        return $this->partRepository->getRecentTransactions($limit);
    }

    /**
     * Lấy chi tiết linh kiện kèm lịch sử giao dịch
     */
    public function getPartDetails(Part $part): Part
    {
        return $this->partRepository->getPartWithTransactions($part);
    }

    /**
     * Thực hiện nghiệp vụ nhập, xuất, chuyển kho
     */
    public function adjustStock(Part $part, array $data, int $userId): void
    {
        \Illuminate\Support\Facades\DB::transaction(function () use ($part, $data, $userId) {
            $type = $data['type'];
            $qty = (int) $data['quantity'];
            $fromWarehouseId = $data['warehouse_id'];

            if ($type === 'in') {
                $this->updateWarehouseStock($part, $fromWarehouseId, $qty);
            } elseif ($type === 'out' || $type === 'adjustment') {
                $this->updateWarehouseStock($part, $fromWarehouseId, -$qty);
            } elseif ($type === 'transfer') {
                $toWarehouseId = $data['to_warehouse_id'];
                // Deduct from source
                $this->updateWarehouseStock($part, $fromWarehouseId, -$qty);
                // Add to destination
                $this->updateWarehouseStock($part, $toWarehouseId, $qty);
            }

            // Record transaction
            \App\Models\PartTransaction::create([
                'part_id' => $part->id,
                'user_id' => $userId,
                'warehouse_id' => $fromWarehouseId,
                'to_warehouse_id' => $data['to_warehouse_id'] ?? null,
                'type' => $type,
                'quantity' => ($type === 'out' || $type === 'adjustment') ? -$qty : $qty, // transfer quantity is usually logged as positive
                'description' => $data['description'] ?? null,
                'supplier_id' => $data['supplier_id'] ?? null,
            ]);
        });
    }

    private function updateWarehouseStock(Part $part, int $warehouseId, int $changeQty): void
    {
        $existing = $part->warehouses()->where('warehouse_id', $warehouseId)->first();
        if ($existing) {
            $newStock = $existing->pivot->stock + $changeQty;
            if ($newStock < 0) {
                throw new \Exception("Stock in warehouse cannot be negative.");
            }
            $part->warehouses()->updateExistingPivot($warehouseId, ['stock' => $newStock]);
        } else {
            if ($changeQty < 0) {
                throw new \Exception("Cannot deduct stock from a warehouse with 0 stock.");
            }
            $newStock = $changeQty;
            $part->warehouses()->attach($warehouseId, ['stock' => $newStock]);
        }

        // Keep default/single variant warehouse stock in sync when adjusting overall part stock
        $activeVariants = $part->variants()->where('is_active', true)->get();
        if ($activeVariants->count() === 1) {
            $variant = $activeVariants->first();
            $vw = \Illuminate\Support\Facades\DB::table('part_variant_warehouse')
                ->where('part_variant_id', $variant->id)
                ->where('warehouse_id', $warehouseId)
                ->first();
            if ($vw) {
                \Illuminate\Support\Facades\DB::table('part_variant_warehouse')
                    ->where('id', $vw->id)
                    ->update(['stock' => $newStock, 'updated_at' => now()]);
            } else {
                \Illuminate\Support\Facades\DB::table('part_variant_warehouse')->insert([
                    'part_variant_id' => $variant->id,
                    'warehouse_id' => $warehouseId,
                    'stock' => $newStock,
                    'min_stock_level' => 2,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        Part::bumpCatalogCache();
        try {
            $part->searchable();
        } catch (\Throwable) {
            // Keep stock adjustment resilient if Meilisearch is offline
        }
    }

    /**
     * Thực hiện chuyển nhiều linh kiện cùng lúc (Phiếu chuyển kho)
     */
    public function createBatchTransfer(array $data, int $userId): \App\Models\StockTransfer
    {
        return \Illuminate\Support\Facades\DB::transaction(function () use ($data, $userId) {
            $transferCode = 'TRF-' . date('Ymd') . '-' . strtoupper(\Illuminate\Support\Str::random(4));

            $transfer = \App\Models\StockTransfer::create([
                'transfer_code' => $transferCode,
                'from_warehouse_id' => $data['from_warehouse_id'],
                'to_warehouse_id' => $data['to_warehouse_id'],
                'user_id' => $userId,
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $item) {
                $part = \App\Models\Part::findOrFail($item['part_id']);
                $qty = (int)$item['quantity'];

                // Deduct from source
                $this->updateWarehouseStock($part, $data['from_warehouse_id'], -$qty);
                // Add to destination
                $this->updateWarehouseStock($part, $data['to_warehouse_id'], $qty);

                // Save transfer item
                $transfer->items()->create([
                    'part_id' => $part->id,
                    'quantity' => $qty,
                ]);

                // Record in part_transactions
                \App\Models\PartTransaction::create([
                    'part_id' => $part->id,
                    'user_id' => $userId,
                    'warehouse_id' => $data['from_warehouse_id'],
                    'to_warehouse_id' => $data['to_warehouse_id'],
                    'type' => 'transfer',
                    'quantity' => $qty,
                    'description' => "[BATCH TRANSFER] {$transferCode}" . (!empty($data['notes']) ? " - {$data['notes']}" : ""),
                ]);
            }

            return $transfer;
        });
    }
}
