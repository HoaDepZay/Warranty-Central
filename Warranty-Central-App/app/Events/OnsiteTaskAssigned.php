<?php
namespace App\Events;

use App\Models\OnsiteTask;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OnsiteTaskAssigned implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public OnsiteTask $task) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('user.' . $this->task->technician_id)];
    }

    public function broadcastAs(): string { return 'onsite-task-assigned'; }

    public function broadcastWith(): array
    {
        return [
            'task_id'       => $this->task->id,
            'ticket_code'   => $this->task->ticket->ticket_code ?? '',
            'scheduled_date'=> $this->task->scheduled_date->format('d/m/Y'),
            'time_slot'     => $this->task->time_slot_start->format('H:i') . ' - ' . $this->task->time_slot_end->format('H:i'),
        ];
    }
}
