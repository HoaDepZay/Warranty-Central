<?php

namespace App\Http\Controllers\Api\Storefront;

use App\Http\Controllers\Controller;
use App\Mail\CustomerPasswordResetMail;
use App\Models\Customer;
use App\Models\CustomerAccount;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function checkEmail(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:255']]);
        $email = Str::lower(trim($data['email']));

        if (CustomerAccount::query()->where('email', $email)->exists()) {
            return response()->json(['data' => ['status' => 'has_account']]);
        }

        $customer = Customer::query()->where('email', $email)->first();
        if (! $customer) {
            $guestOrder = Order::query()
                ->where('channel', 'website')
                ->where('shipping_email', $email)
                ->with('customer')
                ->latest()
                ->first();
            $customer = $guestOrder?->customer;
            $phone = $guestOrder?->shipping_phone ?: $customer?->phone;
            $name = $guestOrder?->shipping_name ?: $customer?->name;
        } else {
            $phone = $customer->phone;
            $name = $customer->name;
        }

        if ($customer || ! empty($phone)) {
            $digits = preg_replace('/\D+/', '', (string) $phone);
            $masked = strlen($digits) >= 6
                ? substr($digits, 0, 3) . '***' . substr($digits, -3)
                : '***';

            return response()->json([
                'data' => [
                    'status' => 'guest_purchased',
                    'masked_phone' => $masked,
                    'name' => $name,
                ],
            ]);
        }

        return response()->json(['data' => ['status' => 'new_customer']]);
    }

    public function activateGuest(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);
        $email = Str::lower(trim($data['email']));
        $inputDigits = preg_replace('/\D+/', '', $data['phone']);

        if (CustomerAccount::query()->where('email', $email)->exists()) {
            throw ValidationException::withMessages(['email' => 'Email này đã có tài khoản. Vui lòng đăng nhập.']);
        }

        $customer = Customer::query()->where('email', $email)->first();
        $orders = Order::query()->where('channel', 'website')->where('shipping_email', $email)->get();
        if (! $customer && $orders->isNotEmpty()) {
            $customer = Customer::query()->find($orders->first()->customer_id);
        }

        if (! $customer) {
            throw ValidationException::withMessages(['email' => 'Không tìm thấy lịch sử mua hàng với email này.']);
        }

        $knownPhones = collect([$customer->phone])
            ->merge($orders->pluck('shipping_phone'))
            ->filter()
            ->map(fn ($p) => preg_replace('/\D+/', '', (string) $p))
            ->unique()
            ->all();

        if (! in_array($inputDigits, $knownPhones, true)) {
            throw ValidationException::withMessages(['phone' => 'Số điện thoại chưa khớp với đơn hàng đã đặt của email này.']);
        }

        $account = CustomerAccount::query()->create([
            'customer_id' => $customer->id,
            'email' => $email,
            'password' => $data['password'],
        ]);

        return response()->json(['data' => $this->issueToken($account)], 201);
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255', 'unique:customer_accounts,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);
        $data['email'] = Str::lower($data['email']);

        $customer = Customer::query()->where('email', $data['email'])->first();
        if ($customer?->account()->exists()) {
            throw ValidationException::withMessages(['email' => 'Email này đã có tài khoản.']);
        }
        $customer ??= Customer::query()->create([
            'name' => $data['name'], 'phone' => $data['phone'], 'email' => $data['email'],
        ]);
        $customer->update(['name' => $data['name'], 'phone' => $data['phone']]);

        $account = CustomerAccount::query()->create([
            'customer_id' => $customer->id,
            'email' => $data['email'],
            'password' => $data['password'],
        ]);

        return response()->json(['data' => $this->issueToken($account)], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $account = CustomerAccount::query()->with('customer')->where('email', Str::lower($data['email']))->first();

        if (! $account || ! Hash::check($data['password'], $account->password)) {
            throw ValidationException::withMessages(['email' => 'Email hoặc mật khẩu không đúng.']);
        }

        return response()->json(['data' => $this->issueToken($account)]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['data' => ['logged_out' => true]]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'reset_url' => ['nullable', 'url', 'max:500'],
        ]);

        $email = Str::lower(trim($data['email']));
        $account = CustomerAccount::query()->with('customer')->where('email', $email)->first();

        if (! $account) {
            throw ValidationException::withMessages([
                'email' => 'Email này chưa có tài khoản mật khẩu. Nếu bạn từng mua hàng, hãy nhập email ở trang Đăng nhập để kích hoạt tài khoản.',
            ]);
        }

        $plainToken = Str::random(64);
        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            [
                'token' => Hash::make($plainToken),
                'created_at' => now(),
            ]
        );

        $baseResetUrl = $data['reset_url'] ?? (rtrim((string) env('STOREFRONT_URL', 'http://127.0.0.1:8010'), '/') . '/reset-password');
        $separator = str_contains($baseResetUrl, '?') ? '&' : '?';
        $resetUrl = $baseResetUrl . $separator . http_build_query([
            'token' => $plainToken,
            'email' => $email,
        ]);

        $customerName = $account->customer?->name ?: $email;
        Mail::to($email)->send(new CustomerPasswordResetMail($customerName, $resetUrl, 60));

        return response()->json([
            'data' => [
                'sent' => true,
                'message' => 'Đã gửi liên kết đặt lại mật khẩu tới email của bạn.',
            ],
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $email = Str::lower(trim($data['email']));
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $record || ! Hash::check($data['token'], $record->token)) {
            throw ValidationException::withMessages([
                'token' => 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã được sử dụng.',
            ]);
        }

        if (Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            throw ValidationException::withMessages([
                'token' => 'Liên kết đặt lại mật khẩu đã hết hạn (quá 60 phút). Vui lòng yêu cầu lại.',
            ]);
        }

        $account = CustomerAccount::query()->where('email', $email)->first();
        if (! $account) {
            throw ValidationException::withMessages([
                'email' => 'Không tìm thấy tài khoản tương ứng với email này.',
            ]);
        }

        $account->update(['password' => $data['password']]);
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        return response()->json([
            'data' => [
                'reset' => true,
                'message' => 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.',
            ],
        ]);
    }

    private function issueToken(CustomerAccount $account): array
    {
        $account->load('customer');

        return [
            'token' => $account->createToken('warranty-store', ['*'], now()->addDays(30))->plainTextToken,
            'customer' => [
                'id' => $account->customer_id,
                'name' => $account->customer?->name,
                'email' => $account->email,
                'phone' => $account->customer?->phone,
                'address' => $account->customer?->address,
            ],
        ];
    }
}
