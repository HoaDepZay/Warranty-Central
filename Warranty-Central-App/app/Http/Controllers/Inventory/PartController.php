<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;

use App\Models\Part;
use App\Services\InventoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;

use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class PartController extends Controller implements HasMiddleware
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    public static function middleware(): array
    {
        return [
            new Middleware('permission:inventory.create', only: ['create', 'store']),
            new Middleware('permission:inventory.update', only: ['edit', 'update']),
            new Middleware('permission:inventory.delete', only: ['destroy']),
        ];
    }

    public function index(Request $request)
    {
        $search = $request->query('search');
        $brandId = $request->query('brand_id');
        $categoryId = $request->query('category_id');
        $warehouseId = $request->query('warehouse_id');
        $priceRange = $request->query('price_range');
        $itemType = $request->query('item_type');

        $parts = $this->inventoryService->getPartsList($search, 12, $brandId, $categoryId, $warehouseId, $priceRange, $itemType);
        $recentLogs = $this->inventoryService->getRecentTransactions();

        return Inertia::render('Inventory/Index', [
            'parts' => $parts,
            'recentLogs' => $recentLogs,
            'filters' => [
                'search' => $search,
                'brand_id' => $brandId,
                'category_id' => $categoryId,
                'warehouse_id' => $warehouseId,
                'price_range' => $priceRange,
                'item_type' => $itemType,
            ],
            'brands' => \App\Support\AdminLookupCache::brands(),
            'categories' => \App\Support\AdminLookupCache::categories(),
            'warehouses' => \App\Support\AdminLookupCache::warehouses(),
            'units' => \App\Support\AdminLookupCache::units(),
            'suppliers' => \App\Support\AdminLookupCache::suppliers(),
        ]);
    }

    public function show(Part $inventory)
    {
        $part = $this->inventoryService->getPartDetails($inventory);
        $part->load(['serials.warehouse', 'serials.customer:id,name,phone', 'serials.soldOrder:id,order_code', 'variants.warehouses']);
        $warehouses = \App\Support\AdminLookupCache::warehouses();

        return Inertia::render('Inventory/Show', [
            'part' => $part,
            'warehouses' => $warehouses,
        ]);
    }

    public function create()
    {
        return Inertia::render('Inventory/Create', [
            'brands' => \App\Support\AdminLookupCache::brands(),
            'categories' => \App\Support\AdminLookupCache::categories(),
            'units' => \App\Support\AdminLookupCache::units(),
            'suppliers' => \App\Support\AdminLookupCache::suppliers(),
        ]);
    }

    public function store(\App\Http\Requests\PartRequest $request)
    {
        $validated = $request->validated();
        $validated['specifications'] = ! empty($validated['specifications']) ? json_decode($validated['specifications'], true) : null;
        if (empty($validated['is_sellable']) || empty($validated['is_active'])) $validated['is_published'] = false;
        
        $part = Part::create($validated);
        $this->syncPartVariants($part, $request->input('variants', []));

        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $index => $image) {
                $path = $image->store('parts', 'public');
                $part->images()->create([
                    'image_url' => \Illuminate\Support\Facades\Storage::disk('public')->url($path),
                    'is_primary' => $index === 0,
                ]);
            }
        }

        return redirect()->route('inventory.show', $part->id)->with('success', 'Part created successfully.');
    }

    private function syncPartVariants(Part $part, array $variantsInput): void
    {
        if (empty($variantsInput)) {
            $default = $part->variants()->where('is_default', true)->first() ?? $part->variants()->first();
            if ($default) {
                $default->update([
                    'sku' => $part->sku,
                    'price' => $part->price,
                    'original_price' => $part->original_price,
                    'cost_price' => $part->cost_price,
                    'is_active' => $part->is_active,
                    'is_serialized' => $part->is_serialized,
                ]);
            } else {
                $part->variants()->create([
                    'sku' => $part->sku,
                    'variant_name' => 'Tiêu chuẩn',
                    'price' => $part->price,
                    'original_price' => $part->original_price,
                    'cost_price' => $part->cost_price,
                    'is_default' => true,
                    'is_active' => $part->is_active,
                    'is_serialized' => $part->is_serialized,
                ]);
            }
            $part->update(['has_variants' => false]);
            return;
        }

        $keptIds = [];
        $hasDefault = collect($variantsInput)->contains(fn ($v) => ! empty($v['is_default']));

        foreach ($variantsInput as $idx => $vData) {
            $sku = trim((string) ($vData['sku'] ?? ''));
            if ($sku === '') {
                $sku = $part->sku . '-V' . ($idx + 1);
            }
            $payload = [
                'sku' => $sku,
                'variant_name' => trim((string) ($vData['variant_name'] ?? 'Tiêu chuẩn')),
                'attributes' => $vData['attributes'] ?? null,
                'price' => $vData['price'] ?? $part->price,
                'original_price' => $vData['original_price'] ?? null,
                'cost_price' => $vData['cost_price'] ?? $part->cost_price,
                'is_default' => $hasDefault ? ! empty($vData['is_default']) : ($idx === 0),
                'is_active' => array_key_exists('is_active', $vData) ? (bool) $vData['is_active'] : true,
                'is_serialized' => array_key_exists('is_serialized', $vData) ? (bool) $vData['is_serialized'] : (bool) $part->is_serialized,
            ];

            if (! empty($vData['id'])) {
                $variant = $part->variants()->where('id', $vData['id'])->first();
                if ($variant) {
                    $variant->update($payload);
                    $keptIds[] = $variant->id;
                    continue;
                }
            }
            $created = $part->variants()->create($payload);
            $keptIds[] = $created->id;
        }

        if (! empty($keptIds)) {
            $part->variants()->whereNotIn('id', $keptIds)->delete();
        }
        $part->update(['has_variants' => count($keptIds) > 1]);
    }

    public function edit(Part $inventory)
    {
        return Inertia::render('Inventory/Edit', [
            'part' => $inventory->load(['images', 'variants.warehouses']),
            'brands' => \App\Support\AdminLookupCache::brands(),
            'categories' => \App\Support\AdminLookupCache::categories(),
            'units' => \App\Support\AdminLookupCache::units(),
            'suppliers' => \App\Support\AdminLookupCache::suppliers(),
        ]);
    }

    public function update(\App\Http\Requests\PartRequest $request, Part $inventory)
    {
        $validated = $request->validated();
        $validated['specifications'] = ! empty($validated['specifications']) ? json_decode($validated['specifications'], true) : null;
        if (empty($validated['is_sellable']) || empty($validated['is_active'])) $validated['is_published'] = false;
        
        $inventory->update($validated);
        $this->syncPartVariants($inventory, $request->input('variants', []));

        if ($request->has('deleted_images')) {
            $imagesToDelete = $inventory->images()->whereIn('id', $request->deleted_images)->get();
            foreach ($imagesToDelete as $image) {
                $relativePath = str_replace(\Illuminate\Support\Facades\Storage::disk('public')->url(''), '', $image->image_url);
                $relativePath = ltrim(str_replace('/storage/', '', $relativePath), '/');
                if ($relativePath) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($relativePath);
                }
                $image->delete();
            }
        }

        if ($request->hasFile('images')) {
            $hasPrimary = $inventory->images()->where('is_primary', true)->exists();
            foreach ($request->file('images') as $index => $image) {
                $path = $image->store('parts', 'public');
                $inventory->images()->create([
                    'image_url' => \Illuminate\Support\Facades\Storage::disk('public')->url($path),
                    'is_primary' => !$hasPrimary && $index === 0,
                ]);
                $hasPrimary = true;
            }
        }

        if (!$inventory->images()->where('is_primary', true)->exists() && $inventory->images()->count() > 0) {
            $first = $inventory->images()->first();
            $first->update(['is_primary' => true]);
        }

        return redirect()->route('inventory.show', $inventory->id)->with('success', 'Part updated successfully.');
    }

    public function destroy(Part $inventory)
    {
        $inventory->delete();
        return redirect()->route('inventory.index')->with('success', 'Part deleted successfully.');
    }

    public function adjustStock(\App\Http\Requests\StockAdjustmentRequest $request, Part $inventory)
    {
        try {
            $this->inventoryService->adjustStock($inventory, $request->validated(), auth()->id());
            return redirect()->back()->with('success', 'Stock adjusted successfully.');
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => $e->getMessage()]);
        }
    }
}

