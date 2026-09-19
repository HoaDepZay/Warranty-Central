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
    protected $retailOrderRepository;

    public function __construct(RetailOrderService $retailOrderService, \App\Repositories\Contracts\RetailOrderRepositoryInterface $retailOrderRepository)
    {
        $this->retailOrderService = $retailOrderService;
        $this->retailOrderRepository = $retailOrderRepository;
    }

    public function index(Request $request)
    {
        $filters = $request->only(['search', 'status', 'warehouse_id', 'user_id']);
        $orders = $this->retailOrderRepository->getOrdersWithFilters($filters, 10);

        $warehouses = \App\Models\Warehouse::select('id', 'name')->get();
        $users = \App\Models\User::select('id', 'name')->get();

        return Inertia::render('Retail/Index', [
            'orders' => $orders,
            'warehouses' => $warehouses,
            'users' => $users,
            'filters' => $filters
        ]);
    }

    public function create()
    {
        // PhÃ¡Â»Â¥c vÃ¡Â»Â¥ mÃƒÂ n hÃƒÂ¬nh POS
        $warehouses = Warehouse::all();
        $customers = Customer::all();
        // Load parts vÃ¡Â»â€ºi thÃƒÂ´ng tin tÃ¡Â»â€œn kho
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
                ->with('success', 'Ã„ÂÃ†Â¡n hÃƒÂ ng bÃƒÂ¡n lÃ¡ÂºÂ» Ã„â€˜ÃƒÂ£ Ã„â€˜Ã†Â°Ã¡Â»Â£c tÃ¡ÂºÂ¡o thÃƒÂ nh cÃƒÂ´ng.');
                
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

        return back()->with('success', 'Ã„Â ÃƒÂ£ cÃ¡ÂºÂ­p nhÃ¡ÂºÂ­t thÃƒÂ´ng tin Ã„â€˜Ã†Â¡n hÃƒÂ ng.');
    }

    public function cancel(Order $order)
    {
        try {
            $this->retailOrderService->cancelOrder($order);
            return back()->with('success', 'Đã hủy đơn hàng và hoàn lại tồn kho thành công.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Không thể hủy đơn hàng: ' . $e->getMessage()]);
        }
    }

    public function destroy(Order $order)
    {
        try {
            $this->retailOrderService->deleteOrder($order);
            return back()->with('success', 'Đã hủy/xóa đơn hàng và hoàn lại tồn kho thành công.');
        } catch (\Exception $e) {
            return back()->withErrors(['error' => 'Không thể xóa đơn hàng: ' . $e->getMessage()]);
        }
    }
}
