<?php

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Part;
use App\Models\PartSerial;
use App\Models\WarrantySerial;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class WarrantySerialController extends Controller
{
    public function index(Request $request)
    {
        $search = trim($request->string('search')->toString());
        $status = $request->string('status')->toString();

        $warrantySerials = null;

        if ($search !== '' && config('scout.driver') === 'meilisearch') {
            try {
                $nowTs = now()->timestamp;
                $meiliFilter = match ($status) {
                    'active' => "status = \"active\" AND warranty_expires_at_ts >= {$nowTs}",
                    'expired' => "(status = \"expired\" OR (status = \"active\" AND warranty_expires_at_ts < {$nowTs}))",
                    'void' => 'status = "void"',
                    default => null,
                };

                $warrantySerials = WarrantySerial::search($search, function ($meiliIndex, string $queryText, array $options) use ($meiliFilter) {
                    if ($meiliFilter !== null) {
                        $options['filter'] = $meiliFilter;
                    }
                    $options['sort'] = ['created_at_ts:desc'];

                    return $meiliIndex->search($queryText, $options);
                })->query(fn ($q) => $q->with([
                    'order:id,order_code,channel,status,created_at',
                    'customer:id,name,phone,address',
                    'part:id,name,sku',
                    'creator:id,name',
                ]))->paginate(20)->withQueryString();
            } catch (\Throwable) {
                $warrantySerials = null;
            }
        }

        if ($warrantySerials === null) {
            $query = WarrantySerial::query()
                ->with([
                    'order:id,order_code,channel,status,created_at',
                    'customer:id,name,phone,address',
                    'part:id,name,sku',
                    'creator:id,name',
                ])
                ->latest();

            if ($search !== '') {
                $query->where(function ($q) use ($search) {
                    $q->where('serial_number', 'like', "%{$search}%")
                        ->orWhere('order_code', 'like', "%{$search}%")
                        ->orWhere('customer_code', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('customer_phone', 'like', "%{$search}%")
                        ->orWhere('device_name', 'like', "%{$search}%");
                });
            }

            if ($status && in_array($status, ['active', 'expired', 'void'], true)) {
                if ($status === 'expired') {
                    $query->where(function ($q) {
                        $q->where('status', 'expired')
                            ->orWhere(fn ($sub) => $sub->where('status', 'active')->where('warranty_expires_at', '<', now()));
                    });
                } elseif ($status === 'active') {
                    $query->where('status', 'active')->where('warranty_expires_at', '>=', now());
                } else {
                    $query->where('status', $status);
                }
            }

            $warrantySerials = $query->paginate(20)->withQueryString();
        }

        $recentOrders = Order::query()
            ->with('customer:id,name,phone')
            ->where('status', '!=', 'cancelled')
            ->latest()
            ->limit(30)
            ->get(['id', 'order_code', 'customer_id', 'channel', 'created_at']);

        return Inertia::render('WarrantySerials/Index', [
            'warrantySerials' => $warrantySerials,
            'recentOrders' => $recentOrders,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function lookupOrder(Request $request): JsonResponse
    {
        $code = trim((string) $request->query('order_code', ''));
        if ($code === '') {
            return response()->json([
                'found' => false,
                'message' => 'Vui lòng nhập mã đơn hàng.',
            ], 422);
        }

        $order = Order::query()
            ->with([
                'customer:id,name,phone,email,address',
                'warehouse:id,name',
                'orderDetails.part:id,name,sku,warranty_months',
            ])
            ->where('order_code', $code)
            ->first();

        if (! $order) {
            return response()->json([
                'found' => false,
                'message' => "Không tìm thấy đơn hàng với mã \"{$code}\".",
            ]);
        }

        $customerCode = $order->customer_id
            ? 'KH-' . str_pad((string) $order->customer_id, 5, '0', STR_PAD_LEFT)
            : null;

        return response()->json([
            'found' => true,
            'message' => 'Đã tìm thấy thông tin đơn hàng & khách hàng.',
            'order' => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'status' => $order->status,
                'channel' => $order->channel,
                'total_amount' => (float) $order->total_amount,
                'warehouse_name' => $order->warehouse?->name,
                'created_at' => $order->created_at?->format('d/m/Y H:i'),
            ],
            'customer' => $order->customer ? [
                'id' => $order->customer->id,
                'customer_code' => $customerCode,
                'name' => $order->customer->name,
                'phone' => $order->customer->phone,
                'email' => $order->customer->email,
                'address' => $order->customer->address,
            ] : [
                'id' => null,
                'customer_code' => null,
                'name' => $order->shipping_name,
                'phone' => $order->shipping_phone,
                'email' => $order->shipping_email,
                'address' => $order->address,
            ],
            'items' => $order->orderDetails->map(function ($d) use ($order) {
                $registeredCount = WarrantySerial::query()
                    ->where('order_id', $order->id)
                    ->where('part_id', $d->part_id)
                    ->when($d->part_variant_id, fn ($q) => $q->where('part_variant_id', $d->part_variant_id))
                    ->count();

                return [
                    'order_detail_id' => $d->id,
                    'part_id' => $d->part_id,
                    'part_variant_id' => $d->part_variant_id,
                    'part_name' => $d->part_name ?? $d->part?->name ?? 'Thiết bị',
                    'variant_name' => $d->variant_name ?? 'Tiêu chuẩn',
                    'sku' => $d->sku ?? $d->part?->sku,
                    'quantity' => (int) $d->quantity,
                    'registered_count' => $registeredCount,
                    'warranty_months' => (int) ($d->warranty_months ?: $d->part?->warranty_months ?: 12),
                ];
            })->values()->all(),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'serial_number' => 'required|string|max:255|unique:warranty_serials,serial_number',
            'order_code' => 'required|string|exists:orders,order_code',
            'part_id' => 'nullable|exists:parts,id',
            'part_variant_id' => 'nullable|exists:part_variants,id',
            'device_name' => 'nullable|string|max:255',
            'variant_name' => 'nullable|string|max:255',
            'warranty_months' => 'required|integer|min:1|max:120',
            'entry_date' => 'required|date',
            'notes' => 'nullable|string|max:1000',
        ], [
            'serial_number.unique' => 'Serial/IMEI này đã được kích hoạt bảo hành trước đó.',
            'order_code.exists' => 'Mã đơn hàng không tồn tại trong hệ thống.',
            'warranty_months.min' => 'Thời gian bảo hành tối thiểu 1 tháng.',
            'warranty_months.max' => 'Thời gian bảo hành tối đa 120 tháng (10 năm).',
        ]);

        DB::transaction(function () use ($validated, $request) {
            $order = Order::with('customer')->where('order_code', trim($validated['order_code']))->firstOrFail();
            $part = ! empty($validated['part_id']) ? Part::find($validated['part_id']) : null;
            $serialNumber = trim($validated['serial_number']);
            $warrantyMonths = (int) $validated['warranty_months'];
            $entryDate = Carbon::parse($validated['entry_date']);
            $startedAt = $entryDate->copy()->startOfDay();
            $expiresAt = $startedAt->copy()->addMonths($warrantyMonths);

            $customerCode = $order->customer_id
                ? 'KH-' . str_pad((string) $order->customer_id, 5, '0', STR_PAD_LEFT)
                : null;
            $customerName = $order->customer?->name ?? $order->shipping_name;
            $customerPhone = $order->customer?->phone ?? $order->shipping_phone;

            $partSerial = PartSerial::where('serial_number', $serialNumber)->first();
            if ($partSerial) {
                $partSerial->update([
                    'status' => 'sold',
                    'customer_id' => $order->customer_id,
                    'owner_name' => $customerName,
                    'owner_phone' => $customerPhone,
                    'sold_order_id' => $order->id,
                    'warranty_started_at' => $startedAt,
                    'warranty_expires_at' => $expiresAt,
                ]);
            }

            WarrantySerial::create([
                'serial_number' => $serialNumber,
                'order_id' => $order->id,
                'order_code' => $order->order_code,
                'customer_id' => $order->customer_id,
                'customer_code' => $customerCode,
                'customer_name' => $customerName,
                'customer_phone' => $customerPhone,
                'part_id' => $part?->id ?? $partSerial?->part_id,
                'part_variant_id' => $validated['part_variant_id'] ?? null,
                'part_serial_id' => $partSerial?->id,
                'device_name' => $validated['device_name'] ?: ($part?->name ?? $partSerial?->part?->name),
                'variant_name' => $validated['variant_name'] ?? null,
                'warranty_months' => $warrantyMonths,
                'entry_date' => $entryDate->format('Y-m-d'),
                'warranty_started_at' => $startedAt,
                'warranty_expires_at' => $expiresAt,
                'status' => $expiresAt->isFuture() ? 'active' : 'expired',
                'created_by' => $request->user()?->id,
                'notes' => $validated['notes'] ?? null,
            ]);
        });

        if ($request->boolean('redirect_back')) {
            return back()->with('success', 'Đã lưu Serial bảo hành & kích hoạt xuất kho thành công.');
        }

        return redirect()->route('warranty-serials.index')->with('success', 'Đã lưu Serial bảo hành & kích hoạt xuất kho thành công.');
    }

    public function destroy(WarrantySerial $warrantySerial)
    {
        $warrantySerial->delete();

        return back()->with('success', 'Đã xóa bản ghi Serial bảo hành.');
    }
}
