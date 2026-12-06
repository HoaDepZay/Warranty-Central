<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Order;
use App\Models\PartSerial;
use App\Models\Ticket;
use App\Models\WarrantySerial;
use Illuminate\Support\Carbon;

class SerialWarrantyService
{
    /**
     * Gán quyền sở hữu Serial/IMEI cho khách hàng khi xuất kho bán hàng (POS hoặc Website).
     */
    public function assignSerialToCustomer(
        PartSerial $serial,
        Customer $customer,
        Order $order,
        ?int $warrantyMonths,
        bool $activateNow = true
    ): void {
        $startedAt = $activateNow && $warrantyMonths ? now() : null;
        $expiresAt = $startedAt ? $startedAt->copy()->addMonths($warrantyMonths) : null;

        $serial->update([
            'status' => $activateNow ? 'sold' : 'reserved',
            'ticket_id' => null,
            'customer_id' => $customer->id,
            'owner_name' => $customer->name,
            'owner_phone' => $customer->phone,
            'sold_order_id' => $order->id,
            'warranty_started_at' => $startedAt,
            'warranty_expires_at' => $expiresAt,
        ]);
    }

    /**
     * Thu hồi Serial về kho khi hủy đơn hoặc nhập trả hàng đạt chuẩn.
     */
    public function releaseSerialFromOrder(PartSerial $serial, string $newStatus = 'available'): void
    {
        $serial->update([
            'status' => $newStatus,
            'customer_id' => null,
            'owner_name' => null,
            'owner_phone' => null,
            'sold_order_id' => null,
            'warranty_started_at' => null,
            'warranty_expires_at' => null,
        ]);
    }

