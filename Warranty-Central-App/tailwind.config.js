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
                    navy: '#09090b',      // Zinc 950 (Black/Dark Gray) for high contrast text/backgrounds
                    blue: '#16a34a',      // Green 600 for primary buttons and accents
                    lavender: '#52525b',  // Zinc 600 (Dark Gray) for secondary text and icons
                    peach: '#f4f4f5',     // Zinc 100 (Light Gray) for subtle backgrounds/cards
                    rose: '#ef4444'       // Red 500 for errors and warnings
                },
                "error-rose": "#ef4444",
                "secondary-container": "#f1f5f9",
                "primary-fixed": "#dbeafe",
                "on-primary": "#ffffff",
                "on-secondary-fixed-variant": "#475569",
                "row-hover": "#f8fafc",
                "on-tertiary-fixed-variant": "#78350f",
                "primary": "#3b82f6", // Bright Blue
                "inverse-surface": "#1e293b",
                "on-surface": "#0f172a", 
                "outline": "#94a3b8", 
                "inverse-on-surface": "#ffffff",
                "secondary-fixed-dim": "#cbd5e1",
                "on-error-container": "#7f1d1d",
                "inverse-primary": "#bfdbfe",
                "surface": "#ffffff", // Crisp white surface
                "success-mint": "#10b981", // Bright green
                "surface-container-lowest": "#ffffff",
                "tertiary-fixed": "#ffedd5",
                "error": "#ef4444",
                "on-primary-container": "#1e3a8a",
                "tertiary-container": "#f59e0b",
                "on-secondary-container": "#1e293b",
                "warning-amber": "#f59e0b",
                "surface-tint": "#60a5fa",
                "error-container": "#fee2e2",
                "on-secondary-fixed": "#0f172a",
                "primary-container": "#2563eb", // Darker blue for hover states
                "on-tertiary": "#ffffff",
                "on-tertiary-fixed": "#451a03",
                "tertiary-fixed-dim": "#fed7aa",
                "surface-variant": "#f1f5f9",
                "on-primary-fixed-variant": "#1d4ed8",
                "outline-variant": "#cbd5e1",
                "on-surface-variant": "#475569", 
                "surface-container-highest": "#e2e8f0",
                "on-primary-fixed": "#1e3a8a",
                "on-secondary": "#ffffff",
                "tertiary": "#d97706",
                "background": "#f8fafc", // Light gray background
                "secondary-fixed": "#e2e8f0",
                "surface-container": "#f8fafc",
                "surface-border": "#e2e8f0", // Lighter border
                "surface-container-high": "#f1f5f9",
                "primary-fixed-dim": "#93c5fd",
                "on-background": "#0f172a",
                "surface-bright": "#ffffff",
                "secondary": "#64748b", // Lighter secondary
                "on-tertiary-container": "#fffbeb",
                "on-error": "#ffffff",
                "surface-container-low": "#ffffff",
                "surface-dim": "#e2e8f0"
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
                "body-md": ["14px", { "lineHeight": "20px", "fontWeight": "400" }],
                "display": ["36px", { "lineHeight": "44px", "letterSpacing": "-0.02em", "fontWeight": "700" }],
                "body-lg": ["16px", { "lineHeight": "24px", "fontWeight": "400" }],
                "label-sm": ["12px", { "lineHeight": "16px", "fontWeight": "500" }],
                "label-caps": ["12px", { "lineHeight": "16px", "letterSpacing": "0.05em", "fontWeight": "600" }],
                "headline-md": ["20px", { "lineHeight": "28px", "fontWeight": "600" }],
                "data-tabular": ["14px", { "lineHeight": "20px", "fontWeight": "500" }],
                "headline-lg": ["24px", { "lineHeight": "32px", "letterSpacing": "-0.01em", "fontWeight": "600" }]
            }
        },
    },

    plugins: [forms],
};
