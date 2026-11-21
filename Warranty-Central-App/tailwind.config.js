import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.tsx',
    ],

    darkMode: "class",
    theme: {
        extend: {
            colors: {
                brand: {
                    navy: '#09090b',      // Zinc 950 (Đen tuyền / Deep Black)
                    blue: '#18181b',      // Zinc 900 (Đen chủ đạo cho Buttons & Active state)
                    lavender: '#71717a',  // Zinc 500 (Xám trung tính cho Subtitle & Text phụ)
                    peach: '#f4f4f5',     // Zinc 100 (Trắng xám nhạt cho Cards/Badges)
                    rose: '#ef4444'       // Đỏ giữ cho cảnh báo/lỗi
                },
                "error-rose": "#ef4444",
                "secondary-container": "#f4f4f5",
                "primary-fixed": "#e4e4e7",
                "on-primary": "#ffffff",
                "on-secondary-fixed-variant": "#52525b",
                "row-hover": "#f4f4f5",
                "on-tertiary-fixed-variant": "#3f3f46",
                "primary": "#18181b", // Đen chủ đạo (Black Accent)
                "inverse-surface": "#09090b",
                "on-surface": "#09090b", 
                "outline": "#d4d4d8", 
                "inverse-on-surface": "#ffffff",
                "secondary-fixed-dim": "#e4e4e7",
                "on-error-container": "#7f1d1d",
                "inverse-primary": "#e4e4e7",
                "surface": "#ffffff", // Trắng sáng tinh tế
                "success-mint": "#10b981",
                "surface-container-lowest": "#ffffff",
                "tertiary-fixed": "#f4f4f5",
                "error": "#ef4444",
                "on-primary-container": "#18181b",
                "tertiary-container": "#e4e4e7",
                "on-secondary-container": "#18181b",
                "warning-amber": "#f59e0b",
                "surface-tint": "#27272a",
                "error-container": "#fee2e2",
                "on-secondary-fixed": "#09090b",
                "primary-container": "#27272a", // Đen xám đậm cho hover state
                "on-tertiary": "#ffffff",
                "on-tertiary-fixed": "#18181b",
                "tertiary-fixed-dim": "#e4e4e7",
                "surface-variant": "#f4f4f5",
                "on-primary-fixed-variant": "#27272a",
                "outline-variant": "#e4e4e7",
                "on-surface-variant": "#52525b", 
                "surface-container-highest": "#e4e4e7",
                "on-primary-fixed": "#09090b",
                "on-secondary": "#ffffff",
                "tertiary": "#3f3f46",
                "background": "#fafafa", // Nền xám trắng tối giản chuẩn Monochrome
                "secondary-fixed": "#e4e4e7",
                "surface-container": "#fafafa",
                "surface-border": "#e4e4e7", // Viền xám mảnh tinh tế
                "surface-container-high": "#f4f4f5",
                "primary-fixed-dim": "#d4d4d8",
                "on-background": "#09090b",
                "surface-bright": "#ffffff",
                "secondary": "#71717a", // Xám trung tính
                "on-tertiary-container": "#09090b",
                "on-error": "#ffffff",
                "surface-container-low": "#ffffff",
                "surface-dim": "#e4e4e7"
            },
            borderRadius: {
                "DEFAULT": "0.5rem", // 8px
                "lg": "0.75rem", // 12px
                "xl": "1rem", // 16px
                "full": "9999px"
            },
            spacing: {
                "section-gap": "48px",
                "margin": "32px",
                "topbar-height": "64px",
                "unit": "4px",
                "sidebar-width": "260px",
                "gutter": "24px"
            },
            fontFamily: {
                sans: ['Montserrat', ...defaultTheme.fontFamily.sans],
                "body-md": ["Montserrat"],
                "display": ["Montserrat"],
                "body-lg": ["Montserrat"],
                "label-sm": ["Montserrat"],
                "label-caps": ["Montserrat"],
                "headline-md": ["Montserrat"],
                "data-tabular": ["Montserrat"],
                "headline-lg": ["Montserrat"]
            },
            fontSize: {
                "body-md": ["13px", { "lineHeight": "18px", "fontWeight": "400" }],
                "display": ["30px", { "lineHeight": "38px", "letterSpacing": "-0.02em", "fontWeight": "700" }],
                "body-lg": ["14.5px", { "lineHeight": "22px", "fontWeight": "400" }],
                "label-sm": ["11px", { "lineHeight": "15px", "fontWeight": "500" }],
                "label-caps": ["11px", { "lineHeight": "15px", "letterSpacing": "0.05em", "fontWeight": "600" }],
                "headline-md": ["18px", { "lineHeight": "24px", "fontWeight": "600" }],
                "data-tabular": ["13px", { "lineHeight": "18px", "fontWeight": "500" }],
                "headline-lg": ["21px", { "lineHeight": "28px", "letterSpacing": "-0.01em", "fontWeight": "600" }]
            }
        },
    },

    plugins: [forms],
};
