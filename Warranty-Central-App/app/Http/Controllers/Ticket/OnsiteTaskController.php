<?php
namespace App\Http\Controllers\Ticket;

use App\Http\Controllers\Controller;
use App\Models\OnsiteTask;
use App\Models\Ticket;
use App\Models\User;
use App\Services\TicketService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class OnsiteTaskController extends Controller
{
    public function __construct(protected TicketService $ticketService) {}

    // GET /tickets/{ticket}/onsite-tasks/create
    public function create(Request $request, Ticket $ticket)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isLead = $ticket->users()->where('user_id', $user->id)->wherePivot('role', 'lead')->exists();

        // Chỉ lấy những nhân sự thuộc ticket này
        if ($isAdmin || $isLead) {
            $technicians = $ticket->users()->get(['users.id', 'users.name', 'users.role']);
        } else {
            // KTV tự nhận: chỉ chọn chính mình nếu thuộc ticket
            $technicians = $ticket->users()->where('users.id', $user->id)->get(['users.id', 'users.name', 'users.role']);
            if ($technicians->isEmpty()) {
                abort(403, 'Chỉ kỹ thuật viên thuộc ticket này mới có thể nhận và đặt lịch.');
            }
        }

        $existingTasks = OnsiteTask::with(['ticket:id,ticket_code,customer_id', 'ticket.customer:id,name'])
            ->whereNotIn('status', ['cancelled', 'rejected'])
            ->get(['id', 'ticket_id', 'technician_id', 'scheduled_date', 'time_slot_start', 'time_slot_end', 'status']);

        return Inertia::render('OnsiteTasks/Create', [
            'ticket' => $ticket->load('customer'),
            'technicians' => $technicians,
            'existingTasks' => $existingTasks,
            'currentUserId' => $user->id,
            'isSelfAssign' => !$isAdmin && !$isLead,
        ]);
    }

    // POST /tickets/{ticket}/onsite-tasks
    public function store(Request $request, Ticket $ticket)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isLead = $ticket->users()->where('user_id', $user->id)->wherePivot('role', 'lead')->exists();

        $validated = $request->validate([
            'technician_id'  => 'required|exists:users,id',
            'scheduled_date' => 'required|date|after_or_equal:today',
            'time_slot_start'=> 'required|date_format:H:i',
            'time_slot_end'  => 'required|date_format:H:i|after:time_slot_start',
            'note_internal'  => 'nullable|string|max:1000',
        ]);

        // Kiểm tra KTV được chọn BẮT BUỘC phải thuộc ticket này
        $isMemberOfTicket = $ticket->users()->where('users.id', $validated['technician_id'])->exists();
        if (!$isMemberOfTicket) {
            return back()->withErrors(['technician_id' => 'Kỹ thuật viên này không thuộc danh sách thành viên xử lý của ticket.']);
        }

        // Nếu KTV thông thường tự thao tác, chỉ được chọn chính mình
        if (!$isAdmin && !$isLead && (int)$validated['technician_id'] !== (int)$user->id) {
            abort(403, 'Bạn chỉ có thể tự nhận lịch cho chính mình.');
        }

        // Kỹ thuật viên đăng ký khung giờ có thể đi -> luôn bắt đầu ở trạng thái 'scheduled' (Chờ chốt đơn)
        $task = $ticket->onsiteTasks()->create([
            ...$validated,
            'created_by' => $user->id,
            'status' => 'scheduled',
            'confirmed_at' => null,
        ]);

        $assignedTech = User::find($validated['technician_id']);
        $assignedName = $assignedTech ? $assignedTech->name : 'KTV';
        $timeRange = "{$validated['time_slot_start']} - {$validated['time_slot_end']}";

        $logMsg = $user->id === (int)$validated['technician_id']
            ? "KTV {$user->name} đã đăng ký khung giờ có thể đi: ngày {$validated['scheduled_date']} ({$timeRange}). Trạng thái: Chờ chốt đơn."
            : "Đã phân công đăng ký ca on-site cho KTV {$assignedName} vào ngày {$validated['scheduled_date']} ({$timeRange}). Trạng thái: Chờ chốt đơn.";

        $this->ticketService->logAction($ticket->id, $user->id, 'onsite_slot_registered', $logMsg);

        // Dispatch realtime notification
        broadcast(new \App\Events\OnsiteTaskAssigned($task))->toOthers();

        // Gửi thông báo hệ thống tới Trưởng ticket / Admin
        app(\App\Services\NotificationService::class)->notifyOnsiteTaskRegistered($ticket, $task, $user);

        return redirect()->route('tickets.show', $ticket->id)
            ->with('success', 'Đã đăng ký khung giờ có thể đi thành công! Đang chờ trưởng ticket chốt đơn với khách hàng.');
    }

    // PUT /onsite-tasks/{task}/confirm (Chốt đơn)
    public function confirm(Request $request, OnsiteTask $task)
    {
        $user = $request->user();
        $ticket = $task->ticket;

        $isAdmin = $user->role === 'admin';
        $isLead = $ticket->users()->where('user_id', $user->id)->wherePivot('role', 'lead')->exists();

        if (!$isAdmin && !$isLead) {
            abort(403, 'Chỉ trưởng ticket hoặc quản trị viên mới có quyền chốt đơn cho ca hẹn này.');
        }

        $task->update([
            'status' => 'confirmed',
            'confirmed_at' => now(),
        ]);

        $techName = $task->technician ? $task->technician->name : 'KTV';
        $dateStr = $task->scheduled_date ? \Carbon\Carbon::parse($task->scheduled_date)->format('d/m/Y') : '';
        $timeRange = substr($task->time_slot_start, 0, 5) . ' - ' . substr($task->time_slot_end, 0, 5);

        $this->ticketService->logAction(
            $task->ticket_id,
            $user->id,
            'onsite_task_confirmed',
            "Trưởng ticket {$user->name} đã chốt đơn ca hỗ trợ tại nhà cho KTV {$techName} vào ngày {$dateStr} ({$timeRange}). Trạng thái: Nhận đơn."
        );

        // Gửi thông báo hệ thống cho KTV được chốt đơn
        app(\App\Services\NotificationService::class)->notifyOnsiteTaskConfirmed($task, $user);

        return back()->with('success', "Đã chốt đơn thành công cho KTV {$techName}! Trạng thái chuyển sang Nhận đơn.");
    }

    // PUT /onsite-tasks/{task}/reject
    public function reject(Request $request, OnsiteTask $task)
    {
        $validated = $request->validate(['rejection_reason' => 'required|string|max:500']);
        $task->update(['status' => 'rejected', 'rejection_reason' => $validated['rejection_reason']]);
        $this->ticketService->logAction($task->ticket_id, $request->user()->id, 'onsite_task_rejected', 'KTV từ chối lịch hẹn: ' . $validated['rejection_reason']);

        return back()->with('success', 'Đã từ chối lịch hẹn.');
    }

    // PUT /onsite-tasks/{task}/checkin
    public function checkin(Request $request, OnsiteTask $task)
    {
        $validated = $request->validate([
            'images_before' => 'nullable|array|max:5',
            'images_before.*' => 'image|mimes:jpeg,png,jpg|max:5120',
        ]);

        $imagePaths = [];
        if ($request->hasFile('images_before')) {
            foreach ($request->file('images_before') as $file) {
                $path = $file->store('onsite-tasks', 'public');
                $imagePaths[] = '/storage/' . $path;
            }
        }

        $task->update(['status' => 'in_progress', 'started_at' => now(), 'images_before' => $imagePaths]);
        $task->ticket()->update(['status' => 'repairing']);
        $this->ticketService->logAction($task->ticket_id, $request->user()->id, 'onsite_checkin', 'KTV đã check-in tại nhà khách.');

        return back()->with('success', 'Check-in thành công.');
    }

    // PUT /onsite-tasks/{task}/checkout
    public function checkout(Request $request, OnsiteTask $task)
    {
        $validated = $request->validate([
            'result'       => 'required|in:fixed,partially_fixed,cannot_fix,follow_up_needed',
            'note_result'  => 'nullable|string|max:2000',
            'images_after' => 'nullable|array|max:5',
            'images_after.*' => 'image|mimes:jpeg,png,jpg|max:5120',
            'service_fee'  => 'nullable|numeric|min:0',
        ]);

        $imagePaths = [];
        if ($request->hasFile('images_after')) {
            foreach ($request->file('images_after') as $file) {
                $path = $file->store('onsite-tasks', 'public');
                $imagePaths[] = '/storage/' . $path;
            }
        }

        $task->update([
            'status'    => 'completed',
            'ended_at'  => now(),
            'result'    => $validated['result'],
            'note_result' => $validated['note_result'] ?? null,
            'images_after' => $imagePaths,
        ]);

        // Update ticket status and service fee
        $ticket = $task->ticket;
        $ticket->update(['status' => 'completed', 'completed_at' => now()]);
        if (!empty($validated['service_fee'])) {
            $ticket->update(['service_fee' => $validated['service_fee']]);
        }

        $this->ticketService->logAction($task->ticket_id, $request->user()->id, 'onsite_checkout',
            'KTV đã hoàn tất hỗ trợ. Kết quả: ' . $validated['result']);

        return back()->with('success', 'Check-out thành công. Ticket đã hoàn tất.');
    }

    // GET /schedule - My Schedule (KTV xem lịch cá nhân)
    public function mySchedule(Request $request)
    {
        $user = $request->user();
        $week = $request->input('week', now()->startOfWeek()->format('Y-m-d'));
        $startOfWeek = \Carbon\Carbon::parse($week)->startOfWeek();
        $endOfWeek = $startOfWeek->copy()->endOfWeek();

        $tasks = OnsiteTask::with(['ticket.customer'])
            ->where('technician_id', $user->id)
            ->whereBetween('scheduled_date', [$startOfWeek, $endOfWeek])
            ->where('status', '!=', 'cancelled')
            ->orderBy('scheduled_date')
            ->orderBy('time_slot_start')
            ->get();

        return Inertia::render('Schedule/MySchedule', [
            'tasks' => $tasks,
            'week' => $startOfWeek->format('Y-m-d'),
        ]);
    }

    // GET /schedule/all - All technician calendar (Lead/Admin)
    public function allSchedule(Request $request)
    {
        $week = $request->input('week', now()->startOfWeek()->format('Y-m-d'));
        $startOfWeek = \Carbon\Carbon::parse($week)->startOfWeek();
        $endOfWeek = $startOfWeek->copy()->endOfWeek();

        $tasks = OnsiteTask::with(['ticket.customer', 'technician'])
            ->whereBetween('scheduled_date', [$startOfWeek, $endOfWeek])
            ->where('status', '!=', 'cancelled')
            ->orderBy('scheduled_date')
            ->orderBy('time_slot_start')
            ->get();

        $technicians = User::where('role', '!=', 'customer')->orderBy('name')->get(['id', 'name', 'role']);

        return Inertia::render('Schedule/AllSchedule', [
            'tasks' => $tasks,
            'technicians' => $technicians,
            'week' => $startOfWeek->format('Y-m-d'),
        ]);
    }

    // PUT /tickets/{ticket}/payment
    public function confirmPayment(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'payment_method' => 'required|in:cash,transfer,qr',
        ]);

        $ticket->update([
            'payment_status' => 'paid',
            'payment_method' => $validated['payment_method'],
            'paid_at' => now(),
        ]);

        $this->ticketService->logAction($ticket->id, $request->user()->id, 'payment_confirmed',
            'Đã xác nhận thanh toán. Phương thức: ' . $validated['payment_method']);

        return back()->with('success', 'Đã xác nhận thanh toán.');
    }

    // GET /onsite-tasks/{task} - Detail of one task
    public function show(Request $request, OnsiteTask $task)
    {
        $user = $request->user();
        $task->load(['ticket.customer', 'technician', 'creator']);

        $isAdmin = $user->role === 'admin';
        $isLead = $task->ticket->users()->where('user_id', $user->id)->wherePivot('role', 'lead')->exists();
        $isAssignedTech = (int)$task->technician_id === (int)$user->id;

        return Inertia::render('OnsiteTasks/Show', [
            'task' => $task,
            'canConfirm' => $isAdmin || $isLead,
            'isAssignedTech' => $isAssignedTech,
            'currentUserId' => $user->id,
        ]);
    }
}
