<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['sku', 'name', 'image_url', 'price', 'cost_price', 'stock', 'min_stock_level'])]
class Part extends Model
{
    public function tickets(): BelongsToMany
    {
        return $this->belongsToMany(Ticket::class)
                    ->withPivot('quantity', 'price')
                    ->withTimestamps();
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(PartTransaction::class);
    }
}
