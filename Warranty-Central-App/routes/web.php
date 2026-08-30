<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('login');
});

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard', [
        'totalUsers' => \App\Models\User::count(),
        'totalTickets' => \App\Models\Ticket::count(),
        'totalParts' => \App\Models\Part::count(),
    ]);
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::get('/cases', [\App\Http\Controllers\TicketController::class, 'index'])->name('cases.index');
    Route::resource('inventory', \App\Http\Controllers\PartController::class);
    Route::post('inventory/{inventory}/adjust-stock', [\App\Http\Controllers\PartController::class, 'adjustStock'])->name('inventory.adjust-stock');
    
    // User Management (Admin only)
    Route::resource('users', \App\Http\Controllers\UserController::class)->middleware('is_admin');
    Route::resource('warehouses', \App\Http\Controllers\WarehouseController::class)->middleware('is_admin');
    Route::resource('brands', \App\Http\Controllers\BrandController::class)->middleware('is_admin');
    Route::resource('categories', \App\Http\Controllers\CategoryController::class)->middleware('is_admin');
    Route::resource('transfers', \App\Http\Controllers\StockTransferController::class)->only(['index', 'create', 'store']);
});

require __DIR__.'/auth.php';
