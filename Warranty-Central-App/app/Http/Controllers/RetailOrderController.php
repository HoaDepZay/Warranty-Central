<?php

namespace App\Http\Controllers;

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
        // Phục vụ màn hình POS
        $warehouses = Warehouse::all();
        $customers = Customer::all();
        // Load parts với thông tin tồn kho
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
                ->with('success', 'Đơn hàng bán lẻ đã được tạo thành công.');
                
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

        return back()->with('success', 'Đã cập nhật thông tin đơn hàng.');
    }

    public function cancel(Order $order)
    {
        if ($order->status === 'cancelled') {
            return back()->withErrors(['error' => 'Đơn hàng đã được hủy trước đó.']);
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

            return back()->with('success', 'Đã hủy đơn hàng và hoàn lại tồn kho thành công.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Không thể hủy đơn hàng: ' . $e->getMessage()]);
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

            return back()->with('success', 'Đã hủy/xóa đơn hàng và hoàn lại tồn kho thành công.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Không thể xóa đơn hàng: ' . $e->getMessage()]);
        }
    }
}
