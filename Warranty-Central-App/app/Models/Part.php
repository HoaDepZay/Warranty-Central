<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable(['sku', 'name', 'brand_id', 'category_id', 'unit_id', 'supplier_id', 'description', 'price', 'original_price', 'cost_price', 'min_stock_level', 'is_active', 'is_published', 'is_serialized', 'has_variants', 'item_type', 'is_sellable', 'is_repairable', 'warranty_months', 'condition_label', 'specifications', 'highlights'])]
class Part extends Model
{
    use SoftDeletes;

    protected $casts = [
        'is_active' => 'boolean',
        'is_published' => 'boolean',
        'is_serialized' => 'boolean',
        'has_variants' => 'boolean',
        'is_sellable' => 'boolean',
        'is_repairable' => 'boolean',
        'specifications' => 'array',
        'highlights' => 'array',
    ];

    protected $appends = ['image_url'];

    public function variants(): HasMany
    {
        return $this->hasMany(PartVariant::class)->orderByDesc('is_default')->orderBy('id');
    }

    public function activeVariants(): HasMany
    {
        return $this->hasMany(PartVariant::class)->where('is_active', true)->orderByDesc('is_default')->orderBy('id');
    }

    public function images(): HasMany
    {
        return $this->hasMany(PartImage::class);
    }

    public function primaryImage(): HasOne
    {
        return $this->hasOne(PartImage::class)->where('is_primary', true);
    }

    public function getImageUrlAttribute()
    {
        return $this->primaryImage ? $this->primaryImage->image_url : null;
    }

    public function tickets(): BelongsToMany
    {
        return $this->belongsToMany(Ticket::class)
                    ->withPivot('quantity', 'price')
                    ->withTimestamps();
    }

    public function warehouses(): BelongsToMany
    {
        return $this->belongsToMany(Warehouse::class)->withPivot('stock', 'rack_location', 'min_stock_level')->withTimestamps();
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

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class);
    }

    public function serials(): HasMany
    {
        return $this->hasMany(PartSerial::class);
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
