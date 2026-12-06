<?php

use App\Http\Controllers\Api\SepayWebhookController;
use App\Http\Controllers\Api\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::post('webhooks/sepay', [SepayWebhookController::class, 'handle'])->name('api.webhooks.sepay');

Route::prefix('storefront')->name('api.storefront.')->group(function (): void {
    Route::get('products', [StorefrontController::class, 'products'])->name('products.index');
    Route::get('products/{sku}', [StorefrontController::class, 'product'])->name('products.show');
    Route::get('categories', [StorefrontController::class, 'categories'])->name('categories');
    Route::get('brands', [StorefrontController::class, 'brands'])->name('brands');
    Route::get('settings', [StorefrontController::class, 'settings'])->name('settings');
    Route::get('warranty-lookup', [StorefrontController::class, 'warrantyLookup'])->name('warranty-lookup');

    Route::middleware('throttle:8,1')->group(function (): void {
        Route::post('auth/register', [StorefrontController::class, 'register'])->name('auth.register');
        Route::post('auth/login', [StorefrontController::class, 'login'])->name('auth.login');
    });

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('auth/logout', [StorefrontController::class, 'logout'])->name('auth.logout');
        Route::get('orders', [StorefrontController::class, 'orders'])->name('orders.index');
        Route::get('returns', [StorefrontController::class, 'returns'])->name('returns.index');
        Route::get('orders/{orderCode}', [StorefrontController::class, 'order'])->name('orders.show');
        Route::post('orders', [StorefrontController::class, 'createOrder'])->name('orders.store');
        Route::post('orders/{orderCode}/cancel', [StorefrontController::class, 'cancelOrder'])->name('orders.cancel');
        Route::post('orders/{orderCode}/returns', [StorefrontController::class, 'createReturn'])->name('returns.store');
        Route::post('returns/{returnCode}/cancel', [StorefrontController::class, 'cancelReturn'])->name('returns.cancel');
    });
});
