<?php

namespace App\Http\Controllers;

use App\Services\StorefrontApi;
use App\Services\StorefrontApiException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;

class CustomerAuthController extends Controller
{
    public function __construct(private readonly StorefrontApi $api) {}

    public function loginForm(Request $request): View|RedirectResponse
    {
        if (session()->has('store_token')) {
            return redirect()->route('account.index');
        }
        if ($request->query('next') === route('checkout')) {
            session()->put('url.intended', route('checkout'));
        }

        return view('auth.login');
    }

    public function registerForm(Request $request): View|RedirectResponse
    {
        if (session()->has('store_token')) {
            return redirect()->route('account.index');
        }
        if ($request->query('next') === route('checkout')) {
            session()->put('url.intended', route('checkout'));
        }

        return view('auth.register');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        try {
            $result = $this->api->login($credentials);
        } catch (StorefrontApiException $exception) {
            return back()->withInput($request->only('email'))
                ->withErrors($exception->errors ?: ['email' => $exception->getMessage()]);
        }

        $request->session()->regenerate();
        $request->session()->put('store_token', $result['token']);
        $request->session()->put('store_customer', $result['customer']);

        return redirect()->intended(route('account.index'))->with('success', 'Đăng nhập thành công.');
    }

    public function register(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        try {
            $result = $this->api->register($validated);
        } catch (StorefrontApiException $exception) {
            return back()->withInput($request->except('password', 'password_confirmation'))
                ->withErrors($exception->errors ?: ['email' => $exception->getMessage()]);
        }

        $request->session()->regenerate();
        $request->session()->put('store_token', $result['token']);
        $request->session()->put('store_customer', $result['customer']);

        return redirect()->intended(route('account.index'))->with('success', 'Tài khoản đã được tạo.');
    }

    public function logout(Request $request): RedirectResponse
    {
        try {
            $this->api->logout();
        } catch (StorefrontApiException) {
            // Local session still needs to be closed if the backend is unreachable.
        }

        $request->session()->forget(['store_token', 'store_customer']);
        $request->session()->regenerateToken();

        return redirect()->route('home')->with('success', 'Bạn đã đăng xuất.');
    }
}
