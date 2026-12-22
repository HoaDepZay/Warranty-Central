<?php

namespace App\Http\Controllers\System;

use App\Http\Controllers\Controller;
use App\Models\StorefrontSetting;
use App\Models\Warehouse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;

class StorefrontSettingsController extends Controller
{
    public function edit()
    {
        $settings = StorefrontSetting::query()->firstOrCreate([], [
            'online_warehouse_id' => Warehouse::query()->orderBy('id')->value('id'),
            'shipping_fee' => 0,
        ]);

        return Inertia::render('Settings/Storefront', [
            'settings' => $settings,
            'warehouses' => Warehouse::query()->orderBy('name')->get(['id', 'name']),
            'sepayWebhookUrl' => url('/api/webhooks/sepay'),
        ]);
    }

    public function update(Request $request)
    {
        $validated = $request->validate([
            'online_warehouse_id' => ['required', 'exists:warehouses,id'],
            'shipping_fee' => ['required', 'numeric', 'min:0', 'max:100000000'],
            'return_window_days' => ['required', 'integer', 'min:0', 'max:365'],
            'bank_name' => ['nullable', 'string', 'max:120'],
            'sepay_bank_code' => ['nullable', 'string', 'max:30'],
            'bank_account_name' => ['nullable', 'string', 'max:120'],
            'bank_account_number' => ['nullable', 'string', 'max:60'],
            'sepay_api_key' => ['nullable', 'string', 'max:255'],
            'sepay_enabled' => ['boolean'],
        ]);

        StorefrontSetting::query()->firstOrCreate([], [])->fill($validated)->save();
        Cache::forget('sf_settings_row_v1');

        return back()->with('success', 'Đã cập nhật cấu hình website bán hàng.');
    }
}
