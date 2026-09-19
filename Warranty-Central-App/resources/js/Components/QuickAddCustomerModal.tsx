import { router } from '@inertiajs/react';
import { useState } from 'react';
import VietnamAddressSelect from '@/Components/VietnamAddressSelect';

interface QuickAddCustomerModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function QuickAddCustomerModal({ isOpen, onClose }: QuickAddCustomerModalProps) {
    if (!isOpen) return null;

    const [address, setAddress] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const form = e.target as HTMLFormElement;
        const fd = new FormData(form);
        // address is handled via state because it's not a native input
        fd.set('address', address);
        router.post(route('customers.store'), Object.fromEntries(fd), {
            preserveScroll: true,
            onSuccess: () => onClose()
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-surface-container-lowest w-full max-w-2xl rounded-xl shadow-lg border border-surface-border p-6 relative">
                <button 
                    onClick={onClose}
                    className="absolute top-4 right-4 text-secondary hover:text-on-surface transition-colors"
                >
                    <span className="material-symbols-outlined">close</span>
                </button>
                
                <h3 className="font-headline-md text-headline-md mb-6 text-on-surface">Thêm khách hàng nhanh</h3>
                
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    <div>
                        <label className="block font-label-md text-label-md text-secondary mb-1">Tên khách hàng *</label>
                        <input name="name" type="text" className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none" required />
                    </div>
                    <div>
                        <label className="block font-label-md text-label-md text-secondary mb-1">Số điện thoại *</label>
                        <input name="phone" type="text" className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none" required />
                    </div>
                    <div>
                        <label className="block font-label-md text-label-md text-secondary mb-1">Email</label>
                        <input name="email" type="email" className="w-full px-3 py-2 border border-surface-border rounded bg-surface focus:border-primary outline-none" />
                    </div>
                    <div>
                        <label className="block font-label-md text-label-md text-secondary mb-1">Địa chỉ</label>
                        <VietnamAddressSelect
                            value={address}
                            onChange={setAddress}
                        />
                        {/* Hidden input to allow FormData to pick it up if needed, though we override it in fd.set */}
                        <input type="hidden" name="address" value={address} />
                    </div>
                    <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-surface-border">
                        <button type="button" onClick={onClose} className="px-4 py-2 border border-surface-border rounded text-secondary hover:bg-row-hover">Hủy</button>
                        <button type="submit" className="px-4 py-2 bg-primary text-on-primary rounded hover:bg-primary-container">Thêm Mới</button>
                    </div>
                </form>
            </div>
        </div>
    );
}