    /**
     * Tra cứu thông tin sản phẩm, chủ sở hữu và tình trạng bảo hành theo Serial / IMEI.
     */
    public function lookupBySerial(string $serialNumber): array
    {
        $clean = trim($serialNumber);
        if ($clean === '') {
            return [
                'found' => false,
                'is_company_product' => false,
                'warranty_status' => 'not_found',
                'is_under_warranty' => false,
                'message' => 'Vui lòng nhập số Serial / IMEI.',
            ];
        }

        // Ưu tiên tra cứu trong bảng chuyên biệt warranty_serials
        $ws = WarrantySerial::query()
            ->with([
                'order:id,order_code,channel,created_at,completed_at',
                'customer:id,name,phone,address',
                'part:id,name,sku,warranty_months,brand_id,category_id',
                'part.brand:id,name',
                'part.category:id,name',
            ])
            ->where('serial_number', $clean)
            ->first();

        if ($ws) {
            $warrantyStart = $ws->warranty_started_at;
            $warrantyExpires = $ws->warranty_expires_at;
            $isUnderWarranty = $ws->status === 'active' && $warrantyExpires !== null && $warrantyExpires->isFuture();

            $tickets = Ticket::query()
                ->where('device_serial', $clean)
                ->latest()
                ->get(['id', 'ticket_code', 'type', 'status', 'issue_description', 'created_at', 'completed_at']);

            return [
                'found' => true,
                'warranty_serial_id' => $ws->id,
                'part_serial_id' => $ws->part_serial_id,
                'serial_number' => $ws->serial_number,
                'is_company_product' => true,
                'warranty_status' => $isUnderWarranty ? 'active' : 'expired',
                'is_under_warranty' => $isUnderWarranty,
                'warranty_started_at' => $warrantyStart?->toIso8601String(),
                'warranty_expires_at' => $warrantyExpires?->toIso8601String(),
                'warranty_months' => $ws->warranty_months,
                'entry_date' => $ws->entry_date?->format('Y-m-d'),
                'message' => $isUnderWarranty
                    ? 'Sản phẩm chính hãng còn thời hạn bảo hành.'
                    : 'Sản phẩm chính hãng nhưng đã hết hạn bảo hành (hoặc đã vô hiệu).',
                'part' => $ws->part ? [
                    'id' => $ws->part->id,
                    'name' => $ws->part->name,
                    'sku' => $ws->part->sku,
                    'brand' => $ws->part->brand?->name,
                    'category' => $ws->part->category?->name,
                    'warranty_months' => $ws->warranty_months,
                ] : ($ws->device_name ? [
                    'id' => null,
                    'name' => $ws->device_name,
                    'sku' => null,
                    'brand' => null,
                    'category' => null,
                    'warranty_months' => $ws->warranty_months,
                ] : null),
                'customer' => $ws->customer ? [
                    'id' => $ws->customer->id,
                    'customer_code' => $ws->customer_code,
                    'name' => $ws->customer->name,
                    'phone' => $ws->customer->phone,
                    'address' => $ws->customer->address,
                ] : ($ws->customer_name ? [
                    'id' => $ws->customer_id,
                    'customer_code' => $ws->customer_code,
                    'name' => $ws->customer_name,
                    'phone' => $ws->customer_phone,
                    'address' => null,
                ] : null),
                'order' => $ws->order ? [
                    'id' => $ws->order->id,
                    'order_code' => $ws->order->order_code,
                    'channel' => $ws->order->channel,
                    'purchased_at' => $ws->order->created_at?->toIso8601String(),
                ] : [
                    'id' => $ws->order_id,
                    'order_code' => $ws->order_code,
                    'channel' => null,
                    'purchased_at' => null,
                ],
                'ticket_history' => $tickets->map(fn ($t) => [
                    'id' => $t->id,
                    'ticket_code' => $t->ticket_code,
                    'type' => $t->type,
                    'status' => $t->status,
                    'issue_description' => $t->issue_description,
                    'created_at' => $t->created_at?->toIso8601String(),
                    'completed_at' => $t->completed_at?->toIso8601String(),
                ])->values()->all(),
            ];
        }

        $serial = PartSerial::query()
            ->with([
                'part:id,name,sku,warranty_months,brand_id,category_id',
                'part.brand:id,name',
                'part.category:id,name',
                'customer:id,name,phone,address',
                'soldOrder:id,order_code,channel,created_at,completed_at',
                'orderDetails' => fn ($q) => $q->with('order:id,order_code,customer_id,created_at,completed_at')->latest('part_serial_order_detail.id'),
                'tickets' => fn ($q) => $q->select('id', 'ticket_code', 'type', 'status', 'issue_description', 'created_at', 'completed_at', 'part_serial_id')->latest(),
            ])
            ->where('serial_number', $clean)
            ->first();

        if (! $serial) {
            return [
                'found' => false,
                'is_company_product' => false,
                'warranty_status' => 'not_found',
                'is_under_warranty' => false,
                'message' => 'Không tìm thấy Serial/IMEI này trong hệ thống. Sản phẩm không thuộc công ty bán ra.',
            ];
        }

        // Lấy thông tin bảo hành từ part_serials hoặc fallback từ pivot part_serial_order_detail
        $latestDetail = $serial->orderDetails->first();
        $warrantyStart = $serial->warranty_started_at ?? ($latestDetail?->pivot?->warranty_started_at ? Carbon::parse($latestDetail->pivot->warranty_started_at) : null);
        $warrantyExpires = $serial->warranty_expires_at ?? ($latestDetail?->pivot?->warranty_expires_at ? Carbon::parse($latestDetail->pivot->warranty_expires_at) : null);
        $isSold = in_array($serial->status, ['sold', 'reserved'], true) || $serial->sold_order_id !== null || $latestDetail !== null;

        if (! $isSold) {
            return [
                'found' => true,
                'part_serial_id' => $serial->id,
                'serial_number' => $serial->serial_number,
                'is_company_product' => false,
                'warranty_status' => 'in_stock',
                'is_under_warranty' => false,
                'part' => $serial->part ? [
                    'id' => $serial->part->id,
                    'name' => $serial->part->name,
                    'sku' => $serial->part->sku,
                    'warranty_months' => $serial->part->warranty_months,
                ] : null,
                'message' => 'Serial này hiện vẫn đang nằm trong kho chưa xuất bán (trạng thái: ' . $serial->status . ').',
            ];
        }

        $warrantyStatus = 'not_activated';
        $isUnderWarranty = false;
        $message = 'Sản phẩm chưa kích hoạt thời hạn bảo hành.';

        if ($warrantyExpires) {
            if ($warrantyExpires->gte(now()->startOfDay())) {
                $warrantyStatus = 'active';
                $isUnderWarranty = true;
                $message = 'Hợp lệ bảo hành đến ngày ' . $warrantyExpires->format('d/m/Y') . '.';
            } else {
                $warrantyStatus = 'expired';
                $isUnderWarranty = false;
                $message = 'Thiết bị đã hết hạn bảo hành từ ngày ' . $warrantyExpires->format('d/m/Y') . '. Hệ thống sẽ chuyển sang Sửa chữa.';
            }
        } elseif (($serial->part?->warranty_months ?? 0) === 0) {
            $warrantyStatus = 'expired';
            $isUnderWarranty = false;
            $message = 'Sản phẩm không có thời hạn bảo hành. Chuyển sang Sửa chữa dịch vụ.';
        }

        return [
            'found' => true,
            'part_serial_id' => $serial->id,
            'serial_number' => $serial->serial_number,
            'status' => $serial->status,
            'is_company_product' => true,
            'warranty_status' => $warrantyStatus,
            'is_under_warranty' => $isUnderWarranty,
            'warranty_started_at' => $warrantyStart?->format('d/m/Y'),
            'warranty_expires_at' => $warrantyExpires?->format('d/m/Y'),
            'message' => $message,
            'part' => $serial->part ? [
                'id' => $serial->part->id,
                'name' => $serial->part->name,
                'sku' => $serial->part->sku,
                'brand' => $serial->part->brand?->name,
                'category' => $serial->part->category?->name,
                'warranty_months' => $serial->part->warranty_months,
            ] : null,
            'customer' => [
                'id' => $serial->customer_id,
                'name' => $serial->owner_name ?? $serial->customer?->name,
                'phone' => $serial->owner_phone ?? $serial->customer?->phone,
                'address' => $serial->customer?->address,
            ],
            'order' => $serial->soldOrder ? [
                'id' => $serial->soldOrder->id,
                'order_code' => $serial->soldOrder->order_code,
                'channel' => $serial->soldOrder->channel,
                'purchased_at' => $serial->soldOrder->created_at?->format('d/m/Y'),
            ] : null,
            'ticket_history' => $serial->tickets->map(fn ($t) => [
                'id' => $t->id,
                'ticket_code' => $t->ticket_code,
                'type' => $t->type,
                'status' => $t->status,
                'issue_description' => $t->issue_description,
                'created_at' => $t->created_at?->format('d/m/Y'),
            ])->values()->all(),
        ];
    }
}
