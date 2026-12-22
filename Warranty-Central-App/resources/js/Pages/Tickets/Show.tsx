import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, Link } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import axios from 'axios';
import toast from 'react-hot-toast';
import TicketStatusStepper from './Components/TicketStatusStepper';
import TicketChatBox from './Components/TicketChatBox';
import TicketMembersLog from './Components/TicketMembersLog';
import AddMemberModal from './Components/AddMemberModal';
import AddPartModal from './Components/AddPartModal';
import SelectInput from '@/Components/SelectInput';
import Swal from 'sweetalert2';
import { isOnsiteTicketType } from '@/utils/ticketTypes';
import { formatCurrency } from '@/utils/format';

type TabKey = 'device' | 'customer' | 'management' | 'parts' | 'images' | 'completion' | 'payment' | 'onsite' | 'log';

const ONSITE_STATUS_CONFIG: Record<string, { label: string; icon: string; className: string }> = {
    scheduled: { label: 'Chờ chốt đơn', icon: 'pending_actions', className: 'bg-amber-50 border-amber-300 text-amber-800' },
    confirmed: { label: 'Đã nhận đơn', icon: 'check_circle', className: 'bg-emerald-50 border-emerald-300 text-emerald-800' },
    in_progress: { label: 'Đang thực hiện', icon: 'directions_run', className: 'bg-blue-50 border-blue-300 text-blue-800' },
    completed: { label: 'Hoàn thành', icon: 'task_alt', className: 'bg-zinc-100 border-zinc-300 text-zinc-900' },
    rejected: { label: 'Từ chối', icon: 'cancel', className: 'bg-red-50 text-red-600 border-red-200' },
    cancelled: { label: 'Đã hủy', icon: 'block', className: 'bg-zinc-50 border-zinc-200 text-zinc-400 line-through' },
};

