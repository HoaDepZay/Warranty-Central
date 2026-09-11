<?php

namespace App\Http\Controllers\Retail;

use App\Http\Controllers\Controller;

use App\Http\Requests\RetailOrderRequest;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Part;
use App\Models\Warehouse;
use App\Services\RetailOrderService;
use Exception;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RetailOrderController extends Controller
{
    protected $retailOrderService;

    public function __construct(RetailOrderService $retailOrderService)
    {
        $this->retailOrderService = $retailOrderService;
    }

    public function index(Request $request)
    {
        $query = Order::with(['customer', 'user', 'warehouse'])
            ->withCount('orderDetails');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('order_code', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($q2) use ($search) {
                      $q2->where('name', 'like', "%{$search}%")
                         ->orWhere('phone', 'like', "%{$search}%");
                  });
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('warehouse_id')) {
            $query->where('warehouse_id', $request->input('warehouse_id'));
        }

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->input('user_id'));
        }

        $orders = $query->latest()->paginate(10)->withQueryString();

        $warehouses = \App\Models\Warehouse::select('id', 'name')->get();
        $users = \App\Models\User::select('id', 'name')->get();

        return Inertia::render('Retail/Index', [
            'orders' => $orders,
            'warehouses' => $warehouses,
            'users' => $users,
            'filters' => $request->only(['search', 'status', 'warehouse_id', 'user_id'])
        ]);
    }

    public function create()
    {
        // Phá»¥c vá»¥ mÃ n hÃ¬nh POS
        $warehouses = Warehouse::all();
        $customers = Customer::all();
        // Load parts vá»›i thÃ´ng tin tá»“n kho
        $parts = Part::with(['warehouses', 'primaryImage', 'category', 'brand'])
            ->where('is_active', true)
            ->get()
            ->map(function ($part) {
                return [
                    'id' => $part->id,
                    'sku' => $part->sku,
                    'name' => $part->name,
                    'price' => $part->price,
                    'image_url' => $part->image_url,
                    'brand' => $part->brand ? $part->brand->name : null,
                    'category' => $part->category ? $part->category->name : null,
                    'warehouses' => $part->warehouses->map(function ($w) {
                        return [
                            'id' => $w->id,
                            'stock' => $w->pivot->stock,
                        ];
                    })
                ];
            });

        $users = \App\Models\User::all();

        return Inertia::render('Retail/Create', [
            'warehouses' => $warehouses,
            'customers' => $customers,
            'parts' => $parts,
            'users' => $users
        ]);
    }

    public function store(RetailOrderRequest $request)
    {
        try {
            $order = $this->retailOrderService->createOrder(
                $request->validated()
            );

            return redirect()->route('retail.show', $order->id)
                ->with('success', 'ÄÆ¡n hÃ ng bÃ¡n láº» Ä‘Ã£ Ä‘Æ°á»£c táº¡o thÃ nh cÃ´ng.');
                
        } catch (Exception $e) {
            return back()->withErrors(['error' => $e->getMessage()]);
        }
    }

    public function show(Order $order)
    {
        $order->load(['customer', 'user', 'warehouse', 'orderDetails.part.unit', 'orderDetails.part.primaryImage']);
        
        $customers = \App\Models\Customer::select('id', 'name', 'phone')->get();

        return Inertia::render('Retail/Show', [
            'order' => $order,
            'customers' => $customers
        ]);
    }

    public function update(Request $request, Order $order)
    {
        $validated = $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'address' => 'nullable|string|max:255',
            'note' => 'nullable|string'
        ]);

        $order->update($validated);

        return back()->with('success', 'ÄÃ£ cáº­p nháº­t thÃ´ng tin Ä‘Æ¡n hÃ ng.');
    }

    public function cancel(Order $order)
    {
        if ($order->status === 'cancelled') {
            return back()->withErrors(['error' => 'ÄÆ¡n hÃ ng Ä‘Ã£ Ä‘Æ°á»£c há»§y trÆ°á»›c Ä‘Ã³.']);
        }

        try {
            \Illuminate\Support\Facades\DB::transaction(function () use ($order) {
                // Revert stock
                foreach ($order->orderDetails as $detail) {
                    $part = $detail->part;
                    if ($part) {
                        $warehouseStock = $part->warehouses()->where('warehouses.id', $order->warehouse_id)->first();
                        $currentStock = $warehouseStock ? $warehouseStock->pivot->stock : 0;
                        
                        $part->warehouses()->updateExistingPivot($order->warehouse_id, [
                            'stock' => $currentStock + $detail->quantity
                        ]);
                    }
                }
                
                // Delete part transactions since the order didn't go through
                \App\Models\PartTransaction::where('order_id', $order->id)->delete();
                
                // Change status to cancelled
                $order->update(['status' => 'cancelled']);
            });

            return back()->with('success', 'ÄÃ£ há»§y Ä‘Æ¡n hÃ ng vÃ  hoÃ n láº¡i tá»“n kho thÃ nh cÃ´ng.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'KhÃ´ng thá»ƒ há»§y Ä‘Æ¡n hÃ ng: ' . $e->getMessage()]);
        }
    }

    public function destroy(Order $order)
    {
        try {
            // Revert stock using DB transaction
            \Illuminate\Support\Facades\DB::transaction(function () use ($order) {
                // Delete part transactions and revert stock
                foreach ($order->orderDetails as $detail) {
                    $part = $detail->part;
                    if ($part) {
                        $warehouseStock = $part->warehouses()->where('warehouses.id', $order->warehouse_id)->first();
                        $currentStock = $warehouseStock ? $warehouseStock->pivot->stock : 0;
                        
                        // Revert the stock addition
                        $part->warehouses()->updateExistingPivot($order->warehouse_id, [
                            'stock' => $currentStock + $detail->quantity
                        ]);
                    }
                }
                
                // Transactions will be cascade deleted if foreign key is set up, but let's delete them manually just in case
                \App\Models\PartTransaction::where('order_id', $order->id)->delete();
                
                // Delete order details and order
                $order->orderDetails()->delete();
                $order->delete();
            });

            return back()->with('success', 'ÄÃ£ há»§y/xÃ³a Ä‘Æ¡n hÃ ng vÃ  hoÃ n láº¡i tá»“n kho thÃ nh cÃ´ng.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'KhÃ´ng thá»ƒ xÃ³a Ä‘Æ¡n hÃ ng: ' . $e->getMessage()]);
        }
    }
}

