export type TicketType = 'warranty' | 'warranty_onsite' | 'repair' | 'repair_onsite';

export const TICKET_TYPE_OPTIONS: { value: TicketType; label: string }[] = [
    { value: 'repair', label: 'Sửa chữa (Tại cửa hàng)' },
    { value: 'repair_onsite', label: 'Sửa chữa tại nhà' },
    { value: 'warranty', label: 'Bảo hành (Tại cửa hàng)' },
    { value: 'warranty_onsite', label: 'Bảo hành tại nhà' },
];

export const TICKET_TYPE_LABELS: Record<string, string> = {
    warranty: 'Bảo hành (Tại cửa hàng)',
    warranty_onsite: 'Bảo hành tại nhà',
    repair: 'Sửa chữa (Tại cửa hàng)',
    repair_onsite: 'Sửa chữa tại nhà',
    'on-site': 'Sửa chữa tại nhà',
};

export const TICKET_TYPE_BADGES: Record<string, { label: string; className: string }> = {
    warranty: {
        label: 'Bảo hành',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    warranty_onsite: {
        label: 'Bảo hành tại nhà',
        className: 'bg-teal-50 text-teal-700 border-teal-200',
    },
    repair: {
        label: 'Sửa chữa',
        className: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    repair_onsite: {
        label: 'Sửa chữa tại nhà',
        className: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    'on-site': {
        label: 'Sửa chữa tại nhà',
        className: 'bg-purple-50 text-purple-700 border-purple-200',
    },
};

export function isOnsiteTicketType(type?: string | null): boolean {
    return type === 'warranty_onsite' || type === 'repair_onsite' || type === 'on-site';
}

export function isWarrantyTicketType(type?: string | null): boolean {
    return type === 'warranty' || type === 'warranty_onsite';
}
