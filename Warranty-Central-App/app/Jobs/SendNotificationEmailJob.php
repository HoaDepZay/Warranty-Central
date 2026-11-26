<?php

namespace App\Jobs;

use App\Mail\NotificationAlertMail;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class SendNotificationEmailJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public Notification $notification
    ) {}

    public function handle(): void
    {
        try {
            $user = User::find($this->notification->user_id);
            if ($user && !empty($user->email)) {
                Mail::to($user->email)->send(new NotificationAlertMail($user, $this->notification));
            }
        } catch (\Throwable $e) {
            Log::error("Lỗi gửi email thông báo id={$this->notification->id}: " . $e->getMessage());
        }
    }
}
