import React from 'react';
import TicketStatusStepper from './TicketStatusStepper';

interface TicketInfoTabProps {
    ticket: any;
    canManageMembers: boolean;
    canManageParts?: boolean;
    setIsAddMemberModalOpen: (open: boolean) => void;
    setIsAddPartModalOpen: (open: boolean) => void;
    handleRemovePart: (partId: number) => void;
    handleRemoveMember: (userId: number) => void;
}

export default function TicketInfoTab({ 
    ticket, 
    canManageMembers, 
    canManageParts = false,
    setIsAddMemberModalOpen, 
    setIsAddPartModalOpen, 
    handleRemovePart, 
    handleRemoveMember 
}: TicketInfoTabProps) {
    return (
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
                        {canManageParts && ticket.status !== 'completed' && ticket.status !== 'returned' && ticket.status !== 'cancelled' && (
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
                                                {canManageParts && (
                                                    <button 
                                                        className="text-slate-400 hover:text-brand-rose hover:bg-brand-rose/10 p-2.5 rounded-xl transition-colors"
                                                        onClick={() => handleRemovePart(part.id)}
                                                        title="Xóa linh kiện"
                                                    >
                                                        <span className="material-symbols-outlined text-[20px]">delete</span>
                                                    </button>
                                                )}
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
                                ? 'bg-teal-50 text-teal-700 border-teal-200' 
                                : (ticket.type === 'on-site' || ticket.type === 'on_site' || ticket.type === 'onsite')
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}>
                                <span className="material-symbols-outlined text-[20px]">
                                    {ticket.type === 'warranty' ? 'verified_user' : (ticket.type === 'on-site' || ticket.type === 'on_site' || ticket.type === 'onsite') ? 'home_pin' : 'build'}
                                </span>
                                {ticket.type === 'warranty' ? 'Bảo hành' : (ticket.type === 'on-site' || ticket.type === 'on_site' || ticket.type === 'onsite') ? 'Hỗ trợ tại nhà' : 'Sửa chữa'}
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
    );
}
