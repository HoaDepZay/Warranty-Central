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
    Route::resource('tickets', \App\Http\Controllers\TicketController::class);
    Route::put('tickets/{ticket}/status', [\App\Http\Controllers\TicketController::class, 'updateStatus'])->name('tickets.updateStatus');
    Route::put('tickets/{ticket}/costs', [\App\Http\Controllers\TicketController::class, 'updateCosts'])->name('tickets.updateCosts');
    Route::post('tickets/{ticket}/members', [\App\Http\Controllers\TicketMemberController::class, 'store'])->name('tickets.members.store');
    Route::delete('tickets/{ticket}/members/{user}', [\App\Http\Controllers\TicketMemberController::class, 'destroy'])->name('tickets.members.destroy');
    Route::post('tickets/{ticket}/messages', [\App\Http\Controllers\TicketMessageController::class, 'store'])->name('tickets.messages.store');
    Route::resource('inventory', \App\Http\Controllers\PartController::class);
    Route::post('inventory/{inventory}/adjust-stock', [\App\Http\Controllers\PartController::class, 'adjustStock'])->name('inventory.adjust-stock');
    
    // Retail Orders (Bán lẻ)
    Route::resource('customers', \App\Http\Controllers\CustomerController::class);
    Route::get('retail', [\App\Http\Controllers\RetailOrderController::class, 'index'])->name('retail.index');
    Route::get('retail/create', [\App\Http\Controllers\RetailOrderController::class, 'create'])->name('retail.create');
    Route::post('retail', [\App\Http\Controllers\RetailOrderController::class, 'store'])->name('retail.store');
    Route::get('retail/{order}', [\App\Http\Controllers\RetailOrderController::class, 'show'])->name('retail.show');
    Route::put('retail/{order}', [\App\Http\Controllers\RetailOrderController::class, 'update'])->name('retail.update');
    Route::post('retail/{order}/cancel', [\App\Http\Controllers\RetailOrderController::class, 'cancel'])->name('retail.cancel');
    Route::delete('retail/{order}', [\App\Http\Controllers\RetailOrderController::class, 'destroy'])->name('retail.destroy');
    
    // User Management (Admin only)
    Route::resource('users', \App\Http\Controllers\UserController::class)->middleware('is_admin');
    Route::resource('warehouses', \App\Http\Controllers\WarehouseController::class)->middleware('is_admin');
    Route::resource('brands', \App\Http\Controllers\BrandController::class)->middleware('is_admin');
    Route::resource('categories', \App\Http\Controllers\CategoryController::class)->middleware('is_admin');
    Route::resource('units', \App\Http\Controllers\UnitController::class)->middleware('is_admin')->only(['store']);
    Route::resource('suppliers', \App\Http\Controllers\SupplierController::class)->middleware('is_admin')->only(['store']);
    Route::resource('transfers', \App\Http\Controllers\StockTransferController::class)->only(['index', 'create', 'store']);
});

require __DIR__.'/auth.php';
