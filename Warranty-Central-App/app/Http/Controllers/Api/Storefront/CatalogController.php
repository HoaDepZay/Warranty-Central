<?php

namespace App\Http\Controllers\Api\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Part;
use App\Models\StorefrontSetting;
use App\Services\SerialWarrantyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class CatalogController extends Controller
{
    public function products(Request $request): JsonResponse
    {
        $startedAt = microtime(true);
        $ver = Cache::rememberForever('sf_catalog_version', fn () => 1);
        $normalized = $this->normalizeQuery($request->query());
        $cacheKey = "sf_products_v{$ver}_" . md5(json_encode($normalized));

        $traceSource = 'api_' . config('cache.default') . '_cache_hit';
        $payload = Cache::get($cacheKey);

        if ($payload === null) {
            $settings = Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first());
            $warehouseId = $settings?->online_warehouse_id ?: 0;
            $perPage = min(max($request->integer('per_page', 12), 1), 200);

            if (config('scout.driver') === 'meilisearch') {
                try {
                    $searchTerm = trim((string) $request->input('search', ''));
                    $filters = [];
                    if ($request->filled('category_id')) $filters[] = 'category_id = ' . $request->integer('category_id');
                    if ($request->filled('brand_id')) $filters[] = 'brand_id = ' . $request->integer('brand_id');
                    if ($request->filled('item_type')) $filters[] = 'item_type = "' . addslashes($request->string('item_type')->toString()) . '"';
                    if ($request->filled('min_price')) $filters[] = 'price >= ' . (float) $request->input('min_price');
                    if ($request->filled('max_price')) $filters[] = 'price <= ' . (float) $request->input('max_price');
                    if ($request->boolean('in_stock')) $filters[] = 'in_stock = true';

                    $sort = match ($request->input('sort')) {
                        'price_asc' => ['price:asc'],
                        'price_desc' => ['price:desc'],
                        'discount' => ['discount_ratio:desc'],
                        default => ['created_at_ts:desc'],
                    };

                    $scout = Part::search($searchTerm, function ($meiliIndex, string $query, array $options) use ($filters, $sort) {
                        if ($filters !== []) {
                            $options['filter'] = implode(' AND ', $filters);
                        }
                        $options['sort'] = $sort;

                        return $meiliIndex->search($query, $options);
                    })->query(fn ($q) => $q
                        ->where('is_active', true)
                        ->where('is_sellable', true)
                        ->where('is_published', true)
                        ->with(['brand:id,name', 'category:id,name', 'primaryImage'])
                        ->withSum(['warehouses as stock' => fn ($wq) => $wq->where('warehouses.id', $warehouseId)], 'part_warehouse.stock')
                        ->withCount(['serials as available_serials' => fn ($sq) => $sq->where('warehouse_id', $warehouseId)->where('status', 'available')])
                    );

                    $payload = $scout->paginate($perPage)->through(fn (Part $part) => $this->presentPart($part, $warehouseId));
                    $traceSource = 'meilisearch_plus_mysql_hydrate';
                } catch (\Throwable) {
                    $payload = null;
                }
            }

            if ($payload === null) {
                $query = Part::query()
                    ->where('is_active', true)
                    ->where('is_sellable', true)
                    ->where('is_published', true)
                    ->with(['brand:id,name', 'category:id,name', 'primaryImage'])
                    ->withSum(['warehouses as stock' => fn ($q) => $q->where('warehouses.id', $warehouseId)], 'part_warehouse.stock')
                    ->withCount(['serials as available_serials' => fn ($q) => $q->where('warehouse_id', $warehouseId)->where('status', 'available')]);

                if ($request->filled('search')) {
                    $search = $request->string('search')->toString();
                    $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('sku', 'like', "%{$search}%"));
                }
                if ($request->filled('category_id')) $query->where('category_id', $request->integer('category_id'));
                if ($request->filled('brand_id')) $query->where('brand_id', $request->integer('brand_id'));
                if ($request->filled('item_type')) $query->where('item_type', $request->string('item_type'));
                if ($request->filled('min_price')) $query->where('price', '>=', $request->input('min_price'));
                if ($request->filled('max_price')) $query->where('price', '<=', $request->input('max_price'));
                if ($request->boolean('in_stock')) {
                    $query->whereHas('warehouses', fn ($q) => $q->where('warehouses.id', $warehouseId)->wherePivot('stock', '>', 0));
                    $query->where(fn ($q) => $q->where('is_serialized', false)->orWhereHas('serials', fn ($serials) => $serials->where('warehouse_id', $warehouseId)->where('status', 'available')));
                }

                match ($request->input('sort')) {
                    'price_asc' => $query->orderBy('price'),
                    'price_desc' => $query->orderByDesc('price'),
                    'discount' => $query->orderByRaw('CASE WHEN original_price > price THEN (original_price - price) / original_price ELSE 0 END DESC'),
                    default => $query->latest(),
                };

                $payload = $query->paginate($perPage)->through(fn (Part $part) => $this->presentPart($part, $warehouseId));
                $traceSource = 'mysql_fallback';
            }

            Cache::put($cacheKey, $payload, 120);
        }

        $elapsedMs = round((microtime(true) - $startedAt) * 1000, 1);
        Log::info('[API CatalogTrace]', [
            'source' => $traceSource,
            'cache_key' => $cacheKey,
            'query' => $normalized,
            'time_ms' => $elapsedMs,
        ]);

        return response()->json(['data' => $payload])
            ->header('X-API-Source', $traceSource)
            ->header('X-API-Time-Ms', (string) $elapsedMs);
    }

    public function product(string $sku): JsonResponse
    {
        $ver = Cache::rememberForever('sf_catalog_version', fn () => 1);
        $product = Cache::remember("sf_product_v{$ver}_" . md5($sku), 60, function () use ($sku) {
            $part = $this->catalogQuery()
                ->where(function ($q) use ($sku) {
                    $q->where('sku', $sku)
                        ->orWhereHas('activeVariants', fn ($vq) => $vq->where('sku', $sku));
                })
                ->firstOrFail();

            return $this->presentPart($part);
        });

        return response()->json(['data' => ['product' => $product]]);
    }

    public function categories(): JsonResponse
    {
        $ver = Cache::rememberForever('sf_catalog_version', fn () => 1);
        $categories = Cache::remember("sf_categories_v{$ver}", 120, function () {
            $pairs = Part::query()
                ->where('is_active', true)
                ->where('is_sellable', true)
                ->where('is_published', true)
                ->whereNotNull('category_id')
                ->whereNotNull('brand_id')
                ->select('category_id', 'brand_id')
                ->distinct()
                ->get()
                ->groupBy('category_id')
                ->map(fn ($rows) => $rows->pluck('brand_id')->values()->all());

            return Category::query()
                ->whereHas('parts', fn ($query) => $query->where('is_active', true)->where('is_sellable', true)->where('is_published', true))
                ->withCount(['parts as parts_count' => fn ($query) => $query->where('is_active', true)->where('is_sellable', true)->where('is_published', true)])
                ->orderBy('name')->get(['id', 'name'])
                ->map(fn ($c) => [
                    'id' => $c->id,
                    'name' => $c->name,
                    'parts_count' => $c->parts_count,
                    'brand_ids' => $pairs[$c->id] ?? [],
                ]);
        });

        return response()->json(['data' => $categories]);
    }

    public function brands(): JsonResponse
    {
        $ver = Cache::rememberForever('sf_catalog_version', fn () => 1);
        $brands = Cache::remember("sf_brands_v{$ver}", 120, fn () => Brand::query()
            ->whereHas('parts', fn ($query) => $query->where('is_active', true)->where('is_sellable', true)->where('is_published', true))
            ->orderBy('name')->get(['id', 'name']));

        return response()->json(['data' => $brands]);
    }

    public function settings(): JsonResponse
    {
        $settings = Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first());

        return response()->json(['data' => [
            'shipping_fee' => (float) ($settings?->shipping_fee ?? 0),
            'return_window_days' => (int) ($settings?->return_window_days ?? 7),
            'bank_name' => $settings?->bank_name,
            'sepay_bank_code' => $settings?->sepay_bank_code,
            'bank_account_name' => $settings?->bank_account_name,
            'bank_account_number' => $settings?->bank_account_number,
            'sepay_enabled' => (bool) ($settings?->sepay_enabled ?? false),
        ]]);
    }

    public function warrantyLookup(Request $request, SerialWarrantyService $serialWarranty): JsonResponse
    {
        $serial = trim((string) $request->query('serial', ''));
        if ($serial === '') {
            return response()->json([
                'found' => false,
                'is_company_product' => false,
                'warranty_status' => 'not_found',
                'is_under_warranty' => false,
                'message' => 'Vui lòng nhập số Serial / IMEI cần tra cứu.',
            ], 422);
        }

        return response()->json(['data' => $serialWarranty->lookupBySerial($serial)]);
    }

    private function catalogQuery(): \Illuminate\Database\Eloquent\Builder
    {
        $warehouseId = Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first())?->online_warehouse_id ?: 0;

        return Part::query()->where('is_active', true)->where('is_sellable', true)->where('is_published', true)
            ->with(['brand:id,name', 'category:id,name', 'primaryImage', 'images', 'activeVariants.warehouses'])
            ->withSum(['warehouses as stock' => fn ($q) => $q->where('warehouses.id', $warehouseId)], 'part_warehouse.stock')
            ->withCount(['serials as available_serials' => fn ($q) => $q->where('warehouse_id', $warehouseId)->where('status', 'available')]);
    }

    private function presentPart(Part $part, ?int $warehouseId = null): array
    {
        $warehouseId ??= (int) (Cache::remember('sf_settings_row_v1', 60, fn () => StorefrontSetting::query()->first())?->online_warehouse_id ?: 0);
        $imageUrl = $this->publicImageUrl($part->primaryImage?->image_url);
        $gallery = $part->relationLoaded('images')
            ? $part->images->sortByDesc('is_primary')->map(fn ($img) => $this->publicImageUrl($img->image_url))->filter()->values()->all()
            : ($imageUrl ? [$imageUrl] : []);

        $price = (float) $part->price;
        $originalPrice = $part->original_price ? (float) $part->original_price : null;
        $discountPercent = ($originalPrice && $originalPrice > $price && $price > 0)
            ? (int) round((($originalPrice - $price) / $originalPrice) * 100)
            : 0;

        return [
            'id' => $part->id,
            'sku' => $part->sku,
            'name' => $part->name,
            'description' => $part->description,
            'item_type' => $part->item_type,
            'is_serialized' => $part->is_serialized,
            'warranty_months' => $part->warranty_months,
            'condition_label' => $part->condition_label ?? 'Mới 100% Chính hãng',
            'specifications' => $part->specifications ?? [],
            'highlights' => $part->highlights ?? [],
            'price' => $price,
            'original_price' => $originalPrice,
            'discount_percent' => $discountPercent,
            'stock' => $part->is_serialized ? min((int) ($part->stock ?? 0), (int) ($part->available_serials ?? 0)) : (int) ($part->stock ?? 0),
            'brand_id' => $part->brand_id,
            'brand_name' => $part->brand?->name,
            'category_id' => $part->category_id,
            'category_name' => $part->category?->name,
            'image_url' => $imageUrl,
            'gallery' => $gallery,
            'variants' => $part->relationLoaded('activeVariants') ? $part->activeVariants->map(function ($v) use ($part, $warehouseId) {
                $vStock = $v->warehouses->firstWhere('id', $warehouseId)?->pivot?->stock;
                return [
                    'id' => $v->id,
                    'sku' => $v->sku,
                    'variant_name' => $v->variant_name,
                    'price' => (float) $v->price,
                    'original_price' => $v->original_price ? (float) $v->original_price : null,
                    'is_default' => (bool) $v->is_default,
                    'stock' => $vStock !== null ? (int) $vStock : (int) ($part->stock ?? 0),
                ];
            })->values()->all() : [],
        ];
    }

    private function normalizeQuery(array $query): array
    {
        $normalized = array_filter($query, fn ($v) => $v !== null && $v !== '');
        if (isset($normalized['search'])) {
            $normalized['search'] = mb_strtolower(preg_replace('/\s+/', ' ', trim((string) $normalized['search'])));
            if ($normalized['search'] === '') {
                unset($normalized['search']);
            }
        }
        if (($normalized['page'] ?? null) == 1) {
            unset($normalized['page']);
        }
        if (($normalized['sort'] ?? null) === 'relevance') {
            unset($normalized['sort']);
        }
        ksort($normalized);

        return $normalized;
    }

    private function publicImageUrl(?string $imageUrl): ?string
    {
        if (! $imageUrl || Str::startsWith($imageUrl, ['http://', 'https://'])) {
            return $imageUrl;
        }

        return url('/' . ltrim($imageUrl, '/'));
    }
}
