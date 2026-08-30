<?php

namespace App\Http\Controllers;

use App\Models\Part;
use App\Services\InventoryService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PartController extends Controller
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    public function index(Request $request)
    {
        $search = $request->query('search');

        $parts = $this->inventoryService->getPartsList($search);
        $recentLogs = $this->inventoryService->getRecentTransactions();

        return Inertia::render('Inventory/Index', [
            'parts' => $parts,
            'recentLogs' => $recentLogs,
            'filters' => ['search' => $search]
        ]);
    }

    public function show(Part $inventory)
    {
        // $inventory biến này được binding tự động từ Route parameters
        $part = $this->inventoryService->getPartDetails($inventory);

        return Inertia::render('Inventory/Show', [
            'part' => $part
        ]);
    }
}
