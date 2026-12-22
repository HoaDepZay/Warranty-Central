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
            // Kiểm tra khớp mã Phiếu sửa chữa / bảo hành (TCK-...)
            $ticket = \App\Models\Ticket::query()
                ->whereRaw('UPPER(ticket_code) = ?', [$normalizedContent])
                ->first();

            if (! $ticket) {
                $ticketCandidates = \App\Models\Ticket::query()
                    ->where(fn ($q) => $q->whereNull('payment_status')->orWhere('payment_status', '!=', 'paid'))
                    ->where('status', 'completed')
                    ->latest()
                    ->limit(100)
                    ->get();

                foreach ($ticketCandidates as $candidate) {
                    $normalizedTicketCode = strtoupper(preg_replace('/[^A-Z0-9]/i', '', $candidate->ticket_code));
                    if ($normalizedTicketCode !== '' && str_contains($normalizedContent, $normalizedTicketCode)) {
                        $ticket = $candidate;
                        break;
                    }
                }
            }

            if ($ticket) {
                if ($ticket->payment_status === 'paid') {
                    return response()->json(['success' => true, 'message' => 'Ticket already paid', 'ticket_code' => $ticket->ticket_code]);
                }
                if ($transferAmount <= 0) {
                    return response()->json(['success' => false, 'message' => 'Invalid transfer amount'], 422);
                }

                $ticket->update([
                    'payment_status' => 'paid',
                    'payment_method' => 'bank_transfer',
                    'paid_at' => now(),
                ]);
                $ticket->refresh();

                try {
                    event(new \App\Events\TicketPaymentUpdated($ticket));
                } catch (\Throwable $e) {
                    Log::warning('TicketPaymentUpdated broadcast failed', [
                        'ticket_code' => $ticket->ticket_code,
                        'error' => $e->getMessage(),
                    ]);
                }

                return response()->json([
                    'success' => true,
                    'message' => 'Ticket payment confirmed',
                    'ticket_code' => $ticket->ticket_code,
                    'payment_status' => $ticket->payment_status,
                ]);
            }

            Log::info('SePay webhook: no matching order or ticket found', ['content' => $content, 'amount' => $transferAmount]);
            return response()->json(['success' => true, 'message' => 'Order not matched']);
        }

        if ($order->payment_status === 'paid') {
            return response()->json(['success' => true, 'message' => 'Order already paid', 'order_code' => $order->order_code]);
        }

        if ($transferAmount <= 0) {
            return response()->json(['success' => false, 'message' => 'Invalid transfer amount'], 422);
        }

        $refCode = $payload['referenceCode'] ?? ($payload['id'] ?? null);
        $noteAppend = '[SePay] Đã nhận ' . number_format($transferAmount, 0, ',', '.') . 'đ' . ($refCode ? " (Ref: {$refCode})" : '');

        $order->applyPayment($transferAmount, $noteAppend);
        $order->refresh();

        try {
            event(new \App\Events\OrderPaymentUpdated($order));
        } catch (\Throwable $e) {
            Log::warning('OrderPaymentUpdated broadcast failed', [
                'order_code' => $order->order_code,
                'error' => $e->getMessage(),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => $order->payment_status === 'paid' ? 'Payment confirmed' : 'Partial payment recorded',
            'order_code' => $order->order_code,
            'paid_amount' => (float) $order->paid_amount,
            'payment_status' => $order->payment_status,
        ]);
    }
}
