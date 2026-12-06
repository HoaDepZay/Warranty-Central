<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PartSerial extends Model
{
    protected $fillable = [
        'part_id',
        'warehouse_id',
        'serial_number',
        'status',
        'ticket_id',
        'supplier_id',
        'customer_id',
        'owner_name',
        'owner_phone',
        'sold_order_id',
        'warranty_started_at',
        'warranty_expires_at',
    ];

    protected $casts = [
        'warranty_started_at' => 'datetime',
        'warranty_expires_at' => 'datetime',
    ];

    public function part(): BelongsTo
    {
        return $this->belongsTo(Part::class);
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class);
    }

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function soldOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'sold_order_id');
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(Ticket::class, 'part_serial_id');
    }

    public function orderDetails(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(OrderDetail::class, 'part_serial_order_detail')
            ->withPivot('warranty_started_at', 'warranty_expires_at', 'returned_at')->withTimestamps();
    }
}
