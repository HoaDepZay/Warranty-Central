<?php

namespace App\Http\Controllers\CRM;

use App\Http\Controllers\Controller;

use App\Models\Customer;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CustomerController extends Controller
{
    public function index()
    {
        $customers = Customer::withCount(['tickets', 'orders'])
            ->latest()
            ->paginate(50);
            
        return Inertia::render('Customers/Index', [
            'customers' => $customers
        ]);
    }

    public function show(Customer $customer)
    {
        $customer->load(['tickets.users', 'orders.user', 'orders.warehouse']);
        $customer->loadCount(['tickets', 'orders']);

        $ownedSerials = \App\Models\PartSerial::with([
            'part:id,name,sku,warranty_months',
            'soldOrder:id,order_code,created_at',
            'tickets:id,part_serial_id,ticket_code,type,status,created_at',
        ])->where('customer_id', $customer->id)->latest()->get();
        
        return Inertia::render('Customers/Show', [
            'customer' => $customer,
            'ownedSerials' => $ownedSerials,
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
        
        return back()->with('success', 'ÄÃ£ thÃªm khÃ¡ch hÃ ng thÃ nh cÃ´ng.');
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
        
        return back()->with('success', 'ÄÃ£ cáº­p nháº­t khÃ¡ch hÃ ng thÃ nh cÃ´ng.');
    }

    public function destroy(Customer $customer)
    {
        if ($customer->tickets()->exists() || $customer->orders()->exists()) {
            return back()->withErrors(['error' => 'KhÃ´ng thá»ƒ xÃ³a khÃ¡ch hÃ ng Ä‘Ã£ cÃ³ giao dá»‹ch.']);
        }
        
        $customer->delete();
        
        return back()->with('success', 'ÄÃ£ xÃ³a khÃ¡ch hÃ ng thÃ nh cÃ´ng.');
    }
}

