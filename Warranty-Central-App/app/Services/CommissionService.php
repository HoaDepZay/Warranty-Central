<?php

namespace App\Services;

use App\Models\Ticket;
use App\Models\TicketCommission;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CommissionService
{
    /**
     * Tự động tính & ghi nhận hoa hồng/phụ cấp cho Trưởng ticket và KTV khi ticket hoàn tất.
     * Quy tắc:
     * - Ticket Bảo hành (warranty / warranty_onsite): nhận phụ cấp cố định theo ca (`warranty_bonus`, onsite +20.000đ).
     * - Ticket Sửa chữa (repair / repair_onsite): tính theo % hoa hồng (`commission_rate`) trên `service_fee`.
     *   Nếu có cả Lead và KTV khác: Lead hưởng 60% tổng quỹ, các KTV chia đều 40% còn lại.
     */
    public function calculateForTicket(Ticket $ticket): void
    {
        if (! in_array($ticket->status, ['completed', 'returned'], true)) {
            return;
        }

        $ticket->loadMissing('users');
        if ($ticket->users->isEmpty()) {
            return;
        }

        $periodMonth = ($ticket->completed_at ?? now())->format('Y-m');
        $isWarranty = in_array($ticket->type, [Ticket::TYPE_WARRANTY, Ticket::TYPE_WARRANTY_ONSITE], true);
        $isOnsite = in_array($ticket->type, [Ticket::TYPE_WARRANTY_ONSITE, Ticket::TYPE_REPAIR_ONSITE], true);

        DB::transaction(function () use ($ticket, $periodMonth, $isWarranty, $isOnsite): void {
            $members = $ticket->users;
            $lead = $members->firstWhere('pivot.role', 'lead');
            $techs = $members->filter(fn ($u) => ($u->pivot->role ?? '') !== 'lead');

            if ($isWarranty) {
                $onsiteExtra = $isOnsite ? 20000 : 0;
                foreach ($members as $member) {
                    $bonus = (float) ($member->warranty_bonus ?: 50000) + $onsiteExtra;
                    TicketCommission::query()->updateOrCreate(
                        ['ticket_id' => $ticket->id, 'user_id' => $member->id],
                        [
                            'role' => $member->pivot->role ?? 'technician',
                            'ticket_type' => $ticket->type,
                            'revenue_base' => 0,
                            'commission_rate' => 0,
                            'amount' => $bonus,
                            'period_month' => $periodMonth,
                            'note' => 'Phụ cấp xử lý ca bảo hành' . ($isOnsite ? ' tại nhà' : ''),
                        ]
                    );
                }

                return;
            }

            $serviceFee = (float) $ticket->service_fee;
            $leadRate = (float) ($lead?->commission_rate ?: 10);
            $totalPool = round($serviceFee * ($leadRate / 100), 0);

            if ($lead && $techs->isEmpty()) {
                TicketCommission::query()->updateOrCreate(
                    ['ticket_id' => $ticket->id, 'user_id' => $lead->id],
                    [
                        'role' => 'lead',
                        'ticket_type' => $ticket->type,
                        'revenue_base' => $serviceFee,
                        'commission_rate' => $leadRate,
                        'amount' => $totalPool,
                        'period_month' => $periodMonth,
                        'note' => 'Hoa hồng sửa chữa (đảm nhận toàn bộ)',
                    ]
                );

                return;
            }

            if ($lead && $techs->isNotEmpty()) {
                $leadAmount = round($totalPool * 0.6, 0);
                TicketCommission::query()->updateOrCreate(
                    ['ticket_id' => $ticket->id, 'user_id' => $lead->id],
                    [
                        'role' => 'lead',
                        'ticket_type' => $ticket->type,
                        'revenue_base' => $serviceFee,
                        'commission_rate' => round($leadRate * 0.6, 2),
                        'amount' => $leadAmount,
                        'period_month' => $periodMonth,
                        'note' => 'Hoa hồng Trưởng ticket (60% quỹ)',
                    ]
                );

                $techShare = round(($totalPool - $leadAmount) / $techs->count(), 0);
                $techRate = round(($leadRate * 0.4) / $techs->count(), 2);
                foreach ($techs as $tech) {
                    TicketCommission::query()->updateOrCreate(
                        ['ticket_id' => $ticket->id, 'user_id' => $tech->id],
                        [
                            'role' => 'technician',
                            'ticket_type' => $ticket->type,
                            'revenue_base' => $serviceFee,
                            'commission_rate' => $techRate,
                            'amount' => $techShare,
                            'period_month' => $periodMonth,
                            'note' => 'Hoa hồng KTV phối hợp (40% quỹ chia đều)',
                        ]
                    );
                }
            } else {
                foreach ($members as $member) {
                    $rate = (float) ($member->commission_rate ?: 10);
                    $amount = round(($serviceFee * ($rate / 100)) / $members->count(), 0);
                    TicketCommission::query()->updateOrCreate(
                        ['ticket_id' => $ticket->id, 'user_id' => $member->id],
                        [
                            'role' => $member->pivot->role ?? 'technician',
                            'ticket_type' => $ticket->type,
                            'revenue_base' => $serviceFee,
                            'commission_rate' => round($rate / $members->count(), 2),
                            'amount' => $amount,
                            'period_month' => $periodMonth,
                            'note' => 'Hoa hồng KTV sửa chữa',
                        ]
                    );
                }
            }
        });
    }

    public function approve(TicketCommission $commission, User $approver): TicketCommission
    {
        if ($commission->status === 'pending') {
            $commission->update([
                'status' => 'approved',
                'approved_by' => $approver->id,
            ]);
        }

        return $commission->fresh(['ticket', 'user', 'approver']);
    }

    public function markPaid(TicketCommission $commission, User $approver): TicketCommission
    {
        $commission->update([
            'status' => 'paid',
            'approved_by' => $commission->approved_by ?? $approver->id,
            'paid_at' => now(),
        ]);

        return $commission->fresh(['ticket', 'user', 'approver']);
    }
}
