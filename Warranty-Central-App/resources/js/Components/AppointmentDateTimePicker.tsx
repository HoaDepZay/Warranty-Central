import { useState, useMemo, useRef, useEffect } from 'react';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

dayjs.locale('vi');

const HOURS = [
    '07', '08', '09', '10', '11', '12', 
    '13', '14', '15', '16', '17', '18', '19', '20', '21'
];

const END_HOURS = [
    '07', '08', '09', '10', '11', '12', 
    '13', '14', '15', '16', '17', '18', '19', '20', '21', '22'
];

const MINUTES = [
    '00', '05', '10', '15', '20', '25', 
    '30', '35', '40', '45', '50', '55'
];

interface AppointmentDateTimePickerProps {
    date: string;
    timeSlotStart: string;
    timeSlotEnd: string;
    onChangeDate: (date: string) => void;
    onChangeTimeSlotStart: (time: string) => void;
    onChangeTimeSlotEnd: (time: string) => void;
    errorDate?: string;
    errorTime?: string;
    className?: string;
}

interface TimeSelectDropdownProps {
    value: string;
    options: string[];
    labelSuffix?: string;
    onChange: (val: string) => void;
    className?: string;
}

function TimeSelectDropdown({
    value,
    options,
    labelSuffix = '',
    onChange,
    className = '',
}: TimeSelectDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const selectedItemRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent | TouchEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('touchstart', handleClickOutside, { passive: true });
            setTimeout(() => {
                // Chỉ cuộn nội bộ bên trong menu thả xuống, tuyệt đối không dùng scrollIntoView làm giật viewport mobile
                if (listRef.current && selectedItemRef.current) {
                    listRef.current.scrollTop = Math.max(0, selectedItemRef.current.offsetTop - 36);
                }
            }, 30);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div ref={dropdownRef} className={`relative flex-1 ${className}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between px-3 py-2 bg-white border rounded-lg font-mono font-bold text-sm text-neutral-900 transition-all shadow-2xs select-none cursor-pointer ${
                    isOpen ? 'border-black ring-1 ring-black bg-neutral-50' : 'border-neutral-300 hover:border-black hover:bg-neutral-50'
                }`}
            >
                <span className="truncate">{value} {labelSuffix}</span>
                <span 
                    className="material-symbols-outlined text-[18px] text-neutral-500 transition-transform duration-200 pointer-events-none"
                    style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                >
                    expand_more
                </span>
            </button>

            {isOpen && (
                <div 
                    ref={listRef}
                    className="absolute left-0 top-full mt-1.5 w-full min-w-[105px] max-h-56 overflow-y-auto bg-white border border-neutral-200 rounded-xl shadow-xl z-50 p-1 flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-100"
                >
                    {options.map((opt) => {
                        const isSelected = opt === value;
                        return (
                            <button
                                key={opt}
                                ref={isSelected ? selectedItemRef : undefined}
                                type="button"
                                onClick={() => {
                                    onChange(opt);
                                    setIsOpen(false);
                                }}
                                className={`w-full text-center py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    isSelected
                                        ? 'bg-black text-white shadow-xs'
                                        : 'text-neutral-700 hover:bg-neutral-100 hover:text-black'
                                }`}
                            >
                                {opt} {labelSuffix}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default function AppointmentDateTimePicker({
    date,
    timeSlotStart,
    timeSlotEnd,
    onChangeDate,
    onChangeTimeSlotStart,
    onChangeTimeSlotEnd,
    errorDate,
    errorTime,
    className = '',
}: AppointmentDateTimePickerProps) {
    const selectedDateObj = useMemo(() => (date ? dayjs(date) : dayjs().add(1, 'day')), [date]);
    const [calendarMonth, setCalendarMonth] = useState(() => selectedDateObj.startOf('month'));

    // Tách giờ và phút hiện tại
    const [startHour = '08', startMin = '00'] = (timeSlotStart || '08:00').split(':');
    const [endHour = '09', endMin = '00'] = (timeSlotEnd || '09:00').split(':');

    // Tính toán số phút ca hẹn
    const durationMinutes = useMemo(() => {
        const [sh, sm] = (timeSlotStart || '08:00').split(':').map(Number);
        const [eh, em] = (timeSlotEnd || '09:00').split(':').map(Number);
        return (eh * 60 + em) - (sh * 60 + sm);
    }, [timeSlotStart, timeSlotEnd]);

    const durationText = useMemo(() => {
        if (durationMinutes <= 0) return null;
        const h = Math.floor(durationMinutes / 60);
        const m = durationMinutes % 60;
        if (h > 0 && m > 0) return `Ca ${h}h ${m}p`;
        if (h > 0) return `Ca ${h} giờ`;
        return `Ca ${m} phút`;
    }, [durationMinutes]);

    // Xử lý đổi giờ bắt đầu
    const handleStartHourChange = (newHour: string) => {
        const newStart = `${newHour}:${startMin}`;
        onChangeTimeSlotStart(newStart);

        // Tự động điều chỉnh giờ kết thúc nếu thời gian kết thúc <= thời gian bắt đầu
        const startTotalMin = Number(newHour) * 60 + Number(startMin);
        const endTotalMin = Number(endHour) * 60 + Number(endMin);
        if (endTotalMin <= startTotalMin) {
            const nextHourNum = Math.min(Number(newHour) + 1, 22);
            const nextHourStr = String(nextHourNum).padStart(2, '0');
            onChangeTimeSlotEnd(`${nextHourStr}:${startMin}`);
        }
    };

    // Xử lý đổi phút bắt đầu
    const handleStartMinChange = (newMin: string) => {
        const newStart = `${startHour}:${newMin}`;
        onChangeTimeSlotStart(newStart);

        const startTotalMin = Number(startHour) * 60 + Number(newMin);
        const endTotalMin = Number(endHour) * 60 + Number(endMin);
        if (endTotalMin <= startTotalMin) {
            const nextHourNum = Math.min(Number(startHour) + 1, 22);
            const nextHourStr = String(nextHourNum).padStart(2, '0');
            onChangeTimeSlotEnd(`${nextHourStr}:${newMin}`);
        }
    };

    // Xử lý đổi giờ kết thúc
    const handleEndHourChange = (newHour: string) => {
        onChangeTimeSlotEnd(`${newHour}:${endMin}`);
    };

    // Xử lý đổi phút kết thúc
    const handleEndMinChange = (newMin: string) => {
        onChangeTimeSlotEnd(`${endHour}:${newMin}`);
    };

    // Lưới ngày trong tháng
    const calendarDays = useMemo(() => {
        const startOfMonth = calendarMonth.startOf('month');
        const endOfMonth = calendarMonth.endOf('month');
        const startDayOfWeek = (startOfMonth.day() + 6) % 7; // T2=0, ..., CN=6
        
        const days: Array<{ date: dayjs.Dayjs; isCurrentMonth: boolean; isPast: boolean; isToday: boolean }> = [];
        
        // Ngày tháng trước
        for (let i = startDayOfWeek - 1; i >= 0; i--) {
            const d = startOfMonth.subtract(i + 1, 'day');
            days.push({
                date: d,
                isCurrentMonth: false,
                isPast: d.isBefore(dayjs(), 'day'),
                isToday: d.isSame(dayjs(), 'day'),
            });
        }
        
        // Ngày tháng hiện tại
        for (let i = 1; i <= endOfMonth.date(); i++) {
            const d = startOfMonth.date(i);
            days.push({
                date: d,
                isCurrentMonth: true,
                isPast: d.isBefore(dayjs(), 'day'),
                isToday: d.isSame(dayjs(), 'day'),
            });
        }
        
        // Ngày tháng kế tiếp để tròn tuần
        const remaining = (7 - (days.length % 7)) % 7;
        for (let i = 1; i <= remaining; i++) {
            const d = endOfMonth.add(i, 'day');
            days.push({
                date: d,
                isCurrentMonth: false,
                isPast: d.isBefore(dayjs(), 'day'),
                isToday: d.isSame(dayjs(), 'day'),
            });
        }
        
        return days;
    }, [calendarMonth]);

    return (
        <div className={`space-y-5 ${className}`}>
            {/* 1. Phần chọn Lịch hẹn */}
            <div className="bg-white border border-neutral-300 rounded-xl p-4 sm:p-5 shadow-xs">
                {/* Header Ngày hẹn */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-3 border-b border-neutral-100">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-neutral-900 text-white flex items-center justify-center">
                            <span className="material-symbols-outlined text-[16px]">calendar_month</span>
                        </div>
                        <span className="text-xs font-bold text-neutral-800 uppercase tracking-wide">
                            Ngày hẹn hỗ trợ
                        </span>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-900 text-white text-xs font-semibold shadow-xs capitalize">
                        <span className="material-symbols-outlined text-[14px]">event</span>
                        {date ? dayjs(date).format('dddd, DD/MM/YYYY') : 'Chưa chọn'}
                    </span>
                </div>

                {/* Tháng & Nút chuyển tháng */}
                <div className="flex items-center justify-between mb-3 bg-neutral-50 px-3 py-2 rounded-lg border border-neutral-200">
                    <button
                        type="button"
                        onClick={() => setCalendarMonth(prev => prev.subtract(1, 'month'))}
                        className="w-8 h-8 rounded-md bg-white border border-neutral-200 hover:border-black text-neutral-700 hover:text-black flex items-center justify-center transition-all shadow-xs"
                        title="Tháng trước"
                    >
                        <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    
                    <h4 className="font-bold text-sm text-neutral-900 capitalize select-none">
                        {calendarMonth.format('MMMM [năm] YYYY')}
                    </h4>

                    <button
                        type="button"
                        onClick={() => setCalendarMonth(prev => prev.add(1, 'month'))}
                        className="w-8 h-8 rounded-md bg-white border border-neutral-200 hover:border-black text-neutral-700 hover:text-black flex items-center justify-center transition-all shadow-xs"
                        title="Tháng sau"
                    >
                        <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                </div>

                {/* Tên các thứ trong tuần */}
                <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-neutral-400 uppercase mb-1.5 select-none">
                    <span>T2</span>
                    <span>T3</span>
                    <span>T4</span>
                    <span>T5</span>
                    <span>T6</span>
                    <span>T7</span>
                    <span className="text-red-500">CN</span>
                </div>

                {/* Grid các ngày */}
                <div className="grid grid-cols-7 gap-1.5">
                    {calendarDays.map((item, idx) => {
                        const dateStr = item.date.format('YYYY-MM-DD');
                        const isSelected = date === dateStr;
                        const isDisabled = item.isPast;

                        return (
                            <button
                                key={idx}
                                type="button"
                                disabled={isDisabled}
                                onClick={() => onChangeDate(dateStr)}
                                className={`h-9 sm:h-10 rounded-lg text-xs font-semibold flex flex-col items-center justify-center transition-all relative ${
                                    isDisabled 
                                        ? 'text-neutral-300 cursor-not-allowed bg-transparent' 
                                        : isSelected
                                            ? 'bg-neutral-900 text-white shadow-xs font-bold'
                                            : item.isToday
                                                ? 'bg-white border-2 border-neutral-900 text-neutral-900 font-bold hover:bg-neutral-100'
                                                : item.isCurrentMonth
                                                    ? 'bg-white border border-neutral-200 text-neutral-800 hover:border-black hover:bg-neutral-50 shadow-2xs'
                                                    : 'bg-transparent text-neutral-400 hover:bg-neutral-100'
                                }`}
                            >
                                <span>{item.date.date()}</span>
                                {item.isToday && !isSelected && (
                                    <span className="w-1 h-1 rounded-full bg-neutral-900 -mt-0.5"></span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {errorDate && <p className="text-red-500 text-xs mt-2 font-medium">{errorDate}</p>}
            </div>

            {/* 2. Phần chọn Giờ - Phút hẹn */}
            <div className="bg-white border border-neutral-300 rounded-xl p-4 sm:p-5 shadow-xs">
                {/* Header Khung giờ */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-3 border-b border-neutral-100">
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-neutral-900 text-white flex items-center justify-center">
                            <span className="material-symbols-outlined text-[16px]">schedule</span>
                        </div>
                        <span className="text-xs font-bold text-neutral-800 uppercase tracking-wide">
                            Khung giờ hỗ trợ
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {durationText && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-800 text-xs font-semibold border border-neutral-200">
                                {durationText}
                            </span>
                        )}
                        <span className="font-mono text-xs font-bold text-neutral-900">
                            {timeSlotStart} – {timeSlotEnd}
                        </span>
                    </div>
                </div>

                {/* Hai khung giờ Bắt đầu & Kết thúc */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Bắt đầu */}
                    <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3 hover:border-neutral-300 transition-all">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-2">
                            <span className="material-symbols-outlined text-[15px] text-neutral-700">play_circle</span>
                            <span>Giờ bắt đầu</span>
                        </div>
                        <div className="flex items-center justify-center gap-2">
                            {/* Chọn Giờ */}
                            <TimeSelectDropdown
                                value={startHour}
                                options={HOURS}
                                labelSuffix="giờ"
                                onChange={handleStartHourChange}
                            />

                            <span className="font-mono font-bold text-neutral-400 text-base select-none">:</span>

                            {/* Chọn Phút */}
                            <TimeSelectDropdown
                                value={startMin}
                                options={MINUTES}
                                labelSuffix="phút"
                                onChange={handleStartMinChange}
                            />
                        </div>
                    </div>

                    {/* Kết thúc */}
                    <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-3 hover:border-neutral-300 transition-all">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-2">
                            <span className="material-symbols-outlined text-[15px] text-neutral-700">stop_circle</span>
                            <span>Giờ kết thúc</span>
                        </div>
                        <div className="flex items-center justify-center gap-2">
                            {/* Chọn Giờ */}
                            <TimeSelectDropdown
                                value={endHour}
                                options={END_HOURS}
                                labelSuffix="giờ"
                                onChange={handleEndHourChange}
                            />

                            <span className="font-mono font-bold text-neutral-400 text-base select-none">:</span>

                            {/* Chọn Phút */}
                            <TimeSelectDropdown
                                value={endMin}
                                options={MINUTES}
                                labelSuffix="phút"
                                onChange={handleEndMinChange}
                            />
                        </div>
                    </div>
                </div>

                {/* Cảnh báo nếu giờ kết thúc <= giờ bắt đầu */}
                {durationMinutes <= 0 && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-red-600 font-semibold bg-red-50 p-2 rounded-lg border border-red-200">
                        <span className="material-symbols-outlined text-[16px]">warning</span>
                        <span>Giờ kết thúc phải lớn hơn giờ bắt đầu</span>
                    </div>
                )}

                {errorTime && <p className="text-red-500 text-xs mt-2 font-medium">{errorTime}</p>}
            </div>
        </div>
    );
}
