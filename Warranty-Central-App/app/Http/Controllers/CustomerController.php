<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CustomerController extends Controller
{
    public function index()
    {
        $customers = Customer::withCount(['tickets', 'orders'])
            ->latest()
            ->paginate(15);
            
        return Inertia::render('Customers/Index', [
            'customers' => $customers
        ]);
    }

    public function show(Customer $customer)
    {
        $customer->load(['tickets.user', 'orders.user', 'orders.warehouse']);
        $customer->loadCount(['tickets', 'orders']);
        
        return Inertia::render('Customers/Show', [
            'customer' => $customer
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
        ]);

        Customer::create($validated);
        
        return back()->with('success', 'Đã thêm khách hàng thành công.');
    }

    public function update(Request $request, Customer $customer)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string',
        ]);

        $customer->update($validated);
        
        return back()->with('success', 'Đã cập nhật khách hàng thành công.');
    }

    public function destroy(Customer $customer)
    {
        if ($customer->tickets()->exists() || $customer->orders()->exists()) {
            return back()->withErrors(['error' => 'Không thể xóa khách hàng đã có giao dịch.']);
        }
        
        $customer->delete();
        
        return back()->with('success', 'Đã xóa khách hàng thành công.');
    }
}
