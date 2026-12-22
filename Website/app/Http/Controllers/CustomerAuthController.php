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

    public function checkEmail(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:255']]);

        try {
            $result = $this->api->checkEmail($data['email']);

            return response()->json(['ok' => true, 'data' => $result]);
        } catch (StorefrontApiException $exception) {
            return response()->json(['ok' => false, 'message' => $exception->getMessage()], 422);
        }
    }

    public function activateGuest(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'password_confirmation' => ['required', 'string'],
        ]);

        try {
            $result = $this->api->activateGuest($validated);
        } catch (StorefrontApiException $exception) {
            return back()
                ->withInput($request->only('email', 'phone'))
                ->with('auth_step', 'guest_purchased')
                ->withErrors($exception->errors ?: ['phone' => $exception->getMessage()]);
        }

        $request->session()->regenerate();
        $request->session()->put('store_token', $result['token']);
        $request->session()->put('store_customer', $result['customer']);

        return redirect()->intended(route('account.index'))->with('success', 'Đã kích hoạt tài khoản và đồng bộ toàn bộ đơn hàng trước đó!');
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

    public function quickLogin(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        try {
            $result = $this->api->login($credentials);
        } catch (StorefrontApiException $exception) {
            return redirect()->route('checkout')
                ->withInput($request->only('email'))
                ->withErrors($exception->errors ?: ['quick_login' => $exception->getMessage()]);
        }

        $request->session()->regenerate();
        $request->session()->put('store_token', $result['token']);
        $request->session()->put('store_customer', $result['customer']);

        return redirect()->route('checkout')->with('success', 'Đã đăng nhập và tự động điền thông tin khách hàng.');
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

    public function forgotPasswordForm(Request $request): View|RedirectResponse
    {
        if (session()->has('store_token')) {
            return redirect()->route('account.index');
        }

        return view('auth.forgot-password', [
            'email' => (string) $request->query('email', ''),
        ]);
    }

    public function sendResetLink(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        try {
            $result = $this->api->forgotPassword(
                $validated['email'],
                route('account.password.reset')
            );
        } catch (StorefrontApiException $exception) {
            return back()
                ->withInput($request->only('email'))
                ->withErrors($exception->errors ?: ['email' => $exception->getMessage()]);
        }

        return back()
            ->withInput($request->only('email'))
            ->with('status', $result['message'] ?? 'Đã gửi liên kết đặt lại mật khẩu tới email của bạn.');
    }

    public function resetPasswordForm(Request $request): View|RedirectResponse
    {
        if (session()->has('store_token')) {
            return redirect()->route('account.index');
        }

        $token = (string) $request->query('token', '');
        $email = (string) $request->query('email', '');

        if ($token === '' || $email === '') {
            return redirect()->route('account.password.request')
                ->withErrors(['email' => 'Liên kết đặt lại mật khẩu không hợp lệ hoặc bị thiếu thông tin.']);
        }

        return view('auth.reset-password', [
            'token' => $token,
            'email' => $email,
        ]);
    }

    public function resetPassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'password_confirmation' => ['required', 'string'],
        ]);

        try {
            $result = $this->api->resetPassword($validated);
        } catch (StorefrontApiException $exception) {
            return back()
                ->withInput($request->only('email', 'token'))
                ->withErrors($exception->errors ?: ['password' => $exception->getMessage()]);
        }

        return redirect()->route('account.login')
            ->withInput(['email' => $validated['email']])
            ->with('auth_step', 'has_account')
            ->with('success', $result['message'] ?? 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay.');
    }
}
