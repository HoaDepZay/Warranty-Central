import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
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
import Swal from 'sweetalert2';

export default function Show({ ticket, availableParts, availableUsers, auth }: PageProps<{ ticket: any, availableParts: any[], availableUsers: any[] }>) {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<'info' | 'chat' | 'log'>('info');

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

    // Tính toán quyền chat
    const isMember = ticket.users?.some((u: any) => u.id === auth.user.id);
    const isAdmin = auth.user.role === 'admin';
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
            await axios.post(route('tickets.messages.store', ticket.id), {
                message: text,
            });
            // Server sẽ broadcast qua WebSocket cho các thành viên khác
            // Tin nhắn của mình đã hiện rồi nên không cần làm gì thêm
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
            confirmButtonColor: '#10b981', // success-mint
            cancelButtonColor: '#ef4444', // error-rose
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
            confirmButtonColor: '#ef4444', // error-rose
            cancelButtonColor: '#64748b', // secondary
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

            <div className="flex flex-col h-[calc(100vh-100px)]">
                {/* Header (Cố định ở trên) */}
                <div className="flex justify-between items-start mb-6 shrink-0">
                    <div>
                        <h2 className="font-headline-lg text-on-surface">Đơn {ticket.ticket_code}</h2>
                        <div className="flex gap-2 text-secondary mt-1 text-sm">
                            <span>{ticket.customer?.name} - {ticket.customer?.phone}</span>
                            <span>•</span>
                            <span>{dayjs(ticket.created_at).format('DD/MM/YYYY HH:mm')}</span>
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button className="px-5 py-2.5 border border-surface-border font-medium text-sm text-on-surface rounded-lg hover:bg-surface-variant transition-colors shadow-sm">
                            In phiếu
                        </button>
                        {ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                            <div className="w-56">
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
                                placeholder="Mới nhận"
                            />
                        </div>
                        )}
                    </div>
                </div>

                {/* Tabs Row (Giao diện hiện đại) */}
                <div className="flex border-b border-surface-border mb-6 shrink-0 gap-2">
                    <button 
                        className={`flex items-center py-3 px-8 text-sm font-bold transition-all duration-200 border-b-2 rounded-t-lg ${activeTab === 'info' ? 'text-primary border-primary bg-primary/10 shadow-inner' : 'text-secondary border-transparent hover:text-on-surface hover:bg-surface-variant'}`}
                        onClick={() => setActiveTab('info')}
                    >
                        <span className="material-symbols-outlined text-[18px] mr-2">info</span>
                        Thông tin chi tiết
                    </button>
                    <button 
                        className={`flex items-center py-3 px-8 text-sm font-bold transition-all duration-200 border-b-2 rounded-t-lg ${activeTab === 'chat' ? 'text-indigo-600 border-indigo-600 bg-indigo-50 shadow-inner' : 'text-secondary border-transparent hover:text-on-surface hover:bg-surface-variant'}`}
                        onClick={() => setActiveTab('chat')}
                    >
                        <span className="material-symbols-outlined text-[18px] mr-2">forum</span>
                        Thảo luận nội bộ
                    </button>
                    <button 
                        className={`flex items-center py-3 px-8 text-sm font-bold transition-all duration-200 border-b-2 rounded-t-lg ${activeTab === 'log' ? 'text-amber-600 border-amber-600 bg-amber-50 shadow-inner' : 'text-secondary border-transparent hover:text-on-surface hover:bg-surface-variant'}`}
                        onClick={() => setActiveTab('log')}
                    >
                        <span className="material-symbols-outlined text-[18px] mr-2">history</span>
                        Thành viên & Lịch sử
                    </button>
                </div>

                {/* Tab Content Area (Chiếm toàn bộ không gian còn lại) */}
                <div className="flex-1 overflow-hidden min-h-0">
                    
                    {/* Tab 1: THÔNG TIN CHI TIẾT */}
                    {activeTab === 'info' && (
                        <div className="h-full overflow-y-auto pr-2 space-y-6 pb-10">
                            {/* Trạng thái - Mở rộng full màn hình */}
                            <TicketStatusStepper status={ticket.status} />

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {/* Thông tin khách hàng */}
                                <div className="bg-surface-container-lowest border-t-4 border-t-blue-400 shadow-md rounded-2xl p-6">
                                    <h3 className="font-headline-sm text-on-surface mb-5 flex items-center">
                                        <span className="material-symbols-outlined mr-2 text-blue-500">person</span>
                                        Thông tin khách hàng
                                    </h3>
                                    <div className="space-y-5 text-sm">
                                        <div>
                                            <span className="text-secondary block mb-1">Họ tên:</span>
                                            <div className="font-bold text-base text-on-surface">{ticket.customer?.name}</div>
                                        </div>
                                        <div>
                                            <span className="text-secondary block mb-1">Số điện thoại:</span>
                                            <div className="font-bold text-base text-on-surface">{ticket.customer?.phone}</div>
                                        </div>
                                        <div>
                                            <span className="text-secondary block mb-1">Email:</span>
                                            <div className="font-medium text-base text-on-surface">{ticket.customer?.email || '-'}</div>
                                        </div>
                                        <div>
                                            <span className="text-secondary block mb-1">Địa chỉ:</span>
                                            <div className="text-on-surface">{ticket.customer?.address || '-'}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Thông tin thiết bị */}
                                <div className="bg-surface-container-lowest border-t-4 border-t-primary shadow-md rounded-2xl p-6">
                                    <h3 className="font-headline-sm text-on-surface mb-5 flex items-center">
                                        <span className="material-symbols-outlined mr-2 text-primary">smartphone</span>
                                        Thiết bị & Tình trạng
                                    </h3>
                                    <div className="space-y-5 text-sm">
                                        <div>
                                            <span className="text-secondary block mb-1">Tên máy / Model:</span>
                                            <div className="font-bold text-base text-on-surface">{ticket.device_name}</div>
                                        </div>
                                        <div>
                                            <span className="text-secondary block mb-1">Số Serial/IMEI:</span>
                                            <div className="font-bold text-base text-on-surface">{ticket.device_serial || '-'}</div>
                                        </div>
                                        <div>
                                            <span className="text-secondary block mb-1">Lỗi khách báo:</span>
                                            <div className="p-4 bg-rose-50 rounded-xl text-rose-800 border border-rose-200 shadow-inner font-medium">
                                                {ticket.issue_description}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-secondary block mb-1">Tình trạng tiếp nhận:</span>
                                            <div className="p-4 bg-amber-50 rounded-xl text-amber-800 border border-amber-200 shadow-inner font-medium">
                                                {ticket.condition_received || 'Không có ghi chú đặc biệt'}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Linh kiện & Chi phí */}
                            <div className="bg-surface-container-lowest border-t-4 border-t-success-mint shadow-md rounded-2xl p-6">
                                <div className="flex justify-between items-center mb-5">
                                    <h3 className="font-headline-sm text-on-surface flex items-center">
                                        <span className="material-symbols-outlined mr-2 text-success-mint">build_circle</span>
                                        Vật tư & Linh kiện sử dụng
                                    </h3>
                                    {ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
                                        <button 
                                            className="text-success-mint text-sm font-bold hover:underline flex items-center bg-success-mint/10 px-4 py-2 rounded-lg transition-colors hover:bg-success-mint/20 border border-success-mint/30"
                                            onClick={() => setIsAddPartModalOpen(true)}
                                        >
                                            <span className="material-symbols-outlined text-[18px] mr-1">add</span> Thêm linh kiện
                                        </button>
                                    )}
                                </div>
                                
                                {ticket.parts && ticket.parts.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm mb-6 border-collapse">
                                            <thead>
                                                <tr className="border-b-2 border-surface-border text-secondary">
                                                    <th className="pb-3 font-medium uppercase text-xs tracking-wider">Tên linh kiện</th>
                                                    <th className="pb-3 font-medium uppercase text-xs tracking-wider text-center">SL</th>
                                                    <th className="pb-3 font-medium uppercase text-xs tracking-wider text-right">Đơn giá</th>
                                                    <th className="pb-3 font-medium uppercase text-xs tracking-wider text-right">Thành tiền</th>
                                                    <th className="pb-3"></th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {ticket.parts.map((part: any) => (
                                                    <tr key={part.id} className="border-b border-surface-border/50 hover:bg-surface-variant/30 transition-colors">
                                                        <td className="py-4 text-on-surface font-medium">{part.name}</td>
                                                        <td className="py-4 text-center">
                                                            <span className="bg-surface-variant px-3 py-1 rounded-full">{part.pivot.quantity}</span>
                                                        </td>
                                                        <td className="py-4 text-right text-secondary">{new Intl.NumberFormat('vi-VN').format(part.pivot.price)} ₫</td>
                                                        <td className="py-4 text-right font-bold text-on-surface">{new Intl.NumberFormat('vi-VN').format(part.pivot.price * part.pivot.quantity)} ₫</td>
                                                        <td className="py-4 text-right">
                                                            <button 
                                                                className="text-error-rose hover:bg-error-rose hover:text-white p-1.5 rounded-md transition-colors border border-transparent hover:border-error-rose"
                                                                onClick={() => handleRemovePart(part.id)}
                                                            >
                                                                <span className="material-symbols-outlined text-[18px]">delete</span>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center p-8 text-secondary bg-surface rounded-xl mb-6 text-sm border border-dashed border-outline-variant">
                                        Chưa có linh kiện nào được dùng cho đơn này.
                                    </div>
                                )}

                                <div className="flex justify-end gap-8 text-sm bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-xl border border-emerald-200 shadow-sm">
                                    <div className="flex flex-col items-end gap-3 text-emerald-800">
                                        <span>Tiền linh kiện:</span>
                                        <span>Phí dịch vụ / Tiền công:</span>
                                        <span className="text-lg text-emerald-950 font-bold mt-2 uppercase tracking-wide">Tổng thanh toán:</span>
                                    </div>
                                    <div className="flex flex-col items-end gap-3 font-medium text-base text-emerald-900">
                                        <span>{new Intl.NumberFormat('vi-VN').format(
                                            ticket.parts?.reduce((sum: number, p: any) => sum + (p.pivot.price * p.pivot.quantity), 0) || 0
                                        )} ₫</span>
                                        <span>{new Intl.NumberFormat('vi-VN').format(ticket.service_fee)} ₫</span>
                                        <span className="text-3xl text-emerald-600 font-extrabold mt-1">{new Intl.NumberFormat('vi-VN').format(ticket.actual_cost)} ₫</span>
                                    </div>
                                </div>
                            </div>

                            {/* Hình ảnh */}
                            <div className="bg-surface-container-lowest border-t-4 border-t-indigo-400 shadow-md rounded-2xl p-6">
                                <h3 className="font-headline-sm text-on-surface mb-5 flex items-center">
                                    <span className="material-symbols-outlined mr-2 text-indigo-500">photo_library</span>
                                    Hình ảnh tiếp nhận
                                </h3>
                                {ticket.received_images && ticket.received_images.length > 0 ? (
                                    <div className="flex flex-wrap gap-4">
                                        {ticket.received_images.map((img: string, idx: number) => (
                                            <div key={idx} className="w-32 h-32 md:w-48 md:h-48 rounded-xl overflow-hidden border border-surface-border shadow-sm">
                                                <a href={img} target="_blank" rel="noreferrer">
                                                    <img src={img} alt="Hình tiếp nhận" className="w-full h-full object-cover hover:scale-110 transition-transform duration-300" />
                                                </a>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-outline-variant rounded-xl text-secondary h-40 bg-surface">
                                        <span className="material-symbols-outlined mb-2 text-[32px] opacity-50">image_not_supported</span>
                                        <p className="text-sm font-medium">Chưa có hình ảnh</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Tab 2: THẢO LUẬN NỘI BỘ (Chat) */}
                    {activeTab === 'chat' && (
                        <div className="h-full bg-surface-container-lowest border border-surface-border shadow-sm rounded-2xl flex flex-col overflow-hidden max-w-4xl mx-auto">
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
                    )}

                    {/* Tab 3: THÀNH VIÊN & LỊCH SỬ LOG */}
                    {activeTab === 'log' && (
                        <div className="h-full bg-surface-container-lowest border border-surface-border shadow-sm rounded-2xl flex flex-col overflow-hidden max-w-4xl mx-auto">
                            <TicketMembersLog ticket={ticket} />
                        </div>
                    )}

                </div>
            </div>

            <Modal show={isAddPartModalOpen} onClose={() => setIsAddPartModalOpen(false)}>
                <form onSubmit={handleAddPart} className="p-6">
                    <h2 className="text-lg font-medium text-on-surface mb-6">
                        Thêm linh kiện sử dụng
                    </h2>

                    <div className="mb-4">
                        <InputLabel htmlFor="part_id" value="Chọn linh kiện" />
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
                            placeholder="Tìm linh kiện..."
                        />
                        <InputError message={partErrors.part_id} className="mt-2" />
                    </div>

                    <div className="mb-4">
                        <InputLabel htmlFor="quantity" value="Số lượng" />
                        <TextInput
                            id="quantity"
                            type="number"
                            min="1"
                            className="mt-1 block w-full"
                            value={partData.quantity}
                            onChange={(e) => setPartData('quantity', parseInt(e.target.value) || 1)}
                            required
                        />
                        <InputError message={partErrors.quantity} className="mt-2" />
                    </div>

                    <div className="mb-6">
                        <InputLabel htmlFor="price" value="Đơn giá (VNĐ) - Bỏ trống sẽ dùng giá gốc" />
                        <TextInput
                            id="price"
                            type="number"
                            min="0"
                            className="mt-1 block w-full"
                            value={partData.price}
                            onChange={(e) => setPartData('price', e.target.value ? parseInt(e.target.value) : '')}
                        />
                        <InputError message={partErrors.price} className="mt-2" />
                    </div>

                    <div className="mt-6 flex justify-end gap-3">
                        <SecondaryButton onClick={() => setIsAddPartModalOpen(false)} type="button">
                            Hủy
                        </SecondaryButton>
                        <PrimaryButton disabled={partProcessing || !partData.part_id}>
                            {partProcessing ? 'Đang thêm...' : 'Thêm linh kiện'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
