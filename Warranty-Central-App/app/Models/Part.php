<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['sku', 'name', 'brand_id', 'category_id', 'description', 'image_url', 'price', 'cost_price', 'min_stock_level'])]
class Part extends Model
{
    public function tickets(): BelongsToMany
    {
        return $this->belongsToMany(Ticket::class)
                    ->withPivot('quantity', 'price')
                    ->withTimestamps();
    }

    public function warehouses(): BelongsToMany
    {
        return $this->belongsToMany(Warehouse::class)->withPivot('stock')->withTimestamps();
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(PartTransaction::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    protected static function booted(): void
    {
        static::creating(function (Part $part) {
            if (empty($part->sku)) {
                $brandName = $part->brand ? $part->brand->name : 'GEN';
                $brandPrefix = strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $brandName), 0, 3));
                // Pad to 3 chars if brand is too short
                $brandPrefix = str_pad($brandPrefix, 3, 'X');
                
                $dateString = date('Ymd');
                $randomString = strtoupper(\Illuminate\Support\Str::random(4));
                
                $part->sku = "{$brandPrefix}-{$dateString}-{$randomString}";
            }
        });
    }
}
