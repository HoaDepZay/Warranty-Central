<?php

namespace App\Repositories\Eloquent;

use App\Models\Ticket;
use App\Models\TicketLog;
use App\Repositories\Contracts\TicketRepositoryInterface;
use Illuminate\Pagination\LengthAwarePaginator;

class TicketRepository implements TicketRepositoryInterface
{
    protected $model;

    public function __construct(Ticket $model)
    {
        $this->model = $model;
    }

    public function getTicketsWithFilters(array $filters = [], int $perPage = 10): LengthAwarePaginator
    {
        $query = $this->model->with(['customer', 'users']);

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('ticket_code', 'like', "%{$search}%")
                  ->orWhere('device_name', 'like', "%{$search}%")
                  ->orWhere('device_serial', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($cq) use ($search) {
                      $cq->where('name', 'like', "%{$search}%")
                         ->orWhere('phone', 'like', "%{$search}%");
                  });
            });
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['type'])) {
            $query->where('type', $filters['type']);
        }

        if (!empty($filters['user_id'])) {
            $query->whereHas('users', function ($uq) use ($filters) {
                $uq->where('users.id', $filters['user_id']);
            });
        }

        return $query->latest()->paginate($perPage);
    }

    public function findByIdWithRelations(int $id, array $relations = []): ?Ticket
    {
        return $this->model->with($relations)->findOrFail($id);
    }

    public function create(array $data): Ticket
    {
        return $this->model->create($data);
    }

    public function update(int $id, array $data): bool
    {
        $ticket = $this->model->findOrFail($id);
        return $ticket->update($data);
    }

    public function attachParts(int $id, array $parts): void
    {
        $ticket = $this->model->findOrFail($id);
        $ticket->parts()->syncWithoutDetaching($parts);
    }

    public function logActivity(int $ticketId, int $userId, string $note): void
    {
        TicketLog::create([
            'ticket_id' => $ticketId,
            'user_id'   => $userId,
            'note'      => $note,
        ]);
    }

    public function getAvailableParts(): \Illuminate\Database\Eloquent\Collection
    {
        return \App\Models\Part::with(['unit', 'category', 'brand', 'warehouses'])
            ->where('is_active', true)
            ->where('is_repairable', true)
            ->whereHas('warehouses', fn($q) => $q->where('part_warehouse.stock', '>', 0))
            ->get();
    }
}
