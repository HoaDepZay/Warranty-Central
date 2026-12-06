<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StorefrontReturn extends Model
{
    protected $fillable = [
        'return_code', 'order_id', 'customer_account_id', 'status', 'reason', 'staff_note',
        'approved_by', 'approved_at', 'received_at', 'refund_amount', 'refund_method',
        'refund_reference', 'refunded_by', 'refunded_at',
    ];

    protected function casts(): array
    {
        return [
            'approved_at' => 'datetime', 'received_at' => 'datetime', 'refunded_at' => 'datetime',
            'refund_amount' => 'decimal:2',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function customerAccount(): BelongsTo
    {
        return $this->belongsTo(CustomerAccount::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(StorefrontReturnItem::class);
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function refundRecorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'refunded_by');
    }
}
