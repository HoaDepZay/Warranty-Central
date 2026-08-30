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
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedOption = options.find(opt => opt.value.toString() === value?.toString());

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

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
                <div className="absolute z-50 w-full mt-1 bg-surface-container-lowest border border-surface-border rounded-lg shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                    <ul className="max-h-60 overflow-y-auto p-1">
                        {options.map((option) => (
                            <li key={option.value}>
                                <button
                                    type="button"
                                    disabled={option.disabled}
                                    onClick={() => {
                                        if (!option.disabled) {
                                            onChange(option.value);
                                            setIsOpen(false);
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
                        {options.length === 0 && (
                            <li className="px-3 py-4 text-center text-sm text-secondary">
                                No options available
                            </li>
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}
