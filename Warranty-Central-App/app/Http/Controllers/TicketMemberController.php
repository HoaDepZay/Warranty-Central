<?php

namespace App\Http\Controllers;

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

        $ticket->users()->syncWithoutDetaching($validated['user_ids']);
        
        $this->ticketService->logAction($ticket->id, $request->user()->id, 'member_added', 'Đã thêm thành viên vào đơn');

        return redirect()->back();
    }

    public function destroy(Request $request, Ticket $ticket, $userId)
    {
        $ticket->users()->detach($userId);
        
        $this->ticketService->logAction($ticket->id, $request->user()->id, 'member_removed', 'Đã gỡ một thành viên khỏi đơn');

        return redirect()->back();
    }
}
