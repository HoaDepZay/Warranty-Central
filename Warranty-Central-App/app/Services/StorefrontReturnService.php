<?php

namespace App\Services;

use App\Models\CustomerAccount;
use App\Models\Order;
use App\Models\PartTransaction;
use App\Models\StorefrontReturn;
use App\Models\StorefrontSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class StorefrontReturnService
{
    public function createRequest(CustomerAccount $account, Order $order, array $data): StorefrontReturn
    {
        return DB::transaction(function () use ($account, $order, $data): StorefrontReturn {
            $order = Order::query()->lockForUpdate()->with('orderDetails.part')->findOrFail($order->id);
            $days = (int) (StorefrontSetting::query()->value('return_window_days') ?? 7);
            if ($order->status !== 'completed' || ! $order->completed_at || now()->gt($order->completed_at->copy()->addDays($days))) {
                throw ValidationException::withMessages(['order' => 'Đơn hàng không còn trong thời hạn gửi yêu cầu trả hàng.']);
            }

            $return = StorefrontReturn::query()->create([
                'return_code' => $this->newReturnCode(), 'order_id' => $order->id,
                'customer_account_id' => $account->id, 'status' => 'requested', 'reason' => $data['reason'],
            ]);

            foreach ($data['items'] as $item) {
                $detail = $order->orderDetails->firstWhere('id', $item['order_detail_id']);
                if (! $detail) {
                    throw ValidationException::withMessages(['items' => 'Có mặt hàng không thuộc đơn hàng này.']);
                }
                $returned = DB::table('storefront_return_items')->join('storefront_returns', 'storefront_returns.id', '=', 'storefront_return_items.storefront_return_id')
                    ->where('storefront_return_items.order_detail_id', $detail->id)
                    ->whereNotIn('storefront_returns.status', ['rejected', 'cancelled'])
                    ->sum('storefront_return_items.quantity');
                if ($returned + $item['quantity'] > $detail->quantity) {
                    throw ValidationException::withMessages(['items' => "Số lượng trả của {$detail->part_name} vượt quá số lượng đã mua."]);
                }

                $serialIds = $item['serial_ids'] ?? [];
                if ($detail->part?->is_serialized) {
                    if (count($serialIds) !== $item['quantity']) {
                        throw ValidationException::withMessages(['items' => 'Vui lòng chọn đúng số serial/IMEI cần trả.']);
                    }
                    $ownedSerials = $detail->serials()->whereIn('part_serials.id', $serialIds)
                        ->where('part_serials.status', 'sold')->wherePivotNull('returned_at')->get();
                    $alreadyRequested = DB::table('storefront_return_serials')->join('storefront_return_items', 'storefront_return_items.id', '=', 'storefront_return_serials.storefront_return_item_id')
                        ->join('storefront_returns', 'storefront_returns.id', '=', 'storefront_return_items.storefront_return_id')
                        ->whereIn('storefront_return_serials.part_serial_id', $serialIds)
                        ->where('storefront_return_items.order_detail_id', $detail->id)
                        ->whereNotIn('storefront_returns.status', ['rejected', 'cancelled'])->exists();
                    if ($ownedSerials->count() !== $item['quantity'] || $alreadyRequested) {
                        throw ValidationException::withMessages(['items' => 'Có serial/IMEI không thuộc đơn này hoặc đã được đăng ký trả.']);
                    }
                } elseif ($serialIds !== []) {
                    throw ValidationException::withMessages(['items' => 'Mặt hàng này không quản lý theo serial.']);
                }

                $returnItem = $return->items()->create(['order_detail_id' => $detail->id, 'quantity' => $item['quantity']]);
                foreach ($serialIds as $serialId) $returnItem->serials()->attach($serialId);
            }

            return $return->load(['items.orderDetail', 'items.serials']);
        });
    }

    public function cancelRequest(StorefrontReturn $return): StorefrontReturn
    {
        if ($return->status !== 'requested') throw ValidationException::withMessages(['return' => 'Chỉ yêu cầu đang chờ duyệt mới được khách hủy.']);
        $return->update(['status' => 'cancelled']);
        return $return->fresh(['items.orderDetail', 'items.serials']);
    }

    public function decide(StorefrontReturn $return, User $user, string $decision, ?string $note): StorefrontReturn
    {
        if ($return->status !== 'requested' || ! in_array($decision, ['approved', 'rejected'], true)) {
            throw ValidationException::withMessages(['status' => 'Yêu cầu này đã được xử lý hoặc trạng thái không hợp lệ.']);
        }
        $return->update(['status' => $decision, 'staff_note' => $note, 'approved_by' => $user->id, 'approved_at' => now()]);
        return $return->fresh(['items.orderDetail', 'items.serials']);
    }

    public function receive(StorefrontReturn $return, User $user, array $data): StorefrontReturn
    {
        return DB::transaction(function () use ($return, $user, $data): StorefrontReturn {
            $return = StorefrontReturn::query()->lockForUpdate()->with(['order', 'items.orderDetail.part', 'items.serials'])->findOrFail($return->id);
            if ($return->status !== 'approved') throw ValidationException::withMessages(['status' => 'Chỉ yêu cầu đã duyệt mới được xác nhận hàng đã nhận.']);
            $provided = collect($data['items'])->keyBy('return_item_id');
            if ($provided->count() !== $return->items->count()) throw ValidationException::withMessages(['items' => 'Cần kiểm tra đầy đủ mặt hàng trong yêu cầu.']);

            foreach ($return->items as $item) {
                $inspection = $provided->get($item->id);
                if (! $inspection) throw ValidationException::withMessages(['items' => 'Thiếu kết quả kiểm tra mặt hàng.']);
                $detail = $item->orderDetail;
                if ($detail->part?->is_serialized) {
                    $conditions = collect($inspection['serials'] ?? [])->keyBy('serial_id');
                    if ($conditions->count() !== $item->serials->count()) throw ValidationException::withMessages(['items' => 'Cần ghi nhận tình trạng cho từng serial/IMEI.']);
                    $restocked = $defective = 0;
                    foreach ($item->serials as $serial) {
                        $condition = $conditions->get($serial->id)['condition'] ?? null;
                        if (! in_array($condition, ['resellable', 'defective'], true)) throw ValidationException::withMessages(['items' => 'Tình trạng serial không hợp lệ.']);
                        $restocked += $condition === 'resellable' ? 1 : 0;
                        $defective += $condition === 'defective' ? 1 : 0;
                        $item->serials()->updateExistingPivot($serial->id, ['condition' => $condition]);
                        $serial->orderDetails()->updateExistingPivot($detail->id, ['returned_at' => now()]);
                        $serial->update([
                            'status' => $condition === 'resellable' ? 'available' : 'defective',
                            'warehouse_id' => $return->order->warehouse_id,
                            'customer_id' => null,
                            'owner_name' => null,
                            'owner_phone' => null,
                            'sold_order_id' => null,
                            'warranty_started_at' => null,
                            'warranty_expires_at' => null,
                        ]);
                    }
                    $received = $restocked + $defective;
                } else {
                    $restocked = (int) ($inspection['quantity_restocked'] ?? 0);
                    $defective = (int) ($inspection['quantity_defective'] ?? 0);
                    $received = $restocked + $defective;
                    if ($received !== $item->quantity) throw ValidationException::withMessages(['items' => 'Tổng số lượng đạt và lỗi phải bằng số lượng yêu cầu trả.']);
                }

                $item->update(['quantity_received' => $received, 'quantity_restocked' => $restocked,
                    'quantity_defective' => $defective, 'inspection_note' => $inspection['inspection_note'] ?? null]);
                if ($restocked > 0) {
                    $stock = DB::table('part_warehouse')->where('part_id', $detail->part_id)->where('warehouse_id', $return->order->warehouse_id)->lockForUpdate()->first();
                    if ($stock) DB::table('part_warehouse')->where('id', $stock->id)->increment('stock', $restocked, ['updated_at' => now()]);
                    else DB::table('part_warehouse')->insert(['part_id' => $detail->part_id, 'warehouse_id' => $return->order->warehouse_id,
                        'stock' => $restocked, 'created_at' => now(), 'updated_at' => now()]);
                    PartTransaction::query()->create(['part_id' => $detail->part_id, 'user_id' => $user->id, 'order_id' => $return->order_id,
                        'warehouse_id' => $return->order->warehouse_id, 'type' => 'in', 'quantity' => $restocked,
                        'description' => "Nhập lại hàng đạt do trả {$return->return_code}"]);
                }
            }
            $return->update(['status' => 'received', 'received_at' => now(), 'staff_note' => $data['staff_note'] ?? $return->staff_note]);
            return $return->fresh(['items.orderDetail', 'items.serials', 'order']);
        });
    }

    public function refund(StorefrontReturn $return, User $user, array $data): StorefrontReturn
    {
        return DB::transaction(function () use ($return, $user, $data): StorefrontReturn {
            $return = StorefrontReturn::query()->lockForUpdate()->with(['order', 'items.orderDetail'])->findOrFail($return->id);
            if ($return->status !== 'received') throw ValidationException::withMessages(['status' => 'Chỉ yêu cầu đã nhận và kiểm tra hàng mới được ghi nhận hoàn tiền.']);
            $limit = $return->items->sum(fn ($item) => $item->orderDetail->unit_price * $item->quantity_received);
            $amount = (float) $data['refund_amount'];
            if ($amount < 0 || $amount > $limit) throw ValidationException::withMessages(['refund_amount' => 'Số tiền hoàn vượt giá trị hàng đã nhận.']);
            $return->update(['status' => 'refunded', 'refund_amount' => $amount, 'refund_method' => $data['refund_method'],
                'refund_reference' => $data['refund_reference'] ?? null, 'refunded_by' => $user->id, 'refunded_at' => now(),
                'staff_note' => $data['staff_note'] ?? $return->staff_note]);
            $totalRefunded = (float) StorefrontReturn::query()->where('order_id', $return->order_id)->where('status', 'refunded')->sum('refund_amount');
            $refundableTotal = max(0, (float) $return->order->total_amount - (float) $return->order->shipping_fee);
            $return->order->update(['payment_status' => $totalRefunded >= $refundableTotal ? 'refunded' : 'partially_refunded']);
            return $return->fresh(['items.orderDetail', 'items.serials', 'order']);
        });
    }

    private function newReturnCode(): string
    {
        do { $code = 'RMA-'.now()->format('Ymd').'-'.Str::upper(Str::random(5)); }
        while (StorefrontReturn::query()->where('return_code', $code)->exists());
        return $code;
    }
}
