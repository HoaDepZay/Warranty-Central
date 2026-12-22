import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { PageProps } from '@/types';

interface Props extends PageProps {
    flash?: { success?: string };
    settings: {
        online_warehouse_id: number | null;
        shipping_fee: string;
        return_window_days: number;
        bank_name: string | null;
        sepay_bank_code: string | null;
        bank_account_name: string | null;
        bank_account_number: string | null;
        sepay_api_key: string | null;
        sepay_enabled: boolean;
    };
    warehouses: { id: number; name: string }[];
    sepayWebhookUrl: string;
}

const SEPAY_BANKS = [
    { code: 'MB', name: 'MBBank (Ngân hàng Quân đội)' },
    { code: 'VCB', name: 'Vietcombank' },
    { code: 'TCB', name: 'Techcombank' },
    { code: 'ACB', name: 'ACB' },
    { code: 'BIDV', name: 'BIDV' },
    { code: 'ICB', name: 'VietinBank' },
    { code: 'VPB', name: 'VPBank' },
    { code: 'TPB', name: 'TPBank' },
    { code: 'STB', name: 'Sacombank' },
    { code: 'MSB', name: 'MSB' },
];

export default function Storefront({ settings, warehouses, flash, sepayWebhookUrl }: Props) {
    const { data, setData, patch, processing, errors } = useForm({
        online_warehouse_id: settings.online_warehouse_id?.toString() ?? '',
        shipping_fee: settings.shipping_fee ?? '0',
        return_window_days: settings.return_window_days ?? 7,
        bank_name: settings.bank_name ?? '',
        sepay_bank_code: settings.sepay_bank_code ?? 'MB',
        bank_account_name: settings.bank_account_name ?? '',
        bank_account_number: settings.bank_account_number ?? '',
        sepay_api_key: settings.sepay_api_key ?? '',
        sepay_enabled: Boolean(settings.sepay_enabled),
    });

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        patch(route('storefront.settings.update'));
    };

    return (
        <AuthenticatedLayout>
            <Head title="Cấu hình website bán hàng" />
            <div className="max-w-3xl mx-auto space-y-6">
                <div>
                    <h1 className="font-headline-sm text-headline-sm text-on-surface">Cấu hình website bán hàng</h1>
                    <p className="text-secondary mt-1">Thiết lập kho xuất hàng, phí giao và thông tin nhận chuyển khoản.</p>
                </div>
                {flash?.success && <div className="p-4 rounded bg-emerald-50 text-emerald-700">{flash.success}</div>}
                <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div>
                        <label htmlFor="online_warehouse_id" className="block text-sm font-medium mb-1">Kho bán online</label>
                        <select id="online_warehouse_id" value={data.online_warehouse_id} onChange={e => setData('online_warehouse_id', e.target.value)} className="w-full rounded border-slate-300 bg-white pr-8 appearance-none">
                            <option value="">Chọn kho</option>
                            {warehouses.map(warehouse => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}
                        </select>
                        {errors.online_warehouse_id && <p className="text-sm text-red-600 mt-1">{errors.online_warehouse_id}</p>}
                    </div>
                    <div>
                        <label htmlFor="shipping_fee" className="block text-sm font-medium mb-1">Phí giao hàng cố định (₫)</label>
                        <input id="shipping_fee" type="number" min="0" step="1000" value={data.shipping_fee} onChange={e => setData('shipping_fee', e.target.value)} className="w-full rounded border-slate-300" />
                        {errors.shipping_fee && <p className="text-sm text-red-600 mt-1">{errors.shipping_fee}</p>}
                    </div>
                    <div>
                        <label htmlFor="return_window_days" className="block text-sm font-medium mb-1">Thời hạn yêu cầu trả hàng (ngày)</label>
                        <input id="return_window_days" type="number" min="0" max="365" value={data.return_window_days} onChange={e => setData('return_window_days', Number(e.target.value))} className="w-full rounded border-slate-300" />
                        {errors.return_window_days && <p className="text-sm text-red-600 mt-1">{errors.return_window_days}</p>}
                    </div>
                    <div className="border-t border-slate-200 pt-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="font-semibold text-slate-900">Thanh toán chuyển khoản (VietQR / SePay)</h2>
                                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${data.sepay_enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                                        {data.sepay_enabled ? 'Đang bật' : 'Đang tắt'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">Khi tắt, khách hàng trên Website sẽ chỉ thấy phương thức COD và không thể tạo/chuyển sang thanh toán QR.</p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={data.sepay_enabled}
                                onClick={() => setData('sepay_enabled', !data.sepay_enabled)}
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${data.sepay_enabled ? 'bg-blue-600' : 'bg-slate-300'}`}
                            >
                                <span
                                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${data.sepay_enabled ? 'translate-x-5' : 'translate-x-0'}`}
                                />
                            </button>
                        </div>

                        <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                            <div className="font-bold">Webhook URL cấu hình trên SePay:</div>
                            <div className="font-mono bg-white px-2.5 py-1.5 rounded border border-blue-200 select-all">
                                {sepayWebhookUrl}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Mã ngân hàng (VietQR / SePay)</label>
                                <select
                                    value={data.sepay_bank_code}
                                    onChange={(e) => {
                                        const code = e.target.value;
                                        const found = SEPAY_BANKS.find((b) => b.code === code);
                                        setData((prev) => ({
                                            ...prev,
                                            sepay_bank_code: code,
                                            bank_name: found ? found.name : prev.bank_name,
                                        }));
                                    }}
                                    className="w-full rounded border-slate-300 bg-white"
                                >
                                    {SEPAY_BANKS.map((b) => (
                                        <option key={b.code} value={b.code}>
                                            {b.code} — {b.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Tên hiển thị ngân hàng</label>
                                <input value={data.bank_name} onChange={e => setData('bank_name', e.target.value)} className="w-full rounded border-slate-300" />
                                {errors.bank_name && <p className="text-sm text-red-600 mt-1">{errors.bank_name}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Tên chủ tài khoản</label>
                                <input value={data.bank_account_name} onChange={e => setData('bank_account_name', e.target.value)} className="w-full rounded border-slate-300" />
                                {errors.bank_account_name && <p className="text-sm text-red-600 mt-1">{errors.bank_account_name}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Số tài khoản nhận tiền</label>
                                <input value={data.bank_account_number} onChange={e => setData('bank_account_number', e.target.value)} className="w-full rounded border-slate-300 font-mono" />
                                {errors.bank_account_number && <p className="text-sm text-red-600 mt-1">{errors.bank_account_number}</p>}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1">SePay Webhook API Key (Secret Token)</label>
                            <input
                                type="password"
                                value={data.sepay_api_key}
                                onChange={e => setData('sepay_api_key', e.target.value)}
                                placeholder="Dán API Key cấu hình xác thực Webhook từ SePay (tùy chọn)..."
                                className="w-full rounded border-slate-300 font-mono text-sm"
                            />
                            {errors.sepay_api_key && <p className="text-sm text-red-600 mt-1">{errors.sepay_api_key}</p>}
                        </div>
                    </div>
                    <button disabled={processing} className="px-5 py-2 rounded bg-blue-700 text-white disabled:opacity-50">Lưu cấu hình</button>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
