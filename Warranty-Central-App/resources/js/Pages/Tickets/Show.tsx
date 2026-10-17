import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import axios from 'axios';
import toast from 'react-hot-toast';
import TicketStatusStepper from './Components/TicketStatusStepper';
import TicketChatBox from './Components/TicketChatBox';
import TicketMembersLog from './Components/TicketMembersLog';
import TicketInfoTab from './Components/TicketInfoTab';
import TicketLogTab from './Components/TicketLogTab';
import AddMemberModal from './Components/AddMemberModal';
import AddPartModal from './Components/AddPartModal';
import SelectInput from '@/Components/SelectInput';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import Checkbox from '@/Components/Checkbox';
import Swal from 'sweetalert2';

export default function Show({ ticket, availableParts, availableUsers, auth }: PageProps<{ ticket: any, availableParts: any[], availableUsers: any[] }>) {
    const { t } = useTranslation();
    const [mainTab, setMainTab] = useState<'info' | 'chat' | 'log'>('info');

    // Add member modal state
    const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);

    // Add part modal state
    const [isAddPartModalOpen, setIsAddPartModalOpen] = useState(false);

    const [messages, setMessages] = useState<any[]>(ticket.messages || []);
    const [chatInput, setChatInput] = useState('');
    const [isSending, setIsSending] = useState(false);

    const handleRemoveMember = (userId: number) => {
        Swal.fire({
            title: 'Xóa thành viên?',
            text: "Thành viên này sẽ không còn quyền truy cập vào đơn nữa.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Đồng ý, xóa',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('tickets.members.destroy', { ticket: ticket.id, user: userId }), {
                    preserveScroll: true,
                    onSuccess: () => toast.success('Đã xóa thành viên khỏi đơn!'),
                    onError: (errors) => {
                        toast.error(errors.message || 'Không có quyền thực hiện.');
                    }
                });
            }
        });
    };

    const isMember = ticket.users?.some((u: any) => u.id === auth.user.id);
    const isAdmin = auth.user.role === 'admin';
    const isLead = ticket.users?.some((u: any) => u.id === auth.user.id && u.pivot?.role === 'lead');
    const canManageMembers = isAdmin || isLead;
    const canChat = isMember || isAdmin;
    const canManageParts = isMember || isAdmin;

    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = useCallback(() => {
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }, []);

    // Realtime: listen for messages from other members via WebSocket
    useEffect(() => {
        scrollToBottom();

        if ((window as any).Echo) {
            const channel = (window as any).Echo.private(`ticket.${ticket.id}`);
            channel.listen('.message.sent', (e: any) => {
                setMessages(prev => [...prev, e.message]);
                scrollToBottom();
            });
            return () => channel.stopListening('.message.sent');
        }
    }, [ticket.id]);

    const handleChatSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        const text = chatInput.trim();
        if (!text || isSending) return;

        // 1. Optimistic update — hiện tin nhắn ngay lập tức
        const optimisticMsg = {
            id: `temp-${Date.now()}`,
            user_id: auth.user.id,
            message: text,
            attachments: null,
            ticket_id: ticket.id,
            created_at: new Date().toISOString(),
            user: auth.user,
        };
        setMessages(prev => [...prev, optimisticMsg]);
        setChatInput('');
        scrollToBottom();

        // 2. Gửi request ngầm — không reload trang
        setIsSending(true);
        try {
            const response = await axios.post(route('tickets.messages.store', ticket.id), {
                message: text,
            });
            
            // Thay thế tin nhắn tạm bằng tin nhắn thật từ server để tắt hiệu ứng loading
            setMessages(prev => prev.map(m => m.id === optimisticMsg.id ? response.data : m));
            
        } catch (err: any) {
            // Nếu lỗi, xóa tin nhắn tạm và khôi phục nội dung
            setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));
            setChatInput(text); 
            
            // Bắt và kiểm tra chính xác mã lỗi (HTTP Status Code)
            if (err.response) {
                const status = err.response.status;
                const data = err.response.data;

                switch (status) {
                    case 422:
                        // Lỗi Validate (Unprocessable Content)
                        const errorMessages = Object.values(data.errors || {}).flat().join('\n');
                        toast.error('Dữ liệu không hợp lệ:\n' + errorMessages);
                        break;
                    case 401:
                    case 403:
                        // Lỗi xác thực / Không có quyền (Unauthorized / Forbidden)
                        toast.error('Bạn không có quyền thực hiện thao tác này (Hoặc phiên đăng nhập đã hết hạn).');
                        break;
                    case 500:
                        // Lỗi Server (Internal Server Error) - Thường do quên bật Reverb
                        toast.error('Lỗi máy chủ (500). Vui lòng báo cho Admin hoặc kiểm tra xem server WebSocket đã bật chưa.');
                        break;
                    default:
                        toast.error(`Gửi tin nhắn thất bại (Lỗi ${status}). Vui lòng thử lại.`);
                }
            } else {
                // Lỗi mất mạng hoặc server không phản hồi
                toast.error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng lưới của bạn.');
            }
        } finally {
            setIsSending(false);
        }
    }, [chatInput, isSending, auth.user, ticket.id]);


    const updateStatus = (newStatus: string) => {
        Swal.fire({
            title: 'Xác nhận chuyển trạng thái',
            text: 'Bạn có chắc chắn muốn cập nhật trạng thái đơn này?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#5567C9', // brand-blue
            cancelButtonColor: '#E17A8D', // brand-rose
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                router.put(route('tickets.updateStatus', ticket.id), { status: newStatus });
            }
        });
    };


    const handleRemovePart = (partId: number) => {
        Swal.fire({
            title: 'Xác nhận xóa',
            text: 'Bạn có chắc chắn muốn xóa linh kiện này khỏi đơn?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#E17A8D', // brand-rose
            cancelButtonColor: '#8D9AC5', // brand-lavender
            confirmButtonText: 'Xóa linh kiện',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                router.delete(route('tickets.parts.destroy', [ticket.id, partId]), {
                    preserveScroll: true,
                    onSuccess: () => toast.success('Đã xóa linh kiện!'),
                });
            }
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Đơn ${ticket.ticket_code}`} />

            <div className="max-w-[1400px] mx-auto pb-16">
                {/* Page Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <Link href={route('tickets.index')} className="text-brand-lavender hover:text-brand-blue transition-colors flex items-center justify-center bg-white border border-slate-200 rounded-xl w-11 h-11 shadow-sm hover:shadow-md">
                                <span className="material-symbols-outlined text-[24px]">arrow_back</span>
                            </Link>
                            <h2 className="text-3xl font-bold text-brand-navy flex items-center gap-4">
                                Chi tiết đơn
                                <span className="bg-brand-blue/10 text-brand-blue px-4 py-1.5 rounded-xl text-2xl border border-brand-blue/20 font-bold tracking-wide shadow-sm">
                                    {ticket.ticket_code}
                                </span>
                            </h2>
                        </div>
                        <p className="text-brand-lavender font-medium ml-[60px] text-sm flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px]">schedule</span>
                            Tạo lúc: {dayjs(ticket.created_at).format('HH:mm - DD/MM/YYYY')}
                        </p>
                    </div>
                    <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto ml-[60px] md:ml-0">
                        <button className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-white border border-slate-200 text-brand-navy rounded-xl hover:bg-slate-50 transition-all shadow-sm hover:shadow font-semibold">
                            <span className="material-symbols-outlined text-[20px]">print</span>
                            In phiếu
                        </button>
                        {ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                            <div className="w-full md:w-72">
                                <SelectInput 
                                    options={[
                                        { value: 'diagnosing', label: 'Bắt đầu kiểm tra' },
                                        { value: 'waiting_for_parts', label: 'Chờ linh kiện' },
                                        { value: 'repairing', label: 'Đang sửa chữa' },
                                        { value: 'testing', label: 'Đang test' },
                                        { value: 'completed', label: 'Đánh dấu Hoàn thành' },
                                        { value: 'cancelled', label: 'Hủy đơn' },
                                    ]}
                                    value={ticket.status}
                                    onChange={(val) => updateStatus(String(val))}
                                    placeholder="Cập nhật trạng thái..."
                                />
                            </div>
                        )}
                    </div>
                </div>

                {/* Main Tabs */}
                <div className="flex border-b border-slate-200 mb-8 overflow-x-auto hide-scrollbar">
                    <button 
                        className={`px-6 md:px-8 py-4 text-base md:text-lg font-bold border-b-4 transition-colors whitespace-nowrap ${
                            mainTab === 'info' 
                            ? 'border-brand-blue text-brand-blue' 
                            : 'border-transparent text-slate-500 hover:text-brand-navy hover:border-slate-300'
                        }`}
                        onClick={() => setMainTab('info')}
                    >
                        Chi tiết đơn
                    </button>
                    <button 
                        className={`px-6 md:px-8 py-4 text-base md:text-lg font-bold border-b-4 transition-colors whitespace-nowrap ${
                            mainTab === 'chat' 
                            ? 'border-brand-blue text-brand-blue' 
                            : 'border-transparent text-slate-500 hover:text-brand-navy hover:border-slate-300'
                        }`}
                        onClick={() => setMainTab('chat')}
                    >
                        Thảo luận & Ghi chú
                    </button>
                    <button 
                        className={`px-6 md:px-8 py-4 text-base md:text-lg font-bold border-b-4 transition-colors whitespace-nowrap ${
                            mainTab === 'log' 
                            ? 'border-brand-blue text-brand-blue' 
                            : 'border-transparent text-slate-500 hover:text-brand-navy hover:border-slate-300'
                        }`}
                        onClick={() => setMainTab('log')}
                    >
                        Lịch sử xử lý
                    </button>
                </div>

                {mainTab === 'info' && (
                    <TicketInfoTab
                        ticket={ticket}
                        canManageMembers={canManageMembers}
                        canManageParts={canManageParts}
                        setIsAddMemberModalOpen={setIsAddMemberModalOpen}
                        setIsAddPartModalOpen={setIsAddPartModalOpen}
                        handleRemovePart={handleRemovePart}
                        handleRemoveMember={handleRemoveMember}
                    />
                )}
                {mainTab === 'chat' && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[700px]">
                        <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                            <div className="bg-brand-blue/10 p-2.5 rounded-xl text-brand-blue">
                                <span className="material-symbols-outlined text-[24px]">forum</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-xl">Thảo luận nội bộ & Ghi chú</h3>
                        </div>
                        <div className="flex-1 overflow-hidden bg-slate-50/30">
                            <TicketChatBox
                                messages={messages}
                                authUserId={auth.user.id}
                                chatInput={chatInput}
                                setChatInput={setChatInput}
                                isSending={isSending}
                                handleChatSubmit={handleChatSubmit}
                                messagesEndRef={messagesEndRef}
                                canChat={canChat}
                            />
                        </div>
                    </div>
                )}
                {mainTab === 'log' && (
                    <TicketLogTab ticket={ticket} />
                )}
            </div>

            <AddMemberModal 
                ticket={ticket} 
                availableUsers={availableUsers} 
                isOpen={isAddMemberModalOpen} 
                onClose={() => setIsAddMemberModalOpen(false)} 
            />

            {canManageParts && (
                <AddPartModal 
                    ticket={ticket} 
                    availableParts={availableParts} 
                    isOpen={isAddPartModalOpen} 
                    onClose={() => setIsAddPartModalOpen(false)} 
                />
            )}
        </AuthenticatedLayout>
    );
}
