<?php

namespace App\Repositories\Eloquent;

use App\Models\Part;
use App\Models\PartTransaction;
use App\Repositories\Contracts\PartRepositoryInterface;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class PartRepository implements PartRepositoryInterface
{
    public function getPaginatedParts(?string $search, int $perPage = 10): LengthAwarePaginator
    {
        return Part::query()
            ->when($search, function ($query, $search) {
                $query->where('name', 'like', "%{$search}%")
                      ->orWhere('sku', 'like', "%{$search}%");
            })
            ->latest()
            ->paginate($perPage)
            ->withQueryString();
    }

    public function getRecentTransactions(int $limit = 10): Collection
    {
        return PartTransaction::with(['part', 'user', 'ticket'])
            ->latest()
            ->take($limit)
            ->get();
    }

    public function getPartWithTransactions(Part $part): Part
    {
        $part->load(['transactions' => function ($query) {
            $query->with(['user', 'ticket'])->latest();
        }]);

        return $part;
    }
}
