<?php

use App\Http\Controllers\Api\SepayWebhookController;
use App\Http\Controllers\Api\Storefront\AuthController;
use App\Http\Controllers\Api\Storefront\CatalogController;
use App\Http\Controllers\Api\Storefront\OrderController;
use App\Http\Controllers\Api\Storefront\ReturnController;
use App\Http\Controllers\Api\Storefront\SupportTicketController;
use Illuminate\Support\Facades\Route;

Route::post('webhooks/sepay', [SepayWebhookController::class, 'handle'])->name('api.webhooks.sepay');

Route::prefix('storefront')->name('api.storefront.')->group(function (): void {
    // Catalog & Public Lookup
    Route::get('products', [CatalogController::class, 'products'])->name('products.index');
    Route::get('products/{sku}', [CatalogController::class, 'product'])->name('products.show');
    Route::get('categories', [CatalogController::class, 'categories'])->name('categories');
    Route::get('brands', [CatalogController::class, 'brands'])->name('brands');
    Route::get('settings', [CatalogController::class, 'settings'])->name('settings');
    Route::get('warranty-lookup', [CatalogController::class, 'warrantyLookup'])->name('warranty-lookup');

    // Support Tickets
    Route::get('support-tickets', [SupportTicketController::class, 'index'])->name('support-tickets.index');
    Route::post('support-tickets', [SupportTicketController::class, 'store'])->name('support-tickets.store');

    // Guest Checkout & Orders
    Route::post('guest/orders', [OrderController::class, 'createGuestOrder'])->name('guest.orders.store');
    Route::get('guest/orders/{orderCode}', [OrderController::class, 'guestOrder'])->name('guest.orders.show');
    Route::post('guest/orders/{orderCode}/claim-account', [OrderController::class, 'claimGuestAccount'])->name('guest.orders.claim');
    Route::post('guest/orders/{orderCode}/switch-to-qr', [OrderController::class, 'switchGuestOrderToQr'])->name('guest.orders.switch-to-qr');
    Route::post('guest/orders/{orderCode}/cancel', [OrderController::class, 'cancelGuestOrder'])->name('guest.orders.cancel');

    // Authentication (Email-First + Guest Activation + Login/Register)
    Route::middleware('throttle:8,1')->group(function (): void {
        Route::post('auth/check-email', [AuthController::class, 'checkEmail'])->name('auth.check-email');
        Route::post('auth/activate-guest', [AuthController::class, 'activateGuest'])->name('auth.activate-guest');
        Route::post('auth/register', [AuthController::class, 'register'])->name('auth.register');
        Route::post('auth/login', [AuthController::class, 'login'])->name('auth.login');
        Route::post('auth/forgot-password', [AuthController::class, 'forgotPassword'])->name('auth.forgot-password');
        Route::post('auth/reset-password', [AuthController::class, 'resetPassword'])->name('auth.reset-password');
    });

    // Authenticated Customer Actions
    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::get('orders', [OrderController::class, 'orders'])->name('orders.index');
        Route::get('orders/{orderCode}', [OrderController::class, 'order'])->name('orders.show');
        Route::post('orders', [OrderController::class, 'createOrder'])->name('orders.store');
        Route::post('orders/{orderCode}/cancel', [OrderController::class, 'cancelOrder'])->name('orders.cancel');
        Route::post('orders/{orderCode}/switch-to-qr', [OrderController::class, 'switchOrderToQr'])->name('orders.switch-to-qr');

        Route::get('returns', [ReturnController::class, 'returns'])->name('returns.index');
        Route::post('orders/{orderCode}/returns', [ReturnController::class, 'createReturn'])->name('returns.store');
        Route::post('returns/{returnCode}/cancel', [ReturnController::class, 'cancelReturn'])->name('returns.cancel');
        Route::post('support-tickets/{ticketCode}/cancel', [SupportTicketController::class, 'cancel'])->name('support-tickets.cancel');
        Route::get('customer-tickets', [SupportTicketController::class, 'customerTickets'])->name('customer-tickets.index');
        Route::post('customer-tickets/{ticketCode}/return-schedule', [SupportTicketController::class, 'scheduleReturn'])->name('customer-tickets.return-schedule');
    });
});
