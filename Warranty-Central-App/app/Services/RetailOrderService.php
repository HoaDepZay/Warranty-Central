<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderDetail;
use App\Models\Part;
use App\Models\PartTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Exception;

class RetailOrderService
{
    public function createOrder(array $data): Order
    {
        return DB::transaction(function () use ($data) {
            $totalAmount = 0;
            $warehouseId = $data['warehouse_id'];
            $userId = $data['user_id'];

            // 1. Tạo Order
            $order = Order::create([
                'order_code' => 'RET-' . date('Ymd') . '-' . strtoupper(Str::random(5)),
                'customer_id' => $data['customer_id'],
                'user_id' => $userId,
                'warehouse_id' => $warehouseId,
                'total_amount' => 0, // Sẽ update sau khi tính tổng
                'status' => 'completed',
                'address' => $data['address'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);

            // 2. Xử lý từng chi tiết linh kiện
            foreach ($data['items'] as $item) {
                $part = Part::findOrFail($item['part_id']);
                $quantity = $item['quantity'];
                
                // Kiểm tra tồn kho tại kho xuất
                $warehouseStock = $part->warehouses()->where('warehouses.id', $warehouseId)->first();
                $currentStock = $warehouseStock ? $warehouseStock->pivot->stock : 0;

                if ($currentStock < $quantity) {
                    throw new Exception("Linh kiện {$part->name} không đủ tồn kho tại kho đã chọn. Hiện có: {$currentStock}");
                }

                $subtotal = $part->price * $quantity;
                $totalAmount += $subtotal;

                // Tạo OrderDetail
                OrderDetail::create([
                    'order_id' => $order->id,
                    'part_id' => $part->id,
                    'quantity' => $quantity,
                    'unit_price' => $part->price,
                    'subtotal' => $subtotal,
                ]);

                // Trừ tồn kho
                $part->warehouses()->updateExistingPivot($warehouseId, [
                    'stock' => $currentStock - $quantity
                ]);

                // Ghi log vào part_transactions
                PartTransaction::create([
                    'part_id' => $part->id,
                    'user_id' => $userId,
                    'order_id' => $order->id,
                    'warehouse_id' => $warehouseId,
                    'type' => 'out',
                    'quantity' => -$quantity, // Số âm cho xuất kho
                    'description' => 'Xuất kho bán lẻ đơn ' . $order->order_code,
                ]);
            }

            // 3. Cập nhật tổng tiền đơn hàng
            $order->update(['total_amount' => $totalAmount]);

            return $order;
        });
    }

    public function cancelOrder(Order $order): void
    {
        if ($order->status === 'cancelled') {
            throw new Exception('Đơn hàng đã được hủy trước đó.');
        }

        DB::transaction(function () use ($order) {
            // Revert stock
            foreach ($order->orderDetails as $detail) {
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
