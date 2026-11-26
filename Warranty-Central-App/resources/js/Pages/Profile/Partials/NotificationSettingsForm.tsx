import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface NotificationSettingItem {
    type: string;
    name: string;
    description: string;
    is_important: boolean;
    email_enabled: boolean;
}

export default function NotificationSettingsForm({ className = '' }: { className?: string }) {
    const [settings, setSettings] = useState<NotificationSettingItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            setIsLoading(true);
            const res = await axios.get('/profile/notification-settings');
            setSettings(res.data.settings || []);
        } catch (error) {
            console.error('Lỗi tải cài đặt thông báo:', error);
            toast.error('Không thể tải danh sách cấu hình thông báo');
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggle = (index: number, field: 'is_important' | 'email_enabled') => {
        setSettings((prev) => {
            const next = [...prev];
            const currentItem = { ...next[index] };
            currentItem[field] = !currentItem[field];

            // Nếu tắt is_important thì tự động tắt email_enabled vì chỉ quan trọng mới gửi mail
            if (field === 'is_important' && !currentItem.is_important) {
                currentItem.email_enabled = false;
            }
            // Nếu bật email_enabled thì tự động bật is_important
            if (field === 'email_enabled' && currentItem.email_enabled) {
                currentItem.is_important = true;
            }

            next[index] = currentItem;
            return next;
        });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setIsSaving(true);
            const res = await axios.post('/profile/notification-settings', {
                settings: settings.map((s) => ({
                    type: s.type,
                    is_important: s.is_important,
                    email_enabled: s.email_enabled,
                })),
            });
            toast.success(res.data.message || 'Đã lưu cấu hình thông báo!');
        } catch (error) {
            console.error('Lỗi lưu cài đặt thông báo:', error);
            toast.error('Có lỗi xảy ra khi lưu cấu hình.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <section className={className}>
            <header>
                <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-brand-blue text-[24px]">
                        notifications_active
                    </span>
                    <h2 className="text-lg font-bold text-gray-900">
                        Cài đặt Thông báo & Phân loại Quan trọng
                    </h2>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                    Tùy chỉnh các loại thông báo được phân loại là <strong>Quan trọng</strong> và chọn những thông báo gửi kèm qua <strong>Email</strong>.
                </p>
            </header>

            {isLoading ? (
                <div className="py-8 flex items-center justify-center gap-2 text-slate-500 text-sm">
                    <span className="material-symbols-outlined animate-spin text-[20px]">
                        progress_activity
                    </span>
                    Đang tải cấu hình thông báo...
                </div>
            ) : (
                <form onSubmit={handleSave} className="mt-6 space-y-4">
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/40">
                        {settings.map((item, idx) => (
                            <div
                                key={item.type}
                                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white transition-colors hover:bg-slate-50/80"
                            >
                                <div className="flex-1 min-w-0 pr-2">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-sm font-bold text-slate-800">
                                            {item.name}
                                        </h3>
                                        {item.is_important && (
                                            <span className="inline-flex items-center text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                                                ⭐ Quan trọng
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                        {item.description}
                                    </p>
                                </div>

                                <div className="flex items-center gap-6 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                    {/* Toggle Quan Trọng */}
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <div className="relative inline-flex items-center">
                                            <input
                                                type="checkbox"
                                                checked={item.is_important}
                                                onChange={() => handleToggle(idx, 'is_important')}
                                                className="sr-only peer"
                                            />
                                            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                                        </div>
                                        <span className="text-xs font-medium text-slate-700">
                                            Quan trọng
                                        </span>
                                    </label>

                                    {/* Toggle Gửi Email */}
                                    <label className={`flex items-center gap-2 select-none ${item.is_important ? 'cursor-pointer' : 'cursor-not-allowed opacity-40'}`}>
                                        <div className="relative inline-flex items-center">
                                            <input
                                                type="checkbox"
                                                disabled={!item.is_important}
                                                checked={item.email_enabled}
                                                onChange={() => handleToggle(idx, 'email_enabled')}
                                                className="sr-only peer"
                                            />
                                            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-blue"></div>
                                        </div>
                                        <span className="text-xs font-medium text-slate-700 flex items-center gap-1">
                                            <span className="material-symbols-outlined text-[14px]">mail</span>
                                            Gửi Email
                                        </span>
                                    </label>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex items-start gap-2">
                        <span className="material-symbols-outlined text-[18px] text-amber-600 shrink-0 mt-0.5">
                            info
                        </span>
                        <span>
                            Chỉ những loại thông báo được đánh dấu là <strong>Quan trọng</strong> mới hỗ trợ gửi kèm qua Email trực tiếp nhằm tránh làm tràn hộp thư của bạn.
                        </span>
                    </div>

                    <div className="flex items-center gap-4 pt-2">
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-5 py-2.5 rounded-xl bg-brand-blue text-white text-sm font-bold shadow-sm hover:bg-brand-blue/90 disabled:opacity-50 transition-all flex items-center gap-2"
                        >
                            {isSaving && (
                                <span className="material-symbols-outlined animate-spin text-[16px]">
                                    progress_activity
                                </span>
                            )}
                            {isSaving ? 'Đang lưu...' : 'Lưu cấu hình thông báo'}
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}
