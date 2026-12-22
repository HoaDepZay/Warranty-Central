<?php

use App\Http\Controllers\CustomerAuthController;
use App\Http\Controllers\StorefrontController;
use Illuminate\Support\Facades\Route;

Route::get('/', [StorefrontController::class, 'home'])->name('home');
Route::get('/home-filter', [StorefrontController::class, 'homeFilter'])->name('home.filter');
Route::get('/products', [StorefrontController::class, 'catalog'])->name('products.index');
Route::get('/products/{sku}', [StorefrontController::class, 'product'])->name('products.show');
Route::get('/warranty-lookup', [StorefrontController::class, 'warrantyLookup'])->name('warranty.lookup');
Route::get('/support', [StorefrontController::class, 'support'])->name('support.index');
Route::post('/support', [StorefrontController::class, 'submitSupport'])->name('support.store');

Route::get('/cart', [StorefrontController::class, 'cart'])->name('cart.index');
Route::post('/cart/items', [StorefrontController::class, 'addToCart'])->name('cart.items.store');
Route::patch('/cart/items/{sku}', [StorefrontController::class, 'updateCart'])->name('cart.items.update');
Route::delete('/cart/items/{sku}', [StorefrontController::class, 'removeFromCart'])->name('cart.items.destroy');

// Guest + Authenticated Checkout & Order Tracking
Route::get('/checkout', [StorefrontController::class, 'checkout'])->name('checkout');
Route::post('/checkout', [StorefrontController::class, 'placeOrder'])->name('checkout.store');
Route::post('/checkout/quick-login', [CustomerAuthController::class, 'quickLogin'])->name('checkout.quick-login');
Route::get('/orders/track', [StorefrontController::class, 'track'])->name('orders.track');
Route::get('/orders/{orderCode}', [StorefrontController::class, 'order'])->name('orders.show');
Route::get('/orders/{orderCode}/payment-status', [StorefrontController::class, 'paymentStatus'])->name('orders.payment-status');
Route::post('/orders/{orderCode}/claim-account', [StorefrontController::class, 'claimAccount'])->name('orders.claim-account');
Route::post('/orders/{orderCode}/switch-to-qr', [StorefrontController::class, 'switchToQr'])->name('orders.switch-to-qr');
Route::post('/orders/{orderCode}/cancel', [StorefrontController::class, 'cancelOrder'])->name('orders.cancel');

Route::middleware('guest')->group(function (): void {
    Route::get('/login', [CustomerAuthController::class, 'loginForm'])->name('account.login');
    Route::post('/auth/check-email', [CustomerAuthController::class, 'checkEmail'])->name('account.check-email');
    Route::post('/auth/activate-guest', [CustomerAuthController::class, 'activateGuest'])->name('account.activate-guest');
    Route::post('/login', [CustomerAuthController::class, 'login'])->name('account.login.store');
    Route::get('/register', [CustomerAuthController::class, 'registerForm'])->name('account.register');
    Route::post('/register', [CustomerAuthController::class, 'register'])->name('account.register.store');
    Route::get('/forgot-password', [CustomerAuthController::class, 'forgotPasswordForm'])->name('account.password.request');
    Route::post('/forgot-password', [CustomerAuthController::class, 'sendResetLink'])->name('account.password.email');
    Route::get('/reset-password', [CustomerAuthController::class, 'resetPasswordForm'])->name('account.password.reset');
    Route::post('/reset-password', [CustomerAuthController::class, 'resetPassword'])->name('account.password.update');
});

Route::middleware('store.customer')->group(function (): void {
    Route::post('/logout', [CustomerAuthController::class, 'logout'])->name('account.logout');
    Route::get('/account', [StorefrontController::class, 'orders'])->name('account.index');
    Route::get('/orders', [StorefrontController::class, 'orders'])->name('orders.index');
    Route::post('/orders/{orderCode}/returns', [StorefrontController::class, 'requestReturn'])->name('orders.returns.store');
    Route::post('/account/tickets/{ticketCode}/cancel', [StorefrontController::class, 'cancelSupportTicket'])->name('account.tickets.cancel');
    Route::post('/account/cases/{ticketCode}/return-schedule', [StorefrontController::class, 'scheduleTicketReturn'])->name('account.cases.return-schedule');
});
