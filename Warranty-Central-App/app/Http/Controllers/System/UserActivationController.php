<?php

namespace App\Http\Controllers\System;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class UserActivationController extends Controller
{
    public function show(Request $request, $token)
    {
        $email = $request->query('email');
        if (!$email || !$token) {
            return redirect()->route('login')->with('error', 'Liên kết kích hoạt không hợp lệ hoặc thiếu thông tin.');
        }

        $user = User::where('email', $email)->first();
        if (!$user) {
            return redirect()->route('login')->with('error', 'Không tìm thấy tài khoản người dùng.');
        }

        // 1. Kiểm tra tài khoản đã kích hoạt chưa
        if ($user->status === 'active') {
            return redirect()->route('login')->with('error', 'Tài khoản này đã được kích hoạt trước đó. Vui lòng đăng nhập.');
        }

        // 2. Kiểm tra token có hợp lệ và còn tồn tại không (chưa từng dùng và chưa hết hạn)
        if (!Password::broker()->tokenExists($user, $token)) {
            return redirect()->route('login')->with('error', 'Liên kết kích hoạt đã được sử dụng hoặc đã hết hạn (mỗi liên kết chỉ sử dụng được 1 lần). Vui lòng liên hệ quản trị viên để nhận mã mới.');
        }

        return Inertia::render('Auth/Activate', [
            'email' => $email,
            'token' => $token,
        ]);
    }

    public function activate(Request $request)
    {
        $request->validate([
            'token' => 'required',
            'email' => 'required|email',
            'password' => ['required', 'confirmed', \Illuminate\Validation\Rules\Password::defaults()],
        ]);

        $user = User::where('email', $request->email)->first();
        if (!$user) {
            return redirect()->route('login')->with('error', 'Không tìm thấy tài khoản người dùng.');
        }

        // Nếu đã active rồi, chặn tuyệt đối
        if ($user->status === 'active') {
            return redirect()->route('login')->with('error', 'Tài khoản này đã được kích hoạt trước đó. Vui lòng đăng nhập.');
        }

        // Kiểm tra token có tồn tại trong database không (bảo đảm dùng đúng 1 lần)
        if (!Password::broker()->tokenExists($user, $request->token)) {
            return redirect()->route('login')->with('error', 'Liên kết kích hoạt đã được sử dụng hoặc đã hết hạn (mỗi liên kết chỉ sử dụng được 1 lần).');
        }

        $status = Password::broker()->reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'status' => 'active',
                ])->setRememberToken(Str::random(60));

                $user->save();
            }
        );

        if ($status == Password::PASSWORD_RESET) {
            // Đảm bảo token bị xóa vĩnh viễn ngay lập tức
            Password::broker()->deleteToken($user);

            return redirect()->route('login')->with('status', 'Tài khoản đã được kích hoạt thành công! Mỗi liên kết chỉ dùng 1 lần, vui lòng đăng nhập để bắt đầu.');
        }

        return back()->withErrors(['email' => __($status)]);
    }
}
