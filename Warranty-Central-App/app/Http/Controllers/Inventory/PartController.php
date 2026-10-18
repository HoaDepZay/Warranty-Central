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
            new Middleware('is_admin', only: ['create', 'store', 'edit', 'update', 'destroy']),
        ];
    }

    public function index(Request $request)
    {
        $search = $request->query('search');
        $brandId = $request->query('brand_id');
        $categoryId = $request->query('category_id');
        $warehouseId = $request->query('warehouse_id');
        $priceRange = $request->query('price_range');

        $parts = $this->inventoryService->getPartsList($search, 10, $brandId, $categoryId, $warehouseId, $priceRange);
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
            ],
            'brands' => \App\Models\Brand::all(),
            'categories' => \App\Models\Category::all(),
            'warehouses' => \App\Models\Warehouse::all(),
            'units' => \App\Models\Unit::all(),
            'suppliers' => \App\Models\Supplier::all(),
        ]);
    }

    public function show(Part $inventory)
    {
        $part = $this->inventoryService->getPartDetails($inventory);
        $warehouses = \App\Models\Warehouse::all();

        return Inertia::render('Inventory/Show', [
            'part' => $part,
            'warehouses' => $warehouses,
        ]);
    }

    public function create()
    {
        return Inertia::render('Inventory/Create', [
            'brands' => \App\Models\Brand::all(),
            'categories' => \App\Models\Category::all(),
            'units' => \App\Models\Unit::all(),
            'suppliers' => \App\Models\Supplier::all(),
        ]);
    }

    public function store(\App\Http\Requests\PartRequest $request)
    {
        $validated = $request->validated();
        
        $part = Part::create($validated);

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

    public function edit(Part $inventory)
    {
        return Inertia::render('Inventory/Edit', [
            'part' => $inventory->load('images'),
            'brands' => \App\Models\Brand::all(),
            'categories' => \App\Models\Category::all(),
            'units' => \App\Models\Unit::all(),
            'suppliers' => \App\Models\Supplier::all(),
        ]);
    }

    public function update(\App\Http\Requests\PartRequest $request, Part $inventory)
    {
        $validated = $request->validated();
        
        $inventory->update($validated);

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

