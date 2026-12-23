import { useState } from 'react';

export interface DonutSegment {
    label: string;
    value: number;
    color: string;
}

interface DonutChartProps {
    segments: DonutSegment[];
    centerLabel: string;
    centerValue: string | number;
    size?: number;
    strokeWidth?: number;
}

export function DonutChart({
    segments,
    centerLabel,
    centerValue,
    size = 156,
    strokeWidth = 20,
}: DonutChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const center = size / 2;

    let cumulative = 0;

    return (
        <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative shrink-0" style={{ width: size, height: size }}>
                <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
                    <circle
                        cx={center}
                        cy={center}
                        r={radius}
                        fill="transparent"
                        stroke="#f1f5f9"
                        strokeWidth={strokeWidth}
                    />
                    {total > 0 &&
                        segments.map((seg, idx) => {
                            if (seg.value <= 0) return null;
                            const ratio = seg.value / total;
                            const dashLength = ratio * circumference;
                            const dashOffset = -cumulative * circumference;
                            cumulative += ratio;
                            const isHovered = hoveredIndex === idx;

                            return (
                                <circle
                                    key={seg.label}
                                    cx={center}
                                    cy={center}
                                    r={radius}
                                    fill="transparent"
                                    stroke={seg.color}
                                    strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                                    strokeDasharray={`${dashLength} ${circumference}`}
                                    strokeDashoffset={dashOffset}
                                    className="transition-all duration-300 cursor-pointer"
                                    onMouseEnter={() => setHoveredIndex(idx)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                />
                            );
                        })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
                    <span className="text-[11px] font-medium text-gray-500 leading-tight">
                        {hoveredIndex !== null ? segments[hoveredIndex]?.label : centerLabel}
                    </span>
                    <span className="text-xl font-extrabold text-gray-900 mt-0.5">
                        {hoveredIndex !== null ? segments[hoveredIndex]?.value : centerValue}
                    </span>
                </div>
            </div>

            <div className="flex-1 w-full space-y-2">
                {segments.map((seg, idx) => {
                    const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
                    const isHovered = hoveredIndex === idx;
                    return (
                        <div
                            key={seg.label}
                            onMouseEnter={() => setHoveredIndex(idx)}
                            onMouseLeave={() => setHoveredIndex(null)}
                            className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                                isHovered ? 'bg-slate-100' : 'hover:bg-slate-50'
                            }`}
                        >
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: seg.color }}
                                />
                                <span className="text-gray-700 font-medium truncate">{seg.label}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <span className="font-bold text-gray-900">{seg.value}</span>
                                <span className="text-[11px] text-gray-400 w-9 text-right">{pct}%</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export interface MonthlyRevenuePoint {
    month: string;
    repair: number;
    retail: number;
    total: number;
}

interface RevenueColumnChartProps {
    data: MonthlyRevenuePoint[];
    formatCurrency: (val: number) => string;
    formatCompact: (val: number) => string;
}

export function RevenueColumnChart({
    data,
    formatCurrency,
    formatCompact,
}: RevenueColumnChartProps) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
    const maxVal = Math.max(...data.map((d) => d.total), 1);
    const gridSteps = [1, 0.75, 0.5, 0.25, 0];

    return (
        <div className="relative bg-slate-50/80 border border-slate-200/80 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="text-xs font-bold text-gray-800">
                    Biểu đồ cột doanh thu 6 tháng gần nhất
                </span>
                <div className="flex items-center gap-4 text-[11px] font-medium text-gray-600">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" />
                        Sửa chữa &amp; Bảo hành
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                        Bán lẻ POS &amp; Website
                    </span>
                </div>
            </div>

            <div className="relative h-56 flex">
                {/* Y-axis labels */}
                <div className="flex flex-col justify-between pr-3 pb-7 text-[10px] font-medium text-gray-400 text-right w-14 shrink-0">
                    {gridSteps.map((step) => (
                        <span key={step}>{formatCompact(Math.round(maxVal * step))}</span>
                    ))}
                </div>

                {/* Plot area */}
                <div className="relative flex-1 flex flex-col">
                    <div className="relative flex-1 border-l border-b border-slate-200">
                        {/* Horizontal grid lines */}
                        {gridSteps.slice(0, 4).map((step, i) => (
                            <div
                                key={i}
                                className="absolute left-0 right-0 border-t border-dashed border-slate-200/80 pointer-events-none"
                                style={{ top: `${(1 - step) * 100}%` }}
                            />
                        ))}

                        {/* Columns */}
                        <div className="relative z-10 h-full grid grid-cols-6 gap-2 sm:gap-4 px-2 sm:px-4 items-end">
                            {data.map((m, idx) => {
                                const totalPct = maxVal > 0 ? (m.total / maxVal) * 100 : 0;
                                const repairPct = m.total > 0 ? (m.repair / m.total) * 100 : 0;
                                const retailPct = m.total > 0 ? (m.retail / m.total) * 100 : 0;
                                const isHovered = hoveredIdx === idx;

                                return (
                                    <div
                                        key={m.month}
                                        className="relative h-full flex flex-col justify-end items-center group cursor-pointer"
                                        onMouseEnter={() => setHoveredIdx(idx)}
                                        onMouseLeave={() => setHoveredIdx(null)}
                                    >
                                        {/* Hover Tooltip */}
                                        {isHovered && (
                                            <div className="absolute -top-2 -translate-y-full z-30 bg-slate-900 text-white text-[11px] rounded-lg px-3 py-2 shadow-lg whitespace-nowrap pointer-events-none">
                                                <div className="font-bold text-slate-200 border-b border-slate-700 pb-1 mb-1">
                                                    Tháng {m.month}
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-blue-300">Sửa chữa:</span>
                                                    <span className="font-semibold">{formatCurrency(m.repair)}</span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3">
                                                    <span className="text-emerald-300">Bán lẻ:</span>
                                                    <span className="font-semibold">{formatCurrency(m.retail)}</span>
                                                </div>
                                                <div className="flex items-center justify-between gap-3 border-t border-slate-700 mt-1 pt-1 font-bold">
                                                    <span>Tổng:</span>
                                                    <span>{formatCurrency(m.total)}</span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Value above bar */}
                                        <span className="text-[10px] font-semibold text-gray-600 mb-1 truncate max-w-full">
                                            {m.total > 0 ? formatCompact(m.total) : '0'}
                                        </span>

                                        {/* Stacked column */}
                                        <div
                                            className={`w-full max-w-[44px] rounded-t-md overflow-hidden flex flex-col-reverse transition-all duration-300 ${
                                                isHovered ? 'ring-2 ring-blue-400/60 brightness-105' : ''
                                            }`}
                                            style={{
                                                height: `${Math.max(totalPct, m.total > 0 ? 4 : 1)}%`,
                                                backgroundColor: m.total === 0 ? '#e2e8f0' : undefined,
                                            }}
                                        >
                                            {m.repair > 0 && (
                                                <div
                                                    className="w-full bg-blue-500 transition-all duration-500"
                                                    style={{ height: `${repairPct}%` }}
                                                />
                                            )}
                                            {m.retail > 0 && (
                                                <div
                                                    className="w-full bg-emerald-500 transition-all duration-500"
                                                    style={{ height: `${retailPct}%` }}
                                                />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* X-axis month labels */}
                    <div className="grid grid-cols-6 gap-2 sm:gap-4 px-2 sm:px-4 pt-2 h-7">
                        {data.map((m) => (
                            <div key={m.month} className="text-center text-[11px] font-semibold text-gray-600">
                                {m.month}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
