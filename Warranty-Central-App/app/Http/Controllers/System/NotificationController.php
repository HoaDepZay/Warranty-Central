<?php

namespace App\Http\Controllers\System;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\Ticket;
use App\Models\UserNotificationSetting;
use App\Services\NotificationService;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(
        protected NotificationService $notificationService
    ) {}

    /**
     * Lấy danh sách thông báo và số lượng chưa đọc của user hiện tại
     */
    public function index(Request $request)
    {
        $userId = $request->user()->id;

        $notifications = Notification::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->limit(30)
            ->get();

        $unreadCount = Notification::where('user_id', $userId)
            ->where('is_read', false)
            ->count();

        return response()->json([
            'notifications' => $notifications,
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Đánh dấu 1 thông báo là đã đọc
     */
    public function markAsRead(Request $request, Notification $notification)
    {
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Không có quyền truy cập.'], 403);
        }

        $notification->update([
            'is_read' => true,
            'read_at' => now(),
        ]);

        $unreadCount = Notification::where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->count();

        return response()->json([
            'success' => true,
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Đánh dấu tất cả thông báo là đã đọc
     */
    public function markAllAsRead(Request $request)
    {
        Notification::where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        return response()->json([
            'success' => true,
            'unread_count' => 0,
        ]);
    }

    /**
     * Bật/Tắt chế độ Mute thông báo của ticket hiện tại cho user đăng nhập
     */
    public function toggleMuteTicket(Request $request, Ticket $ticket)
    {
        $user = $request->user();
        $pivot = $ticket->users()->where('users.id', $user->id)->first();

        if (!$pivot) {
            return response()->json(['message' => 'Bạn không thuộc danh sách nhân sự của đơn này.'], 403);
        }

        $currentMuted = (bool) $pivot->pivot->is_muted;
        $newMuted = !$currentMuted;

        $ticket->users()->updateExistingPivot($user->id, [
            'is_muted' => $newMuted,
        ]);

        return response()->json([
            'success' => true,
            'is_muted' => $newMuted,
            'message' => $newMuted ? 'Đã tắt thông báo tin nhắn thường của đơn này.' : 'Đã bật thông báo cho đơn này.',
        ]);
    }

    /**
     * Lấy cấu hình thông báo của user (kèm các loại mặc định)
     */
    public function getSettings(Request $request)
    {
        $userId = $request->user()->id;
        $savedSettings = UserNotificationSetting::where('user_id', $userId)
            ->get()
            ->keyBy('notification_type');

        $result = [];
        foreach (NotificationService::DEFAULT_TYPES as $type => $info) {
            $setting = $savedSettings->get($type);

            $result[] = [
                'type' => $type,
                'name' => $info['name'],
                'description' => $info['description'],
                'is_important' => $setting ? (bool) $setting->is_important : (bool) $info['is_important_default'],
                'email_enabled' => $setting ? (bool) $setting->email_enabled : false,
            ];
        }

        return response()->json([
            'settings' => $result,
        ]);
    }

    /**
     * Lưu cấu hình thông báo của user
     */
    public function updateSettings(Request $request)
    {
        $validated = $request->validate([
            'settings' => 'required|array',
            'settings.*.type' => 'required|string',
            'settings.*.is_important' => 'required|boolean',
            'settings.*.email_enabled' => 'required|boolean',
        ]);

        $userId = $request->user()->id;

        foreach ($validated['settings'] as $item) {
            UserNotificationSetting::updateOrCreate(
                [
                    'user_id' => $userId,
                    'notification_type' => $item['type'],
                ],
                [
                    'is_important' => $item['is_important'],
                    'email_enabled' => $item['email_enabled'],
                ]
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'Cập nhật cấu hình thông báo thành công!',
        ]);
    }
}
