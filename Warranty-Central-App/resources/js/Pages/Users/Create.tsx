import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, Link } from '@inertiajs/react';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import SelectInput from '@/Components/SelectInput';
import { FormEventHandler } from 'react';
import toast from 'react-hot-toast';

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        role: 'receptionist',
        base_salary: '0',
        commission_rate: '10',
        warranty_bonus: '50000',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('users.store'));
    };

    return (
        <AuthenticatedLayout
            header={<h2 className="text-xl font-semibold leading-tight text-gray-800">Thêm Nhân viên</h2>}
        >
            <Head title="Thêm Nhân viên" />

            <div className="py-12">
                <div className="mx-auto max-w-2xl sm:px-6 lg:px-8">
                    <div className="overflow-visible bg-white shadow-sm sm:rounded-lg p-6">
                        <form onSubmit={submit} className="space-y-6">
                            <div>
                                <InputLabel htmlFor="name" value="Họ tên" />
                                <TextInput
                                    id="name"
                                    name="name"
                                    value={data.name}
                                    className="mt-1 block w-full"
                                    isFocused={true}
                                    onChange={(e) => setData('name', e.target.value)}
                                    required
                                />
                                <InputError message={errors.name} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="email" value="Email" />
                                <TextInput
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={data.email}
                                    className="mt-1 block w-full"
                                    onChange={(e) => setData('email', e.target.value)}
                                    required
                                />
                                <InputError message={errors.email} className="mt-2" />
                            </div>

                            <div>
                                <InputLabel htmlFor="role" value="Vai trò" />
                                <SelectInput
                                    id="role"
                                    value={data.role}
                                    onChange={(val) => setData('role', val.toString())}
                                    className="mt-1 block w-full"
                                    options={[
                                        { value: 'technician', label: 'Kỹ thuật viên' },
                                        { value: 'receptionist', label: 'CSKH' },
                                        { value: 'admin', label: 'Quản lý (Admin)' }
                                    ]}
                                />
                                <InputError message={errors.role} className="mt-2" />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
                                <div>
                                    <InputLabel htmlFor="base_salary" value="Lương cứng (VNĐ)" />
                                    <TextInput
                                        id="base_salary"
                                        type="number"
                                        min="0"
                                        value={data.base_salary}
                                        className="mt-1 block w-full"
                                        onChange={(e) => setData('base_salary', e.target.value)}
                                    />
                                    <InputError message={errors.base_salary} className="mt-2" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="commission_rate" value="Hoa hồng sửa (%)" />
                                    <TextInput
                                        id="commission_rate"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.5"
                                        value={data.commission_rate}
                                        className="mt-1 block w-full"
                                        onChange={(e) => setData('commission_rate', e.target.value)}
                                    />
                                    <InputError message={errors.commission_rate} className="mt-2" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="warranty_bonus" value="Thưởng ca BH (VNĐ)" />
                                    <TextInput
                                        id="warranty_bonus"
                                        type="number"
                                        min="0"
                                        value={data.warranty_bonus}
                                        className="mt-1 block w-full"
                                        onChange={(e) => setData('warranty_bonus', e.target.value)}
                                    />
                                    <InputError message={errors.warranty_bonus} className="mt-2" />
                                </div>
                            </div>



                            <div className="flex items-center gap-4 mt-6">
                                <PrimaryButton disabled={processing}>Lưu lại</PrimaryButton>
                                <Link href={route('users.index')} className="text-gray-600 hover:text-gray-900 text-sm">Hủy</Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
