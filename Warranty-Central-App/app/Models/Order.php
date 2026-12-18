<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['order_code', 'guest_token', 'customer_id', 'user_id', 'warehouse_id', 'total_amount', 'paid_amount', 'status', 'address', 'notes', 'channel', 'payment_method', 'payment_status', 'shipping_fee', 'shipping_name', 'shipping_phone', 'shipping_email', 'completed_at', 'qr_expires_at'])]
class Order extends Model
{
    protected function casts(): array
    {
        return ['total_amount' => 'decimal:2', 'paid_amount' => 'decimal:2', 'shipping_fee' => 'decimal:2', 'completed_at' => 'datetime', 'qr_expires_at' => 'datetime'];
    }

    public function remainingAmount(): float
    {
        return max(0.0, round((float) $this->total_amount - (float) ($this->paid_amount ?? 0), 2));
    }

    public function applyPayment(float $amount, ?string $noteAppend = null): void
    {
        $total = (float) $this->total_amount;
        $newPaid = max(0.0, round((float) ($this->paid_amount ?? 0) + $amount, 2));

        $newStatus = $newPaid >= $total
            ? 'paid'
            : ($newPaid > 0 ? 'partial' : 'pending');

        $this->update([
            'paid_amount' => min($newPaid, max($total, $newPaid)),
            'payment_status' => $newStatus,
            'notes' => $noteAppend ? trim(($this->notes ?? '') . "\n" . $noteAppend) : $this->notes,
        ]);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function orderDetails(): HasMany
    {
        return $this->hasMany(OrderDetail::class);
    }

    public function partTransactions(): HasMany
    {
        return $this->hasMany(PartTransaction::class);
    }

    public function storefrontReturns(): HasMany
    {
        return $this->hasMany(StorefrontReturn::class);
    }
}
