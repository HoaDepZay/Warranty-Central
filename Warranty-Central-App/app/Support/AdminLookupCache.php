<?php

namespace App\Support;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Part;
use App\Models\Supplier;
use App\Models\Unit;
use App\Models\User;
use App\Models\Warehouse;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

class AdminLookupCache
{
    private const TTL_SECONDS = 900; // 15 minutes

    public static function brands(): Collection
    {
        return Cache::remember('admin_lookup_brands_v1', self::TTL_SECONDS, fn () => Brand::orderBy('name')->get());
    }

    public static function categories(): Collection
    {
        return Cache::remember('admin_lookup_categories_v1', self::TTL_SECONDS, fn () => Category::orderBy('name')->get());
    }

    public static function warehouses(): Collection
    {
        return Cache::remember('admin_lookup_warehouses_v1', self::TTL_SECONDS, fn () => Warehouse::orderBy('name')->get());
    }

    public static function units(): Collection
    {
        return Cache::remember('admin_lookup_units_v1', self::TTL_SECONDS, fn () => Unit::orderBy('name')->get());
    }

    public static function suppliers(): Collection
    {
        return Cache::remember('admin_lookup_suppliers_v1', self::TTL_SECONDS, fn () => Supplier::orderBy('name')->get());
    }

    public static function staffUsers(): Collection
    {
        return Cache::remember(
            'admin_lookup_staff_users_v1',
            self::TTL_SECONDS,
            fn () => User::orderBy('name')->get(['id', 'name', 'email', 'role', 'status'])
        );
    }

    /**
     * Cache static POS product & variant metadata; live warehouse stock is hydrated per request.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function posPartsStatic(): array
    {
        return Cache::remember('admin_pos_parts_static_v1', self::TTL_SECONDS, function () {
            return Part::with(['primaryImage', 'category:id,name', 'brand:id,name', 'activeVariants'])
                ->where('is_active', true)
                ->where('is_sellable', true)
                ->orderBy('name')
                ->get()
                ->map(function (Part $part) {
                    return [
                        'id' => $part->id,
                        'sku' => $part->sku,
                        'name' => $part->name,
                        'price' => $part->price,
                        'is_serialized' => $part->is_serialized,
                        'warranty_months' => $part->warranty_months,
                        'image_url' => $part->image_url,
                        'brand' => $part->brand?->name,
                        'category' => $part->category?->name,
                        'variants' => $part->activeVariants->map(fn ($v) => [
                            'id' => $v->id,
                            'sku' => $v->sku,
                            'variant_name' => $v->variant_name,
                            'price' => $v->price,
                            'is_default' => (bool) $v->is_default,
                        ])->values()->all(),
                    ];
                })
                ->values()
                ->all();
        });
    }

    public static function forget(string $key): void
    {
        Cache::forget($key);
    }

    public static function forgetDashboard(): void
    {
        Cache::forget('admin_dashboard_global_v1');
    }

    public static function forgetAll(): void
    {
        foreach ([
            'admin_lookup_brands_v1',
            'admin_lookup_categories_v1',
            'admin_lookup_warehouses_v1',
            'admin_lookup_units_v1',
            'admin_lookup_suppliers_v1',
            'admin_lookup_staff_users_v1',
            'admin_pos_parts_static_v1',
            'admin_dashboard_global_v1',
        ] as $key) {
            Cache::forget($key);
        }
    }
}
