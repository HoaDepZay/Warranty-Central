<?php

namespace App\Http\Controllers;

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
        ]);
    }

    public function store(\App\Http\Requests\PartRequest $request)
    {
        $validated = $request->validated();
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('parts', 's3');
            $validated['image_url'] = \Illuminate\Support\Facades\Storage::disk('s3')->url($path);
        }
        
        $part = Part::create($validated);
        return redirect()->route('inventory.show', $part->id)->with('success', 'Part created successfully.');
    }

    public function edit(Part $inventory)
    {
        return Inertia::render('Inventory/Edit', [
            'part' => $inventory,
            'brands' => \App\Models\Brand::all(),
            'categories' => \App\Models\Category::all(),
        ]);
    }

    public function update(\App\Http\Requests\PartRequest $request, Part $inventory)
    {
        $validated = $request->validated();
        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('parts', 's3');
            $validated['image_url'] = \Illuminate\Support\Facades\Storage::disk('s3')->url($path);
        }

        $inventory->update($validated);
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
