<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\CustomerAccount;
use App\Models\Order;
use App\Models\OrderDetail;
use App\Models\Part;
use App\Models\PartTransaction;
use App\Models\PartSerial;
use App\Models\PartVariant;
use App\Models\StorefrontSetting;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StorefrontOrderService
{
    public function __construct(private readonly SerialWarrantyService $serialWarranty) {}

    public function placeOrder(CustomerAccount $account, array $data): Order
    {
        $customer = $account->customer ?? Customer::query()->findOrFail($account->customer_id);

        return $this->createOrderForCustomer($customer, $data, null);
    }

    public function placeGuestOrder(array $data): Order
    {
        return DB::transaction(function () use ($data): Order {
            $phone = trim((string) $data['recipient_phone']);
            $email = Str::lower(trim((string) $data['recipient_email']));

            $customer = Customer::query()
                ->where('phone', $phone)
                ->orWhere('email', $email)
                ->lockForUpdate()
                ->first();

            if (! $customer) {
                $customer = Customer::query()->create([
                    'name' => trim((string) $data['recipient_name']),
                    'phone' => $phone,
                    'email' => $email,
                    'address' => trim((string) $data['address']),
                ]);
            } else {
                $customer->update([
                    'name' => $customer->name ?: trim((string) $data['recipient_name']),
                    'email' => $customer->email ?: $email,
                    'address' => $customer->address ?: trim((string) $data['address']),
                ]);
            }

            return $this->createOrderForCustomer($customer, $data, Str::random(48));
        }, 3);
    }

    private function createOrderForCustomer(Customer $customer, array $data, ?string $guestToken): Order
    {
        return DB::transaction(function () use ($customer, $data, $guestToken): Order {
            $settings = StorefrontSetting::query()->lockForUpdate()->first();
            $warehouseId = $settings?->online_warehouse_id;

            if (! $warehouseId) {
                throw ValidationException::withMessages(['order' => 'Cửa hàng chưa cấu hình kho bán online.']);
            }

            // Gộp các dòng trùng SKU để kiểm tra tồn kho chính xác, tránh lách tồn kho khi gửi 2 dòng cùng SKU
            $mergedItems = [];
            foreach ($data['items'] as $item) {
                $sku = trim((string) $item['sku']);
                $qty = max(1, (int) $item['quantity']);
                $mergedItems[$sku] = ($mergedItems[$sku] ?? 0) + $qty;
            }

            $lines = [];
            $subtotal = 0;

            foreach ($mergedItems as $sku => $quantity) {
                $variant = PartVariant::query()
                    ->where('sku', $sku)
                    ->where('is_active', true)
                    ->lockForUpdate()
                    ->first();

                $part = $variant
                    ? Part::query()->where('id', $variant->part_id)->where('is_active', true)->where('is_sellable', true)->where('is_published', true)->lockForUpdate()->first()
                    : Part::query()->where('sku', $sku)->where('is_active', true)->where('is_sellable', true)->where('is_published', true)->lockForUpdate()->first();

                if ($part && ! $variant) {
                    $variant = $part->variants()->where('is_default', true)->first() ?? $part->variants()->first();
                }

                if (! $part) {
                    throw ValidationException::withMessages(['items' => "Sản phẩm {$sku} hiện không được mở bán."]);
                }

                $variantStock = $variant
                    ? DB::table('part_variant_warehouse')->where('part_variant_id', $variant->id)->where('warehouse_id', $warehouseId)->lockForUpdate()->first()
                    : null;
                $stock = DB::table('part_warehouse')
                    ->where('part_id', $part->id)
                    ->where('warehouse_id', $warehouseId)
                    ->lockForUpdate()
                    ->first();

                $hasMultipleVariants = $part->variants()->where('is_active', true)->count() > 1;
                $availQty = ($hasMultipleVariants && $variantStock)
                    ? $variantStock->stock
                    : ($stock?->stock ?? 0);
                if (! $stock || $availQty < $quantity) {
                    throw ValidationException::withMessages(['items' => "Sản phẩm {$part->name} không đủ tồn kho. Vui lòng cập nhật giỏ hàng."]);
                }

                $serials = collect();
                if ($part->is_serialized) {
                    $serials = PartSerial::query()->where('part_id', $part->id)
                        ->where('warehouse_id', $warehouseId)->where('status', 'available')
                        ->orderBy('id')->lockForUpdate()->limit($quantity)->get();
                }

                $unitPrice = $variant ? (float) $variant->price : (float) $part->price;
                $lineTotal = $unitPrice * $quantity;
                $subtotal += $lineTotal;
                $lines[] = compact('part', 'variant', 'variantStock', 'stock', 'unitPrice', 'lineTotal', 'serials', 'quantity');
            }

            $shippingFee = (float) ($settings?->shipping_fee ?? 0);
            $order = Order::query()->create([
                'order_code' => $this->newOrderCode(),
                'guest_token' => $guestToken,
                'channel' => 'website',
                'customer_id' => $customer->id,
                'user_id' => null,
                'warehouse_id' => $warehouseId,
                'total_amount' => $subtotal + $shippingFee,
                'shipping_fee' => $shippingFee,
                'status' => 'pending',
                'completed_at' => null,
                'qr_expires_at' => $data['payment_method'] === 'bank_transfer' ? now()->addMinutes(15) : null,
                'payment_method' => $data['payment_method'],
                'paid_amount' => 0,
                'payment_status' => 'pending',
                'shipping_name' => $data['recipient_name'],
                'shipping_phone' => $data['recipient_phone'],
                'shipping_email' => $data['recipient_email'],
                'address' => $data['address'],
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($lines as $line) {
                /** @var Part $part */
                $part = $line['part'];
                $variant = $line['variant'] ?? null;
                $quantity = $line['quantity'];

                $detail = OrderDetail::query()->create([
                    'order_id' => $order->id,
                    'part_id' => $part->id,
                    'part_variant_id' => $variant?->id,
                    'part_name' => $part->name,
                    'variant_name' => $variant?->variant_name,
                    'sku' => $variant?->sku ?? $part->sku,
                    'warranty_months' => $part->warranty_months,
                    'quantity' => $quantity,
                    'unit_price' => $line['unitPrice'],
                    'subtotal' => $line['lineTotal'],
                ]);

                if ($part->is_serialized && $line['serials']->isNotEmpty()) {
                    foreach ($line['serials'] as $serial) {
                        $detail->serials()->attach($serial->id);
                        if ($customer) {
                            $this->serialWarranty->assignSerialToCustomer($serial, $customer, $order, $part->warranty_months, false);
                        } else {
                            $serial->update(['status' => 'reserved', 'ticket_id' => null]);
                        }
                    }
                }

                if (! empty($line['variantStock'])) {
                    $newVariantStock = max(0, (int) $line['variantStock']->stock - $quantity);
                    DB::table('part_variant_warehouse')->where('id', $line['variantStock']->id)->update([
                        'stock' => $newVariantStock,
                        'updated_at' => now(),
                    ]);
                }
                DB::table('part_warehouse')->where('id', $line['stock']->id)->decrement('stock', $quantity, ['updated_at' => now()]);

                PartTransaction::query()->create([
                    'part_id' => $part->id,
                    'part_variant_id' => $variant?->id,
                    'user_id' => null,
                    'order_id' => $order->id,
                    'warehouse_id' => $warehouseId,
                    'type' => 'out',
                    'quantity' => -$quantity,
                    'description' => "Xuất kho đơn website {$order->order_code}" . ($variant ? " ({$variant->variant_name})" : ''),
                ]);
            }

            $created = $order->load(['orderDetails.part.primaryImage', 'customer']);

            $email = $created->shipping_email ?: $created->customer?->email;
            if ($email) {
                DB::afterCommit(function () use ($created, $email): void {
                    try {
                        \Illuminate\Support\Facades\Mail::to($email)->queue(new \App\Mail\OrderStatusMail($created, 'placed'));
                    } catch (\Throwable) {
                        // Do not fail order placement if mail transport is not configured
                    }
                });
            }

            return $created;
        }, 3);
    }

    public function cancelOrder(Order $order): Order
    {
        return DB::transaction(function () use ($order): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($order->channel !== 'website' || ! in_array($order->status, ['pending', 'processing'], true)) {
                throw ValidationException::withMessages(['order' => 'Đơn này không còn trong thời hạn tự hủy.']);
            }

            foreach ($order->orderDetails as $detail) {
                $reserved = $detail->serials()->where('status', 'reserved')->get();
                foreach ($reserved as $serial) {
                    $this->serialWarranty->releaseSerialFromOrder($serial, 'available');
                }
                $detail->serials()->detach($reserved->modelKeys());
                $stock = DB::table('part_warehouse')
                    ->where('part_id', $detail->part_id)
                    ->where('warehouse_id', $order->warehouse_id)
                    ->lockForUpdate()
                    ->first();

                if ($stock) {
                    DB::table('part_warehouse')->where('id', $stock->id)->increment('stock', $detail->quantity, ['updated_at' => now()]);
                } else {
                    DB::table('part_warehouse')->insert([
                        'part_id' => $detail->part_id,
                        'warehouse_id' => $order->warehouse_id,
                        'stock' => $detail->quantity,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }

                if ($detail->part_variant_id) {
                    $vStock = DB::table('part_variant_warehouse')
                        ->where('part_variant_id', $detail->part_variant_id)
                        ->where('warehouse_id', $order->warehouse_id)
                        ->lockForUpdate()
                        ->first();
                    if ($vStock) {
                        DB::table('part_variant_warehouse')->where('id', $vStock->id)->increment('stock', $detail->quantity, ['updated_at' => now()]);
                    }
                }

                PartTransaction::query()->create([
                    'part_id' => $detail->part_id,
                    'part_variant_id' => $detail->part_variant_id,
                    'user_id' => null,
                    'order_id' => $order->id,
                    'warehouse_id' => $order->warehouse_id,
                    'type' => 'in',
                    'quantity' => $detail->quantity,
                    'description' => "Hoàn kho do hủy đơn website {$order->order_code}",
                ]);
            }

            $order->update([
                'status' => 'cancelled',
                'payment_status' => in_array($order->payment_status, ['paid', 'partial'], true) || (float) ($order->paid_amount ?? 0) > 0
                    ? 'refund_pending'
                    : $order->payment_status,
            ]);

            return $order->fresh(['orderDetails.part.primaryImage', 'customer']);
        }, 3);
    }

    public function markShipped(Order $order): Order
    {
        return DB::transaction(function () use ($order): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);
            if ($order->channel !== 'website' || $order->status !== 'processing') {
                throw ValidationException::withMessages(['status' => 'Chỉ đơn đang chuẩn bị mới được chuyển sang đang giao.']);
            }
            $order->update(['status' => 'shipped']);
            foreach ($order->orderDetails as $detail) {
                $detail->serials()->where('status', 'reserved')->update(['status' => 'sold']);
            }
            return $order->fresh(['orderDetails.serials', 'customer']);
        });
    }

    public function markCompleted(Order $order): Order
    {
        return DB::transaction(function () use ($order): Order {
            $order = Order::query()->lockForUpdate()->with('customer', 'orderDetails')->findOrFail($order->id);
            if ($order->channel !== 'website' || $order->status !== 'shipped') {
                throw ValidationException::withMessages(['status' => 'Chỉ đơn đang giao mới được xác nhận giao thành công.']);
            }
            $completedAt = now();
            $order->update([
                'status' => 'completed', 'completed_at' => $completedAt,
                'paid_amount' => $order->payment_method === 'cod' ? $order->total_amount : $order->paid_amount,
                'payment_status' => $order->payment_method === 'cod' ? 'paid' : $order->payment_status,
            ]);
            foreach ($order->orderDetails as $detail) {
                foreach ($detail->serials()->whereIn('status', ['sold', 'reserved'])->get() as $serial) {
                    if ($detail->warranty_months) {
                        $detail->serials()->updateExistingPivot($serial->id, [
                            'warranty_started_at' => $completedAt,
                            'warranty_expires_at' => $completedAt->copy()->addMonths($detail->warranty_months),
                        ]);
                    }
                    if ($order->customer) {
                        $this->serialWarranty->assignSerialToCustomer($serial, $order->customer, $order, $detail->warranty_months, true);
                    }
                }
            }
            return $order->fresh(['orderDetails.serials', 'customer']);
        });
    }

    private function newOrderCode(): string
    {
        do {
            $code = 'WEB-'.now()->format('Ymd').'-'.Str::upper(Str::random(5));
        } while (Order::query()->where('order_code', $code)->exists());

        return $code;
    }
}
