<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;

use App\Models\Warehouse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class WarehouseController extends Controller
{
    public function index()
    {
        $warehouses = Warehouse::withCount('parts')->get();
        return Inertia::render('Warehouses/Index', ['warehouses' => $warehouses]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:warehouses',
            'location' => 'nullable|string|max:255',
        ]);

        Warehouse::create($validated);
        return redirect()->back()->with('success', 'Warehouse created successfully.');
    }

    public function update(Request $request, Warehouse $warehouse)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:warehouses,name,' . $warehouse->id,
            'location' => 'nullable|string|max:255',
        ]);

        $warehouse->update($validated);
        return redirect()->back()->with('success', 'Warehouse updated successfully.');
    }

    public function destroy(Warehouse $warehouse)
    {
        if ($warehouse->parts()->count() > 0) {
            return redirect()->back()->withErrors(['error' => 'Cannot delete warehouse that contains parts.']);
        }
        
        $warehouse->delete();
        return redirect()->back()->with('success', 'Warehouse deleted successfully.');
    }
}

