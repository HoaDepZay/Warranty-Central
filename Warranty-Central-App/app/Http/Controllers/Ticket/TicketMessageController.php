<?php

namespace App\Http\Controllers\Ticket;

use App\Events\TicketMessageSent;
use App\Models\Ticket;
use App\Services\TicketService;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class TicketMessageController extends Controller
{
    protected TicketService $ticketService;

    public function __construct(TicketService $ticketService)
    {
        $this->ticketService = $ticketService;
    }

    public function store(Request $request, Ticket $ticket)
    {
        // 1. Kiểm tra quyền: Chỉ admin hoặc nhân viên có trong đơn mới được nhắn tin
        $isMember = $ticket->users()->where('users.id', $request->user()->id)->exists();
        if ($request->user()->role !== 'admin' && !$isMember) {
            return response()->json([
                'message' => 'Bạn không có quyền tham gia thảo luận trong đơn này.'
            ], 403);
        }

        // 2. Validate
        $validated = $request->validate([
            'message' => 'required|string',
            'attachments' => 'nullable|array',
        ]);

        // 3. Tạo tin nhắn & Broadcast
        $message = $this->ticketService->createMessage($ticket, $validated, $request->user()->id);
        
        $message->load('user');

        broadcast(new TicketMessageSent($message))->toOthers();

        // 3b. Gửi thông báo tin nhắn mới & @mention
        app(\App\Services\NotificationService::class)->processChatMessageNotifications(
            $ticket,
            $request->user(),
            $validated['message']
        );

        // 4. Trả về JSON (Vì Frontend dùng Axios, không dùng Inertia Form nữa)
        return response()->json($message, 201);
    }
}
