<?php

namespace App\Http\Controllers\Ticket;

use App\Http\Controllers\Controller;

use App\Models\Customer;
use App\Models\Ticket;
use App\Models\User;
use App\Repositories\Contracts\TicketRepositoryInterface;
use App\Services\TicketService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TicketController extends Controller
{
    public function __construct(
        protected TicketService $ticketService,
        protected TicketRepositoryInterface $ticketRepository
    ) {}

    public function index(Request $request)
    {
        $filters = $request->only(['search', 'status', 'type']);
        $tickets = $this->ticketRepository->getTicketsWithFilters($filters, 15);

        return Inertia::render('Tickets/Index', [
            'tickets' => $tickets->appends($request->query()),
            'filters' => $filters,
        ]);
    }

    public function create()
    {
        $customers = Customer::orderBy('name')->get(['id', 'name', 'phone']);
        $users = User::where('role', '!=', 'customer')->orderBy('name')->get(['id', 'name', 'role']);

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
            ->with('success', 'ÄÃ£ táº¡o phiáº¿u tiáº¿p nháº­n thÃ nh cÃ´ng.');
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

        return redirect()->back()->with('success', 'ÄÃ£ cáº­p nháº­t tráº¡ng thÃ¡i.');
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

        return redirect()->back()->with('success', 'ÄÃ£ cáº­p nháº­t chi phÃ­.');
    }
}


