---
name: Midnight Focus
colors:
  surface: '#0f131c'
  surface-dim: '#0f131c'
  surface-bright: '#353942'
  surface-container-lowest: '#0a0e16'
  surface-container-low: '#181c24'
  surface-container: '#1c2028'
  surface-container-high: '#262a33'
  surface-container-highest: '#31353e'
  on-surface: '#dfe2ee'
  on-surface-variant: '#bdc8d1'
  inverse-surface: '#dfe2ee'
  inverse-on-surface: '#2c3039'
  outline: '#87929a'
  outline-variant: '#3e484f'
  surface-tint: '#7bd0ff'
  primary: '#8ed5ff'
  on-primary: '#00354a'
  primary-container: '#38bdf8'
  on-primary-container: '#004965'
  inverse-primary: '#00668a'
  secondary: '#ffc640'
  on-secondary: '#402d00'
  secondary-container: '#e3aa00'
  on-secondary-container: '#5a4100'
  tertiary: '#ffbcba'
  on-tertiary: '#670211'
  tertiary-container: '#ff9391'
  on-tertiary-container: '#841a22'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c4e7ff'
  primary-fixed-dim: '#7bd0ff'
  on-primary-fixed: '#001e2c'
  on-primary-fixed-variant: '#004c69'
  secondary-fixed: '#ffdf9f'
  secondary-fixed-dim: '#f9bd22'
  on-secondary-fixed: '#261a00'
  on-secondary-fixed-variant: '#5c4300'
  tertiary-fixed: '#ffdad8'
  tertiary-fixed-dim: '#ffb3b0'
  on-tertiary-fixed: '#410006'
  on-tertiary-fixed-variant: '#881d24'
  background: '#0f131c'
  on-background: '#dfe2ee'
  surface-variant: '#31353e'
typography:
  headline-lg:
    fontFamily: Public Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Public Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Public Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Public Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Public Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Public Sans
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Public Sans
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Public Sans
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  label-sm:
    fontFamily: Public Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system delivers the Midnight Focus aesthetic tailored for GovtQuest, an Indian Government Exam Preparation Platform. The brand personality is authoritative, calm, disciplined, and focused, aiming to evoke a deep sense of trust, mental clarity, and unwavering commitment among aspirants. 

The visual style embraces a refined, modern dark-mode approach grounded in deep slate-blue tones, precise structural contrast, and highly legible information architecture. It avoids visual clutter to ensure candidates remain anchored on high-stakes study material, mock tests, and syllabus tracking without distraction.

## Colors

The palette is engineered for low-fatigue, high-retention late-night study sessions. The foundational canvas is set to `#0B0F17`, paired with a structured sidebar at `#111827` and content cards floating at `#161F30`. 

- **Primary Accent (`#38BDF8`):** Drives interactive states, primary actions, progress indicators, and active navigation links.
- **Secondary Accent (`#FBBF24`):** Highlights important deadlines, exam countdowns, key takeaways, and achievement badges.
- **Destructive / Logout (`#F87171`):** Signals critical warnings and session termination.
- **Neutrals:** Primary text uses `#F1F5F9` for maximum legibility, secondary text uses `#94A3B8` for metadata, and structural borders are defined by `#263449`.

## Typography

Public Sans provides the institutional clarity and institutional neutrality required for government exam preparation. Letterforms are unpretentious, crisp, and perform exceptionally well across data-dense dashboards, timed mock tests, and extensive syllabus reading modules. 

Ensure line heights remain strictly adhered to, preventing text crowding in multi-column legal or historical syllabi displays. Font weights are restricted to 400, 500, 600, and 700 to maintain hierarchical discipline.

## Layout & Spacing

A structured 12-column fluid grid system governs the workspace, ensuring responsive reflow from ultra-wide desktop monitors down to mobile study applications. 

- **Gutters:** Fixed at `1.5rem` to separate modular cards cleanly.
- **Margins:** Outer canvas margins scale from `1rem` on mobile to `2rem` on desktop.
- **Rhythm:** Component internal padding adheres strictly to the defined spacing scale (`space-xs` through `space-xl`), maintaining predictable vertical rhythm for syllabus lists, question banks, and analytics panels.

## Elevation & Depth

Depth is communicated through low-contrast outlines and precise tonal elevation rather than heavy drop shadows. 

- **Surface Layering:** The deep canvas (`#0B0F17`) supports sidebar containers (`#111827`) and distinct interactive cards (`#161F30`).
- **Boundaries:** All structural containers feature crisp, low-opacity borders (`#263449`) to establish clear boundary lines without introducing visual noise. 
- **Focus States:** Active modules utilize subtle primary-tinted inner glows (`#38BDF8` at low opacity) to indicate spatial focus during keyboard navigation or active test-taking modes.

## Shapes

The design system employs a restrained Soft shape language (`roundedness` level 1). 
- **Base Elements:** Inputs, buttons, and badges utilize a `0.25rem` border-radius for crisp, professional alignment.
- **Containers:** Cards and modals employ `0.5rem` (`rounded-lg`) to gently soften structural boundaries without sacrificing the serious, institutional tone required for civil services preparation.

## Components

- **Buttons:** Primary actions utilize the solid primary accent (`#38BDF8`) with dark text for immediate optical weight. Secondary actions rely on transparent backgrounds with `#263449` borders and `#F1F5F9` text. Logout and destructive actions are styled explicitly with `#F87171`.
- **Cards:** Exam modules, syllabus trackers, and analytics panels are rendered on `#161F30` backgrounds enclosed in `#263449` borders, featuring internal padding using `space-lg`.
- **Input Fields:** Form controls feature dark backgrounds (`#111827`), subtle borders (`#263449`), and clear focus rings in `#38BDF8`.
- **Checkboxes & Radio Buttons:** Custom-styled to use primary accent fills when selected, ensuring clear visual confirmation during mock test option selection.
- **Chips & Badges:** Compact tagging elements utilizing secondary accent (`#FBBF24`) for high-priority alerts and deadlines, and muted slate tones for subject categorization.
- **Additional Components:** Includes countdown timers for exam schedules, syllabus completion progress bars, question palette navigators (for exam interfaces), and performance analytics graphs.