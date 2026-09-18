import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import SelectInput from '@/Components/SelectInput';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import toast from 'react-hot-toast';

export default function Edit({ user }: { user: any }) {
    const { data, setData, put, processing, errors } = useForm({
        name: user.name,
        email: user.email,
        password: '',
        password_confirmation: '',
        role: user.role,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        if (data.password) {
            const passwordRegex = /^(?=.*[A-Z])(?=.*[^a-zA-Z0-9]).{6,}$/;
            if (!passwordRegex.test(data.password)) {
                toast.error('Mật khẩu mới phải có ít nhất 6 ký tự, 1 ký tự in hoa và 1 ký tự đặc biệt');
                return;
            }
        }

        put(route('users.update', user.id));
    };

    return (
        <AuthenticatedLayout
            header={<h2 className="text-xl font-semibold leading-tight text-gray-800">Cập nhật Nhân viên</h2>}
        >
            <Head title="Cập nhật Nhân viên" />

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
                                        { value: 'receptionist', label: 'Tiếp tân' },
                                        { value: 'admin', label: 'Quản lý (Admin)' }
                                    ]}
                                />
                                <InputError message={errors.role} className="mt-2" />
                            </div>

                            <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
                                <p className="text-sm text-gray-500 mb-4">Chỉ điền mật khẩu nếu bạn muốn đổi mật khẩu mới cho nhân viên này.</p>
                                
                                <div className="space-y-4">
                                    <div>
                                        <InputLabel htmlFor="password" value="Mật khẩu mới (Tùy chọn)" />
                                        <TextInput
                                            id="password"
                                            type="password"
                                            name="password"
                                            value={data.password}
                                            className="mt-1 block w-full"
                                            onChange={(e) => setData('password', e.target.value)}
                                        />
                                        <InputError message={errors.password} className="mt-2" />
                                    </div>

                                    <div>
                                        <InputLabel htmlFor="password_confirmation" value="Xác nhận mật khẩu mới" />
                                        <TextInput
                                            id="password_confirmation"
                                            type="password"
                                            name="password_confirmation"
                                            value={data.password_confirmation}
                                            className="mt-1 block w-full"
                                            onChange={(e) => setData('password_confirmation', e.target.value)}
                                        />
                                        <InputError message={errors.password_confirmation} className="mt-2" />
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 mt-6">
                                <PrimaryButton disabled={processing}>Cập nhật</PrimaryButton>
                                <Link href={route('users.index')} className="text-gray-600 hover:text-gray-900 text-sm">Hủy</Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
