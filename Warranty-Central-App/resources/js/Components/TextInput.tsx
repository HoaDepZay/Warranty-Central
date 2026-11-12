import {
    forwardRef,
    InputHTMLAttributes,
    useEffect,
    useImperativeHandle,
    useRef,
    useState
} from 'react';

export default forwardRef(function TextInput(
    {
        type = 'text',
        className = '',
        isFocused = false,
        ...props
    }: InputHTMLAttributes<HTMLInputElement> & { isFocused?: boolean },
    ref,
) {
    const localRef = useRef<HTMLInputElement>(null);
    const [showPassword, setShowPassword] = useState(false);
    
    // Nếu props truyền vào là password, ta sẽ lưu lại trạng thái gốc
    const isPasswordField = type === 'password';
    // Đổi type động dựa trên nút bấm con mắt
    const currentType = isPasswordField ? (showPassword ? 'text' : 'password') : type;

    useImperativeHandle(ref, () => ({
        focus: () => localRef.current?.focus(),
    }));

    useEffect(() => {
        if (isFocused) {
            localRef.current?.focus();
        }
    }, [isFocused]);

    const inputClasses = 'rounded-xl border-slate-300 shadow-xs focus:border-blue-600 focus:ring-4 focus:ring-blue-100 text-slate-800 placeholder-slate-400 text-sm py-2.5 transition-all ' + className;

    if (isPasswordField) {
        return (
            <div className="relative w-full">
                <input
                    {...props}
                    type={currentType}
                    className={`${inputClasses} pr-10`}
                    ref={localRef}
                />
                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
                    tabIndex={-1}
                >
                    <span className="material-symbols-outlined text-[20px]">
                        {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                </button>
            </div>
        );
    }

    return (
        <input
            {...props}
            type={type}
            className={inputClasses}
            ref={localRef}
        />
    );
});
