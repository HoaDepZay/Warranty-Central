<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StorefrontSetting extends Model
{
    protected $fillable = [
        'online_warehouse_id', 'shipping_fee', 'return_window_days', 'bank_name', 'sepay_bank_code', 'bank_account_name', 'bank_account_number', 'sepay_api_key', 'sepay_enabled',
    ];

    protected function casts(): array
    {
        return ['shipping_fee' => 'decimal:2', 'return_window_days' => 'integer', 'sepay_enabled' => 'boolean'];
    }

    public function onlineWarehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class, 'online_warehouse_id');
    }
}
