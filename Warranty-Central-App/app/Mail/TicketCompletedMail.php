<?php

namespace App\Mail;

use App\Models\Ticket;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TicketCompletedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Ticket $ticket,
        public string $portalUrl,
    ) {
        $this->ticket->loadMissing('customer');
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "[WarrantyStore] Thiết bị {$this->ticket->device_name} ({$this->ticket->ticket_code}) đã hoàn thành sửa chữa",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.ticket-completed',
        );
    }
}
