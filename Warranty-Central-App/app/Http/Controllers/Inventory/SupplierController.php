<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use App\Models\Supplier;

class SupplierController extends Controller
{
    public function store(Request $request)
    {
        Supplier::create($request->validate([
            'name' => 'required|string|max:255|unique:suppliers',
        ]));
        return back()->with('success', 'Supplier created.');
    }
}

