<?php

use App\Http\Controllers\CustomerAuthController;
use App\Http\Controllers\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::get('/', [StorefrontController::class, 'home'])->name('home');
Route::get('/products', [StorefrontController::class, 'catalog'])->name('products.index');
Route::get('/products/{sku}', [StorefrontController::class, 'product'])->name('products.show');
Route::get('/warranty-lookup', [StorefrontController::class, 'warrantyLookup'])->name('warranty.lookup');

Route::get('/cart', [StorefrontController::class, 'cart'])->name('cart.index');
Route::post('/cart/items', [StorefrontController::class, 'addToCart'])->name('cart.items.store');
Route::patch('/cart/items/{sku}', [StorefrontController::class, 'updateCart'])->name('cart.items.update');
Route::delete('/cart/items/{sku}', [StorefrontController::class, 'removeFromCart'])->name('cart.items.destroy');

Route::middleware('guest')->group(function (): void {
    Route::get('/login', [CustomerAuthController::class, 'loginForm'])->name('account.login');
    Route::post('/login', [CustomerAuthController::class, 'login'])->name('account.login.store');
    Route::get('/register', [CustomerAuthController::class, 'registerForm'])->name('account.register');
    Route::post('/register', [CustomerAuthController::class, 'register'])->name('account.register.store');
});

Route::middleware('store.customer')->group(function (): void {
    Route::post('/logout', [CustomerAuthController::class, 'logout'])->name('account.logout');
    Route::get('/checkout', [StorefrontController::class, 'checkout'])->name('checkout');
    Route::post('/checkout', [StorefrontController::class, 'placeOrder'])->name('checkout.store');
    Route::get('/account', [StorefrontController::class, 'orders'])->name('account.index');
    Route::get('/orders', [StorefrontController::class, 'orders'])->name('orders.index');
    Route::get('/orders/track', [StorefrontController::class, 'track'])->name('orders.track');
    Route::get('/orders/{orderCode}', [StorefrontController::class, 'order'])->name('orders.show');
    Route::post('/orders/{orderCode}/cancel', [StorefrontController::class, 'cancelOrder'])->name('orders.cancel');
    Route::post('/orders/{orderCode}/returns', [StorefrontController::class, 'requestReturn'])->name('orders.returns.store');
});
