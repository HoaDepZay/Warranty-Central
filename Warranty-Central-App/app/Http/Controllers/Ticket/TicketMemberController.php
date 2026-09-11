<?php

namespace App\Http\Controllers\Ticket;

use App\Http\Controllers\Controller;

use App\Models\Ticket;
use App\Services\TicketService;
use Illuminate\Http\Request;

class TicketMemberController extends Controller
{
    protected TicketService $ticketService;

    public function __construct(TicketService $ticketService)
    {
        $this->ticketService = $ticketService;
    }

    public function store(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'user_ids' => 'required|array',
            'user_ids.*' => 'exists:users,id',
        ]);

        $this->ticketService->addMembers($ticket, $validated['user_ids'], $request->user()->id);

        return redirect()->back();
    }

    public function destroy(Request $request, Ticket $ticket, $userId)
    {
        $this->ticketService->removeMember($ticket, $userId, $request->user()->id);

        return redirect()->back();
    }
}

