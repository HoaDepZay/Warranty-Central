<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;

use App\Models\Brand;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class BrandController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('is_admin'),
        ];
    }

    public function index()
    {
        return Inertia::render('Brands/Index', [
            'brands' => Brand::latest()->get()
        ]);
    }

    public function store(Request $request)
    {
        Brand::create($request->validate([
            'name' => 'required|string|max:255|unique:brands',
            'description' => 'nullable|string'
        ]));
        return back()->with('success', 'Brand created.');
    }

    public function update(Request $request, Brand $brand)
    {
        $brand->update($request->validate([
            'name' => 'required|string|max:255|unique:brands,name,' . $brand->id,
            'description' => 'nullable|string'
        ]));
        return back()->with('success', 'Brand updated.');
    }

    public function destroy(Brand $brand)
    {
        $brand->delete();
        return back()->with('success', 'Brand deleted.');
    }
}

