<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable([
    'part_id',
    'sku',
    'variant_name',
    'attributes',
    'price',
    'original_price',
    'cost_price',
    'image_url',
    'is_default',
    'is_active',
    'is_serialized',
])]
class PartVariant extends Model
{
    use SoftDeletes;

    protected function casts(): array
    {
        return [
            'attributes' => 'array',
            'price' => 'decimal:2',
            'original_price' => 'decimal:2',
            'cost_price' => 'decimal:2',
            'is_default' => 'boolean',
            'is_active' => 'boolean',
            'is_serialized' => 'boolean',
        ];
    }

    public function part(): BelongsTo
    {
        return $this->belongsTo(Part::class);
    }

    public function warehouses(): BelongsToMany
    {
        return $this->belongsToMany(Warehouse::class, 'part_variant_warehouse')
            ->withPivot('stock', 'min_stock_level')
            ->withTimestamps();
    }
}
