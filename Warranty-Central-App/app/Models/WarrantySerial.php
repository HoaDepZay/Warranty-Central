<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Laravel\Scout\Searchable;

#[Fillable([
    'serial_number',
    'order_id',
    'order_code',
    'customer_id',
    'customer_code',
    'customer_name',
    'customer_phone',
    'part_id',
    'part_variant_id',
    'part_serial_id',
    'device_name',
    'variant_name',
    'warranty_months',
    'entry_date',
    'warranty_started_at',
    'warranty_expires_at',
    'status',
    'created_by',
    'notes',
])]
class WarrantySerial extends Model
{
    use Searchable;

    public function toSearchableArray(): array
    {
        return [
            'id' => (int) $this->id,
            'serial_number' => (string) $this->serial_number,
            'order_code' => (string) ($this->order_code ?? ''),
            'customer_code' => (string) ($this->customer_code ?? ''),
            'customer_name' => (string) ($this->customer_name ?? ''),
            'customer_phone' => (string) ($this->customer_phone ?? ''),
            'device_name' => (string) ($this->device_name ?? ''),
            'status' => (string) ($this->status ?? 'active'),
            'warranty_expires_at_ts' => $this->warranty_expires_at?->timestamp ?? 0,
            'created_at_ts' => $this->created_at?->timestamp ?? 0,
        ];
    }
    protected function casts(): array
    {
        return [
            'warranty_months' => 'integer',
            'entry_date' => 'date:Y-m-d',
            'warranty_started_at' => 'datetime',
            'warranty_expires_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function part(): BelongsTo
    {
        return $this->belongsTo(Part::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(PartVariant::class, 'part_variant_id');
    }

    public function partSerial(): BelongsTo
    {
        return $this->belongsTo(PartSerial::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
