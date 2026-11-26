import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import toast from 'react-hot-toast';
import { Head, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';
import TextInput from '@/Components/TextInput';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import QuickAddCustomerModal from '@/Components/QuickAddCustomerModal';
import VietnamAddressSelect from '@/Components/VietnamAddressSelect';
import AppointmentDateTimePicker from '@/Components/AppointmentDateTimePicker';
import dayjs from 'dayjs';

export default function Create({ customers, users }: PageProps<{ customers: any[], users: any[] }>) {
    const { t } = useTranslation();
    const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
    
    // State cho việc hiển thị ảnh preview
    const [receivedImagePreviews, setReceivedImagePreviews] = useState<string[]>([]);
    const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

    const clearClientError = (field: string) => {
        setClientErrors(prev => {
            if (!prev[field]) return prev;
            const updated = { ...prev };
            delete updated[field];
            return updated;
        });
    };

    const handleUseCustomerAddress = () => {
        if (!data.customer_id) {
            toast.error('Vui lòng chọn khách hàng ở cột bên phải trước.');
            return;
        }
        const customer = customers.find(c => c.id.toString() === data.customer_id.toString());
        if (!customer) {
            toast.error('Không tìm thấy thông tin khách hàng.');
            return;
        }
        if (!customer.address || !customer.address.trim()) {
            toast.error(`Khách hàng "${customer.name}" chưa có địa chỉ lưu trên hệ thống.`);
            return;
        }

        setData('onsite_address', customer.address.trim());
        clearClientError('onsite_address');
        toast.success(`Đã điền địa chỉ của khách hàng: ${customer.address.trim()}`);
    };

    const { data, setData, post, processing, errors } = useForm({
        type: 'repair',
        priority: 'medium',
        onsite_address: '',
        scheduled_date: dayjs().add(1, 'day').format('YYYY-MM-DD'),
        time_slot_start: '08:00',
        time_slot_end: '09:00',
        customer_id: '',
        device_name: '',
        device_serial: '',
        condition_received: '',
        issue_description: '',
        estimated_cost: '',
        lead_id: '' as number | string,
        technician_ids: [] as number[],
        received_images_files: [] as File[],
    });

    const handleOnsiteAddressChange = useCallback((addr: string) => {
        setData('onsite_address', addr);
        clearClientError('onsite_address');
    }, []);

    const handleScheduledDateChange = useCallback((d: string) => {
        setData('scheduled_date', d);
    }, []);

    const handleTimeSlotStartChange = useCallback((t: string) => {
        setData('time_slot_start', t);
    }, []);

    const handleTimeSlotEndChange = useCallback((t: string) => {
        setData('time_slot_end', t);
    }, []);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const filesArray = Array.from(e.target.files);
            
            const totalFiles = data.received_images_files.length + filesArray.length;
            if (totalFiles > 5) {
                toast.error('Chỉ được phép chọn tối đa 5 hình ảnh.');
                return;
            }

            const newCombinedFiles = [...data.received_images_files, ...filesArray];
            setData('received_images_files', newCombinedFiles);

            // Generate previews for the newly added files
            const newPreviews = filesArray.map(file => URL.createObjectURL(file));
            setReceivedImagePreviews(prev => [...prev, ...newPreviews]);
        }
        
        // Reset input value so the same file can be selected again if removed
        e.target.value = '';
    };

    const removeImage = (index: number) => {
        const newFiles = [...data.received_images_files];
        newFiles.splice(index, 1);
        setData('received_images_files', newFiles);

        const newPreviews = [...receivedImagePreviews];
        newPreviews.splice(index, 1);
        setReceivedImagePreviews(newPreviews);
    };

    const validate = () => {
        const errs: Record<string, string> = {};

        if (!data.device_name || !data.device_name.trim()) {
            errs.device_name = 'Vui lòng nhập tên thiết bị / model.';
        }

        if (!data.device_serial || !data.device_serial.trim()) {
            errs.device_serial = 'Vui lòng nhập số Serial / IMEI.';
        }

        if (!data.issue_description || !data.issue_description.trim()) {
            errs.issue_description = 'Vui lòng nhập mô tả lỗi (khách báo).';
        }

        if (!data.customer_id) {
            errs.customer_id = 'Vui lòng chọn khách hàng.';
        }

        if (!data.lead_id) {
            errs.lead_id = 'Vui lòng chọn trưởng ticket.';
        }

        if (data.type === 'on-site' && (!data.onsite_address || !data.onsite_address.trim())) {
            errs.onsite_address = 'Vui lòng nhập địa chỉ hỗ trợ tại nhà.';
        }

        setClientErrors(errs);
        return errs;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const errs = validate();
        const errKeys = Object.keys(errs);
        if (errKeys.length > 0) {
            toast.error('Vui lòng nhập đủ thông tin!');
            return;
        }

        // Since we are uploading files, we need to use FormData under the hood
        // Inertia's post handles files automatically if present in the data object
        post(route('tickets.store'));
    };


    return (
        <AuthenticatedLayout>
            <Head title="Tiếp nhận thiết bị" />

            <div className="max-w-[1400px] mx-auto pb-16">
                {/* Header */}
                <div className="mb-8 flex items-center gap-4">
                    <div className="bg-brand-blue/10 p-3 rounded-2xl text-brand-blue">
                        <span className="material-symbols-outlined text-[32px]">assignment_add</span>
                    </div>
                    <div>
                        <h2 className="text-3xl font-bold text-brand-navy">Tiếp nhận máy</h2>
                        <p className="text-brand-lavender font-medium mt-1">Tạo phiếu bảo hành hoặc sửa chữa dịch vụ mới</p>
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
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                                        <InputLabel value="Mức Độ Ưu Tiên" className="text-brand-navy uppercase tracking-wide mb-2" />
                                        <SelectInput 
                                            value={data.priority}
                                            onChange={(val) => setData('priority', String(val))}
                                            options={[
                                                { value: 'low', label: 'Thấp' },
                                                { value: 'medium', label: 'Trung bình' },
                                                { value: 'high', label: 'Cao' },
                                                { value: 'urgent', label: 'Khẩn cấp' },
                                            ]}
                                            className="w-full text-brand-navy"
                                        />
                                        <InputError message={errors.priority} className="mt-2" />
                                    </div>
                                    
                                    <div>
                                        <InputLabel className="text-brand-navy uppercase tracking-wide mb-2 flex items-center gap-1 font-bold text-xs">
                                            <span>Thiết bị (Tên / Model)</span>
                                            <span className="text-red-500 font-bold">*</span>
                                        </InputLabel>
                                        <TextInput 
                                            type="text" 
                                            required
                                            value={data.device_name}
                                            onChange={e => {
                                                setData('device_name', e.target.value);
                                                clearClientError('device_name');
                                            }}
                                            placeholder="VD: iPhone 14 Pro Max 256GB"
                                            className={`w-full px-4 py-3 border rounded-xl bg-slate-50 focus:bg-white focus:border-brand-blue focus:ring-brand-blue/10 transition-all text-brand-navy font-medium ${
                                                (errors.device_name || clientErrors.device_name) ? 'border-red-500 ring-1 ring-red-500 bg-red-50/10' : 'border-slate-200'
                                            }`}
                                        />
                                        <InputError message={errors.device_name || clientErrors.device_name} className="mt-2" />
                                    </div>
                                </div>

                                {data.type === 'on-site' && (
                                    <div className="p-5 bg-neutral-50 border border-neutral-300 rounded-xl space-y-5">
                                        <div className="flex items-center gap-2.5 text-neutral-900 font-bold text-base border-b border-neutral-200 pb-3">
                                            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center shrink-0">
                                                <span className="material-symbols-outlined text-[18px]">home_pin</span>
                                            </div>
                                            <span>Thông tin dịch vụ hỗ trợ tại nhà (On-site)</span>
                                        </div>

                                        {/* Địa chỉ phân cấp Việt Nam */}
                                        <div>
                                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                                <InputLabel value="Địa chỉ khách hàng cần hỗ trợ" className="text-neutral-800 uppercase tracking-wide text-xs font-bold flex items-center gap-1.5" />
                                                <button
                                                    type="button"
                                                    onClick={handleUseCustomerAddress}
                                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-800 hover:text-black bg-white hover:bg-neutral-100 border border-neutral-300 hover:border-black px-2.5 py-1 rounded-lg transition-all shadow-2xs active:scale-95 cursor-pointer"
                                                    title="Điền địa chỉ từ hồ sơ khách hàng đã chọn"
                                                >
                                                    <span className="material-symbols-outlined text-[16px] text-neutral-700">person_pin_circle</span>
                                                    <span>Dùng địa chỉ hiện tại của khách hàng</span>
                                                </button>
                                            </div>
                                            <VietnamAddressSelect
                                                value={data.onsite_address}
                                                onChange={handleOnsiteAddressChange}
                                                placeholder="Số nhà, tên đường, tòa nhà/căn hộ..."
                                            />
                                            <InputError message={errors.onsite_address || clientErrors.onsite_address} className="mt-1" />
                                        </div>

                                        {/* Bộ chọn Ngày và Khung giờ hẹn chuẩn UX/UI */}
                                        <div className="pt-3 border-t border-neutral-200">
                                            <div className="mb-3.5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl shadow-2xs">
                                                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wide">
                                                    <span className="material-symbols-outlined text-[18px] text-amber-700">bookmark_star</span>
                                                    <span>Thời gian khách hàng mong muốn</span>
                                                </div>
                                                <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                                                    * Ghi nhận ngày và khung giờ mà khách hàng yêu cầu hỗ trợ. Kỹ thuật viên phụ trách case sẽ xem khung giờ này để đăng ký ca mình đi được, sau đó Trưởng ticket sẽ chốt đơn với khách.
                                                </p>
                                            </div>
                                            <AppointmentDateTimePicker
                                                date={data.scheduled_date}
                                                timeSlotStart={data.time_slot_start}
                                                timeSlotEnd={data.time_slot_end}
                                                onChangeDate={handleScheduledDateChange}
                                                onChangeTimeSlotStart={handleTimeSlotStartChange}
                                                onChangeTimeSlotEnd={handleTimeSlotEndChange}
                                                errorDate={errors.scheduled_date}
                                                errorTime={errors.time_slot_start || errors.time_slot_end}
                                            />
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <InputLabel className="text-brand-navy uppercase tracking-wide mb-2 flex items-center gap-1 font-bold text-xs">
                                        <span>Số Serial / IMEI</span>
                                        <span className="text-red-500 font-bold">*</span>
                                    </InputLabel>
                                    <TextInput 
                                        type="text" 
                                        required
                                        value={data.device_serial}
                                        onChange={e => {
                                            setData('device_serial', e.target.value);
                                            clearClientError('device_serial');
                                        }}
                                        placeholder="Nhập số Serial / IMEI thiết bị (Bắt buộc)..."
                                        className={`w-full px-4 py-3 border rounded-xl bg-slate-50 focus:bg-white focus:border-brand-blue focus:ring-brand-blue/10 transition-all text-brand-navy font-medium ${
                                            (errors.device_serial || clientErrors.device_serial) ? 'border-red-500 ring-1 ring-red-500 bg-red-50/10' : 'border-slate-200'
                                        }`}
                                    />
                                    <InputError message={errors.device_serial || clientErrors.device_serial} className="mt-2" />
                                </div>

                                <div>
                                    <InputLabel className="text-brand-navy uppercase tracking-wide mb-2 flex items-center gap-1 font-bold text-xs">
                                        <span>Mô tả lỗi (Khách báo)</span>
                                        <span className="text-red-500 font-bold">*</span>
                                    </InputLabel>
                                    <textarea 
                                        required
                                        value={data.issue_description}
                                        onChange={e => {
                                            setData('issue_description', e.target.value);
                                            clearClientError('issue_description');
                                        }}
                                        placeholder="Mô tả chi tiết triệu chứng lỗi của máy (Bắt buộc)..."
                                        rows={4}
                                        className={`w-full px-4 py-3 border rounded-xl bg-slate-50 focus:bg-white outline-none focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 transition-all text-brand-navy font-medium resize-y ${
                                            (errors.issue_description || clientErrors.issue_description) ? 'border-red-500 ring-1 ring-red-500 bg-red-50/10' : 'border-slate-200'
                                        }`}
                                    ></textarea>
                                    <InputError message={errors.issue_description || clientErrors.issue_description} className="mt-2" />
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

                        {/* Images Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3">
                                <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                                    <span className="material-symbols-outlined text-[24px]">add_a_photo</span>
                                </div>
                                <div>
                                    <h3 className="font-bold text-brand-navy text-xl">Hình ảnh tiếp nhận</h3>
                                    <p className="text-sm text-brand-lavender font-medium mt-0.5">Tải lên tối đa 5 hình ảnh ghi nhận ngoại hình thiết bị lúc khách giao.</p>
                                </div>
                            </div>
                            
                            <div className="p-8">
                                <div className="flex flex-wrap gap-5">
                                    {receivedImagePreviews.map((preview, index) => (
                                        <div key={index} className="relative w-32 h-32 md:w-40 md:h-40 border border-slate-200 rounded-2xl overflow-hidden group shadow-sm">
                                            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                            <button 
                                                type="button" 
                                                onClick={() => removeImage(index)}
                                                className="absolute top-2 right-2 bg-brand-rose/90 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-all hover:scale-110 shadow-sm"
                                            >
                                                <span className="material-symbols-outlined text-[16px] block">close</span>
                                            </button>
                                        </div>
                                    ))}
                                    
                                    {receivedImagePreviews.length < 5 && (
                                        <label className="w-32 h-32 md:w-40 md:h-40 border-2 border-dashed border-brand-blue/30 rounded-2xl flex flex-col items-center justify-center text-brand-blue hover:bg-brand-blue/5 hover:border-brand-blue cursor-pointer transition-all">
                                            <span className="material-symbols-outlined mb-2 text-[32px]">add_photo_alternate</span>
                                            <span className="text-sm font-bold">Thêm ảnh</span>
                                            <input 
                                                type="file" 
                                                accept="image/*" 
                                                multiple 
                                                onChange={handleImageChange}
                                                className="hidden" 
                                            />
                                        </label>
                                    )}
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
                                    <h3 className="font-bold text-brand-navy text-xl flex items-center gap-1.5">
                                        <span>Khách hàng</span>
                                        <span className="text-red-500 font-bold">*</span>
                                    </h3>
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
                                <InputLabel className="text-brand-navy uppercase tracking-wide mb-2 flex items-center gap-1 font-bold text-xs">
                                    <span>Chọn Khách Hàng</span>
                                    <span className="text-red-500 font-bold">*</span>
                                </InputLabel>
                                <SelectInput 
                                    value={data.customer_id}
                                    onChange={val => {
                                        const cid = val.toString();
                                        setData(prev => {
                                            const found = customers.find(c => c.id.toString() === cid);
                                            return {
                                                ...prev,
                                                customer_id: cid,
                                                onsite_address: (!prev.onsite_address && found?.address) ? found.address : prev.onsite_address
                                            };
                                        });
                                        clearClientError('customer_id');
                                    }}
                                    options={[
                                        { value: '', label: '-- Chọn Khách Hàng --' },
                                        ...customers.map(c => ({ value: c.id.toString(), label: `${c.name} (${c.phone})` }))
                                    ]}
                                    className={`w-full text-brand-navy ${
                                        (errors.customer_id || clientErrors.customer_id) ? 'ring-2 ring-red-500 rounded-xl' : ''
                                    }`}
                                />
                                <InputError message={errors.customer_id || clientErrors.customer_id} className="mt-2" />
                            </div>
                        </div>

                        {/* Routing Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
                            <div className="border-b border-slate-100 p-6 bg-slate-50/50 flex items-center gap-3 rounded-t-2xl">
                                <div className="bg-brand-lavender/20 p-2.5 rounded-xl text-brand-blue">
                                    <span className="material-symbols-outlined text-[24px]">engineering</span>
                                </div>
                                <h3 className="font-bold text-brand-navy text-xl">Điều phối & Báo giá</h3>
                            </div>
                            
                            <div className="p-6 space-y-6">
                                <div>
                                    <InputLabel className="text-brand-navy uppercase tracking-wide mb-2 flex items-center gap-1 font-bold text-xs">
                                        <span>Trưởng ticket</span>
                                        <span className="text-red-500 font-bold">*</span>
                                    </InputLabel>
                                    <SelectInput 
                                        value={data.lead_id}
                                        onChange={(val: any) => {
                                            const newLead = val.toString();
                                            setData(data => ({
                                                ...data,
                                                lead_id: newLead,
                                                technician_ids: data.technician_ids.filter(id => id.toString() !== newLead)
                                            }));
                                            clearClientError('lead_id');
                                        }}
                                        options={[
                                            { value: '', label: '-- Chọn trưởng ticket --' },
                                            ...users.map(u => ({ value: u.id.toString(), label: `${u.name} (${u.role})` }))
                                        ]}
                                        className={`w-full text-brand-navy ${
                                            (errors.lead_id || clientErrors.lead_id) ? 'ring-2 ring-red-500 rounded-xl' : ''
                                        }`}
                                        required
                                    />
                                    <InputError message={errors.lead_id || clientErrors.lead_id} className="mt-2" />
                                </div>

                                <div className="mt-6">
                                    <InputLabel value="Nhân viên xử lý phụ (Tùy chọn)" className="text-brand-navy uppercase tracking-wide mb-2" />
                                    <SelectInput 
                                        multiple
                                        value={data.technician_ids}
                                        onChange={(val: any) => setData('technician_ids', val)}
                                        options={users.filter(u => u.id.toString() !== data.lead_id?.toString()).map(u => ({ value: u.id, label: `${u.name} (${u.role})` }))}
                                        placeholder="-- Chọn thợ phụ --"
                                        className="w-full text-brand-navy"
                                    />
                                    <InputError message={errors.technician_ids} className="mt-2" />
                                    {data.technician_ids.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mt-3 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                                            {data.technician_ids.map(id => {
                                                const user = users.find(u => u.id === id);
                                                return user ? (
                                                    <span key={id} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-blue/10 text-brand-blue rounded-lg text-sm font-bold border border-brand-blue/20 shadow-sm animate-in zoom-in duration-200">
                                                        <span className="w-5 h-5 bg-brand-blue text-white rounded flex items-center justify-center text-xs">
                                                            {user.name.charAt(0)}
                                                        </span>
                                                        {user.name}
                                                        <button 
                                                            type="button" 
                                                            onClick={(e) => {
                                                                e.preventDefault();
                                                                setData('technician_ids', data.technician_ids.filter(v => v !== id));
                                                            }} 
                                                            className="hover:bg-brand-rose hover:text-white rounded ml-1 transition-colors p-0.5"
                                                        >
                                                            <span className="material-symbols-outlined text-[16px] block">close</span>
                                                        </button>
                                                    </span>
                                                ) : null;
                                            })}
                                        </div>
                                    )}
                                </div>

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
                                        LƯU PHIẾU TIẾP NHẬN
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
