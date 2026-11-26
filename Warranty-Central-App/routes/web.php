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
    Route::post('inventory/{inventory}/adjust-stock', [\App\Http\Controllers\Inventory\PartController::class, 'adjustStock'])->name('inventory.adjust-stock');
    
    // Retail Orders (BÃƒÂ¡n lÃ¡ÂºÂ»)
    Route::resource('customers', \App\Http\Controllers\CRM\CustomerController::class);
    Route::get('retail', [\App\Http\Controllers\Retail\RetailOrderController::class, 'index'])->name('retail.index');
    Route::get('retail/create', [\App\Http\Controllers\Retail\RetailOrderController::class, 'create'])->name('retail.create');
    Route::post('retail', [\App\Http\Controllers\Retail\RetailOrderController::class, 'store'])->name('retail.store');
    Route::get('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'show'])->name('retail.show');
    Route::put('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'update'])->name('retail.update');
    Route::post('retail/{order}/cancel', [\App\Http\Controllers\Retail\RetailOrderController::class, 'cancel'])->name('retail.cancel');
    Route::delete('retail/{order}', [\App\Http\Controllers\Retail\RetailOrderController::class, 'destroy'])->name('retail.destroy');
    
    // User Management (Admin only)
    Route::patch('users/{user}/toggle-status', [\App\Http\Controllers\System\UserController::class, 'toggleStatus'])
        ->name('users.toggle-status')->middleware('is_admin');
    Route::resource('users', \App\Http\Controllers\System\UserController::class)->middleware('is_admin');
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

    // Notifications & Mute
    Route::get('notifications', [\App\Http\Controllers\System\NotificationController::class, 'index'])->name('notifications.index');
    Route::match(['put', 'post'], 'notifications/{notification}/read', [\App\Http\Controllers\System\NotificationController::class, 'markAsRead'])->name('notifications.markAsRead');
    Route::match(['put', 'post'], 'notifications/read-all', [\App\Http\Controllers\System\NotificationController::class, 'markAllAsRead'])->name('notifications.markAllAsRead');
    Route::post('tickets/{ticket}/toggle-mute', [\App\Http\Controllers\System\NotificationController::class, 'toggleMuteTicket'])->name('tickets.toggleMute');
    Route::get('profile/notification-settings', [\App\Http\Controllers\System\NotificationController::class, 'getSettings'])->name('profile.notification-settings.get');
    Route::match(['put', 'post'], 'profile/notification-settings', [\App\Http\Controllers\System\NotificationController::class, 'updateSettings'])->name('profile.notification-settings.update');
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

