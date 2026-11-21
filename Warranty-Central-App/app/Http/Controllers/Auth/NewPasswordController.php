<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class NewPasswordController extends Controller
{
    /**
     * Display the password reset view.
     */
    public function create(Request $request): Response|RedirectResponse
    {
        $token = $request->route('token');
        $email = $request->query('email');

        if (!$email || !$token) {
            return redirect()->route('password.request')->with('error', 'Liên kết đặt lại mật khẩu không hợp lệ hoặc thiếu thông tin.');
        }

        $user = User::where('email', $email)->first();
        if (!$user) {
            return redirect()->route('password.request')->with('error', 'Không tìm thấy tài khoản người dùng tương ứng.');
        }

        // Kiểm tra token có hợp lệ, còn tồn tại trong DB và chưa hết hạn không (đảm bảo 1-time use)
        if (!Password::broker()->tokenExists($user, $token)) {
            return redirect()->route('password.request')->with('error', 'Liên kết đặt lại mật khẩu này đã được sử dụng hoặc đã hết hạn (mỗi liên kết chỉ sử dụng được 1 lần). Vui lòng gửi lại yêu cầu mới.');
        }

        return Inertia::render('Auth/ResetPassword', [
            'email' => $email,
            'token' => $token,
        ]);
    }

    /**
     * Handle an incoming new password request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'token' => 'required',
            'email' => 'required|email',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = User::where('email', $request->email)->first();
        if (!$user) {
            return redirect()->route('password.request')->with('error', 'Không tìm thấy tài khoản người dùng.');
        }

        // Kiểm tra chặt chẽ token trước khi reset
        if (!Password::broker()->tokenExists($user, $request->token)) {
            return redirect()->route('password.request')->with('error', 'Liên kết đặt lại mật khẩu này đã được sử dụng hoặc đã hết hạn (mỗi liên kết chỉ sử dụng được 1 lần). Vui lòng gửi yêu cầu mới.');
        }

        // Here we will attempt to reset the user's password. If it is successful we
        // will update the password on an actual user model and persist it to the
        // database. Otherwise we will parse the error and return the response.
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user) use ($request) {
                $user->forceFill([
                    'password' => Hash::make($request->password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));
            }
        );

        // If the password was successfully reset, we will redirect the user back to
        // the application's home authenticated view. If there is an error we can
        // redirect them back to where they came from with their error message.
        if ($status == Password::PASSWORD_RESET) {
            // Đảm bảo xóa token vĩnh viễn ngay lập tức
            Password::broker()->deleteToken($user);

            return redirect()->route('login')->with('status', 'Mật khẩu đã được đặt lại thành công! Liên kết đã được vô hiệu hóa, vui lòng đăng nhập bằng mật khẩu mới.');
        }

        throw ValidationException::withMessages([
            'email' => [trans($status)],
        ]);
    }
}
