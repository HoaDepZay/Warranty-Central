<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use App\Models\Unit;

class UnitController extends Controller
{
    public function store(Request $request)
    {
        Unit::create($request->validate([
            'name' => 'required|string|max:255|unique:units',
            'short_name' => 'nullable|string|max:50',
        ]));
        return back()->with('success', 'Unit created.');
    }
}

