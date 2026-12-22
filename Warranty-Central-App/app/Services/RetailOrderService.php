<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Order;
use App\Models\OrderDetail;
use App\Models\Part;
use App\Models\PartTransaction;
use App\Models\PartSerial;
use App\Models\PartVariant;
use App\Models\WarrantySerial;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Exception;

class RetailOrderService
{
    public function __construct(private readonly SerialWarrantyService $serialWarranty) {}

    public function createOrder(array $data): Order
    {
        return DB::transaction(function () use ($data) {
            $totalAmount = 0;
            $warehouseId = $data['warehouse_id'];
            $userId = $data['user_id'];
            $customer = Customer::query()->findOrFail($data['customer_id']);

            // 1. Tạo Order
            $paymentMethod = $data['payment_method'] ?? 'cod';
            $order = Order::create([
                'order_code' => 'RET-' . date('Ymd') . '-' . strtoupper(Str::random(5)),
                'channel' => 'pos',
                'customer_id' => $customer->id,
                'user_id' => $userId,
                'warehouse_id' => $warehouseId,
                'total_amount' => 0, // Sẽ update sau khi tính tổng
                'status' => 'completed',
                'completed_at' => now(),
                'qr_expires_at' => $paymentMethod === 'bank_qr' ? now()->addMinutes(15) : null,
                'payment_method' => $paymentMethod,
                'payment_status' => $paymentMethod === 'bank_qr' ? 'pending' : 'paid',
                'shipping_name' => $customer->name,
                'shipping_phone' => $customer->phone,
                'shipping_email' => $customer->email,
                'address' => $data['address'] ?? $customer->address,
                'notes' => $data['notes'] ?? null,
            ]);

            // 2. Xử lý từng chi tiết linh kiện
            foreach ($data['items'] as $item) {
                $part = Part::query()->where('is_active', true)->where('is_sellable', true)->lockForUpdate()->findOrFail($item['part_id']);
                $variant = ! empty($item['part_variant_id'])
                    ? PartVariant::query()->where('part_id', $part->id)->lockForUpdate()->findOrFail($item['part_variant_id'])
                    : ($part->variants()->where('is_default', true)->first() ?? $part->variants()->first());

                $quantity = (int) $item['quantity'];
                $unitPrice = $variant ? (float) $variant->price : (float) $part->price;
                $warrantyMonths = (int) ($item['warranty_months'] ?? $part->warranty_months ?? 12);

                // Kiểm tra tồn kho tại kho xuất (ưu tiên theo biến thể nếu có)
                $variantStock = $variant
                    ? DB::table('part_variant_warehouse')->where('part_variant_id', $variant->id)->where('warehouse_id', $warehouseId)->lockForUpdate()->first()
                    : null;
                $warehouseStock = DB::table('part_warehouse')->where('part_id', $part->id)
                    ->where('warehouse_id', $warehouseId)->lockForUpdate()->first();
                $currentStock = $variantStock ? $variantStock->stock : ($warehouseStock?->stock ?? 0);

                if ($currentStock < $quantity) {
                    $label = $variant ? "{$part->name} ({$variant->variant_name})" : $part->name;
                    throw new Exception("Sản phẩm {$label} không đủ tồn kho tại kho đã chọn. Hiện có: {$currentStock}");
                }

                $subtotal = $unitPrice * $quantity;
                $totalAmount += $subtotal;

                // Tạo OrderDetail
                $detail = OrderDetail::create([
                    'order_id' => $order->id,
                    'part_id' => $part->id,
                    'part_variant_id' => $variant?->id,
                    'part_name' => $part->name,
                    'variant_name' => $variant?->variant_name,
                    'sku' => $variant?->sku ?? $part->sku,
                    'warranty_months' => $warrantyMonths,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                ]);

                // Nhập thủ công Serial -> chạy flow lưu WarrantySerial
                $manualSerials = array_values(array_unique(array_filter(array_map('trim', $item['manual_serials'] ?? []))));
                if ($manualSerials !== []) {
                    $customerCode = 'KH-' . str_pad((string) $customer->id, 5, '0', STR_PAD_LEFT);
                    $startedAt = now();
                    $expiresAt = $startedAt->copy()->addMonths($warrantyMonths);

                    foreach ($manualSerials as $sn) {
                        if (WarrantySerial::where('serial_number', $sn)->exists()) {
                            throw new Exception("Serial/IMEI \"{$sn}\" đã tồn tại trong hệ thống bảo hành.");
                        }

                        $ps = PartSerial::query()->where('serial_number', $sn)->lockForUpdate()->first();
                        if ($ps) {
                            $this->serialWarranty->assignSerialToCustomer($ps, $customer, $order, $warrantyMonths, true);
                        }

                        WarrantySerial::create([
                            'serial_number' => $sn,
                            'order_id' => $order->id,
                            'order_code' => $order->order_code,
                            'customer_id' => $customer->id,
                            'customer_code' => $customerCode,
                            'customer_name' => $customer->name,
                            'customer_phone' => $customer->phone,
                            'part_id' => $part->id,
                            'part_variant_id' => $variant?->id,
                            'part_serial_id' => $ps?->id,
                            'device_name' => $part->name,
                            'variant_name' => $variant?->variant_name,
                            'warranty_months' => $warrantyMonths,
                            'entry_date' => $startedAt->format('Y-m-d'),
                            'warranty_started_at' => $startedAt,
                            'warranty_expires_at' => $expiresAt,
                            'status' => 'active',
                            'created_by' => $userId,
                            'notes' => 'Kích hoạt tự động khi tạo đơn POS',
                        ]);
                    }
                } elseif (! empty($item['serial_ids'])) {
                    $requestedSerialIds = array_values(array_filter($item['serial_ids']));
                    $serials = PartSerial::query()->where('part_id', $part->id)
                        ->where('warehouse_id', $warehouseId)
                        ->where('status', 'available')
                        ->whereIn('id', $requestedSerialIds)
                        ->lockForUpdate()->get();
                    if ($serials->count() !== count(array_unique($requestedSerialIds))) {
                        throw new Exception("Một hoặc nhiều Serial đã được bán hoặc không còn khả dụng tại kho.");
                    }
                    foreach ($serials as $serial) {
                        $detail->serials()->attach($serial->id, [
                            'warranty_started_at' => $warrantyMonths ? now() : null,
                            'warranty_expires_at' => $warrantyMonths ? now()->addMonths($warrantyMonths) : null,
                        ]);
                        $this->serialWarranty->assignSerialToCustomer($serial, $customer, $order, $warrantyMonths, true);
                    }
                }

                // Trừ tồn kho
                if ($variantStock) {
                    DB::table('part_variant_warehouse')->where('id', $variantStock->id)
                        ->decrement('stock', $quantity, ['updated_at' => now()]);
                }
                if ($warehouseStock) {
                    DB::table('part_warehouse')->where('id', $warehouseStock->id)
                        ->decrement('stock', $quantity, ['updated_at' => now()]);
                }

                // Ghi log vào part_transactions
                PartTransaction::create([
                    'part_id' => $part->id,
                    'part_variant_id' => $variant?->id,
                    'user_id' => $userId,
                    'order_id' => $order->id,
                    'warehouse_id' => $warehouseId,
                    'type' => 'out',
                    'quantity' => -$quantity, // Số âm cho xuất kho
                    'description' => 'Xuất kho bán lẻ đơn ' . $order->order_code . ($variant ? " ({$variant->variant_name})" : ''),
                ]);
            }

            // 3. Cập nhật tổng tiền đơn hàng & số tiền đã thanh toán
            $paidAmount = $paymentMethod === 'bank_qr' ? 0 : $totalAmount;
            $order->update([
                'total_amount' => $totalAmount,
                'paid_amount' => $paidAmount,
                'payment_status' => $paymentMethod === 'bank_qr' ? 'pending' : 'paid',
            ]);

            return $order;
        }, 3);
    }

