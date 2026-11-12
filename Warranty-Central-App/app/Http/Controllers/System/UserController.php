<?php

namespace App\Http\Controllers\System;

use App\Http\Controllers\Controller;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index()
    {
        $users = User::latest()->get();
        return Inertia::render('Users/Index', [
            'users' => $users
        ]);
    }

    public function create()
    {
        return Inertia::render('Users/Create');
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:'.User::class,
            'role' => 'required|in:admin,receptionist,technician',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => \Illuminate\Support\Facades\Hash::make(\Illuminate\Support\Str::random(32)),
            'role' => $request->role,
            'status' => 'pending',
        ]);

        $token = \Illuminate\Support\Facades\Password::broker()->createToken($user);
        try {
            \Illuminate\Support\Facades\Mail::to($user->email)->send(new \App\Mail\UserActivationMail($user, $token));
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('Lỗi gửi email kích hoạt nhân viên: ' . $e->getMessage());
        }

        return redirect()->route('users.index')->with('success', 'Nhân viên đã được tạo và email kích hoạt đã được gửi.');
    }

    public function edit(User $user)
    {
        return Inertia::render('Users/Edit', [
            'user' => $user
        ]);
    }

    public function update(Request $request, User $user)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:'.User::class.',email,'.$user->id,
            'role' => 'required|in:admin,receptionist,technician',
        ]);

        $user->fill([
            'name' => $request->name,
            'email' => $request->email,
            'role' => $request->role,
        ]);

        if ($request->filled('password')) {
            $request->validate([
                'password' => ['confirmed', Rules\Password::defaults()],
            ]);
            $user->password = Hash::make($request->password);
        }

        $user->save();

        return redirect()->route('users.index')->with('success', 'ThÃ´ng tin nhÃ¢n viÃªn Ä‘Ã£ Ä‘Æ°á»£c cáº­p nháº­t.');
    }

    public function toggleStatus(User $user)
    {
        if ($user->id === auth()->id()) {
            return back()->with('error', 'Không thể tự thay đổi trạng thái của chính mình.');
        }

        $user->status = $user->status === 'active' ? 'inactive' : 'active';
        $user->save();

        return back()->with('success', 'Đã cập nhật trạng thái nhân viên.');
    }

    public function destroy(User $user)
    {
        if ($user->id === auth()->id()) {
            return back()->with('error', 'Không thể tự xóa tài khoản của chính mình.');
        }
        
        $user->delete();

        return redirect()->route('users.index')->with('success', 'NhÃ¢n viÃªn Ä‘Ã£ bá»‹ xÃ³a.');
    }
}

