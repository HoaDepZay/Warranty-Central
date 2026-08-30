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
    public function getPartsList(?string $search, int $perPage = 10): LengthAwarePaginator
    {
        return $this->partRepository->getPaginatedParts($search, $perPage);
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
}
