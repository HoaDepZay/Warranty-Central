<?php

namespace App\Services;

use App\Models\Ticket;
use App\Models\TicketLog;
use App\Models\PartTransaction;
use App\Repositories\Contracts\TicketRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TicketService
{
    protected $ticketRepository;

    public function __construct(TicketRepositoryInterface $ticketRepository)
    {
        $this->ticketRepository = $ticketRepository;
    }

    public function createTicket(array $data, int $creatorId): Ticket
    {
        return DB::transaction(function () use ($data, $creatorId) {
            // Generate ticket code
            // In a real app, you might want to use a sequence generator, but for now we'll do this
            $lastTicket = DB::table('tickets')->orderBy('id', 'desc')->first();
            $nextId = $lastTicket ? $lastTicket->id + 1 : 1;
            $ticketCode = 'TCK-' . str_pad($nextId, 6, '0', STR_PAD_LEFT);

            $data['ticket_code'] = $ticketCode;
            $data['status'] = 'pending';
            
            // Extract lead and technicians
            $leadId = $data['lead_id'];
            $technicianIds = $data['technician_ids'] ?? [];
            
            unset($data['lead_id'], $data['technician_ids']);
            
            $ticket = $this->ticketRepository->create($data);

            // Assign lead
            $syncData = [
                $leadId => ['role' => 'lead']
            ];
            
            // Assign technicians
            foreach ($technicianIds as $id) {
                if ($id != $leadId) {
                    $syncData[$id] = ['role' => 'technician'];
                }
            }
            
            $ticket->users()->sync($syncData);

            // Log creation
            $this->logAction($ticket->id, $creatorId, 'created', 'Đã tạo phiếu tiếp nhận mới');

            // Gửi thông báo cho nhân sự được phân công
            $notificationService = app(\App\Services\NotificationService::class);
            $creator = \App\Models\User::find($creatorId);

            $leadUser = \App\Models\User::find($leadId);
            if ($leadUser && $leadUser->id !== $creatorId) {
                $notificationService->notifyTicketAssigned($ticket, $leadUser, 'lead', $creator);
            }
            foreach ($technicianIds as $id) {
                if ($id != $leadId && $id != $creatorId) {
                    $techUser = \App\Models\User::find($id);
                    if ($techUser) {
                        $notificationService->notifyTicketAssigned($ticket, $techUser, 'technician', $creator);
                    }
                }
            }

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
            // Note: In a multi-warehouse setup, we'd need to know which warehouse to deduct from.
            // For now, we'll just deduct from the first warehouse that has stock.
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

    public function addMembers(Ticket $ticket, array $userIds, int $authUserId): void
    {
        $ticket->users()->syncWithoutDetaching($userIds);
        $this->logAction($ticket->id, $authUserId, 'member_added', 'Đã thêm thành viên vào đơn');

        $notificationService = app(\App\Services\NotificationService::class);
        $creator = \App\Models\User::find($authUserId);
        foreach ($userIds as $id) {
            if ($id != $authUserId) {
                $user = \App\Models\User::find($id);
                if ($user) {
                    $notificationService->notifyTicketAssigned($ticket, $user, 'technician', $creator);
                }
            }
        }
    }

    public function removeMember(Ticket $ticket, int $userId, int $authUserId): void
    {
        $ticket->users()->detach($userId);
        $this->logAction($ticket->id, $authUserId, 'member_removed', 'Đã gỡ một thành viên khỏi đơn');
    }

    public function createMessage(Ticket $ticket, array $data, int $authUserId)
    {
        return $ticket->messages()->create([
            'user_id' => $authUserId,
            'message' => $data['message'],
            'attachments' => $data['attachments'] ?? null,
        ]);
    }
}
