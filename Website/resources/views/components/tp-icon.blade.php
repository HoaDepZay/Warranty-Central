@props(['name' => 'package', 'size' => 20, 'class' => 'tp-line-icon'])
@php
    $map = [
        'Laptop' => 'laptop',
        'Điện thoại' => 'smartphone',
        'PC để bàn' => 'pc',
        'Màn hình' => 'monitor',
        'Bàn phím' => 'keyboard',
        'Chuột' => 'mouse',
        'RAM PC' => 'memory',
        'Ổ cứng SSD' => 'hard-drive',
        'Card màn hình (VGA)' => 'gpu',
        'Bo mạch chủ' => 'cpu',
        'Cổng chuyển' => 'usb',
        'Sạc & Cáp' => 'zap',
    ];
    $icon = $map[$name] ?? $name;
@endphp
<svg width="{{ $size }}" height="{{ $size }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="{{ $class }}" aria-hidden="true">
    @switch($icon)
        @case('laptop')
            <path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>
            @break
        @case('smartphone')
            <rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>
            @break
        @case('pc')
            <rect width="14" height="10" x="2" y="4" rx="2"/><path d="M6 18h6"/><path d="M9 14v4"/><rect width="5" height="14" x="17" y="4" rx="1"/><path d="M19.5 8h.01"/>
            @break
        @case('monitor')
            <rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>
            @break
        @case('keyboard')
            <rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M7 16h10"/>
            @break
        @case('mouse')
            <rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>
            @break
        @case('memory')
            <path d="M6 19v-3M10 19v-3M14 19v-3M18 19v-3M8 11V9M16 11V9M12 11V9M2 15h20M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7Z"/>
            @break
        @case('hard-drive')
            <line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>
            @break
        @case('gpu')
            <rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="9.5" cy="12" r="2.5"/><circle cx="16.5" cy="12" r="2"/><path d="M3 10H1M3 14H1"/>
            @break
        @case('cpu')
            <rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>
            @break
        @case('usb')
            <circle cx="10" cy="7" r="1.5"/><circle cx="17" cy="12" r="1.5"/><path d="M4 20 17 7"/><path d="m10 7 4 4"/><path d="m14 15 3-3"/>
            @break
        @case('zap')
            <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>
            @break
        @case('shield-check')
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>
            @break
        @case('wrench')
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
            @break
        @case('check')
            <path d="M20 6 9 17l-5-5"/>
            @break
        @case('tag')
            <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>
            @break
        @case('refresh')
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>
            @break
        @case('credit-card')
            <rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>
            @break
        @case('shopping-cart')
            <circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
            @break
        @case('x')
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
            @break
        @case('play')
            <polygon points="6 3 20 12 6 21 6 3"/>
            @break
        @case('music')
            <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
            @break
        @default
            <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/>
    @endswitch
</svg>
