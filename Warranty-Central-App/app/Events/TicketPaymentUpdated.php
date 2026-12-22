<?php

namespace App\Events;

use App\Models\Ticket;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class TicketPaymentUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $ticketCode;
    public string $paymentStatus;
    public string $paymentMethod;
    public string $status;

    public function __construct(Ticket $ticket)
    {
        $this->ticketCode = (string) $ticket->ticket_code;
        $this->paymentStatus = (string) ($ticket->payment_status ?? 'unpaid');
        $this->paymentMethod = (string) ($ticket->payment_method ?? '');
        $this->status = (string) $ticket->status;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel('ticket.' . $this->ticketCode),
        ];
    }

    public function broadcastAs(): string
    {
        return 'payment.updated';
    }

    public function broadcastWith(): array
    {
        return [
            'ticket_code' => $this->ticketCode,
            'payment_status' => $this->paymentStatus,
            'payment_method' => $this->paymentMethod,
            'status' => $this->status,
        ];
    }
}
