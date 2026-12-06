<?php

namespace App\Repositories\Contracts;

use App\Models\Part;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface PartRepositoryInterface
{
    /**
     * Get paginated parts with optional search
     */
    public function getPaginatedParts(?string $search, int $perPage = 12, ?int $brandId = null, ?int $categoryId = null, ?int $warehouseId = null, ?string $priceRange = null, ?string $itemType = null): LengthAwarePaginator;

    /**
     * Get recent transactions across all parts
     */
    public function getRecentTransactions(int $limit = 10): Collection;

    /**
     * Get a single part with its transactions
     */
    public function getPartWithTransactions(Part $part): Part;
}
