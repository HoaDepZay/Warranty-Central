import { useState, useRef, useEffect } from 'react';

export interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

interface SelectInputProps {
    options: SelectOption[];
    value: string | number;
    onChange: (value: string | number) => void;
    className?: string;
    placeholder?: string;
    disabled?: boolean;
    id?: string;
}

export default function SelectInput({
    options,
    value,
    onChange,
    className = '',
    placeholder = 'Select...',
    disabled = false,
    id
}: SelectInputProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const selectedOption = options.find(opt => opt.value.toString() === value?.toString());

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setSearchQuery(''); // Reset search when closed
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            // Focus search input when opened
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 50);
        }
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const filteredOptions = options.filter(option => 
        option.label.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div ref={containerRef} className={`relative ${className}`} id={id}>
            <button
                type="button"
                disabled={disabled}
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    w-full flex items-center justify-between px-3 py-2 bg-surface 
                    border border-surface-border rounded outline-none transition-colors
                    ${disabled ? 'opacity-50 cursor-not-allowed bg-surface-container' : 'hover:border-primary focus:border-primary focus:ring-1 focus:ring-primary'}
                    ${isOpen ? 'border-primary ring-1 ring-primary' : ''}
                `}
            >
                <span className={`block truncate ${!selectedOption ? 'text-secondary' : 'text-on-surface'}`}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <span className="material-symbols-outlined text-secondary text-[20px] pointer-events-none">
                    expand_more
                </span>
            </button>

            {isOpen && !disabled && (
                <div className="absolute z-50 w-full mt-1 bg-surface-container-lowest border border-surface-border rounded-lg shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100 flex flex-col">
                    <div className="p-2 border-b border-surface-border sticky top-0 bg-surface-container-lowest z-10">
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-2 top-1/2 -translate-y-1/2 text-secondary text-[18px]">
                                search
                            </span>
                            <input 
                                ref={searchInputRef}
                                type="text"
                                className="w-full pl-8 pr-3 py-1.5 bg-surface text-sm border border-surface-border rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                                placeholder="Tìm kiếm..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                    </div>
                    <ul className="max-h-60 overflow-y-auto p-1">
                        {filteredOptions.map((option) => (
                            <li key={option.value}>
                                <button
                                    type="button"
                                    disabled={option.disabled}
                                    onClick={() => {
                                        if (!option.disabled) {
                                            onChange(option.value);
                                            setIsOpen(false);
                                            setSearchQuery('');
                                        }
                                    }}
                                    className={`
                                        w-full text-left px-3 py-2 rounded text-sm transition-colors flex items-center justify-between
                                        ${option.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-row-hover hover:text-primary'}
                                        ${selectedOption?.value.toString() === option.value.toString() ? 'bg-primary/10 text-primary font-medium' : 'text-on-surface'}
                                    `}
                                >
                                    <span className="truncate">{option.label}</span>
                                    {selectedOption?.value.toString() === option.value.toString() && (
                                        <span className="material-symbols-outlined text-[18px]">check</span>
                                    )}
                                </button>
                            </li>
                        ))}
                        {filteredOptions.length === 0 && (
                            <li className="px-3 py-4 text-center text-sm text-secondary">
                                Không tìm thấy kết quả
                            </li>
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
