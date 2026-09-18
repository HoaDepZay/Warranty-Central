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
    const { data: memberData, setData: setMemberData, post: postMember, processing: memberProcessing, errors: memberErrors, reset: resetMember } = useForm({
        user_ids: [] as number[],
    });

    // Add part modal state
    const [isAddPartModalOpen, setIsAddPartModalOpen] = useState(false);
    const { data: partData, setData: setPartData, post: postPart, processing: partProcessing, errors: partErrors, reset: resetPart, transform } = useForm({
        part_id: '',
        quantity: 1,
        price: 0 as number | string,
    });

    transform((data) => {
        let finalPrice = data.price;
        if (finalPrice === '' || isNaN(Number(finalPrice))) {
            const selected = availableParts.find(p => String(p.id) === String(data.part_id));
            finalPrice = selected ? selected.price : 0;
        }
        return {
            ...data,
            price: Number(finalPrice)
        };
    });

    const [messages, setMessages] = useState<any[]>(ticket.messages || []);
    const [chatInput, setChatInput] = useState('');
    const [isSending, setIsSending] = useState(false);

    const handleAddMember: React.FormEventHandler = (e) => {
        e.preventDefault();
        postMember(route('tickets.members.store', ticket.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsAddMemberModalOpen(false);
                resetMember();
                toast.success('Đã thêm thành viên thành công!');
            },
            onError: (errors) => {
                toast.error(errors.message || 'Có lỗi xảy ra, vui lòng kiểm tra lại quyền của bạn.');
            }
        });
    };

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

    // Tính toán quyền chat
    const isMember = ticket.users?.some((u: any) => u.id === auth.user.id);
    const isAdmin = auth.user.role === 'admin';
    const isLead = ticket.users?.some((u: any) => u.id === auth.user.id && u.pivot?.role === 'lead');
    const canManageMembers = isAdmin || isLead;
    const canChat = isMember || isAdmin;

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

    const handleAddPart = (e: React.FormEvent) => {
        e.preventDefault();
        postPart(route('tickets.parts.store', ticket.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsAddPartModalOpen(false);
                resetPart();
                toast.success('Đã thêm linh kiện thành công!');
            },
            onError: () => {
                toast.error('Vui lòng kiểm tra lại thông tin linh kiện.');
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
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* LEFT COLUMN - Main Content */}
                    <div className="lg:col-span-8 space-y-8">
                        
                        {/* Stepper */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                            <TicketStatusStepper status={ticket.status} />
                        </div>

                        {/* Device & Issue */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                                <div className="bg-brand-blue/10 p-2.5 rounded-xl text-brand-blue">
                                    <span className="material-symbols-outlined text-[24px]">smartphone</span>
                                </div>
                                <h3 className="font-bold text-brand-navy text-xl">Thiết bị & Tình trạng</h3>
                            </div>
                            <div className="p-8 space-y-8">
                                <div className="flex flex-col md:flex-row gap-8">
                                    <div className="flex-1">
                                        <span className="text-brand-lavender text-xs font-bold uppercase tracking-wider block mb-2">Tên thiết bị / Model</span>
                                        <div className="font-bold text-xl text-brand-navy">{ticket.device_name}</div>
                                    </div>
                                    <div className="flex-1">
                                        <span className="text-brand-lavender text-xs font-bold uppercase tracking-wider block mb-2">Số Serial / IMEI</span>
                                        {ticket.device_serial ? (
                                            <div className="inline-block bg-slate-100 text-brand-navy px-4 py-2 rounded-xl font-mono text-base border border-slate-200 font-semibold shadow-sm">
                                                {ticket.device_serial}
                                            </div>
                                        ) : (
                                            <div className="text-slate-400 italic">Không có</div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="bg-brand-rose/5 rounded-2xl p-6 border border-brand-rose/10">
                                        <span className="flex items-center gap-2 text-brand-rose font-bold text-sm mb-3">
                                            <span className="material-symbols-outlined text-[20px]">report</span>
                                            Lỗi khách báo
                                        </span>
                                        <p className="text-brand-navy leading-relaxed text-base">{ticket.issue_description}</p>
                                    </div>
                                    <div className="bg-brand-peach/10 rounded-2xl p-6 border border-brand-peach/20">
                                        <span className="flex items-center gap-2 text-[#E26645] font-bold text-sm mb-3">
                                            <span className="material-symbols-outlined text-[20px]">visibility</span>
                                            Tình trạng lúc nhận
                                        </span>
                                        <p className="text-brand-navy leading-relaxed text-base">{ticket.condition_received || 'Không có ghi chú đặc biệt'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Parts */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                                        <span className="material-symbols-outlined text-[24px]">build_circle</span>
                                    </div>
                                    <h3 className="font-bold text-brand-navy text-xl">Vật tư & Linh kiện</h3>
                                </div>
                                {ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                                    <button 
                                        className="text-white bg-brand-blue hover:bg-brand-blue/90 text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
                                        onClick={() => setIsAddPartModalOpen(true)}
                                    >
                                        <span className="material-symbols-outlined text-[20px]">add</span> 
                                        Thêm linh kiện
                                    </button>
                                )}
                            </div>
                            
                            {ticket.parts && ticket.parts.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-base border-collapse">
                                        <thead>
                                            <tr className="border-b border-slate-200 bg-slate-50/50 text-brand-lavender">
                                                <th className="p-5 font-bold uppercase text-xs tracking-wider">Tên linh kiện</th>
                                                <th className="p-5 font-bold uppercase text-xs tracking-wider text-center">SL</th>
                                                <th className="p-5 font-bold uppercase text-xs tracking-wider text-right">Đơn giá</th>
                                                <th className="p-5 font-bold uppercase text-xs tracking-wider text-right">Thành tiền</th>
                                                <th className="p-5"></th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {ticket.parts.map((part: any) => (
                                                <tr key={part.id} className="hover:bg-slate-50 transition-colors">
                                                    <td className="p-5 text-brand-navy font-semibold">{part.name}</td>
                                                    <td className="p-5 text-center">
                                                        <span className="bg-slate-100 text-brand-navy px-4 py-1.5 rounded-full text-sm font-bold border border-slate-200 shadow-sm">{part.pivot.quantity}</span>
                                                    </td>
                                                    <td className="p-5 text-right text-brand-lavender font-medium">{new Intl.NumberFormat('vi-VN').format(part.pivot.price)} ₫</td>
                                                    <td className="p-5 text-right font-bold text-brand-navy">{new Intl.NumberFormat('vi-VN').format(part.pivot.price * part.pivot.quantity)} ₫</td>
                                                    <td className="p-5 text-right">
                                                        <button 
                                                            className="text-slate-400 hover:text-brand-rose hover:bg-brand-rose/10 p-2.5 rounded-xl transition-colors"
                                                            onClick={() => handleRemovePart(part.id)}
                                                        >
                                                            <span className="material-symbols-outlined text-[20px]">delete</span>
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center p-12 text-slate-400 bg-white text-base flex flex-col items-center">
                                    <div className="bg-slate-50 p-5 rounded-full mb-4 border border-slate-100">
                                        <span className="material-symbols-outlined text-[48px] text-slate-300">inventory_2</span>
                                    </div>
                                    <span className="font-medium text-brand-lavender">Chưa có linh kiện nào được sử dụng.</span>
                                </div>
                            )}

                            {/* Totals */}
                            <div className="bg-slate-50 border-t border-slate-200 p-8 flex flex-col md:flex-row justify-between items-center gap-6">
                                <div className="flex gap-10 text-slate-500 text-base font-medium w-full md:w-auto justify-between md:justify-start">
                                    <div className="flex flex-col gap-1.5">
                                        <span className="uppercase text-xs font-bold tracking-wider">Tiền linh kiện</span>
                                        <span className="text-brand-navy text-xl font-bold">{new Intl.NumberFormat('vi-VN').format(
                                            ticket.parts?.reduce((sum: number, p: any) => sum + (p.pivot.price * p.pivot.quantity), 0) || 0
                                        )} ₫</span>
                                    </div>
                                    <div className="w-px bg-slate-200"></div>
                                    <div className="flex flex-col gap-1.5">
                                        <span className="uppercase text-xs font-bold tracking-wider">Phí dịch vụ</span>
                                        <span className="text-brand-navy text-xl font-bold">{new Intl.NumberFormat('vi-VN').format(ticket.service_fee)} ₫</span>
                                    </div>
                                </div>
                                <div className="text-right w-full md:w-auto bg-brand-blue/10 px-8 py-4 rounded-2xl border border-brand-blue/20 shadow-sm">
                                    <div className="text-brand-blue text-sm font-bold uppercase tracking-widest mb-1">Tổng thanh toán</div>
                                    <div className="text-4xl font-black text-brand-blue drop-shadow-sm">{new Intl.NumberFormat('vi-VN').format(ticket.actual_cost)} ₫</div>
                                </div>
                            </div>
                        </div>

                        {/* Images */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                                <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                                    <span className="material-symbols-outlined text-[24px]">photo_library</span>
                                </div>
                                <h3 className="font-bold text-brand-navy text-xl">Hình ảnh tiếp nhận</h3>
                            </div>
                            <div className="p-8">
                                {ticket.received_images && ticket.received_images.length > 0 ? (
                                    <div className="flex flex-wrap gap-5">
                                        {ticket.received_images.map((img: string, idx: number) => (
                                            <a key={idx} href={img} target="_blank" rel="noreferrer" className="block w-40 h-40 md:w-48 md:h-48 rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative group cursor-pointer">
                                                <img src={img} alt="Hình tiếp nhận" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out" />
                                                <div className="absolute inset-0 bg-brand-navy/0 group-hover:bg-brand-navy/30 transition-colors duration-300 flex items-center justify-center">
                                                    <div className="bg-white/90 p-3 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-50 group-hover:scale-100">
                                                        <span className="material-symbols-outlined text-brand-navy text-[24px] block">zoom_in</span>
                                                    </div>
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 bg-slate-50/50">
                                        <span className="material-symbols-outlined mb-3 text-[48px] opacity-50">image_not_supported</span>
                                        <p className="text-base font-medium">Chưa có hình ảnh</p>
                                    </div>
                                )}
                            </div>
                        </div>



                    </div>

                    {/* RIGHT COLUMN - Sidebar */}
                    <div className="lg:col-span-4 space-y-8">
                        
                        {/* Customer Profile */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden sticky top-[100px]">
                            <div className="p-8 flex flex-col items-center text-center border-b border-slate-100 bg-gradient-to-b from-brand-peach/10 to-white relative">
                                <div className="w-28 h-28 bg-white text-brand-rose rounded-full flex items-center justify-center text-5xl font-black mb-5 shadow-md border-4 border-white">
                                    {ticket.customer?.name?.charAt(0)}
                                </div>
                                <h3 className="text-2xl font-bold text-brand-navy mb-2">{ticket.customer?.name}</h3>
                                <span className="bg-brand-navy text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm">Khách hàng</span>
                            </div>
                            <div className="p-8 space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="bg-brand-lavender/10 p-3 rounded-xl text-brand-blue shrink-0 shadow-sm border border-brand-lavender/20">
                                        <span className="material-symbols-outlined text-[24px]">call</span>
                                    </div>
                                    <div className="mt-1">
                                        <div className="text-xs text-brand-lavender font-bold uppercase tracking-wider mb-1">Số điện thoại</div>
                                        <div className="font-bold text-lg text-brand-navy">{ticket.customer?.phone}</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="bg-brand-lavender/10 p-3 rounded-xl text-brand-blue shrink-0 shadow-sm border border-brand-lavender/20">
                                        <span className="material-symbols-outlined text-[24px]">mail</span>
                                    </div>
                                    <div className="mt-1">
                                        <div className="text-xs text-brand-lavender font-bold uppercase tracking-wider mb-1">Email</div>
                                        <div className="font-semibold text-base text-brand-navy">{ticket.customer?.email || <span className="text-slate-400 italic font-normal">Chưa cập nhật</span>}</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-4">
                                    <div className="bg-brand-lavender/10 p-3 rounded-xl text-brand-blue shrink-0 shadow-sm border border-brand-lavender/20">
                                        <span className="material-symbols-outlined text-[24px]">location_on</span>
                                    </div>
                                    <div className="mt-1">
                                        <div className="text-xs text-brand-lavender font-bold uppercase tracking-wider mb-1">Địa chỉ</div>
                                        <div className="font-semibold text-base text-brand-navy leading-relaxed">{ticket.customer?.address || <span className="text-slate-400 italic font-normal">Chưa cập nhật</span>}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Ticket Info */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                                <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                                    <span className="material-symbols-outlined text-[24px]">info</span>
                                </div>
                                <h3 className="font-bold text-brand-navy text-xl">Thông tin quản lý</h3>
                            </div>
                            <div className="p-8 space-y-8">
                                <div>
                                    <div className="text-xs text-brand-lavender font-bold uppercase tracking-wider mb-3">Phân loại đơn</div>
                                    <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold border shadow-sm ${
                                        ticket.type === 'warranty' 
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                                        : 'bg-brand-peach/20 text-brand-rose border-brand-rose/20'
                                    }`}>
                                        <span className="material-symbols-outlined text-[20px]">
                                            {ticket.type === 'warranty' ? 'verified_user' : 'build'}
                                        </span>
                                        {ticket.type === 'warranty' ? 'Bảo hành chính hãng' : 'Dịch vụ sửa chữa'}
                                    </span>
                                </div>
                                
                                <div className="w-full h-px bg-slate-100"></div>

                                <div>
                                    <div className="text-xs text-brand-lavender font-bold uppercase tracking-wider mb-4">Nhân viên phụ trách</div>
                                    {ticket.users && ticket.users.length > 0 ? (
                                        <div className="flex flex-col gap-3">
                                            {ticket.users.map((user: any) => (
                                                <div key={user.id} className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-2 rounded-xl shadow-sm">
                                                    <div className="w-10 h-10 bg-brand-blue text-white rounded-lg flex items-center justify-center text-base font-bold">
                                                        {user.name.charAt(0)}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-base font-semibold text-brand-navy">{user.name}</div>
                                                        <div className="text-xs font-semibold text-slate-500 mt-0.5">
                                                            {user.pivot?.role === 'lead' ? (
                                                                <span className="text-brand-rose bg-brand-peach/20 px-2 py-0.5 rounded uppercase">Trưởng ticket</span>
                                                            ) : (
                                                                <span className="text-brand-lavender bg-brand-lavender/10 px-2 py-0.5 rounded uppercase">Nhân viên xử lý</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {canManageMembers && (
                                                        <button 
                                                            onClick={() => handleRemoveMember(user.id)}
                                                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                            title="Xóa thành viên"
                                                        >
                                                            <span className="material-symbols-outlined">person_remove</span>
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-sm text-slate-500 italic flex items-center gap-2 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                            <span className="material-symbols-outlined text-[20px]">person_off</span>
                                            Chưa có nhân viên nào được phân công.
                                        </div>
                                    )}

                                    {canManageMembers && (
                                        <button
                                            onClick={() => setIsAddMemberModalOpen(true)}
                                            className="mt-4 w-full border-2 border-dashed border-slate-200 hover:border-brand-blue/50 hover:bg-brand-blue/5 text-slate-500 hover:text-brand-blue font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                                        >
                                            <span className="material-symbols-outlined">person_add</span>
                                            Thêm nhân viên
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    </div>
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
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[700px]">
                        <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                            <div className="bg-brand-blue/10 p-2.5 rounded-xl text-brand-blue">
                                <span className="material-symbols-outlined text-[24px]">history</span>
                            </div>
                            <h3 className="font-bold text-brand-navy text-xl">Lịch sử xử lý đơn</h3>
                        </div>
                        <div className="flex-1 overflow-y-auto bg-slate-50/30">
                            <TicketMembersLog ticket={ticket} />
                        </div>
                    </div>
                )}
            </div>

            <Modal show={isAddMemberModalOpen} onClose={() => setIsAddMemberModalOpen(false)}>
                <form onSubmit={handleAddMember} className="p-8">
                    <h2 className="text-2xl font-bold text-brand-navy mb-6 flex items-center gap-3">
                        <span className="material-symbols-outlined text-brand-blue text-[28px]">group_add</span>
                        Thêm thành viên xử lý
                    </h2>

                    <div className="mb-6">
                        <InputLabel value="Chọn nhân viên" className="text-brand-navy font-semibold mb-2" />
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                            {availableUsers.filter(u => !ticket.users?.find((existing: any) => existing.id === u.id)).map(u => (
                                <label key={u.id} className="flex items-center gap-3 p-3 border border-slate-100 rounded-xl hover:bg-slate-50 cursor-pointer">
                                    <Checkbox 
                                        checked={memberData.user_ids.includes(u.id)}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setMemberData('user_ids', [...memberData.user_ids, u.id]);
                                            } else {
                                                setMemberData('user_ids', memberData.user_ids.filter(id => id !== u.id));
                                            }
                                        }}
                                    />
                                    <span className="font-semibold text-brand-navy">{u.name}</span>
                                    <span className="text-sm text-slate-500">
                                        ({u.role === 'admin' ? 'Quản lý' : u.role === 'technician' ? 'Kỹ thuật viên' : 'Tiếp tân'})
                                    </span>
                                </label>
                            ))}
                            {availableUsers.filter(u => !ticket.users?.find((existing: any) => existing.id === u.id)).length === 0 && (
                                <div className="text-center text-slate-500 p-4 bg-slate-50 rounded-xl border border-slate-100">
                                    Không có nhân viên nào khả dụng để thêm.
                                </div>
                            )}
                        </div>
                        <InputError message={memberErrors.user_ids} className="mt-2" />
                    </div>

                    <div className="flex justify-end gap-4 border-t border-slate-100 pt-6">
                        <button 
                            type="button" 
                            className="px-6 py-2.5 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                            onClick={() => {
                                setIsAddMemberModalOpen(false);
                                resetMember();
                            }}
                        >
                            Hủy bỏ
                        </button>
                        <button 
                            type="submit"
                            disabled={memberProcessing || memberData.user_ids.length === 0}
                            className="px-6 py-2.5 rounded-xl font-semibold bg-brand-blue text-white hover:bg-brand-blue/90 disabled:opacity-50 transition-all shadow-sm flex items-center gap-2"
                        >
                            {memberProcessing ? (
                                <>
                                    <span className="material-symbols-outlined animate-spin text-[20px]">autorenew</span>
                                    Đang xử lý...
                                </>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined text-[20px]">add_circle</span>
                                    Thêm vào đơn
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal show={isAddPartModalOpen} onClose={() => setIsAddPartModalOpen(false)}>
                <form onSubmit={handleAddPart} className="p-8">
                    <h2 className="text-2xl font-bold text-brand-navy mb-6 flex items-center gap-3">
                        <span className="material-symbols-outlined text-brand-blue text-[28px]">extension</span>
                        Thêm linh kiện
                    </h2>

                    <div className="mb-6">
                        <InputLabel htmlFor="part_id" value="Chọn linh kiện từ kho" className="text-brand-navy font-semibold mb-2" />
                        <SelectInput
                            id="part_id"
                            options={availableParts.map(p => {
                                const stock = p.warehouses?.reduce((sum: number, w: any) => sum + w.pivot.stock, 0) || 0;
                                return {
                                    value: p.id,
                                    label: `${p.name} - ${new Intl.NumberFormat('vi-VN').format(p.price)} đ (Tồn: ${stock})`
                                };
                            })}
                            value={partData.part_id}
                            onChange={(val) => {
                                const partIdStr = String(val);
                                const selected = availableParts.find(p => String(p.id) === partIdStr);
                                setPartData({
                                    ...partData,
                                    part_id: partIdStr,
                                    price: selected ? selected.price : ''
                                });
                            }}
                            placeholder="Tìm kiếm linh kiện..."
                        />
                        <InputError message={partErrors.part_id} className="mt-2" />
                    </div>

                    <div className="mb-6">
                        <InputLabel htmlFor="quantity" value="Số lượng sử dụng" className="text-brand-navy font-semibold mb-2" />
                        <TextInput
                            id="quantity"
                            type="number"
                            min="1"
                            className="block w-full rounded-xl border-slate-200 focus:border-brand-blue focus:ring-brand-blue/20"
                            value={partData.quantity}
                            onChange={(e) => setPartData('quantity', parseInt(e.target.value) || 1)}
                            required
                        />
                        <InputError message={partErrors.quantity} className="mt-2" />
                    </div>

                    <div className="mb-8">
                        <InputLabel htmlFor="price" value="Đơn giá (VNĐ) - Bỏ trống để dùng giá mặc định" className="text-brand-navy font-semibold mb-2" />
                        <TextInput
                            id="price"
                            type="number"
                            min="0"
                            className="block w-full rounded-xl border-slate-200 focus:border-brand-blue focus:ring-brand-blue/20"
                            value={partData.price}
                            onChange={(e) => setPartData('price', e.target.value ? parseInt(e.target.value) : '')}
                        />
                        <InputError message={partErrors.price} className="mt-2" />
                    </div>

                    <div className="flex justify-end gap-4 border-t border-slate-100 pt-6">
                        <button 
                            type="button" 
                            className="px-6 py-2.5 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                            onClick={() => setIsAddPartModalOpen(false)}
                        >
                            Hủy bỏ
                        </button>
                        <button 
                            type="submit"
                            disabled={partProcessing || !partData.part_id}
                            className="px-6 py-2.5 rounded-xl font-semibold bg-brand-blue text-white hover:bg-brand-blue/90 disabled:opacity-50 transition-all shadow-sm flex items-center gap-2"
                        >
                            {partProcessing ? (
                                <>
                                    <span className="material-symbols-outlined animate-spin text-[20px]">autorenew</span>
                                    Đang xử lý...
                                </>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined text-[20px]">add_circle</span>
                                    Thêm vào đơn
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
