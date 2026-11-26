import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { router, usePage } from '@inertiajs/react';
import toast from 'react-hot-toast';

export interface AppNotification {
    id: number;
    user_id: number;
    type: string;
    title: string;
    message: string;
    link: string | null;
    is_important: boolean;
    is_read: boolean;
    data: any;
    created_at: string;
}

export default function NotificationDropdown() {
    const { auth } = usePage<any>().props;
    const user = auth?.user;

    const [isOpen, setIsOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [isLoading, setIsLoading] = useState(false);

    const dropdownRef = useRef<HTMLDivElement>(null);

    // 1. Fetch danh sách ban đầu
    const fetchNotifications = async () => {
        if (!user) return;
        try {
            setIsLoading(true);
            const res = await axios.get('/notifications');
            setNotifications(res.data.notifications || []);
            setUnreadCount(res.data.unread_count || 0);
        } catch (error) {
            console.error('Lỗi khi tải thông báo:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, [user?.id]);

    // 2. Lắng nghe WebSocket Realtime qua Laravel Reverb / Echo
    useEffect(() => {
        if (!user?.id || !window.Echo) return;

        const channel = window.Echo.private(`user.${user.id}`);
        channel.listen('.notification.sent', (data: { notification: AppNotification; unread_count: number }) => {
            const newNotif = data.notification;
            
            // Cập nhật số chưa đọc và danh sách
            setUnreadCount(data.unread_count ?? ((prev) => prev + 1));
            setNotifications((prev) => [newNotif, ...prev.filter((n) => n.id !== newNotif.id)]);

            // Bắn toast popup thông báo
            toast.custom(
                (t) => (
                    <div
                        onClick={() => {
                            toast.dismiss(t.id);
                            handleNotificationClick(newNotif);
                        }}
                        className={`flex items-start gap-3 p-3.5 bg-white border rounded-2xl shadow-xl max-w-sm cursor-pointer transition-all hover:scale-[1.02] ${
                            newNotif.is_important ? 'border-amber-400 bg-amber-50/20' : 'border-slate-200'
                        }`}
                    >
                        <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                                newNotif.is_important
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-brand-blue/10 text-brand-blue'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[20px]">
                                {getNotificationIcon(newNotif.type)}
                            </span>
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-slate-800 truncate">{newNotif.title}</p>
                                {newNotif.is_important && (
                                    <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-semibold">
                                        ⭐ Quan trọng
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{newNotif.message}</p>
                            <span className="text-[10px] text-slate-400 mt-1 inline-block">Vừa xong</span>
                        </div>
                    </div>
                ),
                { duration: 5000, position: 'top-right' }
            );
        });

        return () => {
            channel.stopListening('.notification.sent');
        };
    }, [user?.id]);

    // 3. Đóng khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // 4. Đánh dấu 1 thông báo đã đọc & chuyển trang
    const handleNotificationClick = async (notif: AppNotification) => {
        if (!notif.is_read) {
            try {
                const res = await axios.post(`/notifications/${notif.id}/read`);
                setUnreadCount(res.data.unread_count ?? Math.max(0, unreadCount - 1));
                setNotifications((prev) =>
                    prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
                );
            } catch (err) {
                console.error('Lỗi đánh dấu đã đọc:', err);
            }
        }

        setIsOpen(false);
        if (notif.link) {
            router.visit(notif.link);
        }
    };

    // 5. Đánh dấu tất cả đã đọc
    const handleMarkAllAsRead = async () => {
        try {
            await axios.post('/notifications/read-all');
            setUnreadCount(0);
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
            toast.success('Đã đánh dấu tất cả là đã đọc');
        } catch (err) {
            console.error('Lỗi đánh dấu tất cả đã đọc:', err);
        }
    };

    const getNotificationIcon = (type: string) => {
        switch (type) {
            case 'ticket_assigned':
                return 'assignment_ind';
            case 'onsite_task_registered':
                return 'home_repair_service';
            case 'onsite_task_confirmed':
                return 'verified';
            case 'ticket_mention':
                return 'alternate_email';
            case 'ticket_message':
                return 'chat';
            default:
                return 'notifications';
        }
    };

    const formatTimeAgo = (dateStr: string) => {
        const date = new Date(dateStr);
        const now = new Date();
        const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

        if (diffSecs < 60) return 'Vừa xong';
        if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)} phút trước`;
        if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)} giờ trước`;
        if (diffSecs < 604800) return `${Math.floor(diffSecs / 86400)} ngày trước`;
        return date.toLocaleDateString('vi-VN');
    };

    const filteredNotifications = notifications.filter((n) => {
        if (filter === 'unread') return !n.is_read;
        return true;
    });

    return (
        <div className="relative" ref={dropdownRef}>
            {/* Bell Button */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="relative text-slate-400 hover:text-brand-blue transition-colors p-2 rounded-xl hover:bg-slate-50 focus:outline-none"
                title="Thông báo"
            >
                <span className="material-symbols-outlined text-[24px]">notifications</span>
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white animate-pulse shadow-sm">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute right-0 top-12 mt-2 w-[340px] sm:w-[400px] max-w-[calc(100vw-1.5rem)] bg-white border border-slate-100 rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-800 text-sm">Thông báo</h3>
                            {unreadCount > 0 && (
                                <span className="bg-red-50 text-red-600 text-xs px-2 py-0.5 rounded-full font-semibold">
                                    {unreadCount} mới
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button
                                onClick={handleMarkAllAsRead}
                                className="text-xs text-brand-blue hover:text-brand-blue/80 font-medium hover:underline flex items-center gap-1"
                            >
                                <span className="material-symbols-outlined text-[14px]">done_all</span>
                                Đọc tất cả
                            </button>
                        )}
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex items-center px-4 pt-2 pb-1 border-b border-slate-50 gap-2">
                        <button
                            onClick={() => setFilter('all')}
                            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                                filter === 'all'
                                    ? 'bg-brand-blue/10 text-brand-blue'
                                    : 'text-slate-500 hover:bg-slate-50'
                            }`}
                        >
                            Tất cả ({notifications.length})
                        </button>
                        <button
                            onClick={() => setFilter('unread')}
                            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                                filter === 'unread'
                                    ? 'bg-brand-blue/10 text-brand-blue'
                                    : 'text-slate-500 hover:bg-slate-50'
                            }`}
                        >
                            Chưa đọc ({unreadCount})
                        </button>
                    </div>

                    {/* Notification List */}
                    <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-50">
                        {isLoading && notifications.length === 0 ? (
                            <div className="p-8 text-center text-slate-400 text-xs">
                                <span className="material-symbols-outlined animate-spin text-lg mb-1 block">
                                    progress_activity
                                </span>
                                Đang tải thông báo...
                            </div>
                        ) : filteredNotifications.length === 0 ? (
                            <div className="p-8 text-center text-slate-400">
                                <span className="material-symbols-outlined text-3xl mb-1 text-slate-300 block">
                                    notifications_off
                                </span>
                                <p className="text-xs font-medium">Không có thông báo nào</p>
                            </div>
                        ) : (
                            filteredNotifications.map((n) => (
                                <div
                                    key={n.id}
                                    onClick={() => handleNotificationClick(n)}
                                    className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-slate-50/80 ${
                                        !n.is_read ? 'bg-blue-50/30 font-medium' : ''
                                    }`}
                                >
                                    {/* Icon */}
                                    <div
                                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                                            n.is_important
                                                ? 'bg-amber-100 text-amber-700'
                                                : !n.is_read
                                                ? 'bg-brand-blue/10 text-brand-blue'
                                                : 'bg-slate-100 text-slate-400'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[18px]">
                                            {getNotificationIcon(n.type)}
                                        </span>
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-1">
                                            <p
                                                className={`text-xs truncate ${
                                                    !n.is_read
                                                        ? 'font-bold text-slate-900'
                                                        : 'font-medium text-slate-700'
                                                }`}
                                            >
                                                {n.title}
                                            </p>
                                            <span className="text-[10px] text-slate-400 shrink-0">
                                                {formatTimeAgo(n.created_at)}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                                            {n.message}
                                        </p>
                                        <div className="flex items-center gap-2 mt-1">
                                            {n.is_important && (
                                                <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                                                    ⭐ Quan trọng
                                                </span>
                                            )}
                                            {!n.is_read && (
                                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/50 text-center">
                        <button
                            onClick={() => {
                                setIsOpen(false);
                                router.visit(route('profile.edit'));
                            }}
                            className="text-xs text-slate-500 hover:text-brand-blue font-medium transition-colors"
                        >
                            Cài đặt loại thông báo nhận
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
