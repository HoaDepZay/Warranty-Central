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
    // Tickets (Phiếu bảo hành & Sửa chữa)
    Route::get('tickets/lookup-serial', [\App\Http\Controllers\Ticket\TicketController::class, 'lookupSerial'])
        ->name('tickets.lookup-serial')->middleware('permission:tickets.view|tickets.create');
    Route::get('tickets', [\App\Http\Controllers\Ticket\TicketController::class, 'index'])
        ->name('tickets.index')->middleware('permission:tickets.view');
    Route::get('tickets/create', [\App\Http\Controllers\Ticket\TicketController::class, 'create'])
        ->name('tickets.create')->middleware('permission:tickets.create');
    Route::post('tickets', [\App\Http\Controllers\Ticket\TicketController::class, 'store'])
        ->name('tickets.store')->middleware('permission:tickets.create');
    Route::get('tickets/{ticket}', [\App\Http\Controllers\Ticket\TicketController::class, 'show'])
        ->name('tickets.show')->middleware('permission:tickets.view');
    Route::get('tickets/{ticket}/edit', [\App\Http\Controllers\Ticket\TicketController::class, 'edit'])
        ->name('tickets.edit')->middleware('permission:tickets.update');
    Route::put('tickets/{ticket}', [\App\Http\Controllers\Ticket\TicketController::class, 'update'])
        ->name('tickets.update')->middleware('permission:tickets.update');
    Route::patch('tickets/{ticket}', [\App\Http\Controllers\Ticket\TicketController::class, 'update'])
        ->middleware('permission:tickets.update');
    Route::delete('tickets/{ticket}', [\App\Http\Controllers\Ticket\TicketController::class, 'destroy'])
        ->name('tickets.destroy')->middleware('permission:tickets.delete');
    Route::put('tickets/{ticket}/status', [\App\Http\Controllers\Ticket\TicketController::class, 'updateStatus'])
        ->name('tickets.updateStatus')->middleware('permission:tickets.update|tickets.complete');
    Route::put('tickets/{ticket}/completion', [\App\Http\Controllers\Ticket\TicketController::class, 'updateCompletion'])
        ->name('tickets.updateCompletion')->middleware('permission:tickets.update|tickets.complete');
    Route::put('tickets/{ticket}/costs', [\App\Http\Controllers\Ticket\TicketController::class, 'updateCosts'])
        ->name('tickets.updateCosts')->middleware('permission:tickets.update|tickets.complete');
    Route::post('tickets/{ticket}/members', [\App\Http\Controllers\Ticket\TicketMemberController::class, 'store'])
        ->name('tickets.members.store')->middleware(['is_ticket_lead', 'permission:tickets.assign']);
    Route::delete('tickets/{ticket}/members/{user}', [\App\Http\Controllers\Ticket\TicketMemberController::class, 'destroy'])
        ->name('tickets.members.destroy')->middleware(['is_ticket_lead', 'permission:tickets.assign']);
    Route::post('tickets/{ticket}/messages', [\App\Http\Controllers\Ticket\TicketMessageController::class, 'store'])
        ->name('tickets.messages.store')->middleware('permission:tickets.view|tickets.update');

    // Customer Support Requests (Yêu cầu hỗ trợ từ Website)
    Route::get('support-requests', [\App\Http\Controllers\Support\SupportRequestController::class, 'index'])
        ->name('support-requests.index')->middleware('permission:support_requests.view|support_requests.process');
    Route::patch('support-requests/{supportRequest}', [\App\Http\Controllers\Support\SupportRequestController::class, 'update'])
        ->name('support-requests.update')->middleware('permission:support_requests.process');
    
    // Ticket Parts
    Route::post('tickets/{ticket}/parts', [\App\Http\Controllers\Ticket\TicketPartController::class, 'store'])
        ->name('tickets.parts.store')
        ->middleware(['is_ticket_member', 'permission:tickets.update|tickets.complete']);
    Route::delete('tickets/{ticket}/parts/{part}', [\App\Http\Controllers\Ticket\TicketPartController::class, 'destroy'])
        ->name('tickets.parts.destroy')
        ->middleware(['is_ticket_member', 'permission:tickets.update|tickets.complete']);

    // Inventory (Kho & Sản phẩm)
    Route::get('inventory', [\App\Http\Controllers\Inventory\PartController::class, 'index'])
        ->name('inventory.index')->middleware('permission:inventory.view');
    Route::get('inventory/create', [\App\Http\Controllers\Inventory\PartController::class, 'create'])
        ->name('inventory.create')->middleware('permission:inventory.create');
    Route::post('inventory', [\App\Http\Controllers\Inventory\PartController::class, 'store'])
        ->name('inventory.store')->middleware('permission:inventory.create');
    Route::get('inventory/{inventory}', [\App\Http\Controllers\Inventory\PartController::class, 'show'])
        ->name('inventory.show')->middleware('permission:inventory.view');
    Route::get('inventory/{inventory}/edit', [\App\Http\Controllers\Inventory\PartController::class, 'edit'])
        ->name('inventory.edit')->middleware('permission:inventory.update');
    Route::put('inventory/{inventory}', [\App\Http\Controllers\Inventory\PartController::class, 'update'])
        ->name('inventory.update')->middleware('permission:inventory.update');
    Route::patch('inventory/{inventory}', [\App\Http\Controllers\Inventory\PartController::class, 'update'])
        ->middleware('permission:inventory.update');
    Route::delete('inventory/{inventory}', [\App\Http\Controllers\Inventory\PartController::class, 'destroy'])
        ->name('inventory.destroy')->middleware('permission:inventory.delete');
    Route::post('inventory/{inventory}/serials', [\App\Http\Controllers\Inventory\PartSerialController::class, 'store'])
        ->name('inventory.serials.store')->middleware('permission:inventory.adjust_stock');
    Route::post('inventory/{inventory}/adjust-stock', [\App\Http\Controllers\Inventory\PartController::class, 'adjustStock'])
        ->name('inventory.adjust-stock')->middleware('permission:inventory.adjust_stock');

    // Warranty Serials Management (Xuất kho & Lưu Serial bảo hành)
    Route::get('warranty-serials', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'index'])
        ->name('warranty-serials.index')->middleware('permission:warranty_serials.view');
    Route::get('warranty-serials/lookup-order', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'lookupOrder'])
        ->name('warranty-serials.lookup-order')->middleware('permission:warranty_serials.view|warranty_serials.create');
    Route::post('warranty-serials', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'store'])
        ->name('warranty-serials.store')->middleware('permission:warranty_serials.create');
    Route::delete('warranty-serials/{warrantySerial}', [\App\Http\Controllers\Inventory\WarrantySerialController::class, 'destroy'])
        ->name('warranty-serials.destroy')->middleware('permission:warranty_serials.delete');
    
    // Customers (Khách hàng)
    Route::get('customers', [\App\Http\Controllers\CRM\CustomerController::class, 'index'])
        ->name('customers.index')->middleware('permission:customers.view');
    Route::get('customers/create', [\App\Http\Controllers\CRM\CustomerController::class, 'create'])
        ->name('customers.create')->middleware('permission:customers.create');
    Route::post('customers', [\App\Http\Controllers\CRM\CustomerController::class, 'store'])
        ->name('customers.store')->middleware('permission:customers.create');
    Route::get('customers/{customer}', [\App\Http\Controllers\CRM\CustomerController::class, 'show'])
        ->name('customers.show')->middleware('permission:customers.view');
    Route::get('customers/{customer}/edit', [\App\Http\Controllers\CRM\CustomerController::class, 'edit'])
        ->name('customers.edit')->middleware('permission:customers.update');
    Route::put('customers/{customer}', [\App\Http\Controllers\CRM\CustomerController::class, 'update'])
        ->name('customers.update')->middleware('permission:customers.update');
    Route::patch('customers/{customer}', [\App\Http\Controllers\CRM\CustomerController::class, 'update'])
        ->middleware('permission:customers.update');
    Route::delete('customers/{customer}', [\App\Http\Controllers\CRM\CustomerController::class, 'destroy'])
        ->name('customers.destroy')->middleware('permission:customers.delete');

    // Retail Orders (Bán lẻ & Đơn Website)
    Route::get('retail', [\App\Http\Controllers\Retail\RetailOrderController::class, 'index'])
        ->name('retail.index')->middleware('permission:orders.view');
    Route::get('retail/create', [\App\Http\Controllers\Retail\RetailOrderController::class, 'create'])
        ->name('retail.create')->middleware('permission:orders.pos_create');
    Route::post('retail', [\App\Http\Controllers\Retail\RetailOrderController::class, 'store'])
        ->name('retail.store')->middleware('permission:orders.pos_create');
    Route::get('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'show'])
        ->name('retail.show')->middleware('permission:orders.view');
    Route::put('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'update'])
        ->name('retail.update')->middleware('permission:orders.website_process|orders.pos_create');
    Route::post('retail/{order}/cancel', [\App\Http\Controllers\Retail\RetailOrderController::class, 'cancel'])
        ->name('retail.cancel')->middleware('permission:orders.cancel');
    Route::post('retail/{order}/refresh-qr', [\App\Http\Controllers\Retail\RetailOrderController::class, 'refreshQr'])
        ->name('retail.refresh-qr')->middleware('permission:orders.payment_manage|orders.pos_create');
    Route::get('retail/{order}/payment-status', [\App\Http\Controllers\Retail\RetailOrderController::class, 'paymentStatus'])
        ->name('retail.payment-status')->middleware('permission:orders.view');
    Route::patch('retail/{order}/website-status', [\App\Http\Controllers\Retail\RetailOrderController::class, 'updateWebsiteStatus'])
        ->name('retail.website-status')->middleware('permission:orders.website_process');
    Route::patch('retail/{order}/website-payment', [\App\Http\Controllers\Retail\RetailOrderController::class, 'updateWebsitePayment'])
        ->name('retail.website-payment')->middleware('permission:orders.payment_manage');
    Route::delete('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'destroy'])
        ->name('retail.destroy')->middleware('permission:orders.cancel');
    
    // User Management
    Route::patch('users/{user}/toggle-status', [\App\Http\Controllers\System\UserController::class, 'toggleStatus'])
        ->name('users.toggle-status')->middleware('permission:staff.manage');
    Route::resource('users', \App\Http\Controllers\System\UserController::class)->middleware('permission:staff.manage');

    // Granular RBAC & Delegation
    Route::get('permissions', [\App\Http\Controllers\System\PermissionController::class, 'index'])->name('permissions.index');
    Route::post('permissions/users/{user}', [\App\Http\Controllers\System\PermissionController::class, 'updateUserPermissions'])
        ->name('permissions.users.update')->middleware('permission:permissions.grant');
    Route::post('permissions/delegate', [\App\Http\Controllers\System\PermissionController::class, 'delegate'])->name('permissions.delegate');
    Route::delete('permissions/delegate/{userPermission}', [\App\Http\Controllers\System\PermissionController::class, 'revokeDelegation'])->name('permissions.delegate.revoke');
    Route::get('storefront/settings', [\App\Http\Controllers\System\StorefrontSettingsController::class, 'edit'])
        ->name('storefront.settings.edit')->middleware('permission:storefront.settings');
    Route::patch('storefront/settings', [\App\Http\Controllers\System\StorefrontSettingsController::class, 'update'])
        ->name('storefront.settings.update')->middleware('permission:storefront.settings');
    Route::get('storefront/returns', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'index'])
        ->name('storefront.returns.index')->middleware('permission:orders.website_process|orders.payment_manage');
    Route::get('storefront/returns/{storefrontReturn}', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'show'])
        ->name('storefront.returns.show')->middleware('permission:orders.website_process|orders.payment_manage');
    Route::patch('storefront/returns/{storefrontReturn}/decision', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'decide'])
        ->name('storefront.returns.decision')->middleware('permission:orders.website_process|orders.payment_manage');
    Route::post('storefront/returns/{storefrontReturn}/receive', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'receive'])
        ->name('storefront.returns.receive')->middleware('permission:orders.website_process');
    Route::post('storefront/returns/{storefrontReturn}/refund', [\App\Http\Controllers\Retail\StorefrontReturnController::class, 'refund'])
        ->name('storefront.returns.refund')->middleware('permission:orders.payment_manage');
    Route::resource('warehouses', \App\Http\Controllers\Inventory\WarehouseController::class)->middleware('permission:inventory.view');
    Route::resource('brands', \App\Http\Controllers\Inventory\BrandController::class)->middleware('permission:inventory.view');
    Route::resource('categories', \App\Http\Controllers\Inventory\CategoryController::class)->middleware('permission:inventory.view');
    Route::resource('units', \App\Http\Controllers\Inventory\UnitController::class)->middleware('permission:inventory.create')->only(['store']);
    Route::resource('suppliers', \App\Http\Controllers\Inventory\SupplierController::class)->middleware('permission:inventory.create')->only(['store']);
    Route::resource('transfers', \App\Http\Controllers\Inventory\StockTransferController::class)
        ->only(['index', 'create', 'store'])->middleware('permission:inventory.transfer');

    // On-site Tasks
    Route::post('tickets/{ticket}/onsite-tasks', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'store'])
        ->name('tickets.onsite-tasks.store')->middleware('permission:schedule.assign');
    Route::get('tickets/{ticket}/onsite-tasks/create', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'create'])
        ->name('tickets.onsite-tasks.create')->middleware('permission:schedule.assign');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/confirm', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'confirm'])
        ->name('onsite-tasks.confirm')->middleware('permission:schedule.view_own|schedule.assign');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/reject', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'reject'])
        ->name('onsite-tasks.reject')->middleware('permission:schedule.view_own|schedule.assign');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/checkin', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'checkin'])
        ->name('onsite-tasks.checkin')->middleware('permission:schedule.view_own|schedule.assign');
    Route::match(['put', 'post'], 'onsite-tasks/{task}/checkout', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'checkout'])
        ->name('onsite-tasks.checkout')->middleware('permission:schedule.view_own|schedule.assign');
    Route::get('onsite-tasks/{task}', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'show'])
        ->name('onsite-tasks.show')->middleware('permission:schedule.view_own|schedule.view_all');
    Route::get('schedule', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'mySchedule'])
        ->name('schedule.mine')->middleware('permission:schedule.view_own|schedule.view_all');
    Route::get('schedule/all', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'allSchedule'])
        ->name('schedule.all')->middleware('permission:schedule.view_all');
    Route::match(['put', 'post'], 'tickets/{ticket}/payment', [\App\Http\Controllers\Ticket\OnsiteTaskController::class, 'confirmPayment'])
        ->name('tickets.confirmPayment')->middleware('permission:orders.payment_manage|tickets.complete');

    // Technician Commissions & Payroll
    Route::get('commissions', [\App\Http\Controllers\System\CommissionController::class, 'index'])
        ->name('commissions.index')->middleware('permission:commissions.view_own|commissions.view_all');
    Route::post('commissions/{commission}/approve', [\App\Http\Controllers\System\CommissionController::class, 'approve'])
        ->name('commissions.approve')->middleware('permission:commissions.pay');
    Route::post('commissions/{commission}/pay', [\App\Http\Controllers\System\CommissionController::class, 'markPaid'])
        ->name('commissions.pay')->middleware('permission:commissions.pay');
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