const TYPE_CONFIG: Record<string, { label: string; icon: string; className: string }> = {
    warranty: { label: 'Bảo hành', icon: 'verified_user', className: 'bg-teal-50 text-teal-700 border-teal-200' },
    warranty_onsite: { label: 'Bảo hành tại nhà', icon: 'home_repair_service', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    repair: { label: 'Sửa chữa', icon: 'build', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    repair_onsite: { label: 'Sửa chữa tại nhà', icon: 'home_pin', className: 'bg-amber-50 text-amber-700 border-amber-200' },
    'on-site': { label: 'Tại nhà', icon: 'home_pin', className: 'bg-amber-50 text-amber-700 border-amber-200' },
};

const TICKET_STATUS_OPTIONS = [
    { value: 'pending', label: 'Tiếp nhận' },
    { value: 'diagnosing', label: 'Kiểm tra' },
    { value: 'waiting_for_parts', label: 'Chờ linh kiện' },
    { value: 'repairing', label: 'Sửa chữa' },
    { value: 'completed', label: 'Hoàn thành' },
    { value: 'returned', label: 'Đã trả' },
    { value: 'cancelled', label: 'Hủy đơn' },
];

const STATUS_LABELS: Record<string, string> = {
    pending: 'Tiếp nhận',
    diagnosing: 'Kiểm tra',
    waiting_for_parts: 'Chờ linh kiện',
    repairing: 'Sửa chữa',
    testing: 'Kiểm thử',
    completed: 'Hoàn thành',
    returned: 'Đã trả',
    cancelled: 'Đã hủy',
};

const NEXT_STATUS_MAP: Record<string, string> = {
    pending: 'diagnosing',
    diagnosing: 'repairing',
    waiting_for_parts: 'repairing',
    repairing: 'completed',
    testing: 'completed',
    completed: 'returned',
};

const STATUS_CONFIRM_TEXTS: Record<string, string> = {
    pending: 'Chuyển đơn về trạng thái "Tiếp nhận"?',
    diagnosing: 'Chuyển đơn sang trạng thái "Kiểm tra"?',
    waiting_for_parts: 'Chuyển đơn sang trạng thái "Chờ linh kiện"?',
    repairing: 'Chuyển đơn sang trạng thái "Sửa chữa"?',
    completed: 'Xác nhận đơn đã "Hoàn thành" sửa chữa?',
    returned: 'Xác nhận đã bàn giao máy cho khách ("Đã trả")?',
    cancelled: 'Bạn có chắc chắn muốn hủy đơn này?',
};

export default function Show({ ticket, availableParts, availableUsers, auth }: PageProps<{ ticket: any, availableParts: any[], availableUsers: any[] }>) {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<TabKey>('device');

    // Payment form state
    const [paymentMethod, setPaymentMethod] = useState('cash');
    const [confirmingPayment, setConfirmingPayment] = useState(false);

    const handleConfirmPayment = () => {
        setConfirmingPayment(true);
        router.put(route('tickets.confirmPayment', ticket.id), { payment_method: paymentMethod }, {
            onSuccess: () => {
                setConfirmingPayment(false);
                toast.success('Đã xác nhận thanh toán!');
            },
            onError: () => {
                setConfirmingPayment(false);
                toast.error('Có lỗi xảy ra.');
            },
        });
    };

    // Add member modal state
    const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);

    // Add part modal state
    const [isAddPartModalOpen, setIsAddPartModalOpen] = useState(false);

    // Complete tab state (media URL/file)
    const [completionMediaUrl, setCompletionMediaUrl] = useState<string>(ticket.completion_media_url || '');
    const [completionMediaFile, setCompletionMediaFile] = useState<File | null>(null);
    const [completionNote, setCompletionNote] = useState('');
    const [completingSubmit, setCompletingSubmit] = useState(false);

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

    const handleConfirmTask = (task: any) => {
        const techName = task.technician?.name || 'KTV';
        const dateStr = task.scheduled_date ? dayjs(task.scheduled_date).format('DD/MM/YYYY') : '';
        const timeRange = `${task.time_slot_start?.substring(0, 5)} - ${task.time_slot_end?.substring(0, 5)}`;

        Swal.fire({
            title: 'Chốt đơn cho KTV này?',
            html: `Xác nhận chốt đơn cho kỹ thuật viên <b>${techName}</b> vào ngày <b>${dateStr}</b> (khung giờ: <b>${timeRange}</b>) sau khi đã trao đổi thống nhất với khách hàng?`,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#000000',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Đồng ý chốt đơn',
            cancelButtonText: 'Hủy bỏ'
        }).then((result) => {
            if (result.isConfirmed) {
                router.post(route('onsite-tasks.confirm', task.id), {}, {
                    preserveScroll: true,
                    onSuccess: () => {
                        toast.success(`Đã chốt đơn thành công cho ${techName}! Trạng thái chuyển sang Nhận đơn.`);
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
    const canUpdateStatus = isMember || isAdmin;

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

        setIsSending(true);
        try {
            const response = await axios.post(route('tickets.messages.store', ticket.id), {
                message: text,
            });
            setMessages(prev => prev.map(m => m.id === optimisticMsg.id ? response.data : m));
        } catch (err: any) {
            setMessages(prev => prev.filter(m => m.id !== optimisticMsg.id));
            setChatInput(text); 
            
            if (err.response) {
                const status = err.response.status;
                const data = err.response.data;
                switch (status) {
                    case 422:
                        const errorMessages = Object.values(data.errors || {}).flat().join('\n');
                        toast.error('Dữ liệu không hợp lệ:\n' + errorMessages);
                        break;
                    case 403:
                        toast.error(data.message || 'Bạn không có quyền tham gia thảo luận đơn này.');
                        break;
                    case 404:
                        toast.error('Không tìm thấy đơn hàng này nữa.');
                        break;
                    case 500:
                        toast.error('Lỗi hệ thống máy chủ. Vui lòng thử lại sau.');
                        break;
                    default:
                        toast.error(`Có lỗi xảy ra (${status}): ` + (data.message || 'Không thể gửi tin nhắn'));
                }
            } else if (err.request) {
                toast.error('Mất kết nối máy chủ! Vui lòng kiểm tra đường truyền.');
            } else {
                toast.error('Có lỗi xảy ra: ' + err.message);
            }
        } finally {
            setIsSending(false);
        }
    }, [chatInput, isSending, auth.user, ticket.id, scrollToBottom]);

    const updateStatus = (newStatus: string) => {
        if (!canUpdateStatus) {
            Swal.fire({
                icon: 'error',
                title: 'Không có quyền!',
                text: 'Bạn không thuộc danh sách nhân sự xử lý case này nên không thể chuyển trạng thái.',
                confirmButtonColor: '#000000',
            });
            return;
        }

        if (!newStatus || newStatus === ticket.status) return;
        
        const confirmText = STATUS_CONFIRM_TEXTS[newStatus] || `Bạn muốn chuyển trạng thái đơn sang "${newStatus}"?`;

        Swal.fire({
            title: 'Cập nhật trạng thái',
            text: confirmText,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#000000',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy'
        }).then((result) => {
            if (result.isConfirmed) {
                router.put(route('tickets.updateStatus', ticket.id), {
                    status: newStatus
                }, {
                    preserveScroll: true,
                    onSuccess: () => {
                        toast.success('Cập nhật trạng thái thành công!');
                    },
                    onError: (errors) => {
                        const errorMsg = errors.status || errors.error || errors.message || 'Có lỗi xảy ra khi cập nhật trạng thái.';
                        toast.error(errorMsg);
                        Swal.fire({
                            icon: 'error',
                            title: 'Không thể chuyển trạng thái!',
                            text: errorMsg,
                            confirmButtonColor: '#000000',
                        });
                    }
                });
            }
        });
    };

    const submitCompletion = (e: React.FormEvent) => {
        e.preventDefault();
        if (ticket.status !== 'completed') {
            toast.error('Chỉ được phép chỉnh sửa khi phiếu đang ở trạng thái Hoàn thành.');
            return;
        }
        setCompletingSubmit(true);
        router.post(
            route('tickets.updateCompletion', ticket.id),
            {
                _method: 'put',
                completion_media_url: completionMediaUrl || '',
                completion_media_file: completionMediaFile || undefined,
                note: completionNote || undefined,
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Đã lưu thông tin hoàn thành thiết bị!');
                    setCompletionMediaFile(null);
                    setCompletionNote('');
                },
                onError: (errs) => {
                    const first = Object.values(errs || {})[0];
                    toast.error(typeof first === 'string' ? first : 'Không thể lưu thông tin hoàn thành.');
                },
                onFinish: () => setCompletingSubmit(false),
            }
        );
    };

    const handleRemovePart = (partId: number) => {
        Swal.fire({
            title: 'Xác nhận xóa',
            text: 'Bạn có chắc chắn muốn xóa linh kiện này khỏi đơn?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#64748b',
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

    const typeConfig = TYPE_CONFIG[ticket.type] || TYPE_CONFIG.repair;

    const tabs: { key: TabKey; label: string; icon: string; badge?: number }[] = [
        { key: 'device', label: 'Thiết bị & Tình trạng', icon: 'smartphone' },
        { key: 'customer', label: 'Thông tin khách hàng', icon: 'person' },
        { key: 'management', label: 'Thông tin quản lý', icon: 'admin_panel_settings' },
        { 
            key: 'parts', 
            label: 'Vật tư & Linh kiện', 
            icon: 'build_circle',
            badge: ticket.parts?.length > 0 ? ticket.parts.length : undefined
        },
        { 
            key: 'images', 
            label: 'Hình ảnh tiếp nhận', 
            icon: 'photo_library',
            badge: ticket.received_images?.length > 0 ? ticket.received_images.length : undefined
        },
        { key: 'completion', label: 'Hoàn thành & Bàn giao', icon: 'task_alt' },
        { key: 'payment', label: 'Thanh toán & Hẹn trả', icon: 'payments' },
        ...(isOnsiteTicketType(ticket.type) ? [{
            key: 'onsite' as TabKey,
            label: 'Lịch hẹn tại nhà',
            icon: 'calendar_month',
            badge: ticket.onsite_tasks?.length > 0 ? ticket.onsite_tasks.length : undefined
        }] : []),
        { key: 'log', label: 'Lịch sử xử lý', icon: 'history' },
    ];

    return (
        <AuthenticatedLayout>
            <Head title={`Đơn ${ticket.ticket_code}`} />

            <div className="max-w-[1500px] mx-auto pb-16">
                {/* Page Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                    <div>
                        <div className="flex items-center gap-3 mb-1.5">
                            <Link 
                                href={route('tickets.index')} 
                                className="text-neutral-500 hover:text-black transition-colors flex items-center justify-center bg-white border border-neutral-300 rounded-lg w-10 h-10 shadow-sm hover:shadow"
                            >
                                <span className="material-symbols-outlined text-[22px]">arrow_back</span>
                            </Link>
                            <h2 className="text-2xl md:text-3xl font-bold text-neutral-900 flex items-center gap-3">
                                Chi tiết đơn
                                <span className="bg-neutral-100 text-neutral-900 px-3 py-1 rounded-lg text-xl md:text-2xl border border-neutral-300 font-bold tracking-wide">
                                    {ticket.ticket_code}
                                </span>
                            </h2>
                        </div>
                        <p className="text-neutral-500 font-medium ml-[52px] text-xs md:text-sm flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[16px]">schedule</span>
                            Tạo lúc: {dayjs(ticket.created_at).format('HH:mm - DD/MM/YYYY')}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto ml-[52px] md:ml-0">
                        <button className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-white border border-neutral-300 text-neutral-800 rounded-lg hover:bg-neutral-50 transition-all shadow-sm font-semibold text-sm">
                            <span className="material-symbols-outlined text-[18px]">print</span>
                            In phiếu
                        </button>
                        {canUpdateStatus && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                            <div className="flex flex-wrap items-center gap-2">
                                {NEXT_STATUS_MAP[ticket.status] && (
                                    <button
                                        type="button"
                                        onClick={() => updateStatus(NEXT_STATUS_MAP[ticket.status])}
                                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-blue text-white hover:opacity-90 transition-all shadow-sm font-bold text-sm"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                                        <span>Chuyển sang: {STATUS_LABELS[NEXT_STATUS_MAP[ticket.status]] || NEXT_STATUS_MAP[ticket.status]}</span>
                                    </button>
                                )}
                                {ticket.status === 'diagnosing' && (
                                    <button
                                        type="button"
                                        onClick={() => updateStatus('waiting_for_parts')}
                                        className="px-3.5 py-2 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 font-semibold text-xs"
                                    >
                                        Chờ linh kiện
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => updateStatus('cancelled')}
                                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-semibold text-sm"
                                >
                                    <span className="material-symbols-outlined text-[18px]">cancel</span>
                                    <span>Hủy ticket (Trả khách)</span>
                                </button>
                            </div>
                        )}
                        {ticket.status === 'cancelled' && (
                            <div className="text-xs text-rose-700 font-bold flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 rounded-lg border border-rose-200 shadow-2xs">
                                <span className="material-symbols-outlined text-[16px] text-rose-600">cancel</span>
                                <span>Đã hủy — Trả khách</span>
                            </div>
                        )}
                        {!canUpdateStatus && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                            <div className="text-xs text-neutral-500 font-medium flex items-center gap-1.5 px-3.5 py-2 bg-neutral-100/90 rounded-lg border border-neutral-200 shadow-2xs">
                                <span className="material-symbols-outlined text-[16px] text-neutral-400">lock</span>
                                <span>Chỉ KTV thuộc case mới được chuyển trạng thái</span>
                            </div>
                        )}
                        {ticket.status === 'returned' && (
                            <div className="text-xs text-teal-800 font-bold flex items-center gap-1.5 px-3.5 py-2 bg-teal-50 rounded-lg border border-teal-200 shadow-2xs">
                                <span className="material-symbols-outlined text-[16px] text-teal-600">task_alt</span>
                                <span>Đã trả khách hoàn tất</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Stepper Status Bar (Full Width & Compact) */}
                <div className="mb-4">
                    <TicketStatusStepper status={ticket.status} />
                </div>

                {/* Tabs Navigation Header (Full Width - Ngang bằng thanh trạng thái) */}
                <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-1.5 flex flex-wrap gap-1 mb-6">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold transition-all ${
                                    isActive
                                        ? 'bg-black text-white shadow-sm'
                                        : 'text-neutral-600 hover:text-black hover:bg-neutral-100'
                                }`}
                            >
                                <span className="material-symbols-outlined text-[18px]">{tab.icon}</span>
                                <span>{tab.label}</span>
                                {tab.badge !== undefined && (
                                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                                        isActive ? 'bg-white text-black' : 'bg-neutral-200 text-neutral-800'
                                    }`}>
                                        {tab.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* 2-COLUMN MAIN LAYOUT: Left (Tab Content - 8 Cols) | Right (Chatbox Sidebar - 4 Cols) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    
                    {/* LEFT COLUMN: Tab Content (8 Cols) */}
                    <div className="lg:col-span-8">
                        {/* TAB 1: THIẾT BỊ & TÌNH TRẠNG */}
                        {activeTab === 'device' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                        <span className="material-symbols-outlined text-[22px]">smartphone</span>
                                    </div>
                                    <h3 className="font-bold text-neutral-900 text-lg">Thiết bị & Tình trạng</h3>
                                </div>
                                <div className="p-6 space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="bg-neutral-50/70 p-4 rounded-xl border border-neutral-200">
                                            <span className="text-neutral-500 text-xs font-bold uppercase tracking-wider block mb-1">Tên thiết bị / Model</span>
                                            <div className="font-bold text-xl text-neutral-900">{ticket.device_name}</div>
                                        </div>
                                        <div className="bg-neutral-50/70 p-4 rounded-xl border border-neutral-200">
                                            <span className="text-neutral-500 text-xs font-bold uppercase tracking-wider block mb-1">Số Serial / IMEI</span>
                                            {ticket.device_serial ? (
                                                <div className="inline-block bg-white text-neutral-900 px-3 py-1 rounded-lg font-mono text-base border border-neutral-300 font-semibold shadow-sm">
                                                    {ticket.device_serial}
                                                </div>
                                            ) : (
                                                <div className="text-neutral-400 italic text-sm">Không có</div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
                                            <span className="flex items-center gap-2 text-neutral-900 font-bold text-sm mb-2">
                                                <span className="material-symbols-outlined text-[18px] text-neutral-600">report_problem</span>
                                                Lỗi khách báo
                                            </span>
                                            <p className="text-neutral-800 leading-relaxed text-sm whitespace-pre-wrap">{ticket.issue_description || 'Chưa ghi nhận'}</p>
                                        </div>
                                        <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
                                            <span className="flex items-center gap-2 text-neutral-900 font-bold text-sm mb-2">
                                                <span className="material-symbols-outlined text-[18px] text-neutral-600">visibility</span>
                                                Tình trạng lúc nhận
                                            </span>
                                            <p className="text-neutral-800 leading-relaxed text-sm whitespace-pre-wrap">{ticket.condition_received || 'Không có ghi chú đặc biệt'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB HOÀN THÀNH & BÀN GIAO */}
                        {activeTab === 'completion' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                            <span className="material-symbols-outlined text-[22px]">task_alt</span>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-neutral-900 text-lg">Hoàn thành &amp; Bàn giao trả máy</h3>
                                            <p className="text-xs text-neutral-500">Cập nhật ảnh/video trạng thái hoàn thành cho khách xem, theo dõi thanh toán và lịch hẹn nhận máy.</p>
                                        </div>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${ticket.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                        {ticket.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                                        {ticket.payment_method ? ` (${ticket.payment_method === 'bank_transfer' ? 'Chuyển khoản QR' : ticket.payment_method})` : ''}
                                    </span>
                                </div>

                                <div className="p-6 space-y-6">
                                    {ticket.status !== 'completed' && (
                                        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                                            <span className="material-symbols-outlined text-[18px]">lock</span>
                                            <span>Chỉ được phép thêm / chỉnh sửa dữ liệu hoàn thành khi phiếu đang ở trạng thái <b>Hoàn thành</b>.</span>
                                        </div>
                                    )}

                                    <form onSubmit={submitCompletion} className="space-y-4">
                                        <div>
                                            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                                                URL ảnh / video trạng thái hoàn thành (src)
                                            </label>
                                            <input
                                                type="text"
                                                disabled={ticket.status !== 'completed' || !canUpdateStatus}
                                                value={completionMediaUrl}
                                                onChange={(e) => setCompletionMediaUrl(e.target.value)}
                                                placeholder="https://... (hoặc tải file bên dưới)"
                                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm disabled:bg-slate-100 disabled:text-slate-500"
                                            />
                                            {ticket.completion_media_url && (
                                                <div className="mt-2">
                                                    <a href={ticket.completion_media_url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-700 hover:underline break-all">
                                                        Xem liên kết hiện tại: {ticket.completion_media_url}
                                                    </a>
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">
                                                Hoặc tải lên ảnh / video từ máy (tối đa 20MB)
                                            </label>
                                            <input
                                                type="file"
                                                disabled={ticket.status !== 'completed' || !canUpdateStatus}
                                                accept="image/*,video/mp4,video/quicktime"
                                                onChange={(e) => setCompletionMediaFile(e.target.files?.[0] || null)}
                                                className="w-full text-sm text-slate-600 disabled:opacity-50"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Ghi chú hoàn thành</label>
                                            <textarea
                                                rows={2}
                                                disabled={ticket.status !== 'completed' || !canUpdateStatus}
                                                value={completionNote}
                                                onChange={(e) => setCompletionNote(e.target.value)}
                                                placeholder="VD: Đã test full chức năng, pin ổn định..."
                                                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm disabled:bg-slate-100 disabled:text-slate-500"
                                            />
                                        </div>

                                        {ticket.status === 'completed' && canUpdateStatus && (
                                            <div className="flex justify-end">
                                                <button type="submit" disabled={completingSubmit} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-50">
                                                    {completingSubmit ? 'Đang lưu...' : 'Lưu thông tin hoàn thành'}
                                                </button>
                                            </div>
                                        )}
                                    </form>

                                    <div className="bg-blue-50/60 rounded-xl p-4 border border-blue-200">
                                        <div className="text-xs font-bold uppercase text-blue-900 mb-1.5">Hình thức &amp; Lịch nhận lại máy của khách</div>
                                        {ticket.return_method ? (
                                            <div className="text-sm space-y-1">
                                                <div className="font-bold text-slate-900">
                                                    {ticket.return_method === 'shipping' ? 'Đặt ship giao tận nơi' : 'Nhận tại trung tâm bảo hành'}
                                                </div>
                                                {ticket.return_scheduled_at && (
                                                    <div className="text-xs text-blue-700 font-semibold">
                                                        Thời gian hẹn: {dayjs(ticket.return_scheduled_at).format('HH:mm - DD/MM/YYYY')}
                                                    </div>
                                                )}
                                                {ticket.return_address && (
                                                    <div className="text-xs text-slate-600">Địa chỉ giao: {ticket.return_address}</div>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-slate-500">Khách hàng chưa chọn lịch nhận lại máy trên Website.</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB THANH TOÁN & HẸN TRẢ */}
                        {activeTab === 'payment' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                            <span className="material-symbols-outlined text-[22px]">payments</span>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-neutral-900 text-lg">Thông tin Thanh toán &amp; Thời gian hẹn trả</h3>
                                            <p className="text-xs text-neutral-500">Theo dõi trạng thái thanh toán, phương thức thanh toán và lịch hẹn trả máy cho khách.</p>
                                        </div>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${ticket.payment_status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                        {ticket.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                                    </span>
                                </div>

                                <div className="p-6 space-y-5">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200">
                                            <div className="text-[11px] font-bold uppercase text-neutral-500 mb-1">Trạng thái thanh toán</div>
                                            <div className={`text-base font-bold ${ticket.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                                                {ticket.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                                            </div>
                                            <div className="text-xs text-neutral-500 mt-1">
                                                Chi phí thực tế: <strong className="text-neutral-900">{formatCurrency(Number(ticket.actual_cost || ticket.estimated_cost || 0))}</strong>
                                            </div>
                                        </div>

                                        {ticket.payment_status === 'paid' && (
                                            <>
                                                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
                                                    <div className="text-[11px] font-bold uppercase text-emerald-800 mb-1">Phương thức thanh toán</div>
                                                    <div className="text-base font-bold text-slate-900">
                                                        {ticket.payment_method === 'bank_transfer'
                                                            ? 'Chuyển khoản QR (SePay)'
                                                            : ticket.payment_method === 'cash'
                                                            ? 'Tiền mặt tại quầy'
                                                            : ticket.payment_method === 'card'
                                                            ? 'Quẹt thẻ'
                                                            : ticket.payment_method || 'Đã thu tiền'}
                                                    </div>
                                                    {ticket.paid_at && (
                                                        <div className="text-xs text-emerald-700 mt-1">
                                                            Lúc: {dayjs(ticket.paid_at).format('HH:mm - DD/MM/YYYY')}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200">
                                                    <div className="text-[11px] font-bold uppercase text-blue-800 mb-1">Thời gian hẹn trả máy</div>
                                                    {ticket.return_scheduled_at ? (
                                                        <>
                                                            <div className="text-base font-bold text-blue-900">
                                                                {dayjs(ticket.return_scheduled_at).format('HH:mm - DD/MM/YYYY')}
                                                            </div>
                                                            <div className="text-xs text-blue-700 font-medium mt-1">
                                                                {ticket.return_method === 'shipping' ? 'Đặt ship giao tận nơi' : 'Nhận tại trung tâm bảo hành'}
                                                            </div>
                                                            {ticket.return_address && (
                                                                <div className="text-xs text-slate-600 mt-0.5">Đ/C: {ticket.return_address}</div>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <div className="text-xs text-slate-500 mt-1">Khách chưa chọn lịch hẹn trả máy</div>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: THÔNG TIN KHÁCH HÀNG */}
                        {activeTab === 'customer' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                            <span className="material-symbols-outlined text-[22px]">person</span>
                                        </div>
                                        <h3 className="font-bold text-neutral-900 text-lg">Thông tin khách hàng</h3>
                                    </div>
                                    <span className="bg-neutral-100 text-neutral-800 border border-neutral-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                                        Khách hàng
                                    </span>
                                </div>
                                <div className="p-6 space-y-6">
                                    <div className="flex items-center gap-4 p-4 bg-neutral-50 rounded-xl border border-neutral-200">
                                        <div className="w-14 h-14 bg-black text-white rounded-xl flex items-center justify-center text-2xl font-bold shrink-0 shadow-sm">
                                            {ticket.customer?.name?.charAt(0) || 'K'}
                                        </div>
                                        <div>
                                            <h4 className="text-xl font-bold text-neutral-900">{ticket.customer?.name}</h4>
                                            <p className="text-xs text-neutral-500 font-medium mt-0.5">Mã KH: #{ticket.customer?.id || '---'}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="p-4 rounded-xl border border-neutral-200 bg-white shadow-sm flex items-start gap-3">
                                            <span className="material-symbols-outlined text-neutral-500 text-[22px] mt-0.5">call</span>
                                            <div>
                                                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-1">Số điện thoại</span>
                                                <a href={`tel:${ticket.customer?.phone}`} className="font-bold text-neutral-900 text-base hover:underline">
                                                    {ticket.customer?.phone || 'Chưa có'}
                                                </a>
                                            </div>
                                        </div>

                                        <div className="p-4 rounded-xl border border-neutral-200 bg-white shadow-sm flex items-start gap-3">
                                            <span className="material-symbols-outlined text-neutral-500 text-[22px] mt-0.5">mail</span>
                                            <div>
                                                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-1">Email</span>
                                                <div className="font-medium text-neutral-900 text-sm truncate">
                                                    {ticket.customer?.email || <span className="text-neutral-400 italic">Chưa cập nhật</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-4 rounded-xl border border-neutral-200 bg-white shadow-sm flex items-start gap-3">
                                            <span className="material-symbols-outlined text-neutral-500 text-[22px] mt-0.5">location_on</span>
                                            <div>
                                                <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block mb-1">Địa chỉ</span>
                                                <div className="font-medium text-neutral-800 text-xs leading-relaxed">
                                                    {ticket.customer?.address || <span className="text-neutral-400 italic">Chưa cập nhật</span>}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: THÔNG TIN QUẢN LÝ */}
                        {activeTab === 'management' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                            <span className="material-symbols-outlined text-[22px]">admin_panel_settings</span>
                                        </div>
                                        <h3 className="font-bold text-neutral-900 text-lg">Thông tin quản lý & Phân công</h3>
                                    </div>
                                </div>
                                <div className="p-6 space-y-6">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50">
                                            <span className="text-xs text-neutral-500 font-bold uppercase tracking-wider block mb-2">Phân loại đơn</span>
                                            <span className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold border ${typeConfig.className}`}>
                                                <span className="material-symbols-outlined text-[18px]">{typeConfig.icon}</span>
                                                {typeConfig.label}
                                            </span>
                                        </div>
                                        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50">
                                            <span className="text-xs text-neutral-500 font-bold uppercase tracking-wider block mb-2">Mức độ ưu tiên</span>
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-neutral-300 text-neutral-800">
                                                <span className="material-symbols-outlined text-[16px]">priority_high</span>
                                                {ticket.priority === 'urgent' ? 'Khẩn cấp' : ticket.priority === 'high' ? 'Cao' : ticket.priority === 'low' ? 'Thấp' : 'Trung bình'}
                                            </span>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-3">
                                            <span className="text-xs text-neutral-500 font-bold uppercase tracking-wider">
                                                Nhân viên phụ trách ({ticket.users?.length || 0})
                                            </span>
                                            {canManageMembers && (
                                                <button
                                                    onClick={() => setIsAddMemberModalOpen(true)}
                                                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors shadow-sm"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">person_add</span>
                                                    Thêm nhân viên
                                                </button>
                                            )}
                                        </div>

                                        {ticket.users && ticket.users.length > 0 ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {ticket.users.map((user: any) => (
                                                    <div key={user.id} className="flex items-center gap-3 bg-white border border-neutral-200 p-3 rounded-xl shadow-sm">
                                                        <div className="w-10 h-10 bg-neutral-900 text-white rounded-lg flex items-center justify-center text-sm font-bold shrink-0">
                                                            {user.name.charAt(0)}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="text-sm font-bold text-neutral-900 truncate">{user.name}</div>
                                                            <div className="text-[11px] font-semibold text-neutral-500 mt-0.5">
                                                                {user.pivot?.role === 'lead' ? (
                                                                    <span className="text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded font-bold uppercase">Trưởng ticket</span>
                                                                ) : (
                                                                    <span className="text-neutral-700 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded uppercase">Nhân viên xử lý</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {canManageMembers && (
                                                            <button 
                                                                onClick={() => handleRemoveMember(user.id)}
                                                                className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                                title="Xóa thành viên"
                                                            >
                                                                <span className="material-symbols-outlined text-[20px]">person_remove</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-xs text-neutral-500 italic flex items-center gap-2 bg-neutral-50 p-4 rounded-xl border border-neutral-200">
                                                <span className="material-symbols-outlined text-[18px]">person_off</span>
                                                Chưa có nhân viên nào được phân công cho đơn này.
                                            </div>
                                        )}
                                    </div>

                                    {ticket.part_serial && (
                                        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-1.5">
                                            <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                                                <span className="material-symbols-outlined text-[16px]">verified</span>
                                                Thông tin bảo hành theo Serial / IMEI
                                            </div>
                                            <div className="text-sm text-neutral-800">
                                                Serial: <span className="font-mono font-bold">{ticket.part_serial.serial_number}</span>
                                                {ticket.part_serial.sold_order && (
                                                    <> · Đơn mua: <span className="font-semibold">{ticket.part_serial.sold_order.order_code}</span></>
                                                )}
                                            </div>
                                            {ticket.part_serial.warranty_expires_at && (
                                                <div className="text-xs text-neutral-600">
                                                    Hạn bảo hành: <span className="font-semibold">{dayjs(ticket.part_serial.warranty_expires_at).format('DD/MM/YYYY')}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {ticket.commissions && ticket.commissions.length > 0 && (
                                        <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
                                            <div className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center justify-between">
                                                <span>Hoa hồng kỹ thuật viên đã ghi nhận</span>
                                                <Link href={route('commissions.index')} className="text-brand-blue hover:underline font-semibold normal-case">
                                                    Xem bảng lương →
                                                </Link>
                                            </div>
                                            <div className="divide-y divide-blue-100">
                                                {ticket.commissions.map((c: any) => (
                                                    <div key={c.id} className="py-1.5 flex items-center justify-between text-xs">
                                                        <div>
                                                            <span className="font-bold text-neutral-900">{c.user?.name || `NV #${c.user_id}`}</span>
                                                            <span className="ml-2 text-neutral-500">({c.role === 'lead' ? 'Trưởng nhóm' : 'KTV'})</span>
                                                        </div>
                                                        <div className="font-mono font-bold text-emerald-700">
                                                            {formatCurrency(c.commission_amount)}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 4: VẬT TƯ & LINH KIỆN */}
                        {activeTab === 'parts' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                            <span className="material-symbols-outlined text-[22px]">build_circle</span>
                                        </div>
                                        <h3 className="font-bold text-neutral-900 text-lg">Vật tư & Linh kiện sử dụng</h3>
                                    </div>
                                    {canManageParts && ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                                        <button 
                                            className="text-white bg-black hover:bg-neutral-800 text-xs font-semibold px-4 py-2 rounded-lg transition-all shadow-sm flex items-center justify-center gap-1.5 self-start sm:self-auto"
                                            onClick={() => setIsAddPartModalOpen(true)}
                                        >
                                            <span className="material-symbols-outlined text-[18px]">add</span> 
                                            Thêm linh kiện
                                        </button>
                                    )}
                                </div>
                                
                                {ticket.parts && ticket.parts.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm border-collapse">
                                            <thead>
                                                <tr className="border-b border-neutral-200 bg-neutral-50/50 text-neutral-500">
                                                    <th className="p-4 font-bold uppercase text-xs tracking-wider">Tên linh kiện</th>
                                                    <th className="p-4 font-bold uppercase text-xs tracking-wider text-center">SL</th>
                                                    <th className="p-4 font-bold uppercase text-xs tracking-wider text-right">Đơn giá</th>
                                                    <th className="p-4 font-bold uppercase text-xs tracking-wider text-right">Thành tiền</th>
                                                    <th className="p-4"></th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-neutral-200">
                                                {ticket.parts.map((part: any) => (
                                                    <tr key={part.id} className="hover:bg-neutral-50/50 transition-colors">
                                                        <td className="p-4 text-neutral-900 font-semibold">{part.name}</td>
                                                        <td className="p-4 text-center">
                                                            <span className="bg-neutral-100 text-neutral-900 px-3 py-1 rounded-full text-xs font-bold border border-neutral-200">
                                                                {part.pivot.quantity}
                                                            </span>
                                                        </td>
                                                        <td className="p-4 text-right text-neutral-600 font-medium">
                                                            {new Intl.NumberFormat('vi-VN').format(part.pivot.price)} ₫
                                                        </td>
                                                        <td className="p-4 text-right font-bold text-neutral-900">
                                                            {new Intl.NumberFormat('vi-VN').format(part.pivot.price * part.pivot.quantity)} ₫
                                                        </td>
                                                        <td className="p-4 text-right">
                                                            {canManageParts && (
                                                                <button 
                                                                    className="text-neutral-400 hover:text-red-600 p-1.5 rounded-lg transition-colors"
                                                                    onClick={() => handleRemovePart(part.id)}
                                                                    title="Xóa linh kiện"
                                                                >
                                                                    <span className="material-symbols-outlined text-[18px]">delete</span>
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center p-10 text-neutral-400 bg-white text-sm flex flex-col items-center">
                                        <div className="bg-neutral-50 p-4 rounded-full mb-3 border border-neutral-200">
                                            <span className="material-symbols-outlined text-[36px] text-neutral-300">inventory_2</span>
                                        </div>
                                        <span className="font-medium text-neutral-500">Chưa có linh kiện nào được gắn cho đơn này.</span>
                                    </div>
                                )}

                                {/* Totals & Payment Section */}
                                <div className="bg-neutral-50 border-t border-neutral-200 p-6 flex flex-col md:flex-row justify-between items-center gap-6">
                                    <div className="flex gap-6 text-neutral-600 text-sm font-medium w-full md:w-auto justify-between md:justify-start">
                                        <div className="flex flex-col gap-1">
                                            <span className="uppercase text-[11px] font-bold text-neutral-400 tracking-wider">Tiền linh kiện</span>
                                            <span className="text-neutral-900 text-lg font-bold">
                                                {new Intl.NumberFormat('vi-VN').format(
                                                    ticket.parts?.reduce((sum: number, p: any) => sum + (p.pivot.price * p.pivot.quantity), 0) || 0
                                                )} ₫
                                            </span>
                                        </div>
                                        <div className="w-px bg-neutral-200"></div>
                                        <div className="flex flex-col gap-1">
                                            <span className="uppercase text-[11px] font-bold text-neutral-400 tracking-wider">Phí dịch vụ</span>
                                            <span className="text-neutral-900 text-lg font-bold">
                                                {new Intl.NumberFormat('vi-VN').format(ticket.service_fee || 0)} ₫
                                            </span>
                                        </div>
                                    </div>

                                    <div className="text-right w-full md:w-auto bg-white px-6 py-3 rounded-xl border border-neutral-200 shadow-sm flex items-center justify-between md:justify-end gap-6">
                                        <div>
                                            <div className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-0.5">Tổng thanh toán</div>
                                            <div className="text-2xl font-black text-neutral-900">
                                                {new Intl.NumberFormat('vi-VN').format(ticket.actual_cost || 0)} ₫
                                            </div>
                                        </div>
                                        {ticket.payment_status === 'paid' ? (
                                            <span className="px-3 py-1 bg-neutral-100 text-neutral-800 border border-neutral-300 rounded-lg text-xs font-bold flex items-center gap-1">
                                                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                                                Đã thanh toán
                                            </span>
                                        ) : ticket.actual_cost > 0 && (
                                            <div className="flex items-center gap-2">
                                                <select
                                                    value={paymentMethod}
                                                    onChange={(e) => setPaymentMethod(e.target.value)}
                                                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-neutral-300 bg-white"
                                                >
                                                    <option value="cash">Tiền mặt</option>
                                                    <option value="transfer">Chuyển khoản</option>
                                                    <option value="qr">Quét mã QR</option>
                                                </select>
                                                <button
                                                    onClick={handleConfirmPayment}
                                                    disabled={confirmingPayment}
                                                    className="px-3 py-1.5 bg-black hover:bg-neutral-800 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                                                >
                                                    {confirmingPayment ? 'Xử lý...' : 'Xác nhận thu'}
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {ticket.part_serial && (
                                        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-1.5">
                                            <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                                                <span className="material-symbols-outlined text-[16px]">verified</span>
                                                Thông tin bảo hành theo Serial / IMEI
                                            </div>
                                            <div className="text-sm text-neutral-800">
                                                Serial: <span className="font-mono font-bold">{ticket.part_serial.serial_number}</span>
                                                {ticket.part_serial.sold_order && (
                                                    <> · Đơn mua: <span className="font-semibold">{ticket.part_serial.sold_order.order_code}</span></>
                                                )}
                                            </div>
                                            {ticket.part_serial.warranty_expires_at && (
                                                <div className="text-xs text-neutral-600">
                                                    Hạn bảo hành: <span className="font-semibold">{dayjs(ticket.part_serial.warranty_expires_at).format('DD/MM/YYYY')}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {ticket.commissions && ticket.commissions.length > 0 && (
                                        <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
                                            <div className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center justify-between">
                                                <span>Hoa hồng kỹ thuật viên đã ghi nhận</span>
                                                <Link href={route('commissions.index')} className="text-brand-blue hover:underline font-semibold normal-case">
                                                    Xem bảng lương →
                                                </Link>
                                            </div>
                                            <div className="divide-y divide-blue-100">
                                                {ticket.commissions.map((c: any) => (
                                                    <div key={c.id} className="py-1.5 flex items-center justify-between text-xs">
                                                        <div>
                                                            <span className="font-bold text-neutral-900">{c.user?.name || `NV #${c.user_id}`}</span>
                                                            <span className="ml-2 text-neutral-500">({c.role === 'lead' ? 'Trưởng nhóm' : 'KTV'})</span>
                                                        </div>
                                                        <div className="font-mono font-bold text-emerald-700">
                                                            {formatCurrency(c.commission_amount)}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 5: HÌNH ẢNH TIẾP NHẬN */}
                        {activeTab === 'images' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                        <span className="material-symbols-outlined text-[22px]">photo_library</span>
                                    </div>
                                    <h3 className="font-bold text-neutral-900 text-lg">Hình ảnh tiếp nhận thiết bị</h3>
                                </div>
                                <div className="p-6">
                                    {ticket.received_images && ticket.received_images.length > 0 ? (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                            {ticket.received_images.map((img: string, idx: number) => (
                                                <a 
                                                    key={idx} 
                                                    href={img} 
                                                    target="_blank" 
                                                    rel="noreferrer" 
                                                    className="block aspect-square rounded-xl overflow-hidden border border-neutral-200 shadow-sm relative group cursor-pointer bg-neutral-100"
                                                >
                                                    <img src={img} alt="Hình tiếp nhận" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                                        <span className="material-symbols-outlined text-white text-[24px] opacity-0 group-hover:opacity-100 transition-opacity">
                                                            zoom_in
                                                        </span>
                                                    </div>
                                                </a>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-neutral-200 rounded-xl text-neutral-400 bg-neutral-50">
                                            <span className="material-symbols-outlined mb-2 text-[42px] opacity-40">image_not_supported</span>
                                            <p className="text-sm font-medium text-neutral-500">Chưa có hình ảnh tiếp nhận nào</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 6: LỊCH HẸN TẠI NHÀ (ON-SITE) */}
                        {activeTab === 'onsite' && isOnsiteTicketType(ticket.type) && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm shrink-0">
                                            <span className="material-symbols-outlined text-[22px]">calendar_month</span>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-neutral-900 text-lg tracking-tight">Lịch Hẹn Hỗ Trợ Tại Nhà</h3>
                                            <p className="text-xs text-neutral-500 flex items-center gap-1 mt-0.5">
                                                <span className="material-symbols-outlined text-[15px] text-neutral-400">location_on</span>
                                                <span>Địa chỉ:</span>
                                                <span className="font-semibold text-neutral-800">{ticket.onsite_address || ticket.customer?.address || 'Chưa cung cấp'}</span>
                                            </p>
                                        </div>
                                    </div>
                                    {canManageMembers ? (
                                        <Link
                                            href={route('tickets.onsite-tasks.create', ticket.id)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-black hover:bg-neutral-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm self-start sm:self-auto cursor-pointer"
                                        >
                                            <span className="material-symbols-outlined text-[16px]">calendar_add_on</span>
                                            Đăng ký ca đi / Phân công
                                        </Link>
                                    ) : isMember ? (
                                        <Link
                                            href={route('tickets.onsite-tasks.create', ticket.id)}
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-black hover:bg-neutral-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm self-start sm:self-auto cursor-pointer"
                                        >
                                            <span className="material-symbols-outlined text-[16px]">calendar_add_on</span>
                                            Đăng ký ca đi được
                                        </Link>
                                    ) : null}
                                </div>

                                <div className="p-6">
                                    {/* Khối Thời gian khách hàng mong muốn */}
                                    <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-xl mb-6 shadow-2xs">
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 pb-2 border-b border-amber-200/60">
                                            <div className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[18px] text-amber-700">bookmark_star</span>
                                                <h4 className="font-bold text-amber-900 text-sm">Thời gian khách hàng mong muốn</h4>
                                            </div>
                                            <span className="text-[11px] font-semibold text-amber-900 bg-amber-100/90 px-2.5 py-0.5 rounded-full border border-amber-300">
                                                Lịch yêu cầu từ khách
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                                            <div>
                                                <span className="text-amber-800/70 font-medium block mb-0.5">Ngày hẹn mong muốn:</span>
                                                <span className="font-bold text-amber-950 text-sm">
                                                    {ticket.customer_desired_date ? dayjs(ticket.customer_desired_date).format('dddd, DD/MM/YYYY') : 'Khách chưa chọn ngày'}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-amber-800/70 font-medium block mb-0.5">Khung giờ mong muốn:</span>
                                                <span className="font-bold text-amber-950 text-sm font-mono">
                                                    {ticket.customer_desired_time_start ? `${ticket.customer_desired_time_start.substring(0, 5)} – ${ticket.customer_desired_time_end?.substring(0, 5)}` : 'Chưa có giờ'}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-amber-800/70 font-medium block mb-0.5">Địa chỉ hỗ trợ:</span>
                                                <span className="font-semibold text-amber-950">
                                                    {ticket.onsite_address || ticket.customer?.address || 'Chưa cung cấp'}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="text-[11px] text-amber-800/80 mt-2.5 pt-2 border-t border-amber-200/60 italic">
                                            * Kỹ thuật viên thuộc case đăng ký các khung giờ mình có thể đi bên dưới. Trưởng ticket sau khi trao đổi thống nhất với khách sẽ bấm <strong>"Chốt đơn"</strong> để xác nhận ca đi chính thức.
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-[16px] text-neutral-600">format_list_bulleted</span>
                                            <span>Danh sách lượt KTV đăng ký ca đi</span>
                                        </h4>
                                        <span className="text-xs text-neutral-400">
                                            {ticket.onsite_tasks?.length || 0} lượt đăng ký
                                        </span>
                                    </div>

                                    {ticket.onsite_tasks && ticket.onsite_tasks.length > 0 ? (
                                        <div className="divide-y divide-neutral-200">
                                            {ticket.onsite_tasks.map((task: any) => {
                                                const statusCfg = ONSITE_STATUS_CONFIG[task.status] || {
                                                    label: task.status,
                                                    icon: 'schedule',
                                                    className: 'bg-neutral-100 border-neutral-300 text-neutral-800'
                                                };
                                                return (
                                                    <div key={task.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                        <div className="space-y-1.5">
                                                            <div className="flex flex-wrap items-center gap-2.5">
                                                                <span className="inline-flex items-center gap-1.5 font-bold text-neutral-900 text-sm bg-neutral-100 border border-neutral-200 px-3 py-1 rounded-lg">
                                                                    <span className="material-symbols-outlined text-[18px] text-neutral-600">calendar_today</span>
                                                                    {dayjs(task.scheduled_date).format('DD/MM/YYYY')}
                                                                </span>
                                                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-700 bg-neutral-100 border border-neutral-200 px-3 py-1 rounded-lg font-mono">
                                                                    <span className="material-symbols-outlined text-[18px] text-neutral-600">schedule</span>
                                                                    {task.time_slot_start?.substring(0, 5)} – {task.time_slot_end?.substring(0, 5)}
                                                                </span>
                                                                <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider border ${statusCfg.className}`}>
                                                                    <span className="material-symbols-outlined text-[14px]">{statusCfg.icon}</span>
                                                                    {statusCfg.label}
                                                                </span>
                                                            </div>
                                                            <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                                                                <span className="material-symbols-outlined text-[16px] text-neutral-400">person</span>
                                                                <span>KTV đăng ký:</span>
                                                                <span className="font-semibold text-neutral-800">{task.technician?.name || 'Chưa gán'}</span>
                                                                {task.note_internal && <span className="ml-2 italic text-neutral-400">"{task.note_internal}"</span>}
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-2 self-start md:self-auto">
                                                            {/* Nút Chốt đơn cho Trưởng ticket khi task ở trạng thái scheduled */}
                                                            {canManageMembers && task.status === 'scheduled' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleConfirmTask(task)}
                                                                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-black hover:bg-neutral-800 text-white rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
                                                                    title="Chốt đơn cho KTV này sau khi thống nhất với khách"
                                                                >
                                                                    <span className="material-symbols-outlined text-[16px] text-emerald-400">check_circle</span>
                                                                    <span>Chốt đơn</span>
                                                                </button>
                                                            )}

                                                            <Link
                                                                href={route('onsite-tasks.show', task.id)}
                                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-neutral-300 hover:border-black text-neutral-800 hover:text-black rounded-lg text-xs font-semibold transition-all bg-white shadow-sm"
                                                            >
                                                                <span>Xem & Thực hiện</span>
                                                                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                                                            </Link>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="text-center py-10">
                                            <span className="material-symbols-outlined text-4xl text-neutral-300 mb-2">event_busy</span>
                                            <p className="text-neutral-500 font-medium text-xs md:text-sm">Chưa có kỹ thuật viên nào đăng ký ca đi cho đơn này.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 7: LỊCH SỬ XỬ LÝ (LOG) */}
                        {activeTab === 'log' && (
                            <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden flex flex-col min-h-[500px]">
                                <div className="border-b border-neutral-200 p-5 bg-neutral-50/60 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                        <span className="material-symbols-outlined text-[22px]">history</span>
                                    </div>
                                    <h3 className="font-bold text-neutral-900 text-lg">Lịch sử xử lý đơn</h3>
                                </div>
                                <div className="p-6">
                                    <TicketMembersLog ticket={ticket} />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN: Thảo luận nội bộ & Ghi chú (Sidebar - 4 Cols) */}
                    <div className="lg:col-span-4 flex flex-col">
                        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden flex flex-col h-[520px] sticky top-6">
                            <div className="border-b border-neutral-200 p-3.5 bg-neutral-50/70 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-white border border-neutral-200 flex items-center justify-center text-neutral-800 shadow-sm">
                                        <span className="material-symbols-outlined text-[18px]">forum</span>
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-neutral-900 text-sm">Thảo luận nội bộ</h3>
                                        <p className="text-[11px] text-neutral-500">Trao đổi & ghi chú ca xử lý</p>
                                    </div>
                                </div>
                                {messages.length > 0 && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-700 border border-neutral-200">
                                        {messages.length} tin nhắn
                                    </span>
                                )}
                            </div>
                            
                            <div className="flex-1 overflow-hidden flex flex-col">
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
                    </div>

                </div>
            </div>

            {/* Modals */}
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
