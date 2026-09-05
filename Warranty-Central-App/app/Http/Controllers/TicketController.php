<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Part;
use App\Models\Ticket;
use App\Models\User;
use App\Services\TicketService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class TicketController extends Controller
{
    protected TicketService $ticketService;

    public function __construct(TicketService $ticketService)
    {
        $this->ticketService = $ticketService;
    }

    public function index(Request $request)
    {
        $query = Ticket::with(['customer', 'users']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where('ticket_code', 'like', "%{$search}%")
                  ->orWhere('device_name', 'like', "%{$search}%")
                  ->orWhereHas('customer', function ($q) use ($search) {
                      $q->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                  });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        $tickets = $query->orderBy('created_at', 'desc')->paginate(15)->withQueryString();

        return Inertia::render('Tickets/Index', [
            'tickets' => $tickets,
            'filters' => $request->only(['search', 'status', 'type']),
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
            'type' => 'required|in:warranty,repair',
            'customer_id' => 'required|exists:customers,id',
            'device_name' => 'required|string|max:255',
            'device_serial' => 'nullable|string|max:255',
            'condition_received' => 'nullable|string',
            'issue_description' => 'required|string',
            'estimated_cost' => 'nullable|numeric|min:0',
            'received_images_files' => 'nullable|array|max:5',
            'received_images_files.*' => 'image|mimes:jpeg,png,jpg,gif|max:5120',
            'user_ids' => 'nullable|array',
            'user_ids.*' => 'exists:users,id',
        ]);

        $imagePaths = [];
        if ($request->hasFile('received_images_files')) {
            foreach ($request->file('received_images_files') as $file) {
                $path = $file->store('tickets', 'public');
                $imagePaths[] = '/storage/' . $path;
            }
        }
        $validated['received_images'] = $imagePaths;

        $ticket = $this->ticketService->createTicket($validated, $request->user()->id);

        return redirect()->route('tickets.show', $ticket->id)->with('success', 'Đã tạo phiếu tiếp nhận thành công.');
    }

    public function show(Ticket $ticket)
    {
        $ticket->load(['customer', 'users', 'parts.unit', 'messages.user', 'logs.user']);
        
        $parts = Part::with(['unit', 'category', 'brand'])
            ->where('is_active', true)
            ->where('total_stock', '>', 0)
            ->get();
            
        $users = User::where('role', '!=', 'customer')->orderBy('name')->get(['id', 'name', 'role']);

        return Inertia::render('Tickets/Show', [
            'ticket' => $ticket,
            'availableParts' => $parts,
            'availableUsers' => $users,
        ]);
    }

    public function updateStatus(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'status' => 'required|in:pending,diagnosing,waiting_for_parts,repairing,testing,completed,returned,cancelled',
            'note' => 'nullable|string',
        ]);

        $this->ticketService->changeStatus($ticket, $validated['status'], $validated['note'] ?? null, $request->user()->id);

        return redirect()->back();
    }
    
    public function updateCosts(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'service_fee' => 'required|numeric|min:0',
            'estimated_cost' => 'nullable|numeric|min:0',
        ]);
        
        $this->ticketService->updateCosts($ticket, $validated, $request->user()->id);
        
        return redirect()->back();
    }
}
