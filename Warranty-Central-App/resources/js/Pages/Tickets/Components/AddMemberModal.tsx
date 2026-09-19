import React from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import toast from 'react-hot-toast';

interface AddMemberModalProps {
    ticket: any;
    availableUsers: any[];
    isOpen: boolean;
    onClose: () => void;
}

export default function AddMemberModal({ ticket, availableUsers, isOpen, onClose }: AddMemberModalProps) {
    const { data: memberData, setData: setMemberData, post: postMember, processing: memberProcessing, errors: memberErrors, reset: resetMember } = useForm({
        user_ids: [] as number[],
    });

    const handleAddMember: React.FormEventHandler = (e) => {
        e.preventDefault();
        postMember(route('tickets.members.store', ticket.id), {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                resetMember();
                toast.success('Đã thêm thành viên thành công!');
            },
            onError: (errors) => {
                toast.error(errors.message || 'Có lỗi xảy ra, vui lòng kiểm tra lại quyền của bạn.');
            }
        });
    };

    return (
        <Modal show={isOpen} onClose={onClose}>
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
                                    ({u.role === 'admin' ? 'Quản lý' : u.role === 'technician' ? 'Kỹ thuật viên' : 'CSKH'})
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
                        onClick={onClose}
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
    );
}
