<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class StorefrontReturnItem extends Model
{
    protected $fillable = [
        'storefront_return_id', 'order_detail_id', 'quantity', 'quantity_received',
        'quantity_restocked', 'quantity_defective', 'inspection_note',
    ];

    public function returnRequest(): BelongsTo
    {
        return $this->belongsTo(StorefrontReturn::class, 'storefront_return_id');
    }

    public function orderDetail(): BelongsTo
    {
        return $this->belongsTo(OrderDetail::class);
    }

    public function serials(): BelongsToMany
    {
        return $this->belongsToMany(PartSerial::class, 'storefront_return_serials')
            ->withPivot('condition')->withTimestamps();
    }
}
