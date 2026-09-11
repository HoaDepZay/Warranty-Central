<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;

use App\Models\StockTransfer;
use App\Models\Warehouse;
use App\Models\Part;
use App\Services\InventoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class StockTransferController extends Controller
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    public function index()
    {
        $transfers = StockTransfer::with(['fromWarehouse', 'toWarehouse', 'user', 'items.part'])
            ->latest()
            ->paginate(15);
            
        return Inertia::render('Inventory/Transfers/Index', [
            'transfers' => $transfers
        ]);
    }

    public function create()
    {
        $warehouses = Warehouse::all();
        $parts = Part::with('warehouses')->orderBy('name')->get();
        
        return Inertia::render('Inventory/Transfers/Create', [
            'warehouses' => $warehouses,
            'parts' => $parts
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'from_warehouse_id' => 'required|exists:warehouses,id',
            'to_warehouse_id' => 'required|exists:warehouses,id|different:from_warehouse_id',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.part_id' => 'required|exists:parts,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        try {
            $this->inventoryService->createBatchTransfer($validated, auth()->id());
            return redirect()->route('transfers.index')->with('success', 'Stock transfer created successfully.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => $e->getMessage()]);
        }
    }
}

