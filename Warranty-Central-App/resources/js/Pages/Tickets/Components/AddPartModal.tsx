import React from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import SelectInput from '@/Components/SelectInput';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import toast from 'react-hot-toast';

interface AddPartModalProps {
    ticket: any;
    availableParts: any[];
    isOpen: boolean;
    onClose: () => void;
}

export default function AddPartModal({ ticket, availableParts, isOpen, onClose }: AddPartModalProps) {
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

    const handleAddPart = (e: React.FormEvent) => {
        e.preventDefault();
        postPart(route('tickets.parts.store', ticket.id), {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                resetPart();
                toast.success('Đã thêm linh kiện thành công!');
            },
            onError: () => {
                toast.error('Vui lòng kiểm tra lại thông tin linh kiện.');
            }
        });
    };

    return (
        <Modal show={isOpen} onClose={onClose}>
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
                        onClick={onClose}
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
    );
}
