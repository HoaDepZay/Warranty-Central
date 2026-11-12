<?php

namespace App\Http\Controllers\Ticket;

use App\Http\Controllers\Controller;

use App\Models\Customer;
use App\Models\Ticket;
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
        $users = $this->userRepository->getStaffUsersOrderedByName(['id', 'name', 'role']);

        return Inertia::render('Tickets/Index', [
            'tickets' => $tickets->appends($request->query()),
            'filters' => $filters,
            'users'   => $users,
        ]);
    }

    public function create(\App\Repositories\Contracts\CustomerRepositoryInterface $customerRepo, \App\Repositories\Contracts\UserRepositoryInterface $userRepo)
    {
        $customers = $customerRepo->getAllOrderedByName(['id', 'name', 'phone']);
        $users = $userRepo->getStaffUsersOrderedByName(['id', 'name', 'role']);

        return Inertia::render('Tickets/Create', [
            'customers' => $customers,
            'users' => $users,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'type'                    => 'required|in:warranty,repair',
            'customer_id'             => 'required|exists:customers,id',
            'device_name'             => 'required|string|max:255',
            'device_serial'           => 'nullable|string|max:255',
            'condition_received'      => 'nullable|string',
            'issue_description'       => 'required|string',
            'estimated_cost'          => 'nullable|numeric|min:0',
            'received_images_files'   => 'nullable|array|max:5',
            'received_images_files.*' => 'image|mimes:jpeg,png,jpg,gif|max:5120',
            'lead_id'                 => 'required|exists:users,id',
            'technician_ids'          => 'nullable|array',
            'technician_ids.*'        => 'exists:users,id|different:lead_id',
        ]);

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

        $ticket = $this->ticketService->createTicket($validated, $request->user()->id);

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
            'type'                    => 'required|in:warranty,repair',
            'customer_id'             => 'required|exists:customers,id',
            'device_name'             => 'required|string|max:255',
            'device_serial'           => 'nullable|string|max:255',
            'condition_received'      => 'nullable|string',
            'issue_description'       => 'required|string',
            'estimated_cost'          => 'nullable|numeric|min:0',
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
            ['customer', 'users', 'parts.unit', 'messages.user', 'logs.user']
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
        $validated = $request->validate([
            'status' => 'required|in:pending,diagnosing,waiting_for_parts,repairing,testing,completed,returned,cancelled',
            'note'   => 'nullable|string',
        ]);

        $this->ticketService->changeStatus($ticket, $validated['status'], $validated['note'] ?? null, $request->user()->id);

        if ($request->wantsJson()) {
            return response()->json(['success' => true, 'message' => 'Đã cập nhật trạng thái.']);
        }

        return redirect()->back()->with('success', 'Đã cập nhật trạng thái.');
    }

    public function updateCosts(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'service_fee'    => 'required|numeric|min:0',
            'estimated_cost' => 'nullable|numeric|min:0',
        ]);

        if (empty($validated['estimated_cost'])) {
            $validated['estimated_cost'] = 0;
        }

        $this->ticketService->updateCosts($ticket, $validated, $request->user()->id);

        if ($request->wantsJson()) {
            return response()->json(['success' => true, 'message' => 'Đã cập nhật chi phí.']);
        }

        return redirect()->back()->with('success', 'Đã cập nhật chi phí.');
    }
}


