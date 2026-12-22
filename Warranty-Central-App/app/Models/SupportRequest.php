<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'request_code',
    'customer_id',
    'customer_account_id',
    'customer_name',
    'customer_phone',
    'customer_email',
    'category',
    'subject',
    'order_code',
    'device_name',
    'device_serial',
    'service_mode',
    'onsite_address',
    'customer_desired_datetime',
    'description',
    'status',
    'assigned_to',
    'staff_reply',
    'internal_note',
    'converted_ticket_id',
    'resolved_at',
])]
class SupportRequest extends Model
{
    public const CATEGORIES = [
        'order_support' => 'Hỗ trợ đơn hàng',
        'warranty_check' => 'Kiểm tra & Chính sách bảo hành',
        'usage_guide' => 'Hướng dẫn sử dụng & Cài đặt',
        'tech_consultation' => 'Tư vấn kỹ thuật & Báo giá',
        'repair_warranty' => 'Yêu cầu Sửa chữa / Bảo hành',
        'complaint_feedback' => 'Khiếu nại & Góp ý',
        'other' => 'Khác',
    ];

    public const STATUSES = [
        'pending' => 'Chờ tiếp nhận',
        'in_progress' => 'Đang xử lý',
        'resolved' => 'Đã giải đáp',
        'closed' => 'Đã đóng',
        'cancelled' => 'Đã hủy',
    ];

    protected function casts(): array
    {
        return [
            'customer_desired_datetime' => 'datetime',
            'resolved_at' => 'datetime',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function convertedTicket(): BelongsTo
    {
        return $this->belongsTo(Ticket::class, 'converted_ticket_id');
    }

    public function categoryLabel(): string
    {
        return self::CATEGORIES[$this->category] ?? $this->category;
    }

    public function statusLabel(): string
    {
        return self::STATUSES[$this->status] ?? $this->status;
    }
}
