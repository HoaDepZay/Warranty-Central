<?php

namespace App\Console\Commands;

use App\Models\Order;
use App\Services\StorefrontOrderService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ExpireUnpaidQrOrders extends Command
{
    protected $signature = 'orders:expire-unpaid-qr';

    protected $description = 'Tự động hủy các đơn website chọn QR ngân hàng nhưng quá hạn 15 phút chưa thanh toán để hoàn tồn kho.';

    public function handle(StorefrontOrderService $storefrontOrderService): int
    {
        $expiredOrders = Order::query()
            ->where('channel', 'website')
            ->where('payment_method', 'bank_transfer')
            ->where('payment_status', 'pending')
            ->where('status', 'pending')
            ->whereNotNull('qr_expires_at')
            ->where('qr_expires_at', '<', now())
            ->orderBy('id')
            ->limit(50)
            ->get();

        $cancelledCount = 0;

        foreach ($expiredOrders as $order) {
            try {
                $cancelled = $storefrontOrderService->cancelOrder($order);
                $notePrefix = $cancelled->notes ? trim($cancelled->notes) . "\n" : '';
                $cancelled->update([
                    'notes' => $notePrefix . '[Hệ thống] Tự động hủy do quá hạn thanh toán QR 15 phút.',
                ]);
                $cancelledCount++;
            } catch (\Throwable $e) {
                Log::warning('[ExpireUnpaidQrOrders] Failed to expire order', [
                    'order_code' => $order->order_code,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $this->info("Đã tự động hủy {$cancelledCount} đơn QR quá hạn.");

        return self::SUCCESS;
    }
}
