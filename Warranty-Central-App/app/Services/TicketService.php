<?php

namespace App\Services;

use App\Models\Ticket;
use App\Models\TicketLog;
use App\Models\PartTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TicketService
{
    public function createTicket(array $data, int $creatorId): Ticket
    {
        return DB::transaction(function () use ($data, $creatorId) {
            // Generate ticket code
            $lastTicket = Ticket::orderBy('id', 'desc')->first();
            $nextId = $lastTicket ? $lastTicket->id + 1 : 1;
            $ticketCode = 'TCK-' . str_pad($nextId, 6, '0', STR_PAD_LEFT);

            $ticket = Ticket::create([
                'ticket_code' => $ticketCode,
                'type' => $data['type'],
                'customer_id' => $data['customer_id'],
                'device_name' => $data['device_name'],
                'device_serial' => $data['device_serial'] ?? null,
                'condition_received' => $data['condition_received'] ?? null,
                'issue_description' => $data['issue_description'],
                'estimated_cost' => $data['estimated_cost'] ?? 0,
                'received_images' => $data['received_images'] ?? null,
                'status' => 'pending'
            ]);

            // Assign users if any
            if (!empty($data['user_ids'])) {
                $ticket->users()->attach($data['user_ids']);
            }

            // Log creation
            $this->logAction($ticket->id, $creatorId, 'created', 'Đã tạo phiếu tiếp nhận mới');

            return $ticket;
        });
    }

    public function changeStatus(Ticket $ticket, string $newStatus, ?string $note, int $userId): void
    {
        DB::transaction(function () use ($ticket, $newStatus, $note, $userId) {
            $oldStatus = $ticket->status;
            
            if ($oldStatus === $newStatus) return;

            $ticket->status = $newStatus;
            
            if ($newStatus === 'completed' && $oldStatus !== 'completed') {
                $ticket->completed_at = now();
                $this->finalizeTicketCostsAndParts($ticket, $userId);
            }
            
            if ($newStatus === 'returned' && $oldStatus !== 'returned') {
                $ticket->returned_at = now();
            }

            $ticket->save();

            $logNote = "Trạng thái thay đổi từ '$oldStatus' sang '$newStatus'.";
            if ($note) {
                $logNote .= " Ghi chú: " . $note;
            }

            $this->logAction($ticket->id, $userId, 'status_changed', $logNote);
        });
    }
    
    public function updateCosts(Ticket $ticket, array $costs, int $userId): void
    {
        DB::transaction(function () use ($ticket, $costs, $userId) {
            $ticket->service_fee = $costs['service_fee'];
            if (isset($costs['estimated_cost'])) {
                $ticket->estimated_cost = $costs['estimated_cost'];
            }
            
            // Recalculate actual cost
            $partsCost = $ticket->parts()->sum(DB::raw('part_ticket.price * part_ticket.quantity'));
            $ticket->actual_cost = $partsCost + $ticket->service_fee;
            $ticket->save();
            
            $this->logAction($ticket->id, $userId, 'costs_updated', 'Đã cập nhật chi phí dịch vụ/báo giá');
        });
    }

    private function finalizeTicketCostsAndParts(Ticket $ticket, int $userId): void
    {
        // When ticket is completed, deduct parts from inventory if not already deducted
        // In a real scenario, you might deduct parts when they are added to the ticket.
        // For simplicity, we'll assume parts are just linked in part_ticket and deducted upon completion.
        
        $parts = $ticket->parts()->get();
        $totalPartsCost = 0;

        foreach ($parts as $part) {
            $quantity = $part->pivot->quantity;
            $price = $part->pivot->price;
            $totalPartsCost += ($quantity * $price);
            
            // Log part transaction
            PartTransaction::create([
                'part_id' => $part->id,
                'user_id' => $userId,
                'ticket_id' => $ticket->id,
                'type' => 'out',
                'quantity' => -$quantity,
                'description' => "Xuất linh kiện cho đơn sửa chữa #{$ticket->ticket_code}"
            ]);

            // Reduce stock
            $part->decrement('total_stock', $quantity);
            
            // Note: In a multi-warehouse setup, we'd need to know which warehouse to deduct from.
            // For now, we'll just deduct from the first warehouse that has stock, or generic total.
            // You might need a warehouse_id in part_ticket.
            $warehouseStock = DB::table('part_warehouse')
                ->where('part_id', $part->id)
                ->where('stock', '>=', $quantity)
                ->first();
                
            if ($warehouseStock) {
                DB::table('part_warehouse')
                    ->where('id', $warehouseStock->id)
                    ->decrement('stock', $quantity);
            }
        }

        $ticket->actual_cost = $totalPartsCost + $ticket->service_fee;
        $ticket->save();
    }

    public function logAction(int $ticketId, int $userId, string $action, ?string $note = null): void
    {
        TicketLog::create([
            'ticket_id' => $ticketId,
            'user_id' => $userId,
            'action' => $action,
            'note' => $note,
        ]);
    }
}
