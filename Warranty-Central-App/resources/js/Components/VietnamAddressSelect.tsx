import { useState, useEffect } from 'react';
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

export default function VietnamAddressSelect({ value = '', onChange, className = '', placeholder = 'Số nhà, tên đường...' }: VietnamAddressSelectProps) {
    const [provinces, setProvinces] = useState<Location[]>([]);
    const [districts, setDistricts] = useState<Location[]>([]);
    const [wards, setWards] = useState<Location[]>([]);

    const [selectedProvince, setSelectedProvince] = useState<Location | null>(null);
    const [selectedDistrict, setSelectedDistrict] = useState<Location | null>(null);
    const [selectedWard, setSelectedWard] = useState<Location | null>(null);
    const [street, setStreet] = useState('');

    useEffect(() => {
        fetch('https://provinces.open-api.vn/api/p/')
            .then(res => res.json())
            .then(data => setProvinces(data))
            .catch(err => console.error(err));
    }, []);

    useEffect(() => {
        if (selectedProvince) {
            fetch(`https://provinces.open-api.vn/api/p/${selectedProvince.code}?depth=2`)
                .then(res => res.json())
                .then(data => setDistricts(data.districts))
                .catch(err => console.error(err));
        } else {
            setDistricts([]);
            setSelectedDistrict(null);
            setWards([]);
            setSelectedWard(null);
        }
    }, [selectedProvince]);

    useEffect(() => {
        if (selectedDistrict) {
            fetch(`https://provinces.open-api.vn/api/d/${selectedDistrict.code}?depth=2`)
                .then(res => res.json())
                .then(data => setWards(data.wards))
                .catch(err => console.error(err));
        } else {
            setWards([]);
            setSelectedWard(null);
        }
    }, [selectedDistrict]);

    useEffect(() => {
        const parts = [];
        if (street.trim()) parts.push(street.trim());
        if (selectedWard) parts.push(selectedWard.name);
        if (selectedDistrict) parts.push(selectedDistrict.name);
        if (selectedProvince) parts.push(selectedProvince.name);
        
        const finalAddress = parts.join(', ');
        
        // Prevent continuous re-rendering by checking if it changed
        if (finalAddress !== value) {
            onChange(finalAddress);
        }
    }, [street, selectedWard, selectedDistrict, selectedProvince]);

    // Đồng bộ khi value từ props thay đổi (ví dụ: bấm "Dùng địa chỉ của khách hàng")
    useEffect(() => {
        const parts = [];
        if (street.trim()) parts.push(street.trim());
        if (selectedWard) parts.push(selectedWard.name);
        if (selectedDistrict) parts.push(selectedDistrict.name);
        if (selectedProvince) parts.push(selectedProvince.name);
        const currentAssembled = parts.join(', ');

        if (value && value !== currentAssembled) {
            setStreet(value);
            setSelectedProvince(null);
            setSelectedDistrict(null);
            setSelectedWard(null);
        } else if (!value && currentAssembled) {
            setStreet('');
            setSelectedProvince(null);
            setSelectedDistrict(null);
            setSelectedWard(null);
        }
    }, [value]);

    return (
        <div className={`space-y-3 ${className}`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <SelectInput
                    value={selectedProvince ? selectedProvince.code : ''}
                    onChange={(code) => {
                        const p = provinces.find(x => x.code === Number(code));
                        setSelectedProvince(p || null);
                        setSelectedDistrict(null);
                        setSelectedWard(null);
                    }}
                    options={[
                        { value: '', label: 'Tỉnh/Thành phố' },
                        ...provinces.map(p => ({ value: p.code, label: p.name }))
                    ]}
                    className="w-full"
                />
                
                <SelectInput
                    value={selectedDistrict ? selectedDistrict.code : ''}
                    onChange={(code) => {
                        const d = districts.find(x => x.code === Number(code));
                        setSelectedDistrict(d || null);
                        setSelectedWard(null);
                    }}
                    options={[
                        { value: '', label: 'Quận/Huyện' },
                        ...districts.map(d => ({ value: d.code, label: d.name }))
                    ]}
                    className="w-full"
                    disabled={!selectedProvince}
                />
                
                <SelectInput
                    value={selectedWard ? selectedWard.code : ''}
                    onChange={(code) => {
                        const w = wards.find(x => x.code === Number(code));
                        setSelectedWard(w || null);
                    }}
                    options={[
                        { value: '', label: 'Phường/Xã' },
                        ...wards.map(w => ({ value: w.code, label: w.name }))
                    ]}
                    className="w-full"
                    disabled={!selectedDistrict}
                />
            </div>
            
            <TextInput
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder={placeholder}
                className="w-full"
            />
            {value && (
                <div className="flex items-center gap-2 text-xs text-slate-700 bg-blue-50/80 border border-blue-200/80 px-3 py-2 rounded-xl font-medium mt-1">
                    <span className="material-symbols-outlined text-[16px] text-blue-600 shrink-0">location_on</span>
                    <span className="truncate">Địa chỉ xem trước: <strong className="text-blue-700 font-semibold">{value}</strong></span>
                </div>
            )}
        </div>
    );
}
