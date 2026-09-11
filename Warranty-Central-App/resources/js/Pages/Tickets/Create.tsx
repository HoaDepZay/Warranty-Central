import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import toast from 'react-hot-toast';
import { Head, useForm, router } from '@inertiajs/react';
import { PageProps } from '@/types';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import SelectInput from '@/Components/SelectInput';
import QuickAddCustomerModal from '../Retail/Components/QuickAddCustomerModal';

export default function Create({ customers, users }: PageProps<{ customers: any[], users: any[] }>) {
    const { t } = useTranslation();
    const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
    
    // State cho việc hiển thị ảnh preview
    const [receivedImagePreviews, setReceivedImagePreviews] = useState<string[]>([]);

    const { data, setData, post, processing, errors } = useForm({
        type: 'repair',
        customer_id: '',
        device_name: '',
        device_serial: '',
        condition_received: '',
        issue_description: '',
        estimated_cost: '',
        user_ids: [] as number[],
        received_images_files: [] as File[],
    });

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const filesArray = Array.from(e.target.files);
            
            // Limit to 5 images
            if (filesArray.length > 5) {
                toast.error('Chỉ được phép chọn tối đa 5 hình ảnh.');
                return;
            }

            setData('received_images_files', filesArray);

            // Generate previews
            const newPreviews = filesArray.map(file => URL.createObjectURL(file));
            setReceivedImagePreviews(newPreviews);
        }
    };

    const removeImage = (index: number) => {
        const newFiles = [...data.received_images_files];
        newFiles.splice(index, 1);
        setData('received_images_files', newFiles);

        const newPreviews = [...receivedImagePreviews];
        newPreviews.splice(index, 1);
        setReceivedImagePreviews(newPreviews);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        // Since we are uploading files, we need to use FormData under the hood
        // Inertia's post handles files automatically if present in the data object
        post(route('tickets.store'));
    };

    return (
        <AuthenticatedLayout>
            <Head title="Tiếp nhận thiết bị" />

            <div className="mb-6">
                <h2 className="font-headline-lg text-on-surface">Tiếp nhận máy</h2>
                <p className="text-secondary mt-1">Tạo phiếu bảo hành hoặc sửa chữa dịch vụ mới</p>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Cột trái: Thông tin chính */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <h3 className="font-headline-sm text-on-surface mb-4">Thông tin thiết bị</h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-medium text-on-surface mb-1">Loại Đơn <span className="text-error-rose">*</span></label>
                                <select 
                                    value={data.type}
                                    onChange={e => setData('type', e.target.value)}
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface outline-none focus:border-primary"
                                >
                                    <option value="repair">Sửa chữa dịch vụ (Có thu phí)</option>
                                    <option value="warranty">Bảo hành (Không thu phí linh kiện)</option>
                                </select>
                                {errors.type && <div className="text-error-rose text-xs mt-1">{errors.type}</div>}
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-on-surface mb-1">Thiết bị (Tên / Model) <span className="text-error-rose">*</span></label>
                                <input 
                                    type="text" 
                                    value={data.device_name}
                                    onChange={e => setData('device_name', e.target.value)}
                                    placeholder="VD: iPhone 14 Pro Max 256GB"
                                    className="w-full px-3 py-2 border border-surface-border rounded bg-surface outline-none focus:border-primary"
                                />
                                {errors.device_name && <div className="text-error-rose text-xs mt-1">{errors.device_name}</div>}
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-on-surface mb-1">Số Serial / IMEI (Tùy chọn)</label>
                            <input 
                                type="text" 
                                value={data.device_serial}
                                onChange={e => setData('device_serial', e.target.value)}
                                placeholder="Ghi nhận số S/N hoặc IMEI để tránh nhầm lẫn thiết bị"
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface outline-none focus:border-primary"
                            />
                            {errors.device_serial && <div className="text-error-rose text-xs mt-1">{errors.device_serial}</div>}
                        </div>

                        <div className="mb-4">
                            <label className="block text-sm font-medium text-on-surface mb-1">Mô tả lỗi (Khách báo) <span className="text-error-rose">*</span></label>
                            <textarea 
                                value={data.issue_description}
                                onChange={e => setData('issue_description', e.target.value)}
                                placeholder="Mô tả chi tiết triệu chứng lỗi của máy..."
                                rows={3}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface outline-none focus:border-primary"
                            ></textarea>
                            {errors.issue_description && <div className="text-error-rose text-xs mt-1">{errors.issue_description}</div>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-on-surface mb-1">Tình trạng tiếp nhận</label>
                            <textarea 
                                value={data.condition_received}
                                onChange={e => setData('condition_received', e.target.value)}
                                placeholder="Ghi chú ngoại hình lúc nhận (Trầy xước viền, cấn góc, nứt kính lưng...)"
                                rows={2}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface outline-none focus:border-primary"
                            ></textarea>
                            {errors.condition_received && <div className="text-error-rose text-xs mt-1">{errors.condition_received}</div>}
                        </div>
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <h3 className="font-headline-sm text-on-surface mb-4">Hình ảnh lúc nhận máy</h3>
                        <p className="text-sm text-secondary mb-3">Tải lên tối đa 5 hình ảnh ghi nhận ngoại hình thiết bị lúc khách giao.</p>
                        
                        <div className="flex flex-wrap gap-4">
                            {receivedImagePreviews.map((preview, index) => (
                                <div key={index} className="relative w-24 h-24 border border-surface-border rounded overflow-hidden group">
                                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                                    <button 
                                        type="button" 
                                        onClick={() => removeImage(index)}
                                        className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <span className="material-symbols-outlined text-[14px]">close</span>
                                    </button>
                                </div>
                            ))}
                            
                            {receivedImagePreviews.length < 5 && (
                                <label className="w-24 h-24 border-2 border-dashed border-primary/40 rounded flex flex-col items-center justify-center text-primary/60 hover:bg-primary/5 hover:border-primary cursor-pointer transition-colors">
                                    <span className="material-symbols-outlined mb-1">add_a_photo</span>
                                    <span className="text-xs font-medium">Thêm ảnh</span>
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

                {/* Cột phải: Khách hàng và Điều phối */}
                <div className="flex flex-col gap-6">
                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-headline-sm text-on-surface">Khách hàng</h3>
                            <button 
                                type="button" 
                                onClick={() => setIsAddCustomerOpen(true)}
                                className="text-primary text-xs hover:underline flex items-center"
                            >
                                <span className="material-symbols-outlined text-[14px]">add</span> Thêm mới
                            </button>
                        </div>
                        
                        <SelectInput 
                            value={data.customer_id}
                            onChange={val => setData('customer_id', val.toString())}
                            options={[
                                { value: '', label: '-- Chọn Khách Hàng --' },
                                ...customers.map(c => ({ value: c.id.toString(), label: `${c.name} (${c.phone})` }))
                            ]}
                        />
                        {errors.customer_id && <div className="text-error-rose text-xs mt-1">{errors.customer_id}</div>}
                    </div>

                    <div className="bg-surface-container-lowest border border-surface-border rounded-xl p-6">
                        <h3 className="font-headline-sm text-on-surface mb-4">Điều phối & Báo giá</h3>
                        
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-on-surface mb-1">Thợ phụ trách (Tùy chọn)</label>
                            <p className="text-xs text-secondary mb-2">Giữ Ctrl/Cmd để chọn nhiều thợ</p>
                            <select 
                                multiple
                                value={data.user_ids.map(String)}
                                onChange={e => {
                                    const options = Array.from(e.target.options);
                                    const selectedValues = options.filter(o => o.selected).map(o => parseInt(o.value));
                                    setData('user_ids', selectedValues);
                                }}
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface outline-none focus:border-primary h-32"
                            >
                                {users.map(u => (
                                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-on-surface mb-1">Báo giá dự kiến ban đầu (VNĐ)</label>
                            <input 
                                type="number" 
                                value={data.estimated_cost}
                                onChange={e => setData('estimated_cost', e.target.value)}
                                placeholder="Có thể bỏ trống nếu chưa kiểm tra"
                                className="w-full px-3 py-2 border border-surface-border rounded bg-surface outline-none focus:border-primary"
                            />
                        </div>
                    </div>

                    <div className="mt-auto">
                        <button 
                            type="submit" 
                            disabled={processing}
                            className="w-full py-3 bg-primary text-on-primary rounded font-bold hover:bg-primary-container transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {processing ? (
                                <>ĐANG XỬ LÝ...</>
                            ) : (
                                <>
                                    <span className="material-symbols-outlined text-[20px]">save</span>
                                    LƯU PHIẾU TIẾP NHẬN
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>

            <QuickAddCustomerModal 
                isOpen={isAddCustomerOpen}
                onClose={() => setIsAddCustomerOpen(false)}
            />
        </AuthenticatedLayout>
    );
}