    public function cancelOrder(Order $order): void
    {
        if ($order->status === 'cancelled') {
            throw new Exception('Đơn hàng đã được hủy trước đó.');
        }

        DB::transaction(function () use ($order) {
            // Revert stock
            foreach ($order->orderDetails as $detail) {
                $soldSerials = $detail->serials()->whereIn('status', ['sold', 'reserved'])->get();
                foreach ($soldSerials as $serial) {
                    $this->serialWarranty->releaseSerialFromOrder($serial, 'available');
                }
                $detail->serials()->detach($soldSerials->modelKeys());
                $part = $detail->part;
                if ($part) {
                    $warehouseStock = $part->warehouses()->where('warehouses.id', $order->warehouse_id)->first();
                    $currentStock = $warehouseStock ? $warehouseStock->pivot->stock : 0;
                    
                    $part->warehouses()->updateExistingPivot($order->warehouse_id, [
                        'stock' => $currentStock + $detail->quantity
                    ]);
                }
            }
            
            // Delete part transactions since the order didn't go through
            PartTransaction::where('order_id', $order->id)->delete();
            
            // Change status to cancelled
            $order->update(['status' => 'cancelled']);
        });
    }

    public function deleteOrder(Order $order): void
    {
        DB::transaction(function () use ($order) {
            // Revert stock if order was not cancelled yet
            if ($order->status !== 'cancelled') {
                foreach ($order->orderDetails as $detail) {
                    $soldSerials = $detail->serials()->whereIn('status', ['sold', 'reserved'])->get();
                    foreach ($soldSerials as $serial) $serial->update(['status' => 'available']);
                    $detail->serials()->detach($soldSerials->modelKeys());
                    $part = $detail->part;
                    if ($part) {
                        $warehouseStock = $part->warehouses()->where('warehouses.id', $order->warehouse_id)->first();
                        $currentStock = $warehouseStock ? $warehouseStock->pivot->stock : 0;
                        
                        $part->warehouses()->updateExistingPivot($order->warehouse_id, [
                            'stock' => $currentStock + $detail->quantity
                        ]);
                    }
                }
            }
            
            PartTransaction::where('order_id', $order->id)->delete();
            
            // Delete order details and order
            $order->orderDetails()->delete();
            $order->delete();
        });
    }
}
