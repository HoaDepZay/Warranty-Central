<?php

namespace App\Http\Controllers\Support;

use App\Http\Controllers\Controller;
use App\Models\SupportRequest;
use App\Support\AdminLookupCache;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class SupportRequestController extends Controller
{
    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $category = (string) $request->query('category', '');
        $status = (string) $request->query('status', '');

        $query = SupportRequest::query()
            ->with([
                'customer:id,name,phone,email',
                'assignee:id,name',
                'convertedTicket:id,ticket_code,status',
            ])
            ->latest();

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('request_code', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_phone', 'like', "%{$search}%")
                    ->orWhere('order_code', 'like', "%{$search}%")
                    ->orWhere('device_name', 'like', "%{$search}%")
                    ->orWhere('device_serial', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%");
            });
        }

        if ($category !== '' && array_key_exists($category, SupportRequest::CATEGORIES)) {
            $query->where('category', $category);
        }

        if ($status !== '' && array_key_exists($status, SupportRequest::STATUSES)) {
            $query->where('status', $status);
        }

        $requests = $query->paginate(15)->withQueryString();
        $staffUsers = AdminLookupCache::staffUsers()->map->only(['id', 'name', 'role'])->values();

        return Inertia::render('SupportRequests/Index', [
            'supportRequests' => $requests,
            'categories' => SupportRequest::CATEGORIES,
            'statuses' => SupportRequest::STATUSES,
            'staffUsers' => $staffUsers,
            'filters' => [
                'search' => $search,
                'category' => $category,
                'status' => $status,
            ],
        ]);
    }

    public function update(Request $request, SupportRequest $supportRequest)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(array_keys(SupportRequest::STATUSES))],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'staff_reply' => ['nullable', 'string', 'max:3000'],
            'internal_note' => ['nullable', 'string', 'max:3000'],
        ]);

        $resolvedAt = in_array($validated['status'], ['resolved', 'closed'], true)
            ? ($supportRequest->resolved_at ?? now())
            : null;

        $supportRequest->update([
            'status' => $validated['status'],
            'assigned_to' => $validated['assigned_to'] ?: ($supportRequest->assigned_to ?? $request->user()?->id),
            'staff_reply' => $validated['staff_reply'] ?? $supportRequest->staff_reply,
            'internal_note' => $validated['internal_note'] ?? $supportRequest->internal_note,
            'resolved_at' => $resolvedAt,
        ]);

        return back()->with('success', "Đã cập nhật yêu cầu hỗ trợ {$supportRequest->request_code}.");
    }
}
