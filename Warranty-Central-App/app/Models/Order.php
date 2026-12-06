<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['order_code', 'customer_id', 'user_id', 'warehouse_id', 'total_amount', 'status', 'address', 'notes', 'channel', 'payment_method', 'payment_status', 'shipping_fee', 'shipping_name', 'shipping_phone', 'shipping_email', 'completed_at', 'qr_expires_at'])]
class Order extends Model
{
    protected function casts(): array
    {
        return ['total_amount' => 'decimal:2', 'shipping_fee' => 'decimal:2', 'completed_at' => 'datetime', 'qr_expires_at' => 'datetime'];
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
