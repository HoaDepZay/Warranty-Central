<?php

namespace App\Services;

use App\Events\NotificationSent;
use App\Jobs\SendNotificationEmailJob;
use App\Models\Notification;
use App\Models\OnsiteTask;
use App\Models\Ticket;
use App\Models\User;
use App\Models\UserNotificationSetting;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    /**
     * Danh sách định nghĩa các loại thông báo hệ thống và mức độ quan trọng mặc định
     */
    public const DEFAULT_TYPES = [
        'ticket_assigned' => [
            'name' => 'Được thêm vào đơn bảo hành / sửa chữa',
            'description' => 'Nhận thông báo khi bạn được phân công phụ trách hoặc làm thành viên đơn',
            'is_important_default' => true,
        ],
        'onsite_task_registered' => [
            'name' => 'KTV đăng ký lịch hỗ trợ tại nhà',
            'description' => 'Trưởng ticket nhận thông báo khi có KTV đăng ký nhận ca on-site',
            'is_important_default' => true,
        ],
        'ticket_mention' => [
            'name' => 'Được nhắc tên (@mention) trong thảo luận đơn',
            'description' => 'Nhận thông báo khi đồng nghiệp gắn thẻ @tên bạn trong box chat của ticket',
            'is_important_default' => true,
        ],
        'ticket_message' => [
            'name' => 'Tin nhắn mới trong đơn bạn phụ trách',
            'description' => 'Nhận thông báo khi có tin nhắn thảo luận mới trong các ticket bạn tham gia',
            'is_important_default' => false,
        ],
        'onsite_task_confirmed' => [
            'name' => 'Lịch hỗ trợ tại nhà được chốt',
            'description' => 'KTV nhận thông báo khi Trưởng ticket chốt ca hẹn on-site chính thức',
            'is_important_default' => true,
        ],
        'ticket_status_changed' => [
            'name' => 'Trạng thái đơn hàng thay đổi',
            'description' => 'Nhận thông báo khi đơn chuyển sang hoàn thành, chờ linh kiện, hoặc đã trả',
            'is_important_default' => false,
        ],
    ];

    /**
     * Tạo thông báo tổng quát, broadcast qua WebSocket và đẩy queue gửi mail nếu cần
     */
    public function notify(
        int $userId,
        string $type,
        string $title,
        string $message,
        ?string $link = null,
        ?array $data = null
    ): Notification {
        // 1. Kiểm tra cấu hình người dùng
        $setting = UserNotificationSetting::where('user_id', $userId)
            ->where('notification_type', $type)
            ->first();

        $defaultConfig = self::DEFAULT_TYPES[$type] ?? ['is_important_default' => false];
        $isImportant = $setting ? (bool) $setting->is_important : (bool) $defaultConfig['is_important_default'];
        $emailEnabled = $setting ? (bool) $setting->email_enabled : false;

        // 2. Tạo bản ghi thông báo trong DB
        $notification = Notification::create([
            'user_id' => $userId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'link' => $link,
            'is_important' => $isImportant,
            'is_read' => false,
            'data' => $data,
        ]);

        // 3. Đếm số lượng thông báo chưa đọc hiện tại
        $unreadCount = Notification::where('user_id', $userId)->where('is_read', false)->count();

        // 4. Phát sự kiện WebSocket qua Laravel Reverb
        try {
            broadcast(new NotificationSent($notification, $unreadCount));
        } catch (\Throwable $e) {
            Log::error("Lỗi broadcast NotificationSent: " . $e->getMessage());
        }

        // 5. Nếu là thông báo quan trọng VÀ bật gửi email -> Đẩy Job vào Queue
        if ($isImportant && $emailEnabled) {
            SendNotificationEmailJob::dispatch($notification);
        }

        return $notification;
    }

    /**
     * Kịch bản 1: Nhân viên được thêm vào ticket
     */
    public function notifyTicketAssigned(Ticket $ticket, User $user, string $role, ?User $assignedBy = null): void
    {
        $roleLabel = $role === 'lead' ? 'Trưởng ticket' : 'Nhân viên xử lý';
        $byName = $assignedBy ? $assignedBy->name : 'Hệ thống';
        
        $title = "Bạn được phân công vào đơn {$ticket->ticket_code}";
        $message = "{$byName} đã thêm bạn vào đơn #{$ticket->ticket_code} ({$ticket->device_name}) với vai trò {$roleLabel}.";
        $link = "/tickets/{$ticket->id}";

        $this->notify(
            userId: $user->id,
            type: 'ticket_assigned',
            title: $title,
            message: $message,
            link: $link,
            data: [
                'ticket_id' => $ticket->id,
                'ticket_code' => $ticket->ticket_code,
                'role' => $role,
            ]
        );
    }

    /**
     * Kịch bản 2: KTV đăng ký ca on-site -> Báo cho Trưởng ticket (hoặc Admin)
     */
    public function notifyOnsiteTaskRegistered(Ticket $ticket, OnsiteTask $task, User $technician): void
    {
        // Tìm lead của ticket
        $leadUser = $ticket->users()->wherePivot('role', 'lead')->first();
        $dateStr = $task->scheduled_date ? $task->scheduled_date->format('d/m/Y') : 'Chưa định';
        $timeStr = ($task->time_slot_start ? $task->time_slot_start->format('H:i') : '') . ' - ' . ($task->time_slot_end ? $task->time_slot_end->format('H:i') : '');

        $title = "KTV đăng ký lịch tại nhà: {$ticket->ticket_code}";
        $message = "Kỹ thuật viên {$technician->name} đã đăng ký ca hỗ trợ tại nhà vào ngày {$dateStr} ({$timeStr}). Vui lòng xác nhận chốt đơn.";
        $link = "/tickets/{$ticket->id}?tab=onsite";

        if ($leadUser) {
            // Không gửi thông báo nếu chính lead là người đăng ký
            if ($leadUser->id !== $technician->id) {
                $this->notify(
                    userId: $leadUser->id,
                    type: 'onsite_task_registered',
                    title: $title,
                    message: $message,
                    link: $link,
                    data: [
                        'ticket_id' => $ticket->id,
                        'task_id' => $task->id,
                        'technician_id' => $technician->id,
                    ]
                );
            }
        } else {
            // Nếu chưa có lead, báo cho tất cả admin
            $admins = User::where('role', 'admin')->where('id', '!=', $technician->id)->get();
            foreach ($admins as $admin) {
                $this->notify(
                    userId: $admin->id,
                    type: 'onsite_task_registered',
                    title: $title,
                    message: $message,
                    link: $link,
                    data: [
                        'ticket_id' => $ticket->id,
                        'task_id' => $task->id,
                        'technician_id' => $technician->id,
                    ]
                );
            }
        }
    }

    /**
     * Kịch bản 2b: Trưởng ticket đã chốt đơn on-site -> Báo cho KTV
     */
    public function notifyOnsiteTaskConfirmed(OnsiteTask $task, User $confirmedBy): void
    {
        $technician = $task->technician;
        if (!$technician) return;

        $ticket = $task->ticket;
        $dateStr = $task->scheduled_date ? $task->scheduled_date->format('d/m/Y') : '';
        $timeStr = ($task->time_slot_start ? $task->time_slot_start->format('H:i') : '') . ' - ' . ($task->time_slot_end ? $task->time_slot_end->format('H:i') : '');

        $title = "Đã chốt lịch hỗ trợ tại nhà: {$ticket->ticket_code}";
        $message = "Trưởng ticket {$confirmedBy->name} đã chốt ca hẹn on-site cho bạn vào ngày {$dateStr} ({$timeStr}) tại địa chỉ: {$task->address}.";
        $link = "/schedule";

        $this->notify(
            userId: $technician->id,
            type: 'onsite_task_confirmed',
            title: $title,
            message: $message,
            link: $link,
            data: [
                'ticket_id' => $ticket->id,
                'task_id' => $task->id,
            ]
        );
    }

    /**
     * Kịch bản 3: Xử lý tin nhắn chat - @mention và tin nhắn mới (có kiểm tra mute)
     *
     * @param Ticket $ticket
     * @param User $sender
     * @param string $content
     * @return array Danh sách ID các user đã được nhận thông báo
     */
    public function processChatMessageNotifications(Ticket $ticket, User $sender, string $content): array
    {
        $members = $ticket->users()->get();
        $notifiedUserIds = [];

        // 1. Quét tìm cú pháp @Tên hoặc @username
        // Tìm các thành viên có tên xuất hiện sau ký tự @
        $mentionedUsers = [];
        foreach ($members as $member) {
            if ($member->id === $sender->id) continue;

            // Kiểm tra xem tin nhắn có chứa @Tên của member không (ví dụ @danghoa hoặc @Nguyễn Văn A)
            $memberName = preg_quote($member->name, '/');
            if (preg_match('/@' . $memberName . '(\b|\s|$)/i', $content)) {
                $mentionedUsers[] = $member;
            }
        }

        // 2. Gửi thông báo @mention (Luôn gửi dù ticket có bị Mute hay không)
        $excerpt = mb_strlen($content) > 100 ? mb_substr($content, 0, 100) . '...' : $content;
        foreach ($mentionedUsers as $mentionedUser) {
            $title = "{$sender->name} đã nhắc tên bạn trong đơn #{$ticket->ticket_code}";
            $message = "\"{$excerpt}\"";
            $link = "/tickets/{$ticket->id}";

            $this->notify(
                userId: $mentionedUser->id,
                type: 'ticket_mention',
                title: $title,
                message: $message,
                link: $link,
                data: [
                    'ticket_id' => $ticket->id,
                    'sender_id' => $sender->id,
                ]
            );

            $notifiedUserIds[] = $mentionedUser->id;
        }

        // 3. Gửi thông báo tin nhắn thường cho các thành viên còn lại (BỎ QUA nếu bị Mute)
        foreach ($members as $member) {
            // Không gửi cho người gửi hoặc người vừa nhận @mention
            if ($member->id === $sender->id || in_array($member->id, $notifiedUserIds)) {
                continue;
            }

            // Kiểm tra trạng thái is_muted trong pivot ticket_user
            $isMuted = (bool) $member->pivot->is_muted;
            if ($isMuted) {
                // Bỏ qua vì user đã tắt thông báo tin nhắn thường cho ticket này
                continue;
            }

            $title = "Tin nhắn mới trong đơn #{$ticket->ticket_code}";
            $message = "{$sender->name}: \"{$excerpt}\"";
            $link = "/tickets/{$ticket->id}";

            $this->notify(
                userId: $member->id,
                type: 'ticket_message',
                title: $title,
                message: $message,
                link: $link,
                data: [
                    'ticket_id' => $ticket->id,
                    'sender_id' => $sender->id,
                ]
            );

            $notifiedUserIds[] = $member->id;
        }

        return $notifiedUserIds;
    }
}
