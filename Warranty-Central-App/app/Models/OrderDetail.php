<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['order_id', 'part_id', 'part_variant_id', 'part_name', 'variant_name', 'sku', 'quantity', 'unit_price', 'subtotal', 'warranty_months'])]
class OrderDetail extends Model
{
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function part(): BelongsTo
    {
        return $this->belongsTo(Part::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(PartVariant::class, 'part_variant_id');
    }

    public function serials(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(PartSerial::class, 'part_serial_order_detail')
            ->withPivot('warranty_started_at', 'warranty_expires_at', 'returned_at')->withTimestamps();
    }
}
