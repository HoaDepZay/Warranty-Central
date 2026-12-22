<?php

namespace App\Http\Controllers\Ticket;

use App\Http\Controllers\Controller;

use App\Models\Customer;
use App\Models\Ticket;
use App\Models\OnsiteTask;
use App\Models\User;
use App\Repositories\Contracts\TicketRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Services\TicketService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class TicketController extends Controller implements HasMiddleware
{
    public function __construct(
        protected TicketService $ticketService,
        protected TicketRepositoryInterface $ticketRepository,
        protected UserRepositoryInterface $userRepository
    ) {}

    public static function middleware(): array
    {
        return [
            new Middleware('is_ticket_lead', only: ['edit', 'update']),
        ];
    }

    public function index(Request $request)
    {
        $filters = $request->only(['search', 'status', 'type', 'user_id']);
        $perPage = (int) $request->input('per_page', 15);
        if ($perPage <= 0 || $perPage > 100) {
            $perPage = 15;
        }
        $tickets = $this->ticketRepository->getTicketsWithFilters($filters, $perPage);
        $users = \App\Support\AdminLookupCache::staffUsers()->map->only(['id', 'name', 'role'])->values();

        return Inertia::render('Tickets/Index', [
            'tickets' => $tickets->appends($request->query()),
            'filters' => $filters,
            'users'   => $users,
        ]);
    }

    public function create(\App\Repositories\Contracts\CustomerRepositoryInterface $customerRepo, \App\Repositories\Contracts\UserRepositoryInterface $userRepo)
    {
        $customers = $customerRepo->getAllOrderedByName(['id', 'name', 'phone', 'address']);
        $users = \App\Support\AdminLookupCache::staffUsers()->map->only(['id', 'name', 'role'])->values();
        $parts = \App\Models\Part::where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'sku']);

        return Inertia::render('Tickets/Create', [
            'customers' => $customers,
            'users' => $users,
            'parts' => $parts,
        ]);
    }

    public function lookupSerial(Request $request, \App\Services\SerialWarrantyService $serialWarranty)
    {
        $serial = (string) $request->query('serial', '');
        return response()->json($serialWarranty->lookupBySerial($serial));
    }

    public function store(Request $request, \App\Services\SerialWarrantyService $serialWarranty)
    {
        $validated = $request->validate([
            'type'                    => 'required|in:warranty,warranty_onsite,repair,repair_onsite',
            'customer_id'             => 'required|exists:customers,id',
            'device_name'             => 'required|string|max:255',
            'device_serial'           => 'required|string|max:255',
            'condition_received'      => 'nullable|string',
            'issue_description'       => 'required|string',
            'estimated_cost'          => 'nullable|numeric|min:0',
            'received_images_files'   => 'nullable|array|max:5',
            'received_images_files.*' => 'image|mimes:jpeg,png,jpg,gif|max:5120',
            'lead_id'                 => 'required|exists:users,id',
            'technician_ids'          => 'nullable|array',
            'technician_ids.*'        => 'exists:users,id|different:lead_id',
            'priority'                => 'nullable|in:low,medium,high,urgent',
            'onsite_address'          => 'nullable|required_if:type,warranty_onsite,repair_onsite|string|max:500',
            'scheduled_date'          => 'nullable|required_if:type,warranty_onsite,repair_onsite|date',
            'time_slot_start'         => 'nullable|required_if:type,warranty_onsite,repair_onsite|string',
            'time_slot_end'           => 'nullable|required_if:type,warranty_onsite,repair_onsite|string',
        ]);

        // Kiểm tra điều kiện bảo hành theo Serial / IMEI
        $lookup = $serialWarranty->lookupBySerial($validated['device_serial']);
        $isWarrantyRequested = in_array($validated['type'], [\App\Models\Ticket::TYPE_WARRANTY, \App\Models\Ticket::TYPE_WARRANTY_ONSITE], true);
        $autoConvertedMsg = null;

        if ($isWarrantyRequested) {
            if (empty($lookup['is_company_product'])) {
                return back()->withErrors([
                    'device_serial' => 'Chỉ chấp nhận bảo hành sản phẩm do công ty bán ra. Serial/IMEI này chưa có trong dữ liệu bán hàng (vui lòng chuyển sang Sửa chữa nếu khách sửa dịch vụ).',
                ])->withInput();
            }

            $validated['part_serial_id'] = $lookup['part_serial_id'] ?? null;

            if (! empty($lookup['is_under_warranty'])) {
                $validated['warranty_verified'] = true;
            } else {
                $validated['type'] = $validated['type'] === \App\Models\Ticket::TYPE_WARRANTY_ONSITE
                    ? \App\Models\Ticket::TYPE_REPAIR_ONSITE
                    : \App\Models\Ticket::TYPE_REPAIR;
                $validated['warranty_verified'] = false;
                $autoConvertedMsg = 'Thiết bị đã hết hạn bảo hành — hệ thống đã tự động chuyển loại case sang Sửa chữa.';
            }
        } elseif (! empty($lookup['part_serial_id'])) {
            $validated['part_serial_id'] = $lookup['part_serial_id'];
            $validated['warranty_verified'] = ! empty($lookup['is_under_warranty']);
        }

        if (empty($validated['estimated_cost'])) {
            $validated['estimated_cost'] = 0;
        }

        // Handle image uploads
        $imagePaths = [];
        if ($request->hasFile('received_images_files')) {
            foreach ($request->file('received_images_files') as $file) {
                $path = $file->store('tickets', 'public');
                $imagePaths[] = '/storage/' . $path;
            }
        }
        $validated['received_images'] = $imagePaths;

        $customerDesiredDate = $validated['scheduled_date'] ?? null;
        $customerDesiredTimeStart = $validated['time_slot_start'] ?? null;
        $customerDesiredTimeEnd = $validated['time_slot_end'] ?? null;
        unset($validated['scheduled_date'], $validated['time_slot_start'], $validated['time_slot_end']);

        $isOnsite = in_array($validated['type'], [\App\Models\Ticket::TYPE_WARRANTY_ONSITE, \App\Models\Ticket::TYPE_REPAIR_ONSITE], true);
        if ($isOnsite) {
            $validated['customer_desired_date'] = $customerDesiredDate;
            $validated['customer_desired_time_start'] = $customerDesiredTimeStart;
            $validated['customer_desired_time_end'] = $customerDesiredTimeEnd;
        }

        $ticket = $this->ticketService->createTicket($validated, $request->user()->id);

        if ($request->filled('support_request_id')) {
            \App\Models\SupportRequest::query()
                ->where('id', $request->integer('support_request_id'))
                ->update([
                    'converted_ticket_id' => $ticket->id,
                    'status' => 'in_progress',
                ]);
        }

        if ($autoConvertedMsg) {
            $this->ticketService->logAction($ticket->id, $request->user()->id, 'warranty_expired_converted', $autoConvertedMsg);
        }

        if ($ticket->isOnsite() && !empty($customerDesiredDate)) {
            $timeRange = ($customerDesiredTimeStart ?? '08:00') . ' - ' . ($customerDesiredTimeEnd ?? '09:00');
            $this->ticketService->logAction(
                $ticket->id,
                $request->user()->id,
                'onsite_requested',
                "Khách hàng mong muốn hỗ trợ tại nhà vào ngày {$customerDesiredDate} ({$timeRange}). Đang chờ kỹ thuật viên thuộc case đăng ký ca đi được."
            );
        }

        return redirect()->route('tickets.show', $ticket->id)
            ->with('success', 'Ã„ÂÃƒÂ£ tÃ¡ÂºÂ¡o phiÃ¡ÂºÂ¿u tiÃ¡ÂºÂ¿p nhÃ¡ÂºÂ­n thÃƒÂ nh cÃƒÂ´ng.');
    }

    public function edit(Ticket $ticket, \App\Repositories\Contracts\CustomerRepositoryInterface $customerRepo, \App\Repositories\Contracts\UserRepositoryInterface $userRepo)
    {
        $ticket = $this->ticketRepository->findByIdWithRelations($ticket->id, ['customer', 'users']);
        $customers = $customerRepo->getAllOrderedByName(['id', 'name', 'phone']);
        $users = $userRepo->getStaffUsersOrderedByName(['id', 'name', 'role']);

        return Inertia::render('Tickets/Edit', [
            'ticket' => $ticket,
            'customers' => $customers,
            'users' => $users,
        ]);
    }

    public function update(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'type'                    => 'required|in:warranty,warranty_onsite,repair,repair_onsite',
            'customer_id'             => 'required|exists:customers,id',
            'device_name'             => 'required|string|max:255',
            'device_serial'           => 'required|string|max:255',
            'condition_received'      => 'nullable|string',
            'issue_description'       => 'required|string',
            'estimated_cost'          => 'nullable|numeric|min:0',
            'priority'                => 'nullable|in:low,medium,high,urgent',
            'onsite_address'          => 'nullable|required_if:type,warranty_onsite,repair_onsite|string|max:500',
        ]);

        if (empty($validated['estimated_cost'])) {
            $validated['estimated_cost'] = 0;
        }

        $ticket->update($validated);

        return redirect()->route('tickets.show', $ticket->id)
            ->with('success', 'Đã cập nhật phiếu tiếp nhận thành công.');
    }

    public function show(Ticket $ticket)
    {
        $ticket = $this->ticketRepository->findByIdWithRelations(
            $ticket->id,
            ['customer', 'users', 'parts.unit', 'messages.user', 'logs.user', 'onsiteTasks.technician', 'partSerial.soldOrder', 'commissions.user']
        );

        // Get available parts with stock via repository
        $availableParts = $this->ticketRepository->getAvailableParts();
        $availableUsers = User::where('role', '!=', 'customer')->orderBy('name')->get(['id', 'name', 'role']);

        return Inertia::render('Tickets/Show', [
            'ticket'         => $ticket,
            'availableParts' => $availableParts,
            'availableUsers' => $availableUsers,
        ]);
    }

    public function updateStatus(Request $request, Ticket $ticket)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isMember = $ticket->users()->where('users.id', $user->id)->exists();

        if (!$isAdmin && !$isMember) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không thuộc danh sách nhân sự xử lý case này nên không thể chuyển trạng thái.'
                ], 403);
            }
            return redirect()->back()->withErrors([
                'status' => 'Bạn không thuộc danh sách nhân sự xử lý case này nên không thể chuyển trạng thái.'
            ])->with('error', 'Bạn không thuộc danh sách nhân sự xử lý case này nên không thể chuyển trạng thái.');
        }

        $validated = $request->validate([
            'status' => 'required|in:pending,diagnosing,waiting_for_parts,repairing,testing,completed,returned,cancelled',
            'note'   => 'nullable|string',
            'completion_media_url' => 'nullable|string|max:1000',
            'completion_media_file' => 'nullable|file|mimes:jpg,jpeg,png,webp,mp4,mov|max:20480',
        ]);

        if ($request->hasFile('completion_media_file')) {
            $path = $request->file('completion_media_file')->store('tickets/completed', 'public');
            $ticket->update(['completion_media_url' => '/storage/' . $path]);
        } elseif (! empty($validated['completion_media_url'])) {
            $ticket->update(['completion_media_url' => trim($validated['completion_media_url'])]);
        }

        $this->ticketService->changeStatus($ticket, $validated['status'], $validated['note'] ?? null, $user->id);

        if ($validated['status'] === 'completed') {
            $ticket->refresh()->loadMissing('customer');
            if ($ticket->customer?->email) {
                try {
                    $portalUrl = rtrim((string) env('STOREFRONT_URL', 'http://127.0.0.1:8010'), '/') . '/account?tab=cases';
                    \Illuminate\Support\Facades\Mail::to($ticket->customer->email)->send(new \App\Mail\TicketCompletedMail($ticket, $portalUrl));
                } catch (\Throwable) {
                    // Do not fail status update if mail transport fails
                }
            }
        }

        if ($request->wantsJson()) {
            return response()->json(['success' => true, 'message' => 'Đã cập nhật trạng thái.']);
        }

        return redirect()->back()->with('success', 'Đã cập nhật trạng thái.');
    }

    public function updateCosts(Request $request, Ticket $ticket)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isMember = $ticket->users()->where('users.id', $user->id)->exists();

        if (!$isAdmin && !$isMember) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Bạn không thuộc danh sách nhân sự xử lý case này.'
                ], 403);
            }
            return redirect()->back()->withErrors([
                'error' => 'Bạn không thuộc danh sách nhân sự xử lý case này.'
            ])->with('error', 'Bạn không thuộc danh sách nhân sự xử lý case này.');
        }

        $validated = $request->validate([
            'service_fee'    => 'required|numeric|min:0',
            'estimated_cost' => 'nullable|numeric|min:0',
        ]);

        if (empty($validated['estimated_cost'])) {
            $validated['estimated_cost'] = 0;
        }

        $this->ticketService->updateCosts($ticket, $validated, $user->id);

        if ($request->wantsJson()) {
            return response()->json(['success' => true, 'message' => 'Đã cập nhật chi phí.']);
        }

        return redirect()->back()->with('success', 'Đã cập nhật chi phí.');
    }

    public function updateCompletion(Request $request, Ticket $ticket)
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();
        $isMember = $ticket->users()->where('users.id', $user->id)->exists();

        if (! $isAdmin && ! $isMember) {
            return redirect()->back()->withErrors([
                'error' => 'Bạn không thuộc danh sách nhân sự xử lý case này.',
            ]);
        }

        if ($ticket->status !== 'completed') {
            return redirect()->back()->withErrors([
                'completion' => 'Chỉ được phép cập nhật thông tin hoàn thành khi phiếu đang ở trạng thái Hoàn thành.',
            ]);
        }

        $validated = $request->validate([
            'completion_media_url' => 'nullable|string|max:1000',
            'completion_media_file' => 'nullable|file|mimes:jpg,jpeg,png,webp,mp4,mov|max:20480',
            'note' => 'nullable|string|max:2000',
        ]);

        if ($request->hasFile('completion_media_file')) {
            $path = $request->file('completion_media_file')->store('tickets/completed', 'public');
            $ticket->update(['completion_media_url' => '/storage/' . $path]);
        } else {
            $ticket->update(['completion_media_url' => ! empty($validated['completion_media_url']) ? trim($validated['completion_media_url']) : null]);
        }

        if (! empty($validated['note'])) {
            $this->ticketService->logAction($ticket->id, $user->id, 'completion_updated', trim($validated['note']));
        }

        return redirect()->back()->with('success', 'Đã lưu thông tin trạng thái hoàn thành thiết bị.');
    }
}


