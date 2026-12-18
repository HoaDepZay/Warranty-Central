<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Ticket;
use App\Services\SerialWarrantyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class StorefrontTicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user('sanctum');
        $phone = trim((string) $request->query('phone', ''));
        $ticketCode = trim((string) $request->query('ticket_code', ''));

        $query = Ticket::query()->latest();

        if ($user && isset($user->customer_id)) {
            $query->where('customer_id', $user->customer_id);
        } elseif ($ticketCode !== '' || $phone !== '') {
            if ($ticketCode !== '') {
                $query->where('ticket_code', $ticketCode);
            }
            if ($phone !== '') {
                $query->whereHas('customer', fn ($q) => $q->where('phone', $phone));
            }
        } else {
            return response()->json(['data' => []]);
        }

        $tickets = $query->limit(30)->get()->map(fn (Ticket $t) => [
            'id' => $t->id,
            'ticket_code' => $t->ticket_code,
            'device_name' => $t->device_name,
            'device_serial' => $t->device_serial,
            'type' => $t->type,
            'service_mode' => $t->service_mode ?? 'center',
            'status' => $t->status,
            'issue_description' => $t->issue_description,
            'onsite_address' => $t->onsite_address,
            'customer_desired_datetime' => $t->customer_desired_datetime?->format('d/m/Y H:i'),
            'created_at' => $t->created_at?->format('d/m/Y H:i'),
        ]);

        return response()->json(['data' => $tickets]);
    }

    public function store(Request $request, SerialWarrantyService $warrantyService): JsonResponse
    {
        $data = $request->validate([
            'customer_name' => ['required', 'string', 'max:255'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'email', 'max:255'],
            'order_code' => ['nullable', 'string', 'max:60'],
            'device_name' => ['required', 'string', 'max:255'],
            'device_serial' => ['nullable', 'string', 'max:120'],
            'case_type' => ['required', 'in:warranty_center,warranty_onsite,repair_center,repair_onsite'],
            'issue_description' => ['required', 'string', 'max:2000'],
            'onsite_address' => ['nullable', 'string', 'max:500'],
            'customer_desired_datetime' => ['nullable', 'date'],
        ]);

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

        $isWarrantyRequest = str_starts_with($data['case_type'], 'warranty');
        $isOnsite = str_ends_with($data['case_type'], 'onsite');
        $finalType = $isWarrantyRequest ? 'warranty' : 'repair';
        $warrantyMessage = null;

        if ($isWarrantyRequest && ! empty($data['device_serial'])) {
            $check = $warrantyService->lookupBySerial(trim($data['device_serial']));
            if (! ($check['is_under_warranty'] ?? false)) {
                $finalType = 'repair';
                $warrantyMessage = $check['message'] ?? 'Serial không thuộc diện còn hạn bảo hành, hệ thống tự động chuyển sang yêu cầu Sửa chữa.';
            }
        }

        $ticket = Ticket::query()->create([
            'ticket_code' => 'TCK-' . strtoupper(Str::random(6)),
            'order_code' => $data['order_code'] ?? null,
            'customer_id' => $customer->id,
            'customer_account_id' => ($user && isset($user->id) && isset($user->customer_id)) ? $user->id : null,
            'device_name' => $data['device_name'],
            'device_serial' => $data['device_serial'] ?? null,
            'type' => $finalType,
            'service_mode' => $isOnsite ? 'onsite' : 'center',
            'onsite_address' => $isOnsite ? ($data['onsite_address'] ?? $customer->address) : null,
            'customer_desired_datetime' => $data['customer_desired_datetime'] ?? null,
            'issue_description' => $data['issue_description'],
            'status' => 'pending',
            'source' => 'website',
            'notes' => $warrantyMessage,
        ]);

        return response()->json([
            'data' => [
                'ticket' => [
                    'id' => $ticket->id,
                    'ticket_code' => $ticket->ticket_code,
                    'type' => $ticket->type,
                    'service_mode' => $ticket->service_mode,
                    'status' => $ticket->status,
                    'warranty_notice' => $warrantyMessage,
                ],
            ],
        ], 201);
    }
}
