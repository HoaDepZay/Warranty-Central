---
name: Precision Core Desktop
colors:
  surface: '#faf8ff'
  surface-dim: '#dbd9e0'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f4f3fa'
  surface-container: '#efedf4'
  surface-container-high: '#e9e7ee'
  surface-container-highest: '#e3e1e8'
  on-surface: '#1a1b20'
  on-surface-variant: '#444651'
  inverse-surface: '#2f3035'
  inverse-on-surface: '#f2f0f7'
  outline: '#757682'
  outline-variant: '#c5c5d3'
  surface-tint: '#4059aa'
  primary: '#00236f'
  on-primary: '#ffffff'
  primary-container: '#1e3a8a'
  on-primary-container: '#90a8ff'
  inverse-primary: '#b6c4ff'
  secondary: '#505f76'
  on-secondary: '#ffffff'
  secondary-container: '#d4e3ff'
  on-secondary-container: '#56657c'
  tertiary: '#4b1c00'
  on-tertiary: '#ffffff'
  tertiary-container: '#673111'
  on-tertiary-container: '#e79a71'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dce1ff'
  primary-fixed-dim: '#b6c4ff'
  on-primary-fixed: '#00164e'
  on-primary-fixed-variant: '#264191'
  secondary-fixed: '#d4e3ff'
  secondary-fixed-dim: '#b8c7e2'
  on-secondary-fixed: '#0c1c30'
  on-secondary-fixed-variant: '#39485e'
  tertiary-fixed: '#ffdbcb'
  tertiary-fixed-dim: '#ffb691'
  on-tertiary-fixed: '#341100'
  on-tertiary-fixed-variant: '#6f3817'
  background: '#faf8ff'
  on-background: '#1a1b20'
  surface-variant: '#e3e1e8'
  success-mint: '#10b981'
  warning-amber: '#f59e0b'
  error-rose: '#e11d48'
  surface-border: '#e2e8f0'
  row-hover: '#f1f5f9'
typography:
  display:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  data-tabular:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  sidebar-width: 260px
  topbar-height: 64px
  gutter: 24px
  margin: 32px
  unit: 4px
  section-gap: 48px
---

## Brand & Style

The design system is anchored in **Minimalism** and **Modern Corporate** aesthetics, specifically tailored for a data-intensive Warranty Management System. The goal is to maximize cognitive clarity and reduce administrative fatigue during long-duration desktop workflows.

The visual language relies on significant whitespace to separate data clusters rather than heavy lines or boxes, creating a "breathable" high-density environment. The emotional response is one of reliability, precision, and institutional trust. Visual noise—such as gradients, deep shadows, or decorative elements—is strictly avoided to ensure that critical status indicators and warranty timelines remain the primary focus of the user's attention.

## Colors

The palette uses a high-contrast functional approach optimized for desktop legibility. The background is a crisp off-white to differentiate the canvas from pure white interactive card surfaces.

- **Primary (Navy Blue):** Reserved for brand-critical actions, active navigation states, and primary CTAs.
- **Secondary (Slate):** Utilized for metadata, secondary iconography, and muted textual hierarchies.
- **Semantic Palette:** This is strictly reserved for status logic. **Mint** for active warranties, **Amber** for expiring items or pending claims, and **Rose** for expired coverage or critical errors.
- **Surface System:** Uses a tiered off-white approach to define containment without relying on heavy borders.

## Typography

This design system utilizes **Inter** for its exceptional legibility in data-heavy environments. 

- **Data Hierarchy:** Use `data-tabular` for all warranty IDs, serial numbers, dates, and currency values. This ensures vertical alignment in tables, allowing users to scan columns of figures efficiently.
- **Labels:** Use `label-caps` for table headers and section overlines to provide structural scaffolding.
- **Contrast:** Maintain a strict contrast ratio by using the Primary Navy for headlines and Slate for secondary body text.

## Layout & Spacing

The layout follows a **Fixed-Fluid hybrid grid** designed for large-format monitors.

- **Navigation:** A persistent side navigation bar is fixed at 260px to provide immediate access to core modules.
- **Content Area:** The main stage utilizes a fluid 12-column grid with 24px gutters.
- **Whitespace as Divider:** Instead of horizontal rules, use 32px or 48px vertical spacing to separate logical content blocks.
- **Top Bar:** Strictly capped at 64px height to maximize vertical screen real estate for deep data tables and claim lists.
- **Breakpoints:** Desktop (1440px+), Tablet/Small Laptop (1024px - sidebar collapses to icons), Mobile (<768px - sidebar hidden, margins reduce to 16px).

## Elevation & Depth

This design system employs **Tonal Layering** and **Low-Contrast Outlines** rather than traditional shadows to maintain a flat, professional profile.

- **Level 0 (Canvas):** #FAF8FF (Off-white background).
- **Level 1 (Cards/Surface):** Pure #FFFFFF (White) with a subtle 1px border in #E2E8F0. No shadow is used for static elements.
- **Level 2 (Overlays/Modals):** Pure White with a very soft, high-diffusion shadow (`0px 10px 25px rgba(30, 58, 138, 0.05)`).
- **Interactions:** Hover states on interactive table rows or list items should use a slight color tint shift to #F1F5F9 (Row-hover) rather than a vertical lift effect.

## Shapes

A **Soft** shape language is used to balance the clinical nature of the data with a modern, approachable feel.

- **Functional Components:** Buttons, Input fields, and Cards use a consistent 0.25rem (4px) radius.
- **Status Badges:** Use a higher `rounded-xl` or full pill-shape for status indicators (Success/Warning/Error). This shape contrast makes them instantly recognizable against the rigid geometric grid of data tables.
- **Icons:** Should be contained within square 24px bounding boxes with 4px inner padding.

## Components

### Buttons & Inputs
- **Primary Action:** Solid Primary Navy background with White text. 4px border radius.
- **Secondary Action:** Ghost style. Primary Navy border and text, transparent background.
- **Input Fields:** 1px #E2E8F0 border. On focus, the border transitions to Primary Navy with a 2px outer "halo" of 10% opacity blue.

### Status Indicators & Chips
- **Semantic Chips:** Light tinted background (10% opacity of the semantic color) with high-contrast bold text of the same hue. 
- **Iconography:** Use "Clock" icons for pending warranties and "Shield" icons for active coverage.

### Data Tables
- **Standard:** No vertical borders. Use 1px #F1F5F9 horizontal dividers between rows.
- **Density:** Row heights are fixed at 48px to ensure high information density.
- **Headers:** Sticky headers using `label-caps` in Slate-500.

### Progress Bars
- **Tracking:** Used for warranty duration. Use a 4px height track in #F1F5F9. The fill color must reflect the semantic status (e.g., Green for >50% remaining, Amber for <20%).

### Sidebar Navigation
- **Active State:** A 4px vertical "accent bar" on the left edge in Primary Navy, with a 5% Navy background tint across the menu item width.