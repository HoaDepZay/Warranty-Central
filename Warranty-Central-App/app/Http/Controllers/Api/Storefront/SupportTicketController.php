<?php

namespace App\Http\Controllers\Api\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\SupportRequest;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class SupportTicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user('sanctum');
        $phone = trim((string) $request->query('phone', ''));
        $requestCode = trim((string) $request->query('ticket_code', $request->query('request_code', '')));

        $query = SupportRequest::query()
            ->with(['convertedTicket:id,ticket_code,status'])
            ->latest();

        if ($user && isset($user->customer_id)) {
            $query->where('customer_id', $user->customer_id);
        } elseif ($requestCode !== '' || $phone !== '') {
            if ($requestCode !== '') {
                $query->where('request_code', $requestCode);
            }
            if ($phone !== '') {
                $query->where('customer_phone', $phone);
            }
        } else {
            return response()->json(['data' => []]);
        }

        $items = $query->limit(50)->get()->map(fn (SupportRequest $r) => [
            'id' => $r->id,
            'request_code' => $r->request_code,
            'ticket_code' => $r->request_code, // backward-compat alias
            'category' => $r->category,
            'category_label' => $r->categoryLabel(),
            'subject' => $r->subject,
            'order_code' => $r->order_code,
            'device_name' => $r->device_name,
            'device_serial' => $r->device_serial,
            'service_mode' => $r->service_mode,
            'onsite_address' => $r->onsite_address,
            'description' => $r->description,
            'issue_description' => $r->description,
            'status' => $r->status,
            'status_label' => $r->statusLabel(),
            'staff_reply' => $r->staff_reply,
            'converted_ticket_code' => $r->convertedTicket?->ticket_code,
            'converted_ticket_status' => $r->convertedTicket?->status,
            'customer_desired_datetime' => $r->customer_desired_datetime?->format('d/m/Y H:i'),
            'created_at' => $r->created_at?->format('d/m/Y H:i'),
        ]);

        return response()->json(['data' => $items]);
    }

    public function customerTickets(Request $request): JsonResponse
    {
        $user = $request->user('sanctum');
        if (! $user || ! isset($user->customer_id)) {
            return response()->json(['data' => []]);
        }

        $settings = \App\Models\StorefrontSetting::query()->first();
        $bankCode = $settings?->sepay_bank_code ?: 'MB';
        $accNumber = $settings?->bank_account_number;
        $bankName = $settings?->bank_name;
        $accName = $settings?->bank_account_name;

        $tickets = Ticket::query()
            ->where('customer_id', $user->customer_id)
            ->latest()
            ->limit(50)
            ->get()
            ->map(function (Ticket $t) use ($bankCode, $accNumber, $bankName, $accName) {
                $actualCost = (float) ($t->actual_cost ?? 0);
                $paymentStatus = $t->payment_status ?? 'unpaid';
                $canPayOnline = $t->status === 'completed' && $actualCost > 0 && $paymentStatus !== 'paid' && ! empty($accNumber);
                $qrUrl = $canPayOnline
                    ? 'https://qr.sepay.vn/img?' . http_build_query([
                        'acc' => $accNumber,
                        'bank' => $bankCode,
                        'amount' => (int) round($actualCost),
                        'des' => $t->ticket_code,
                    ])
                    : null;

                return [
                    'id' => $t->id,
                    'ticket_code' => $t->ticket_code,
                    'device_name' => $t->device_name,
                    'device_serial' => $t->device_serial,
                    'type' => $t->type,
                    'type_label' => match ($t->type) {
                        'warranty', 'warranty_onsite' => 'Bảo hành',
                        default => 'Sửa chữa',
                    },
                    'service_mode' => str_ends_with((string) $t->type, 'onsite') ? 'onsite' : 'center',
                    'status' => $t->status,
                    'status_label' => match ($t->status) {
                        'pending' => 'Chờ tiếp nhận',
                        'diagnosing' => 'Đang kiểm tra',
                        'waiting_for_parts' => 'Chờ linh kiện',
                        'repairing' => 'Đang sửa chữa',
                        'testing' => 'Đang kiểm thử',
                        'completed' => 'Hoàn thành',
                        'returned' => 'Đã trả máy',
                        'cancelled' => 'Đã hủy',
                        default => $t->status,
                    },
                    'issue_description' => $t->issue_description,
                    'estimated_cost' => (float) ($t->estimated_cost ?? 0),
                    'actual_cost' => $actualCost,
                    'payment_status' => $paymentStatus,
                    'payment_method' => $t->payment_method,
                    'completion_media_url' => $t->completion_media_url
                        ? (str_starts_with($t->completion_media_url, 'http') ? $t->completion_media_url : rtrim((string) config('app.url'), '/') . $t->completion_media_url)
                        : null,
                    'return_method' => $t->return_method,
                    'return_scheduled_at' => $t->return_scheduled_at?->format('d/m/Y H:i'),
                    'return_address' => $t->return_address,
                    'qr_url' => $qrUrl,
                    'bank_info' => $qrUrl ? [
                        'bank_name' => $bankName ?: $bankCode,
                        'account_number' => $accNumber,
                        'account_name' => $accName,
                        'amount' => (int) round($actualCost),
                        'content' => $t->ticket_code,
                    ] : null,
                    'created_at' => $t->created_at?->format('d/m/Y H:i'),
                ];
            });

        return response()->json(['data' => $tickets]);
    }

    public function scheduleReturn(Request $request, string $ticketCode): JsonResponse
    {
        $user = $request->user('sanctum');
        if (! $user || ! isset($user->customer_id)) {
            return response()->json(['message' => 'Vui lòng đăng nhập để thực hiện thao tác này.'], 401);
        }

        $ticket = Ticket::query()
            ->where('ticket_code', $ticketCode)
            ->where('customer_id', $user->customer_id)
            ->firstOrFail();

        if ($ticket->status !== 'completed') {
            return response()->json(['message' => 'Phiếu chưa ở trạng thái hoàn thành sửa chữa.'], 422);
        }

        if ((float) ($ticket->actual_cost ?? 0) > 0 && $ticket->payment_status !== 'paid') {
            return response()->json(['message' => 'Vui lòng hoàn tất thanh toán trước khi đặt lịch trả máy.'], 422);
        }

        $validated = $request->validate([
            'return_method' => ['required', 'in:center_pickup,shipping'],
            'return_scheduled_at' => ['required', 'date', 'after:now'],
            'return_address' => ['nullable', 'required_if:return_method,shipping', 'string', 'max:500'],
        ], [
            'return_scheduled_at.after' => 'Thời gian nhận máy phải lớn hơn thời điểm hiện tại.',
            'return_address.required_if' => 'Vui lòng nhập địa chỉ nhận máy khi chọn đặt ship.',
        ]);

        $ticket->update([
            'return_method' => $validated['return_method'],
            'return_scheduled_at' => $validated['return_scheduled_at'],
            'return_address' => $validated['return_method'] === 'shipping' ? trim((string) $validated['return_address']) : null,
        ]);

        return response()->json([
            'data' => [
                'ticket_code' => $ticket->ticket_code,
                'return_method' => $ticket->return_method,
                'return_scheduled_at' => $ticket->return_scheduled_at?->format('d/m/Y H:i'),
                'return_address' => $ticket->return_address,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $categories = array_keys(SupportRequest::CATEGORIES);
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'category' => ['nullable', 'string', Rule::in($categories)],
            'subject' => ['nullable', 'string', 'max:255'],
            'order_code' => ['nullable', 'string', 'max:60'],
            'device_name' => ['nullable', 'string', 'max:255'],
            'device_serial' => ['nullable', 'string', 'max:120'],
            'case_type' => ['nullable', 'in:warranty_center,warranty_onsite,repair_center,repair_onsite'],
            'description' => ['nullable', 'string', 'max:2000'],
            'issue_description' => ['nullable', 'string', 'max:2000'],
            'onsite_address' => ['nullable', 'string', 'max:500'],
            'customer_desired_datetime' => ['nullable', 'date'],
        ]);

        $description = trim((string) ($data['description'] ?? $data['issue_description'] ?? ''));
        if ($description === '') {
            return response()->json([
                'message' => 'Vui lòng nhập nội dung yêu cầu hỗ trợ.',
                'errors' => ['description' => ['Vui lòng nhập nội dung yêu cầu hỗ trợ.']],
            ], 422);
        }

        $category = $data['category'] ?? (! empty($data['case_type']) ? 'repair_warranty' : 'other');
        $serviceMode = ! empty($data['case_type'])
            ? (str_ends_with($data['case_type'], 'onsite') ? 'onsite' : 'center')
            : null;

        $user = $request->user('sanctum');
        $customer = null;
        if ($user && isset($user->customer_id)) {
            $customer = Customer::query()->find($user->customer_id);
        }
        if (! $customer) {
            $customer = Customer::query()->firstOrCreate(
                ['phone' => trim($data['customer_phone'])],
                [
                    'name' => trim($data['customer_name']),
                    'email' => $data['customer_email'] ?? null,
                    'address' => $data['onsite_address'] ?? null,
                ]
            );
        }

        do {
            $code = 'SUP-' . strtoupper(Str::random(6));
        } while (SupportRequest::query()->where('request_code', $code)->exists());

        $support = SupportRequest::query()->create([
            'request_code' => $code,
            'customer_id' => $customer->id,
            'customer_account_id' => ($user && isset($user->id) && isset($user->customer_id)) ? $user->id : null,
            'customer_name' => trim($data['customer_name']),
            'customer_phone' => trim($data['customer_phone']),
            'customer_email' => $data['customer_email'] ?? $customer->email,
            'category' => $category,
            'subject' => $data['subject'] ?? SupportRequest::CATEGORIES[$category] ?? 'Yêu cầu hỗ trợ',
            'order_code' => $data['order_code'] ?? null,
            'device_name' => $data['device_name'] ?? null,
            'device_serial' => $data['device_serial'] ?? null,
            'service_mode' => $serviceMode,
            'onsite_address' => $data['onsite_address'] ?? null,
            'customer_desired_datetime' => $data['customer_desired_datetime'] ?? null,
            'description' => $description,
            'status' => 'pending',
        ]);

        return response()->json([
            'data' => [
                'ticket' => [
                    'id' => $support->id,
                    'request_code' => $support->request_code,
                    'ticket_code' => $support->request_code,
                    'category' => $support->category,
                    'category_label' => $support->categoryLabel(),
                    'status' => $support->status,
                    'status_label' => $support->statusLabel(),
                ],
            ],
        ], 201);
    }

    public function cancel(Request $request, string $requestCode): JsonResponse
    {
        $user = $request->user('sanctum');
        if (! $user || ! isset($user->customer_id)) {
            return response()->json(['message' => 'Vui lòng đăng nhập để thực hiện thao tác này.'], 401);
        }

        $support = SupportRequest::query()
            ->where('request_code', $requestCode)
            ->where('customer_id', $user->customer_id)
            ->firstOrFail();

        if ($support->status !== 'pending') {
            return response()->json([
                'message' => 'Chỉ có thể hủy yêu cầu khi đang ở trạng thái Chờ tiếp nhận.',
            ], 422);
        }

        $support->update(['status' => 'cancelled']);

        return response()->json([
            'data' => [
                'request_code' => $support->request_code,
                'status' => $support->status,
            ],
        ]);
    }
}
