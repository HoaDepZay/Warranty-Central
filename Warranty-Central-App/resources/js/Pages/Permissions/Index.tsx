import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import SelectInput from '@/Components/SelectInput';
import DatePickerInput from '@/Components/DatePickerInput';

interface PermissionItem {
    id: number;
    code: string;
    name: string;
    module: string;
    description?: string;
}

interface StaffUser {
    id: number;
    name: string;
    email: string;
    role: string;
    status: string;
}

interface Props {
    canManageAll: boolean;
    permissions: PermissionItem[];
    staffUsers: StaffUser[];
    allUserPermissions: any[];
    myDelegatable: any[];
    myGrantedDelegations: any[];
    logs: any[];
}

const MODULE_LABELS: Record<string, string> = {
    tickets: 'Phiếu bảo hành & Sửa chữa',
    schedule: 'Lịch KTV & Sửa chữa tại nhà',
    orders: 'Bán lẻ POS & Đơn Website',
    inventory: 'Kho & Sản phẩm',
    warranty_serials: 'Bảo hành Serial / IMEI',
    customers: 'Khách hàng',
    commissions: 'Lương & Hoa hồng',
    system: 'Hệ thống & Nhân sự',
};

export default function Index({
    canManageAll,
    permissions,
    staffUsers,
    allUserPermissions,
    myDelegatable,
    myGrantedDelegations,
    logs,
}: Props) {
    const nonAdminStaff = useMemo(() => staffUsers.filter((u) => u.role !== 'admin'), [staffUsers]);
    const [selectedUserId, setSelectedUserId] = useState<number>(nonAdminStaff[0]?.id || 0);

    const buildUserState = (uid: number) => {
        const map: Record<number, { checked: boolean; can_delegate: boolean; expires_at: string }> = {};
        allUserPermissions
            .filter((up) => Number(up.user_id) === Number(uid))
            .forEach((up) => {
                const pid = Number(up.permission_id);
                map[pid] = {
                    checked: true,
                    can_delegate: Boolean(up.can_delegate),
                    expires_at: up.expires_at ? dayjs(up.expires_at).format('YYYY-MM-DD') : '',
                };
            });
        return map;
    };

    const [permState, setPermState] = useState<Record<number, { checked: boolean; can_delegate: boolean; expires_at: string }>>(
        () => buildUserState(nonAdminStaff[0]?.id || 0)
    );

    useEffect(() => {
        if (selectedUserId) {
            setPermState(buildUserState(selectedUserId));
        }
    }, [selectedUserId, allUserPermissions]);
    const [saving, setSaving] = useState(false);

    // Delegation state for staff
    const [delegateTargetId, setDelegateTargetId] = useState<number>(nonAdminStaff[0]?.id || 0);
    const [delegatePermId, setDelegatePermId] = useState<number>(myDelegatable[0]?.permission_id || 0);
    const [delegateExpiry, setDelegateExpiry] = useState<string>('');

    const handleSelectStaff = (uid: number) => {
        setSelectedUserId(uid);
        setPermState(buildUserState(uid));
    };

    const groupedPermissions = useMemo(() => {
        const groups: Record<string, PermissionItem[]> = {};
        permissions.forEach((p) => {
            if (!groups[p.module]) groups[p.module] = [];
            groups[p.module].push(p);
        });
        return groups;
    }, [permissions]);

    const handleSavePermissions = () => {
        if (!selectedUserId) return;
        setSaving(true);
        const items = Object.entries(permState)
            .filter(([, v]) => v.checked)
            .map(([pid, v]) => ({
                permission_id: Number(pid),
                can_delegate: v.can_delegate,
                expires_at: v.expires_at || null,
            }));

        router.post(
            route('permissions.users.update', selectedUserId),
            { items },
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Đã lưu phân quyền nhân viên!'),
                onFinish: () => setSaving(false),
            }
        );
    };

    const handleDelegate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!delegateTargetId || !delegatePermId) {
            toast.error('Vui lòng chọn nhân viên và quyền cần ủy quyền.');
            return;
        }
        router.post(
            route('permissions.delegate'),
            {
                target_user_id: delegateTargetId,
                permission_id: delegatePermId,
                expires_at: delegateExpiry || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => toast.success('Đã ủy quyền cho đồng nghiệp!'),
            }
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Phân quyền & Ủy quyền nhân sự" />
            <div className="max-w-[1440px] mx-auto pb-16 space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Phân quyền &amp; Ủy quyền Nhân sự</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Hệ thống sử dụng 2 vai trò gốc (<strong>Admin</strong> toàn quyền &amp; <strong>Staff</strong> theo quyền được cấp). Admin có thể cấp quyền theo từng Use Case và cho phép nhân viên ủy quyền (share quyền).
                    </p>
                </div>

                {canManageAll && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                            <div className="w-full md:w-96">
                                <label className="block text-xs font-bold uppercase text-slate-600 mb-1.5">Chọn nhân viên (Staff)</label>
                                <SelectInput
                                    value={selectedUserId}
                                    onChange={(val) => handleSelectStaff(Number(val))}
                                    options={nonAdminStaff.map((u) => ({
                                        value: u.id,
                                        label: `${u.name} (${u.email})`,
                                    }))}
                                />
                            </div>
                            <button
                                type="button"
                                disabled={saving || !selectedUserId}
                                onClick={handleSavePermissions}
                                className="px-6 py-2.5 rounded-xl bg-blue-700 text-white font-bold text-sm hover:bg-blue-800 disabled:opacity-50"
                            >
                                {saving ? 'Đang lưu...' : 'Lưu ma trận phân quyền'}
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.entries(groupedPermissions).map(([mod, list]) => {
                                const checkedCount = list.filter((p) => Boolean(permState[p.id]?.checked)).length;
                                const allChecked = list.length > 0 && checkedCount === list.length;

                                const toggleModuleAll = () => {
                                    setPermState((prev) => {
                                        const next = { ...prev };
                                        list.forEach((p) => {
                                            const cur = next[p.id] || { checked: false, can_delegate: false, expires_at: '' };
                                            next[p.id] = { ...cur, checked: !allChecked };
                                        });
                                        return next;
                                    });
                                };

                                return (
                                <div key={mod} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                                        <h3 className="font-bold text-slate-900 text-sm">
                                            {MODULE_LABELS[mod] || mod}{' '}
                                            <span className="text-xs font-semibold text-slate-500">({checkedCount}/{list.length})</span>
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={toggleModuleAll}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                                                allChecked
                                                    ? 'bg-slate-200/80 text-slate-700 border-slate-300 hover:bg-slate-300/80'
                                                    : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                                            }`}
                                        >
                                            {allChecked ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                                        </button>
                                    </div>
                                    <div className="space-y-2.5">
                                        {list.map((perm) => {
                                            const st = permState[perm.id] || { checked: false, can_delegate: false, expires_at: '' };
                                            return (
                                                <div key={perm.id} className="flex flex-col gap-1.5 p-2.5 bg-white rounded-lg border border-slate-200">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <label className="flex items-start gap-2 cursor-pointer flex-1">
                                                            <input
                                                                type="checkbox"
                                                                checked={st.checked}
                                                                onChange={(e) =>
                                                                    setPermState((prev) => ({
                                                                        ...prev,
                                                                        [perm.id]: { ...st, checked: e.target.checked },
                                                                    }))
                                                                }
                                                                className="mt-0.5 rounded border-slate-300 text-blue-600"
                                                            />
                                                            <div>
                                                                <div className="text-xs font-bold text-slate-900">{perm.name}</div>
                                                                <div className="text-[11px] text-slate-500 font-mono">{perm.code}</div>
                                                            </div>
                                                        </label>

                                                        {st.checked && (
                                                            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 cursor-pointer whitespace-nowrap bg-blue-50 px-2 py-1 rounded-md">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={st.can_delegate}
                                                                    onChange={(e) =>
                                                                        setPermState((prev) => ({
                                                                            ...prev,
                                                                            [perm.id]: { ...st, can_delegate: e.target.checked },
                                                                        }))
                                                                    }
                                                                    className="rounded border-blue-300 text-blue-600"
                                                                />
                                                                <span>Cho phép ủy quyền</span>
                                                            </label>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Khu vực Ủy quyền (Share quyền được cấp) */}
                {(myDelegatable.length > 0 || canManageAll) && (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                        <h2 className="text-lg font-bold text-slate-900">Ủy quyền / Share quyền cho đồng nghiệp</h2>
                        {myDelegatable.length === 0 ? (
                            <p className="text-sm text-slate-500">Bạn chưa có quyền nào được đánh dấu cho phép ủy quyền.</p>
                        ) : (
                            <form onSubmit={handleDelegate} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Nhân viên nhận quyền</label>
                                    <SelectInput
                                        value={delegateTargetId}
                                        onChange={(val) => setDelegateTargetId(Number(val))}
                                        options={nonAdminStaff.map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }))}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Quyền muốn share</label>
                                    <SelectInput
                                        value={delegatePermId}
                                        onChange={(val) => setDelegatePermId(Number(val))}
                                        options={myDelegatable.map((d) => ({
                                            value: d.permission_id,
                                            label: d.permission?.name || String(d.permission_id),
                                        }))}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Hạn ủy quyền (tùy chọn)</label>
                                    <DatePickerInput value={delegateExpiry} onChange={setDelegateExpiry} placeholder="Không giới hạn" />
                                </div>
                                <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700">
                                    Cấp ủy quyền
                                </button>
                            </form>
                        )}

                        {myGrantedDelegations.length > 0 && (
                            <div className="pt-4 border-t border-slate-100">
                                <h3 className="text-sm font-bold text-slate-800 mb-2">Các quyền bạn đã cấp / ủy quyền</h3>
                                <div className="flex flex-wrap gap-2">
                                    {myGrantedDelegations.map((item) => (
                                        <div key={item.id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                            <span><strong>{item.user?.name}</strong>: {item.permission?.name}</span>
                                            <button
                                                type="button"
                                                onClick={() => router.delete(route('permissions.delegate.revoke', item.id), { preserveScroll: true })}
                                                className="text-rose-600 font-bold hover:underline"
                                            >
                                                Thu hồi
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Nhật ký kiểm toán phân quyền */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6">
                    <h2 className="text-lg font-bold text-slate-900 mb-3">Nhật ký cấp &amp; thu hồi quyền</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-slate-600">
                                <tr>
                                    <th className="p-3">Thời gian</th>
                                    <th className="p-3">Người thao tác</th>
                                    <th className="p-3">Hành động</th>
                                    <th className="p-3">Nhân viên nhận</th>
                                    <th className="p-3">Quyền</th>
                                    <th className="p-3">Ghi chú</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.length === 0 ? (
                                    <tr><td colSpan={6} className="p-6 text-center text-slate-400">Chưa có lịch sử phân quyền.</td></tr>
                                ) : logs.map((log) => (
                                    <tr key={log.id} className="border-t border-slate-100">
                                        <td className="p-3 text-xs text-slate-500">{dayjs(log.created_at).format('DD/MM/YYYY HH:mm')}</td>
                                        <td className="p-3 font-medium">{log.actor?.name || 'Hệ thống'}</td>
                                        <td className="p-3">
                                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                                                log.action === 'revoke' ? 'bg-rose-100 text-rose-700' :
                                                log.action === 'delegate' ? 'bg-amber-100 text-amber-800' :
                                                'bg-emerald-100 text-emerald-700'
                                            }`}>{log.action}</span>
                                        </td>
                                        <td className="p-3 font-medium">{log.target_user?.name}</td>
                                        <td className="p-3">{log.permission?.name}</td>
                                        <td className="p-3 text-xs text-slate-500">{log.note || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
