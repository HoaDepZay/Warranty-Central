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
                "error-rose": "#e11d48",
                "secondary-container": "#d4e3ff",
                "primary-fixed": "#dce1ff",
                "on-primary": "#ffffff",
                "on-secondary-fixed-variant": "#39485e",
                "row-hover": "#f8fafc",
                "on-tertiary-fixed-variant": "#6f3817",
                "primary": "#00236f",
                "inverse-surface": "#1e293b",
                "on-surface": "#0f172a", // Darker black for better contrast
                "outline": "#64748b", // Darker border/outline
                "inverse-on-surface": "#f8fafc",
                "secondary-fixed-dim": "#b8c7e2",
                "on-error-container": "#93000a",
                "inverse-primary": "#b6c4ff",
                "surface": "#f1f5f9", // Crisp slate background
                "success-mint": "#059669", // Darker green
                "surface-container-lowest": "#ffffff",
                "tertiary-fixed": "#ffdbcb",
                "error": "#b91c1c",
                "on-primary-container": "#90a8ff",
                "tertiary-container": "#673111",
                "on-secondary-container": "#334155",
                "warning-amber": "#d97706",
                "surface-tint": "#4059aa",
                "error-container": "#ffdad6",
                "on-secondary-fixed": "#0c1c30",
                "primary-container": "#1e3a8a",
                "on-tertiary": "#ffffff",
                "on-tertiary-fixed": "#341100",
                "tertiary-fixed-dim": "#ffb691",
                "surface-variant": "#e2e8f0",
                "on-primary-fixed-variant": "#264191",
                "outline-variant": "#94a3b8",
                "on-surface-variant": "#334155", // Darker secondary text
                "surface-container-highest": "#e2e8f0",
                "on-primary-fixed": "#00164e",
                "on-secondary": "#ffffff",
                "tertiary": "#4b1c00",
                "background": "#f1f5f9",
                "secondary-fixed": "#d4e3ff",
                "surface-container": "#e2e8f0",
                "surface-border": "#cbd5e1", // Darker borders for crispness
                "surface-container-high": "#e2e8f0",
                "primary-fixed-dim": "#b6c4ff",
                "on-background": "#0f172a",
                "surface-bright": "#ffffff",
                "secondary": "#334155", // Darker secondary text for readability
                "on-tertiary-container": "#e79a71",
                "on-error": "#ffffff",
                "surface-container-low": "#f8fafc",
                "surface-dim": "#cbd5e1"
            },
            borderRadius: {
                "DEFAULT": "0.125rem",
                "lg": "0.25rem",
                "xl": "0.5rem",
                "full": "0.75rem"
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
                sans: ['Inter', ...defaultTheme.fontFamily.sans],
                "body-md": ["Inter"],
                "display": ["Inter"],
                "body-lg": ["Inter"],
                "label-sm": ["Inter"],
                "label-caps": ["Inter"],
                "headline-md": ["Inter"],
                "data-tabular": ["Inter"],
                "headline-lg": ["Inter"]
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
