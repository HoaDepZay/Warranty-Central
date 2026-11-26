import { useState, useEffect, useRef } from 'react';
import SelectInput from './SelectInput';
import TextInput from './TextInput';

interface VietnamAddressSelectProps {
    value?: string;
    onChange: (address: string) => void;
    className?: string;
    placeholder?: string;
}

interface Location {
    code: number;
    name: string;
}

// Bộ nhớ đệm module để không phải fetch lại danh sách tỉnh thành nhiều lần
let cachedProvinces: Location[] = [];
const districtCache = new Map<number, Location[]>();
const wardCache = new Map<number, Location[]>();

export default function VietnamAddressSelect({
    value = '',
    onChange,
    className = '',
    placeholder = 'Số nhà, tên đường, tòa nhà/căn hộ...',
}: VietnamAddressSelectProps) {
    const [mode, setMode] = useState<'structured' | 'direct'>('structured');
    const [provinces, setProvinces] = useState<Location[]>(cachedProvinces);
    const [districts, setDistricts] = useState<Location[]>([]);
    const [wards, setWards] = useState<Location[]>([]);

    const [selectedProvince, setSelectedProvince] = useState<Location | null>(null);
    const [selectedDistrict, setSelectedDistrict] = useState<Location | null>(null);
    const [selectedWard, setSelectedWard] = useState<Location | null>(null);
    const [street, setStreet] = useState(value);

    // Tải danh sách tỉnh/thành phố 1 lần duy nhất
    useEffect(() => {
        if (cachedProvinces.length > 0) {
            setProvinces(cachedProvinces);
            return;
        }

        fetch('https://provinces.open-api.vn/api/p/')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    cachedProvinces = data;
                    setProvinces(data);
                }
            })
            .catch(err => {
                console.warn('Không thể tải danh sách tỉnh/thành, chuyển sang chế độ nhập trực tiếp:', err);
                setMode('direct');
            });
    }, []);

    // Tải danh sách quận/huyện khi đổi tỉnh/thành
    useEffect(() => {
        if (!selectedProvince) {
            setDistricts([]);
            setSelectedDistrict(null);
            setWards([]);
            setSelectedWard(null);
            return;
        }

        if (districtCache.has(selectedProvince.code)) {
            setDistricts(districtCache.get(selectedProvince.code) || []);
            return;
        }

        fetch(`https://provinces.open-api.vn/api/p/${selectedProvince.code}?depth=2`)
            .then(res => res.json())
            .then(data => {
                if (data && Array.isArray(data.districts)) {
                    districtCache.set(selectedProvince.code, data.districts);
                    setDistricts(data.districts);
                }
            })
            .catch(err => console.error(err));
    }, [selectedProvince]);

    // Tải danh sách phường/xã khi đổi quận/huyện
    useEffect(() => {
        if (!selectedDistrict) {
            setWards([]);
            setSelectedWard(null);
            return;
        }

        if (wardCache.has(selectedDistrict.code)) {
            setWards(wardCache.get(selectedDistrict.code) || []);
            return;
        }

        fetch(`https://provinces.open-api.vn/api/d/${selectedDistrict.code}?depth=2`)
            .then(res => res.json())
            .then(data => {
                if (data && Array.isArray(data.wards)) {
                    wardCache.set(selectedDistrict.code, data.wards);
                    setWards(data.wards);
                }
            })
            .catch(err => console.error(err));
    }, [selectedDistrict]);

    // Đồng bộ khi value bên ngoài thay đổi (ví dụ: bấm nút "Dùng địa chỉ hiện tại của khách hàng")
    const lastNotifiedAddressRef = useRef<string>(value);
    useEffect(() => {
        if (value !== lastNotifiedAddressRef.current) {
            setStreet(value);
            lastNotifiedAddressRef.current = value;
        }
    }, [value]);

    // Hàm thông báo địa chỉ mới lên parent dứt khoát theo tương tác người dùng (KHÔNG DÙNG useEffect vòng lặp)
    const notifyChange = (
        currentStreet: string,
        prov: Location | null,
        dist: Location | null,
        wrd: Location | null
    ) => {
        if (mode === 'direct') {
            lastNotifiedAddressRef.current = currentStreet;
            onChange(currentStreet);
            return;
        }

        const parts: string[] = [];
        if (currentStreet.trim()) parts.push(currentStreet.trim());
        if (wrd) parts.push(wrd.name);
        if (dist) parts.push(dist.name);
        if (prov) parts.push(prov.name);

        const assembled = parts.join(', ');
        lastNotifiedAddressRef.current = assembled;
        onChange(assembled);
    };

    const handleProvinceChange = (code: string | number) => {
        const p = provinces.find(x => x.code === Number(code)) || null;
        setSelectedProvince(p);
        setSelectedDistrict(null);
        setSelectedWard(null);
        notifyChange(street, p, null, null);
    };

    const handleDistrictChange = (code: string | number) => {
        const d = districts.find(x => x.code === Number(code)) || null;
        setSelectedDistrict(d);
        setSelectedWard(null);
        notifyChange(street, selectedProvince, d, null);
    };

    const handleWardChange = (code: string | number) => {
        const w = wards.find(x => x.code === Number(code)) || null;
        setSelectedWard(w);
        notifyChange(street, selectedProvince, selectedDistrict, w);
    };

    const handleStreetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setStreet(val);
        notifyChange(val, selectedProvince, selectedDistrict, selectedWard);
    };

    const handleDirectAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setStreet(val);
        lastNotifiedAddressRef.current = val;
        onChange(val);
    };

    return (
        <div className={`space-y-3 ${className}`}>
            {/* Chế độ nhập */}
            <div className="flex items-center justify-between text-xs text-neutral-500 pb-1">
                <span className="font-medium">
                    {mode === 'structured' ? 'Chọn theo cấp hành chính' : 'Nhập nhanh trực tiếp'}
                </span>
                <button
                    type="button"
                    onClick={() => {
                        const newMode = mode === 'structured' ? 'direct' : 'structured';
                        setMode(newMode);
                        if (newMode === 'direct') {
                            setStreet(value);
                        }
                    }}
                    className="text-neutral-700 hover:text-black font-semibold underline cursor-pointer"
                >
                    {mode === 'structured' ? '✏️ Chuyển sang gõ trực tiếp' : '🗺️ Chọn theo Tỉnh/Quận/Xã'}
                </button>
            </div>

            {mode === 'structured' ? (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <SelectInput
                            value={selectedProvince ? selectedProvince.code : ''}
                            onChange={handleProvinceChange}
                            options={[
                                { value: '', label: 'Tỉnh / Thành phố' },
                                ...provinces.map(p => ({ value: p.code, label: p.name })),
                            ]}
                            className="w-full"
                        />

                        <SelectInput
                            value={selectedDistrict ? selectedDistrict.code : ''}
                            onChange={handleDistrictChange}
                            options={[
                                { value: '', label: 'Quận / Huyện' },
                                ...districts.map(d => ({ value: d.code, label: d.name })),
                            ]}
                            className="w-full"
                            disabled={!selectedProvince}
                        />

                        <SelectInput
                            value={selectedWard ? selectedWard.code : ''}
                            onChange={handleWardChange}
                            options={[
                                { value: '', label: 'Phường / Xã' },
                                ...wards.map(w => ({ value: w.code, label: w.name })),
                            ]}
                            className="w-full"
                            disabled={!selectedDistrict}
                        />
                    </div>

                    <TextInput
                        type="text"
                        value={street}
                        onChange={handleStreetChange}
                        placeholder={placeholder}
                        className="w-full text-sm py-2.5 px-3.5 border-neutral-300 rounded-xl"
                    />
                </>
            ) : (
                <TextInput
                    type="text"
                    value={street}
                    onChange={handleDirectAddressChange}
                    placeholder="VD: 123 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh"
                    className="w-full text-sm py-2.5 px-3.5 border-neutral-300 rounded-xl"
                />
            )}

            {/* Địa chỉ xem trước / kết quả */}
            {value && (
                <div className="flex items-center gap-2 text-xs text-neutral-800 bg-neutral-100 border border-neutral-300 px-3 py-2 rounded-xl font-medium mt-1">
                    <span className="material-symbols-outlined text-[16px] text-neutral-700 shrink-0">location_on</span>
                    <span className="truncate">
                        Địa chỉ ghi nhận: <strong className="text-black font-bold">{value}</strong>
                    </span>
                </div>
            )}
        </div>
    );
}
