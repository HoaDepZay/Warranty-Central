import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';

export default function Show({ ticket, availableParts, availableUsers, auth }: PageProps<{ ticket: any, availableParts: any[], availableUsers: any[] }>) {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'info' | 'chat'>('info');

    // MÃ´ phỏng Chat Box state
    const [messages, setMessages] = useState<any[]>(ticket.messages || []);
    const { data: chatData, setData: setChatData, post: postChat, reset: resetChat } = useForm({
        message: ''
    });

    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Kéo window.Echo xuống
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

        if ((window as any).Echo) {
            const channel = (window as any).Echo.private(`ticket.${ticket.id}`);
            
            channel.listen('.message.sent', (e: any) => {
                setMessages(prev => [...prev, e.message]);
                setTimeout(() => {
                    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
            });

            return () => {
                channel.stopListening('.message.sent');
            };
        }
    }, [ticket.id]);

    const handleChatSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!chatData.message.trim()) return;

        postChat(route('tickets.messages.store', ticket.id), {
            preserveScroll: true,
            onSuccess: () => resetChat('message'),
        });
    };

    const updateStatus = (newStatus: string) => {
        if (confirm('Bạn có chắc muốn chuyển trạng thái đơn này?')) {
            router.put(route('tickets.updateStatus', ticket.id), { status: newStatus });
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Đơn ${ticket.ticket_code}`} />

            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="font-headline-lg text-on-surface">Đơn {ticket.ticket_code}</h2>
                    <div className="flex gap-2 text-secondary mt-1 text-sm">
                        <span>{ticket.customer?.name} - {ticket.customer?.phone}</span>
                        <span>•</span>
                        <span>{dayjs(ticket.created_at).format('DD/MM/YYYY HH:mm')}</span>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button className="px-4 py-2 border border-surface-border text-on-surface rounded hover:bg-surface-variant transition-colors">
                        In phiếu
                    </button>
                    {ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                        <select 
                            className="px-4 py-2 bg-primary text-on-primary rounded border-none outline-none cursor-pointer"
                            value={ticket.status}
                            onChange={(e) => updateStatus(e.target.value)}
                        >
                            <option value="pending" disabled>Mới nhận</option>
                            <option value="diagnosing">Bắt đầu kiểm tra</option>
                            <option value="waiting_for_parts">Chờ linh kiện</option>
                            <option value="repairing">Đang sửa chữa</option>
                            <option value="testing">Đang test</option>
                            <option value="completed">Đánh dấu Hoàn thành</option>
                            <option value="cancelled">Hủy đơn</option>
                        </select>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 h-[calc(100vh-160px)]">
                
                {/* Cột 1 & 2: Thông tin chi tiết */}
                <div className="xl:col-span-2 flex flex-col gap-6 overflow-y-auto pr-2">
                    {/* Tiến trình */}
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <div className="flex items-center justify-between relative">
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-surface-variant -z-10"></div>
                            {/* Simple stepper visualization */}
                            {['pending', 'diagnosing', 'repairing', 'completed', 'returned'].map((step, idx) => {
                                const statuses = ['pending', 'diagnosing', 'waiting_for_parts', 'repairing', 'testing', 'completed', 'returned', 'cancelled'];
                                const currentIndex = statuses.indexOf(ticket.status);
                                const stepIndex = statuses.indexOf(step);
                                
                                const isCompleted = currentIndex >= stepIndex;
                                const isActive = ticket.status === step || (ticket.status === 'waiting_for_parts' && step === 'diagnosing') || (ticket.status === 'testing' && step === 'repairing');
                                
                                const labels: any = {
                                    'pending': 'Tiếp nhận',
                                    'diagnosing': 'Kiểm tra',
                                    'repairing': 'Sửa chữa',
                                    'completed': 'Hoàn thành',
                                    'returned': 'Đã trả'
                                };

                                return (
                                    <div key={step} className="flex flex-col items-center bg-surface-container-lowest px-2">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 
                                            ${isActive ? 'border-primary bg-primary text-on-primary shadow-[0_0_0_4px_rgba(var(--color-primary),0.2)]' : 
                                              isCompleted ? 'border-success-mint bg-success-mint text-on-primary' : 'border-surface-variant bg-surface text-secondary'}`}>
                                            {isCompleted && !isActive ? <span className="material-symbols-outlined text-[16px]">check</span> : (idx + 1)}
                                        </div>
                                        <span className={`text-xs mt-2 ${isActive ? 'text-primary font-bold' : isCompleted ? 'text-success-mint' : 'text-secondary'}`}>
                                            {labels[step]}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                            <h3 className="font-headline-sm text-on-surface mb-4">Thiết bị & Tình trạng</h3>
                            <div className="space-y-4 text-sm">
                                <div>
                                    <span className="text-secondary block mb-1">Tên máy / Model:</span>
                                    <div className="font-medium text-on-surface">{ticket.device_name}</div>
                                </div>
                                <div>
                                    <span className="text-secondary block mb-1">Số Serial/IMEI:</span>
                                    <div className="font-medium text-on-surface">{ticket.device_serial || '-'}</div>
                                </div>
                                <div>
                                    <span className="text-secondary block mb-1">Lỗi khách báo:</span>
                                    <div className="p-3 bg-surface-variant rounded text-on-surface-variant">{ticket.issue_description}</div>
                                </div>
                                <div>
                                    <span className="text-secondary block mb-1">Tình trạng tiếp nhận:</span>
                                    <div className="text-on-surface">{ticket.condition_received || 'Không ghi chú đặc biệt'}</div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                            <h3 className="font-headline-sm text-on-surface mb-4">Hình ảnh tiếp nhận</h3>
                            {ticket.received_images && ticket.received_images.length > 0 ? (
                                <div className="grid grid-cols-3 gap-2">
                                    {ticket.received_images.map((img: string, idx: number) => (
                                        <div key={idx} className="aspect-square rounded overflow-hidden border border-surface-border">
                                            <a href={img} target="_blank" rel="noreferrer">
                                                <img src={img} alt="Hình tiếp nhận" className="w-full h-full object-cover hover:scale-110 transition-transform" />
                                            </a>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-surface-border rounded text-secondary h-32">
                                    <span className="material-symbols-outlined mb-2 text-[24px]">image_not_supported</span>
                                    <p className="text-sm">Không có hình ảnh</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Vùng quản lý Linh kiện thay thế */}
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-headline-sm text-on-surface">Vật tư & Linh kiện sử dụng</h3>
                            {ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                                <button className="text-primary text-sm hover:underline flex items-center">
                                    <span className="material-symbols-outlined text-[16px] mr-1">add</span> Thêm linh kiện
                                </button>
                            )}
                        </div>
                        
                        {ticket.parts && ticket.parts.length > 0 ? (
                            <table className="w-full text-left text-sm mb-4 border-collapse">
                                <thead>
                                    <tr className="border-b border-surface-border text-secondary">
                                        <th className="pb-2 font-medium">Tên linh kiện</th>
                                        <th className="pb-2 font-medium text-center">SL</th>
                                        <th className="pb-2 font-medium text-right">Đơn giá</th>
                                        <th className="pb-2 font-medium text-right">Thành tiền</th>
                                        <th className="pb-2"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ticket.parts.map((part: any) => (
                                        <tr key={part.id} className="border-b border-surface-border">
                                            <td className="py-3 text-on-surface">{part.name}</td>
                                            <td className="py-3 text-center">{part.pivot.quantity}</td>
                                            <td className="py-3 text-right">{new Intl.NumberFormat('vi-VN').format(part.pivot.price)} ₫</td>
                                            <td className="py-3 text-right font-medium">{new Intl.NumberFormat('vi-VN').format(part.pivot.price * part.pivot.quantity)} ₫</td>
                                            <td className="py-3 text-right">
                                                <button className="text-error-rose hover:bg-error-rose/10 p-1 rounded transition-colors">
                                                    <span className="material-symbols-outlined text-[16px]">close</span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="text-center p-6 text-secondary bg-surface rounded mb-4 text-sm border border-dashed border-surface-border">
                                Chưa có linh kiện nào được dùng cho đơn này.
                            </div>
                        )}

                        <div className="flex justify-end gap-6 text-sm">
                            <div className="flex flex-col items-end gap-2 text-secondary">
                                <span>Tiền linh kiện:</span>
                                <span>Tiền công / Phí dịch vụ:</span>
                                <span className="text-lg text-on-surface font-bold mt-2">Tổng cộng:</span>
                            </div>
                            <div className="flex flex-col items-end gap-2 font-medium">
                                <span>{new Intl.NumberFormat('vi-VN').format(
                                    ticket.parts?.reduce((sum: number, p: any) => sum + (p.pivot.price * p.pivot.quantity), 0) || 0
                                )} ₫</span>
                                <span>{new Intl.NumberFormat('vi-VN').format(ticket.service_fee)} ₫</span>
                                <span className="text-lg text-primary font-bold mt-2">{new Intl.NumberFormat('vi-VN').format(ticket.actual_cost)} ₫</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Cột 3: Chat và Điều phối */}
                <div className="bg-surface-container-lowest border border-surface-border rounded-xl flex flex-col overflow-hidden h-full">
                    {/* Tabs */}
                    <div className="flex border-b border-surface-border bg-surface shrink-0">
                        <button 
                            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'chat' ? 'text-primary border-b-2 border-primary' : 'text-secondary hover:bg-surface-variant'}`}
                            onClick={() => setActiveTab('chat')}
                        >
                            Thảo luận nội bộ
                        </button>
                        <button 
                            className={`flex-1 py-3 text-sm font-medium transition-colors ${activeTab === 'info' ? 'text-primary border-b-2 border-primary' : 'text-secondary hover:bg-surface-variant'}`}
                            onClick={() => setActiveTab('info')}
                        >
                            Thành viên & Log
                        </button>
                    </div>

                    {activeTab === 'chat' ? (
                        <>
                            {/* Chat messages */}
                            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[#f8f9fc]">
                                {messages.length === 0 ? (
                                    <div className="m-auto text-secondary text-sm">Chưa có tin nhắn nào. Bắt đầu thảo luận.</div>
                                ) : (
                                    messages.map((msg, idx) => {
                                        const isMe = msg.user_id === auth.user.id;
                                        return (
                                            <div key={idx} className={`flex flex-col max-w-[85%] ${isMe ? 'self-end' : 'self-start'}`}>
                                                {!isMe && <span className="text-xs text-secondary mb-1 ml-1">{msg.user?.name}</span>}
                                                <div className={`px-4 py-2 rounded-2xl text-sm ${isMe ? 'bg-primary text-on-primary rounded-tr-none' : 'bg-surface border border-surface-border text-on-surface rounded-tl-none'}`}>
                                                    {msg.message}
                                                </div>
                                                <span className={`text-[10px] text-secondary mt-1 ${isMe ? 'text-right mr-1' : 'ml-1'}`}>
                                                    {dayjs(msg.created_at).format('HH:mm')}
                                                </span>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Chat input */}
                            <div className="p-3 border-t border-surface-border bg-surface shrink-0">
                                <form onSubmit={handleChatSubmit} className="flex gap-2 items-end">
                                    <textarea
                                        value={chatData.message}
                                        onChange={e => setChatData('message', e.target.value)}
                                        placeholder="Nhập tin nhắn..."
                                        className="flex-1 max-h-32 min-h-[40px] h-[40px] px-3 py-2 border border-surface-border rounded-xl bg-surface focus:border-primary outline-none text-sm resize-none"
                                        onKeyDown={e => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleChatSubmit(e);
                                            }
                                        }}
                                    ></textarea>
                                    <button 
                                        type="submit"
                                        disabled={!chatData.message.trim()}
                                        className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 hover:bg-primary-container disabled:opacity-50 transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">send</span>
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-6">
                            <div>
                                <div className="flex justify-between items-center mb-3">
                                    <h4 className="font-medium text-sm text-on-surface">Thành viên phụ trách</h4>
                                    <button className="text-primary text-xs hover:underline flex items-center">Thêm</button>
                                </div>
                                <div className="flex flex-col gap-2">
                                    {ticket.users?.map((user: any) => (
                                        <div key={user.id} className="flex justify-between items-center bg-surface border border-surface-border p-2 rounded">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">{user.name.charAt(0)}</div>
                                                <div className="text-sm font-medium">{user.name}</div>
                                            </div>
                                            <button className="text-secondary hover:text-error-rose transition-colors">
                                                <span className="material-symbols-outlined text-[16px]">person_remove</span>
                                            </button>
                                        </div>
                                    ))}
                                    {(!ticket.users || ticket.users.length === 0) && (
                                        <p className="text-xs text-secondary italic">Đơn chưa được giao cho ai.</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <h4 className="font-medium text-sm text-on-surface mb-3">Nhật ký hệ thống (Logs)</h4>
                                <div className="flex flex-col gap-3 border-l-2 border-surface-border ml-2 pl-4">
                                    {ticket.logs?.map((log: any, idx: number) => (
                                        <div key={idx} className="relative">
                                            <div className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full bg-surface-variant border-2 border-surface"></div>
                                            <div className="text-xs font-bold text-secondary">{dayjs(log.created_at).format('DD/MM/YYYY HH:mm')}</div>
                                            <div className="text-sm text-on-surface mt-0.5">{log.note}</div>
                                            {log.user && <div className="text-xs text-primary mt-1">- Bởi {log.user.name}</div>}
                                        </div>
                                    ))}
                                    {(!ticket.logs || ticket.logs.length === 0) && (
                                        <p className="text-xs text-secondary italic">Chưa có ghi nhận nào.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </AuthenticatedLayout>
    );
}
