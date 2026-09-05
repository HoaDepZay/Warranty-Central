<?php

namespace App\Http\Controllers;

use App\Events\TicketMessageSent;
use App\Models\Ticket;
use App\Models\TicketMessage;
use Illuminate\Http\Request;

class TicketMessageController extends Controller
{
    public function store(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'message' => 'required|string',
            'attachments' => 'nullable|array',
        ]);

        $message = $ticket->messages()->create([
            'user_id' => $request->user()->id,
            'message' => $validated['message'],
            'attachments' => $validated['attachments'] ?? null,
        ]);
        
        $message->load('user');

        broadcast(new TicketMessageSent($message))->toOthers();

        return response()->json($message);
    }
}
