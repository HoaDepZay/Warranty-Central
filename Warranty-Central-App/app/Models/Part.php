<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Laravel\Scout\Searchable;

#[Fillable(['sku', 'name', 'brand_id', 'category_id', 'unit_id', 'supplier_id', 'description', 'price', 'original_price', 'cost_price', 'min_stock_level', 'is_active', 'is_published', 'is_serialized', 'has_variants', 'item_type', 'is_sellable', 'is_repairable', 'warranty_months', 'condition_label', 'specifications', 'highlights'])]
class Part extends Model
{
    use SoftDeletes, Searchable;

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

    public static function bumpCatalogCache(): void
    {
        $next = ((int) \Illuminate\Support\Facades\Cache::get('sf_catalog_version', 1)) + 1;
        \Illuminate\Support\Facades\Cache::forever('sf_catalog_version', $next);
    }

    public function shouldBeSearchable(): bool
    {
        return (bool) ($this->is_active && $this->is_sellable && $this->is_published);
    }

    public function toSearchableArray(): array
    {
        $warehouseId = StorefrontSetting::query()->value('online_warehouse_id') ?: 0;
        $stock = (int) ($this->warehouses()->where('warehouses.id', $warehouseId)->first()?->pivot?->stock ?? 0);
        $price = (float) $this->price;
        $orig = $this->original_price ? (float) $this->original_price : 0.0;
        $discountRatio = ($orig > $price && $price > 0) ? round(($orig - $price) / $orig, 4) : 0.0;

        return [
            'id' => (int) $this->id,
            'sku' => (string) $this->sku,
            'name' => (string) $this->name,
            'brand_id' => $this->brand_id ? (int) $this->brand_id : null,
            'category_id' => $this->category_id ? (int) $this->category_id : null,
            'item_type' => (string) $this->item_type,
            'price' => $price,
            'discount_ratio' => $discountRatio,
            'in_stock' => $stock > 0,
            'online_stock' => $stock,
            'created_at_ts' => $this->created_at?->timestamp ?? 0,
        ];
    }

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

        static::saved(fn () => static::bumpCatalogCache());
        static::deleted(fn () => static::bumpCatalogCache());
    }
}
