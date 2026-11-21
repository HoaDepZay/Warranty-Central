import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import toast from 'react-hot-toast';
import { Head, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';
import TextInput from '@/Components/TextInput';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import QuickAddCustomerModal from '@/Components/QuickAddCustomerModal';

export default function Edit({ ticket, customers, users }: PageProps<{ ticket: any, customers: any[], users: any[] }>) {
    const { t } = useTranslation();
    const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
    
    // Find lead and technicians
    const lead = ticket.users?.find((u: any) => u.pivot.role === 'lead');
    const technicians = ticket.users?.filter((u: any) => u.pivot.role !== 'lead').map((u: any) => u.id) || [];

    const { data, setData, put, processing, errors } = useForm({
        type: ticket.type || 'repair',
        customer_id: ticket.customer_id?.toString() || '',
        device_name: ticket.device_name || '',
        device_serial: ticket.device_serial || '',
        condition_received: ticket.condition_received || '',
        issue_description: ticket.issue_description || '',
        estimated_cost: ticket.estimated_cost?.toString() || '',
        lead_id: lead ? lead.id.toString() : '',
        technician_ids: technicians,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        put(route('tickets.update', ticket.id), {
            onSuccess: () => {
                toast.success('Đã cập nhật thông tin phiếu thành công!');
            }
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Chỉnh sửa: ${ticket.ticket_code}`} />

            <div className="max-w-[1400px] mx-auto pb-16">
                {/* Header */}
                <div className="mb-8 flex items-center gap-4">
                    <div className="bg-brand-blue/10 p-3 rounded-2xl text-brand-blue">
                        <span className="material-symbols-outlined text-[32px]">edit_document</span>
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-brand-navy">Sửa thông tin phiếu</h2>
                        <p className="text-brand-lavender font-medium mt-1">{ticket.ticket_code}</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* Cột trái: Thông tin chính */}
                    <div className="lg:col-span-8 flex flex-col gap-8">
                        
                        {/* Device Info Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                                <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                                    <span className="material-symbols-outlined text-[24px]">smartphone</span>
                                </div>
                                <h3 className="font-bold text-brand-navy text-xl">Thông tin thiết bị</h3>
                            </div>
                            
                            <div className="p-8 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <InputLabel value="Loại Đơn" className="text-brand-navy uppercase tracking-wide mb-2" />
                                        <SelectInput 
                                            value={data.type}
                                            onChange={(val) => setData('type', String(val))}
                                            options={[
                                                { value: 'repair', label: 'Sửa chữa' },
                                                { value: 'warranty', label: 'Bảo hành' },
                                                { value: 'on-site', label: 'Tại nhà' },
                                            ]}
                                            className="w-full text-brand-navy"
                                        />
                                        <InputError message={errors.type} className="mt-2" />
                                    </div>
                                    
                                    <div>
                                        <InputLabel value="Thiết bị (Tên / Model)" className="text-brand-navy uppercase tracking-wide mb-2" />
                                        <TextInput 
                                            type="text" 
                                            value={data.device_name}
                                            onChange={e => setData('device_name', e.target.value)}
                                            placeholder="VD: iPhone 14 Pro Max 256GB"
                                            className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-brand-blue focus:ring-brand-blue/10 transition-all text-brand-navy font-medium"
                                        />
                                        <InputError message={errors.device_name} className="mt-2" />
                                    </div>
                                </div>

                                <div>
                                    <InputLabel value="Số Serial / IMEI (Tùy chọn)" className="text-brand-navy uppercase tracking-wide mb-2" />
                                    <TextInput 
                                        type="text" 
                                        value={data.device_serial}
                                        onChange={e => setData('device_serial', e.target.value)}
                                        placeholder="Ghi nhận số S/N hoặc IMEI để tránh nhầm lẫn thiết bị"
                                        className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-brand-blue focus:ring-brand-blue/10 transition-all text-brand-navy font-medium"
                                    />
                                    <InputError message={errors.device_serial} className="mt-2" />
                                </div>

                                <div>
                                    <InputLabel value="Mô tả lỗi (Khách báo)" className="text-brand-navy uppercase tracking-wide mb-2" />
                                    <textarea 
                                        value={data.issue_description}
                                        onChange={e => setData('issue_description', e.target.value)}
                                        placeholder="Mô tả chi tiết triệu chứng lỗi của máy..."
                                        rows={4}
                                        className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 transition-all text-brand-navy font-medium resize-y"
                                    ></textarea>
                                    <InputError message={errors.issue_description} className="mt-2" />
                                </div>

                                <div>
                                    <InputLabel value="Tình trạng tiếp nhận" className="text-brand-navy uppercase tracking-wide mb-2" />
                                    <textarea 
                                        value={data.condition_received}
                                        onChange={e => setData('condition_received', e.target.value)}
                                        placeholder="Ghi chú ngoại hình lúc nhận (Trầy xước viền, cấn góc, nứt kính lưng...)"
                                        rows={3}
                                        className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 transition-all text-brand-navy font-medium resize-y"
                                    ></textarea>
                                    <InputError message={errors.condition_received} className="mt-2" />
                                </div>
                            </div>
                        </div>

                    </div>

                    {/* Cột phải: Khách hàng và Điều phối */}
                    <div className="lg:col-span-4 flex flex-col gap-8">
                        
                        {/* Customer Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
                            <div className="border-b border-slate-100 p-6 bg-brand-peach/10 flex justify-between items-center rounded-t-2xl">
                                <div className="flex items-center gap-3">
                                    <div className="bg-white p-2 rounded-xl text-brand-rose shadow-sm">
                                        <span className="material-symbols-outlined text-[24px]">person</span>
                                    </div>
                                    <h3 className="font-bold text-brand-navy text-xl">Khách hàng</h3>
                                </div>
                                <button 
                                    type="button" 
                                    onClick={() => setIsAddCustomerOpen(true)}
                                    className="text-brand-rose text-sm font-bold hover:bg-brand-rose/10 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                                >
                                    <span className="material-symbols-outlined text-[18px]">add</span> Mới
                                </button>
                            </div>
                            
                            <div className="p-6">
                                <SelectInput 
                                    value={data.customer_id}
                                    onChange={val => setData('customer_id', val.toString())}
                                    options={[
                                        { value: '', label: '-- Chọn Khách Hàng --' },
                                        ...customers.map(c => ({ value: c.id.toString(), label: `${c.name} (${c.phone})` }))
                                    ]}
                                    className="w-full text-brand-navy"
                                />
                                <InputError message={errors.customer_id} className="mt-2" />
                            </div>
                        </div>

                        {/* Routing Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3 rounded-t-2xl">
                                <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                                    <span className="material-symbols-outlined text-[24px]">engineering</span>
                                </div>
                                <h3 className="font-bold text-brand-navy text-xl">Báo giá</h3>
                            </div>
                            
                            <div className="p-6 space-y-6">

                                <div>
                                    <InputLabel value="Báo giá dự kiến ban đầu (VNĐ)" className="text-brand-navy uppercase tracking-wide mb-2" />
                                    <TextInput 
                                        type="number" 
                                        value={data.estimated_cost}
                                        onChange={e => setData('estimated_cost', e.target.value)}
                                        placeholder="Có thể bỏ trống nếu chưa kiểm tra"
                                        className="w-full px-4 py-3 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-brand-blue focus:ring-brand-blue/10 transition-all text-brand-navy font-medium"
                                    />
                                    <InputError message={errors.estimated_cost} className="mt-2" />
                                </div>
                            </div>
                        </div>

                        {/* Submit Button */}
                        <div className="mt-4 sticky top-[100px]">
                            <button 
                                type="submit" 
                                disabled={processing}
                                className="w-full py-4 bg-brand-blue text-white rounded-2xl font-bold hover:bg-brand-navy hover:shadow-lg hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:hover:translate-y-0 flex items-center justify-center gap-3 text-lg"
                            >
                                {processing ? (
                                    <>
                                        <span className="material-symbols-outlined animate-spin text-[24px]">autorenew</span>
                                        ĐANG XỬ LÝ...
                                    </>
                                ) : (
                                    <>
                                        <span className="material-symbols-outlined text-[24px]">save</span>
                                        CẬP NHẬT
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </form>

            </div>

            <QuickAddCustomerModal 
                isOpen={isAddCustomerOpen}
                onClose={() => setIsAddCustomerOpen(false)}
            />
        </AuthenticatedLayout>
    );
}
