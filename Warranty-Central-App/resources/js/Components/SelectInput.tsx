import { useState, useRef, useEffect } from 'react';

export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

interface SelectInputProps {
    options: SelectOption[];
    value: string | number | (string | number)[];
    onChange: (value: any) => void;
    className?: string;
    placeholder?: string;
    disabled?: boolean;
    id?: string;
    multiple?: boolean;
    required?: boolean;
}

export default function SelectInput({
    options,
    value,
    onChange,
    className = '',
    placeholder = 'Chọn...',
    disabled = false,
    id,
    multiple = false
}: SelectInputProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Compute selected label(s) for display
    let displayLabel = placeholder;
    if (multiple) {
        const valueArr = Array.isArray(value) ? value : [];
        if (valueArr.length > 0) {
            displayLabel = `Đã chọn ${valueArr.length} mục`;
        }
    } else {
        const selectedOption = options.find(opt => String(opt.value) === String(value));
        if (selectedOption) {
            displayLabel = selectedOption.label;
        }
    }

    // Close on click/touch outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent | TouchEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setSearchQuery(''); // Reset search when closed
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('touchstart', handleClickOutside, { passive: true });
            
            // Chỉ auto-focus thanh tìm kiếm trên màn hình lớn (Desktop), tránh làm bàn phím ảo Mobile bật lên gây giật màn hình
            if (window.innerWidth >= 768) {
                setTimeout(() => {
                    searchInputRef.current?.focus();
                }, 50);
            }
        }
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, [isOpen]);

    const filteredOptions = options.filter(option => 
        option.label.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleOptionClick = (option: SelectOption) => {
        if (option.disabled) return;

        if (multiple) {
            const valueArr = Array.isArray(value) ? [...value] : [];
            const index = valueArr.findIndex(v => String(v) === String(option.value));
            
            if (index > -1) {
                // Remove
                valueArr.splice(index, 1);
            } else {
                // Add
                valueArr.push(option.value);
            }
            onChange(valueArr);
        } else {
            onChange(option.value);
            setIsOpen(false);
            setSearchQuery('');
        }
    };

    const isSelected = (optValue: string | number) => {
        if (multiple) {
            const valueArr = Array.isArray(value) ? value : [];
            return valueArr.some(v => String(v) === String(optValue));
        }
        return String(value) === String(optValue);
    };

    return (
        <div ref={containerRef} className={`relative ${className}`} id={id}>
            <button
                type="button"
                disabled={disabled}
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    w-full flex items-center justify-between px-4 py-2.5 bg-white 
                    border border-slate-300 rounded-xl outline-none transition-all
                    ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'hover:border-blue-500 focus:border-blue-600 focus:ring-4 focus:ring-blue-100'}
                    ${isOpen ? 'border-blue-600 ring-4 ring-blue-100' : ''}
                `}
            >
                <span className={`block truncate ${!value || (multiple && Array.isArray(value) && value.length === 0) ? 'text-slate-400 font-normal' : 'text-brand-navy font-medium'}`}>
                    {displayLabel}
                </span>
                <span className="material-symbols-outlined text-slate-500 text-[20px] pointer-events-none transition-transform duration-300" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)' }}>
                    expand_more
                </span>
            </button>

            {isOpen && !disabled && (
                <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100 flex flex-col">
                    <div className="p-3 border-b border-slate-100 bg-slate-50/50">
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
                                search
                            </span>
                            <input 
                                ref={searchInputRef}
                                type="text"
                                className="w-full pl-10 pr-4 py-2.5 bg-white text-sm border border-slate-300 rounded-xl outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 text-slate-900 placeholder:text-slate-400 transition-all font-medium"
                                placeholder="Tìm kiếm..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                    </div>
                    <ul className="max-h-64 overflow-y-auto p-2">
                        {filteredOptions.map((option) => (
                            <li key={option.value}>
                                <button
                                    type="button"
                                    disabled={option.disabled}
                                    onClick={() => handleOptionClick(option)}
                                    className={`
                                        w-full text-left px-4 py-2.5 mb-1 rounded-xl text-sm transition-colors flex items-center justify-between font-medium
                                        ${option.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-50'}
                                        ${isSelected(option.value) ? 'bg-blue-50 text-blue-600 font-semibold' : 'text-slate-800'}
                                    `}
                                >
                                    <span className="truncate flex-1 pr-4">{option.label}</span>
                                    {multiple ? (
                                        <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isSelected(option.value) ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300'}`}>
                                            {isSelected(option.value) && <span className="material-symbols-outlined text-[14px] font-bold">check</span>}
                                        </div>
                                    ) : (
                                        isSelected(option.value) && (
                                            <span className="material-symbols-outlined text-[20px] text-blue-600">check</span>
                                        )
                                    )}
                                </button>
                            </li>
                        ))}
                        {filteredOptions.length === 0 && (
                            <li className="px-4 py-6 text-center text-sm text-slate-400 font-medium">
                                Không tìm thấy kết quả
                            </li>
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
