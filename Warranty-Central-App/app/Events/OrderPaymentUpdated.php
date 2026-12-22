<?php

namespace App\Events;

use App\Models\Order;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OrderPaymentUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public string $orderCode;
    public string $paymentStatus;
    public float $paidAmount;
    public string $status;

    public function __construct(Order $order)
    {
        $this->orderCode = (string) $order->order_code;
        $this->paymentStatus = (string) $order->payment_status;
        $this->paidAmount = (float) ($order->paid_amount ?? 0);
        $this->status = (string) $order->status;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel('order.' . $this->orderCode),
        ];
    }

    public function broadcastAs(): string
    {
        return 'payment.updated';
    }

    public function broadcastWith(): array
    {
        return [
            'order_code' => $this->orderCode,
            'payment_status' => $this->paymentStatus,
            'paid_amount' => $this->paidAmount,
            'status' => $this->status,
        ];
    }
}
