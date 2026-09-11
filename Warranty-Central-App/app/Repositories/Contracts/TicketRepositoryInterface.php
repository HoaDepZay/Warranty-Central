<?php

namespace App\Repositories\Contracts;

use App\Models\Ticket;
use Illuminate\Pagination\LengthAwarePaginator;

interface TicketRepositoryInterface
{
    /**
     * Get all tickets with filters
     */
    public function getTicketsWithFilters(array $filters = [], int $perPage = 10): LengthAwarePaginator;

    /**
     * Find a ticket by ID with relationships
     */
    public function findByIdWithRelations(int $id, array $relations = []): ?Ticket;

    /**
     * Create a new ticket
     */
    public function create(array $data): Ticket;

    /**
     * Update an existing ticket
     */
    public function update(int $id, array $data): bool;

    /**
     * Attach parts to a ticket
     */
    public function attachParts(int $id, array $parts): void;
    
    /**
     * Log ticket activity
     */
    public function logActivity(int $ticketId, int $userId, string $note): void;

    /**
     * Get parts that have stock in any warehouse
     */
    public function getAvailableParts(): \Illuminate\Database\Eloquent\Collection;
}
