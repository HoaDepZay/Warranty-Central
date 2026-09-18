---
name: professional-ui-ux
description: >-
  Provides guidelines, principles, and practical rules for designing professional, modern, and beautiful user interfaces (UI) and user experiences (UX). Use this skill whenever requested to redesign, beautify, or improve the UI/UX of a component or page.
---

# Professional UI/UX Guidelines

Follow these core principles when designing or refining UI components to ensure a modern, polished, and professional look.

## 1. Color & Contrast (Màu sắc & Độ tương phản)
- **Brand Palette:** MUST use the official project palette for branding and key elements:
  - `brand-navy` (`#09090b`): Zinc 950 (Black/Dark Gray) for high contrast text, main headings, sidebars
  - `brand-blue` (`#16a34a`): Green 600 (Primary buttons, active states, key highlights)
  - `brand-lavender` (`#52525b`): Zinc 600 (Dark Gray) for secondary text and icons
  - `brand-peach` (`#f4f4f5`): Zinc 100 (Light Gray) for subtle backgrounds, cards
  - `brand-rose` (`#ef4444`): Red 500 (Errors, alerts, strong accents)
- **Hierarchy:** Use `brand-blue` or `brand-navy` for primary actions, and neutral colors for standard text. Use `brand-peach` and `brand-rose` for warm contrast.
- **Backgrounds:** Use subtle off-white backgrounds (e.g., `bg-slate-50`) to make cards pop.
- **Semantic Colors:** Stick to standardized colors for system states (Success/Danger/Warning), but where appropriate, integrate `brand-rose` for errors/alerts.
- **Gradients:** Use subtle gradients for hero sections, banners, or active states (e.g., `bg-gradient-to-r from-blue-600 to-indigo-600`) to add depth.

## 2. Spacing & Layout (Khoảng cách & Bố cục)
- **Breathing Room:** Be generous with padding and margins. Elements should never feel cramped. Use larger paddings (e.g., `p-6`, `p-8`) for cards and sections.
- **Alignment:** Ensure everything aligns perfectly to a grid.
- **Grouping:** Group related information together and separate unrelated information using generous margins, dividers, or subtle borders.

## 3. Typography (Nghệ thuật chữ)
- **Hierarchy:** Clearly distinguish headers from body text using font size, weight, and color. 
  - Headers: `text-slate-900 font-bold text-xl`
  - Subheaders: `text-slate-500 font-semibold text-xs uppercase tracking-wider`
  - Body: `text-slate-700 text-base`
- **Readability:** Don't use pure black (`#000000`) for text; use very dark grays (`text-slate-900` or `text-slate-800`).

## 4. Depth, Shadows, & Borders (Chiều sâu & Viền)
- **Shadows:** Use shadows to create layers. A page background is the lowest layer; cards on top get `shadow-sm` or `shadow`; floating elements (dropdowns, modals) get `shadow-lg` or `shadow-xl`.
- **Borders:** Instead of heavy dark borders, use very light, soft borders (`border-slate-200` or `border-surface-border/50`) to define edges subtly.
- **Rounded Corners:** Use rounded corners consistently. `rounded-xl` or `rounded-2xl` for large cards, `rounded-lg` for buttons/inputs, `rounded-full` for badges/avatars.

## 5. Interactions & States (Tương tác)
- **Hover/Focus:** Every interactive element must have a hover state (e.g., `hover:bg-blue-50`, `hover:scale-105`) and a focus state (e.g., `focus:ring-2 focus:ring-blue-500`).
- **Transitions:** Always add `transition-all duration-200` to buttons, rows, and links for smooth state changes.
- **Empty States:** Design beautiful empty states with faded, large icons and clear, encouraging text instead of just showing a blank space or "No data".

## 6. Iconography
- Use consistent icon sets (like Material Symbols).
- Pair icons with text to improve scanability (e.g., in buttons, menus, badges, table cells).

**When applying this skill, you MUST proactively refactor the code to use these modern UI/UX practices.**
