<?php

namespace App\Mail;

use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class OrderStatusMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public Order $order,
        public string $eventType = 'placed' // 'placed' | 'status_changed' | 'completed'
    ) {
        $this->order->loadMissing('orderDetails');
    }

    public function envelope(): Envelope
    {
        $subject = match ($this->eventType) {
            'completed' => "[Warranty Store] Đơn hàng {$this->order->order_code} đã giao hoàn tất & kích hoạt bảo hành",
            'status_changed' => "[Warranty Store] Cập nhật trạng thái đơn hàng {$this->order->order_code}",
            default => "[Warranty Store] Đặt hàng thành công đơn {$this->order->order_code}",
        };

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.order-status',
        );
    }
}
