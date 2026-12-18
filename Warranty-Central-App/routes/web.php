<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('login');
});

Route::get('/dashboard', [\App\Http\Controllers\DashboardController::class, 'index'])->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::get('tickets/lookup-serial', [\App\Http\Controllers\Ticket\TicketController::class, 'lookupSerial'])->name('tickets.lookup-serial');
    Route::resource('tickets', \App\Http\Controllers\Ticket\TicketController::class);
    Route::put('tickets/{ticket}/status', [\App\Http\Controllers\Ticket\TicketController::class, 'updateStatus'])->name('tickets.updateStatus');
    Route::put('tickets/{ticket}/costs', [\App\Http\Controllers\Ticket\TicketController::class, 'updateCosts'])->name('tickets.updateCosts');
    Route::post('tickets/{ticket}/members', [\App\Http\Controllers\Ticket\TicketMemberController::class, 'store'])->name('tickets.members.store')->middleware('is_ticket_lead');
    Route::delete('tickets/{ticket}/members/{user}', [\App\Http\Controllers\Ticket\TicketMemberController::class, 'destroy'])->name('tickets.members.destroy')->middleware('is_ticket_lead');
    Route::post('tickets/{ticket}/messages', [\App\Http\Controllers\Ticket\TicketMessageController::class, 'store'])->name('tickets.messages.store');
    
    // Ticket Parts
    Route::post('tickets/{ticket}/parts', [\App\Http\Controllers\Ticket\TicketPartController::class, 'store'])
        ->name('tickets.parts.store')
        ->middleware('is_ticket_member');
    Route::delete('tickets/{ticket}/parts/{part}', [\App\Http\Controllers\Ticket\TicketPartController::class, 'destroy'])
        ->name('tickets.parts.destroy')
        ->middleware('is_ticket_member');

    Route::resource('inventory', \App\Http\Controllers\Inventory\PartController::class);
    Route::post('inventory/{inventory}/serials', [\App\Http\Controllers\Inventory\PartSerialController::class, 'store'])->name('inventory.serials.store')->middleware('is_admin');
    Route::post('inventory/{inventory}/adjust-stock', [\App\Http\Controllers\Inventory\PartController::class, 'adjustStock'])->name('inventory.adjust-stock');

    // Warranty Serials Management (Xuất kho & Lưu Serial bảo hành)
    Route::get('warranty-serials', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'index'])->name('warranty-serials.index');
    Route::get('warranty-serials/lookup-order', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'lookupOrder'])->name('warranty-serials.lookup-order');
    Route::post('warranty-serials', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'store'])->name('warranty-serials.store');
    Route::delete('warranty-serials/{warrantySerial}', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'destroy'])->name('warranty-serials.destroy')->middleware('is_admin');
    
    // Retail Orders (BÃƒÂ¡n lÃ¡ÂºÂ»)
    Route::resource('customers', \App\Http\Controllers\CRM\CustomerController::class);
    Route::get('retail', [\App\Http\Controllers\Retail\RetailOrderController::class, 'index'])->name('retail.index');
    Route::get('retail/create', [\App\Http\Controllers\Retail\RetailOrderController::class, 'create'])->name('retail.create');
    Route::post('retail', [\App\Http\Controllers\Retail\RetailOrderController::class, 'store'])->name('retail.store');
    Route::get('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'show'])->name('retail.show');
    Route::put('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'update'])->name('retail.update');
    Route::post('retail/{order}/cancel', [\App\Http\Controllers\Retail\RetailOrderController::class, 'cancel'])->name('retail.cancel');
    Route::post('retail/{order}/refresh-qr', [\App\Http\Controllers\Retail\RetailOrderController::class, 'refreshQr'])->name('retail.refresh-qr');
    Route::get('retail/{order}/payment-status', [\App\Http\Controllers\Retail\RetailOrderController::class, 'paymentStatus'])->name('retail.payment-status');
    Route::patch('retail/{order}/website-status', [\App\Http\Controllers\Retail\RetailOrderController::class, 'updateWebsiteStatus'])->name('retail.website-status')->middleware('is_admin');
    Route::patch('retail/{order}/website-payment', [\App\Http\Controllers\Retail\RetailOrderController::class, 'updateWebsitePayment'])->name('retail.website-payment')->middleware('is_admin');
    Route::delete('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'destroy'])->name('retail.destroy');
    
    // User Management (Admin only)
    Route::patch('users/{user}/toggle-status', [\App\Http\Controllers\System\UserController::class, 'toggleStatus'])
        ->name('users.toggle-status')->middleware('is_admin');
    Route::resource('users', \App\Http\Controllers\System\UserController::class)->middleware('is_admin');

    // Granular RBAC & Delegation
    Route::get('permissions', [\App\Http\Controllers\System\PermissionController::class, 'index'])->name('permissions.index');
    Route::post('permissions/users/{user}', [\App\Http\Controllers\System\PermissionController::class, 'updateUserPermissions'])->name('permissions.users.update');
    Route::post('permissions/delegate', [\App\Http\Controllers\System\PermissionController::class, 'delegate'])->name('permissions.delegate');
    Route::delete('permissions/delegate/{userPermission}', [\App\Http\Controllers\System\PermissionController::class, 'revokeDelegation'])->name('permissions.delegate.revoke');
    Route::get('storefront/settings', [\App\Http\Controllers\System\StorefrontSettingsController::class, 'edit'])->name('storefront.settings.edit')->middleware('is_admin');
    Route::patch('storefront/settings', [\App\Http\Controllers\System\StorefrontSettingsController::class, 'update'])->name('storefront.settings.update')->middleware('is_admin');
    Route::get('storefront/returns', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'index'])->name('storefront.returns.index')->middleware('is_admin');
    Route::get('storefront/returns/{storefrontReturn}', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'show'])->name('storefront.returns.show')->middleware('is_admin');
    Route::patch('storefront/returns/{storefrontReturn}/decision', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'decide'])->name('storefront.returns.decision')->middleware('is_admin');
    Route::post('storefront/returns/{storefrontReturn}/receive', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'receive'])->name('storefront.returns.receive')->middleware('is_admin');
    Route::post('storefront/returns/{storefrontReturn}/refund', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'refund'])->name('storefront.returns.refund')->middleware('is_admin');
    Route::resource('warehouses', \App\Http\Controllers\Inventory\WarehouseController::class)->middleware('is_admin');
    Route::resource('brands', \App\Http\Controllers\Inventory\BrandController::class)->middleware('is_admin');
    Route::resource('categories', \App\Http\Controllers\Inventory\CategoryController::class)->middleware('is_admin');
    Route::resource('units', \App\Http\Controllers\Inventory\UnitController::class)->middleware('is_admin')->only(['store']);
    Route::resource('suppliers', \App\Http\Controllers\Inventory\SupplierController::class)->middleware('is_admin')->only(['store']);
    Route::resource('transfers', \App\Http\Controllers\Inventory\StockTransferController::class)->only(['index', 'create', 'store']);

    // On-site Tasks
    Route::post('tickets/{ticket}/onsite-tasks', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'store'])->name('tickets.onsite-tasks.store');
    Route::get('tickets/{ticket}/onsite-tasks/create', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'create'])->name('tickets.onsite-tasks.create');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/confirm', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'confirm'])->name('onsite-tasks.confirm');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/reject', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'reject'])->name('onsite-tasks.reject');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/checkin', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'checkin'])->name('onsite-tasks.checkin');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/checkout', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'checkout'])->name('onsite-tasks.checkout');
    Route::get('onsite-tasks/{task}', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'show'])->name('onsite-tasks.show');
    Route::get('schedule', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'mySchedule'])->name('schedule.mine');
    Route::get('schedule/all', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'allSchedule'])->name('schedule.all');
    Route::match(['put', 'post'], 'tickets/{ticket}/payment', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'confirmPayment'])->name('tickets.confirmPayment');

    // Technician Commissions & Payroll
    Route::get('commissions', [\App\Http\Controllers\System\CommissionController::class, 'index'])->name('commissions.index');
    Route::post('commissions/{commission}/approve', [\App\Http\Controllers\System\CommissionController::class, 'approve'])->name('commissions.approve')->middleware('is_admin');
    Route::post('commissions/{commission}/pay', [\App\Http\Controllers\System\CommissionController::class, 'markPaid'])->name('commissions.pay')->middleware('is_admin');
});

require __DIR__.'/auth.php';

if (app()->environment('local', 'testing')) {
    Route::get('/_test/activation-link', function (\Illuminate\Http\Request $request) {
        $user = \App\Models\User::where('email', $request->email)->firstOrFail();
        $token = \Illuminate\Support\Facades\Password::broker()->createToken($user);
        return response()->json([
            'link' => url('/activate/' . $token . '?email=' . urlencode($user->email)),
            'token' => $token,
        ]);
    });
}

