<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\StorefrontSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SepayWebhookController extends Controller
{
    public function handle(Request $request): JsonResponse
    {
        $settings = StorefrontSetting::query()->first();

        // Kiểm tra xác thực Authorization: Apikey <token> nếu admin có cấu hình
        if (! empty($settings?->sepay_api_key)) {
            $authHeader = (string) $request->header('Authorization', '');
            $providedKey = preg_replace('/^Apikey\s+/i', '', trim($authHeader));
            if (! hash_equals((string) $settings->sepay_api_key, (string) $providedKey)) {
                return response()->json(['success' => false, 'message' => 'Unauthorized webhook token'], 401);
            }
        }

        $payload = $request->all();
        $transferType = strtolower((string) ($payload['transferType'] ?? 'in'));
        if ($transferType !== 'in') {
            return response()->json(['success' => true, 'message' => 'Ignored non-incoming transaction']);
        }

        $transferAmount = (float) ($payload['transferAmount'] ?? 0);
        $content = trim((string) ($payload['content'] ?? '') . ' ' . (string) ($payload['code'] ?? ''));

        // Trích xuất mã đơn hàng dạng RET-..., WEB-..., ORD-...
        $order = null;
        if (preg_match('/\b((?:RET|WEB|ORD)-[A-Z0-9-]+)\b/i', $content, $matches)) {
            $order = Order::query()->where('order_code', strtoupper($matches[1]))->first();
        }

        // Fallback: tìm theo chuỗi order_code xuất hiện trong nội dung chuyển khoản (kể cả khi ngân hàng bỏ dấu gạch ngang)
        if (! $order && $content !== '') {
            $normalizedContent = strtoupper(preg_replace('/[^A-Z0-9]/i', '', $content));
            $candidates = Order::query()
                ->where('payment_status', '!=', 'paid')
                ->where('status', '!=', 'cancelled')
                ->latest()
                ->limit(100)
                ->get();

            foreach ($candidates as $candidate) {
                $normalizedCode = strtoupper(preg_replace('/[^A-Z0-9]/i', '', $candidate->order_code));
                if ($normalizedCode !== '' && str_contains($normalizedContent, $normalizedCode)) {
                    $order = $candidate;
                    break;
                }
            }
        }

        if (! $order) {
            Log::info('SePay webhook: no matching order found', ['content' => $content, 'amount' => $transferAmount]);
            return response()->json(['success' => true, 'message' => 'Order not matched']);
        }

        if ($order->payment_status === 'paid') {
            return response()->json(['success' => true, 'message' => 'Order already paid', 'order_code' => $order->order_code]);
        }

        if ($transferAmount < (float) $order->total_amount) {
            Log::warning('SePay webhook: partial transfer amount', [
                'order_code' => $order->order_code,
                'expected' => (float) $order->total_amount,
                'received' => $transferAmount,
            ]);
            return response()->json(['success' => false, 'message' => 'Insufficient transfer amount'], 422);
        }

        $refCode = $payload['referenceCode'] ?? ($payload['id'] ?? null);
        $noteAppend = $refCode ? "\n[SePay] Đã nhận " . number_format($transferAmount, 0, ',', '.') . "đ (Ref: {$refCode})" : '';

        $order->update([
            'payment_status' => 'paid',
            'notes' => trim(($order->notes ?? '') . $noteAppend),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment confirmed',
            'order_code' => $order->order_code,
        ]);
    }
}
