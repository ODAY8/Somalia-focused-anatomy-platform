# UX-A — Responsive Design & Accessibility Audit

**Date:** 2026-12-28 | **Mode:** Audit-Only (Zero Source Modifications)  
**Raw Measured Telemetry:** `UX_A_QA_RESULTS.json`  
**Genuine Screenshots:** `asset_evaluation/ux_a/screenshots/01_*.png` – `09_*.png`

---

## 1. Responsive Audit Across All 5 Required Viewports

Measured live in headless Chrome (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`):

| Viewport | Screenshot | Horizontal Overflow | Left Sidebar (`<aside>`) | 3D Canvas Width (% of Viewport) | Top Toolbar Height | Usability Verdict |
|---|---|---:|---:|---:|---:|---|
| **Desktop** (`1440×900`) | `01_desktop_1440x900_workspace.png` | `0 px` | `256 px` | `1184 px` (**82%**) | `73 px` (2 rows) | Usable, but 2-row toolbar clips top of 3D head; 30 buttons visible at once |
| **Small Laptop** (`1366×768`) | `06_laptop_1366x768_workspace.png` | `0 px` | `256 px` | `1110 px` (**81%**) | `73 px` (2 rows) | Tight vertically; opening any `420px` right drawer leaves only `690px` for 3D |
| **Tablet** (`768×1024`) | `07_tablet_768x1024_workspace.png` | `0 px` | `256 px` | `512 px` (**67%**) | `106 px` (3 rows) | Degraded — 3-row floating toolbar covers the entire head & neck of the 3D body |
| **Mobile** (`390×844`) | `08_mobile_390x844_workspace.png` | `0 px` | `256 px` | `134 px` (**34%**) | **`415 px`** (vertical stack) | **CRITICAL FAILURE** — 3D viewport crushed to 34% width; toolbar buries upper body |
| **Small Mobile** (`360×800`) | `09_small_mobile_360x800_workspace.png` | `0 px` | `256 px` | **`104 px` (29%)** | **`415 px`** (vertical stack) | **CRITICAL FAILURE** — 3D anatomy unusable; sidebar eats 71% of screen width |

### Root Causes of Responsive Failures
1. `LayerControls.tsx` uses fixed `w-64 shrink-0` (`256px`) with **no responsive drawer/collapse behavior** below `lg` (`1024px`).
2. The 11-control floating top toolbar in `App.tsx` wraps unconstrained inside `<main>` over the 3D canvas.
3. Right drawers (`AccountBackupPanel`, `RolePlatformDashboard`, `AnatomyDissectionWorkspace`, `AnatomySimulationDashboard`, `AnatomyCaseDashboard`, `AnatomyAssessmentDashboard`) use `w-full md:w-[420px]`, which on mobile (`360px`/`390px`) sit beside the `256px` fixed left sidebar rather than replacing it as a full-screen sheet.

---

## 2. Accessibility Audit (Verified Failures vs. Recommendations)

### Verified Accessibility Failures (Measured in Live DOM & Source)

| ID | Category | Verified Evidence | WCAG Reference | Severity |
|---|---|---|---|---|
| **A11Y-1** | **Missing Form Labels** | `LayerControls.tsx` search `<input placeholder="Search part…">` has no `<label>`, `aria-label`, or `aria-labelledby`. `AccountBackupPanel.tsx` Sign In / Register inputs rely on `placeholder` only. | WCAG 1.3.1 / 3.3.2 / 4.1.2 (Level A) | **High** |
| **A11Y-2** | **Touch Target Size** | **30 of 30 visible buttons (100%)** on the initial screen are under `44×44px`; **20–23 buttons** are under `32px` tall (`py-1 text-[11px]`). | WCAG 2.5.8 (Level AA) / Mobile HIG | **High** |
| **A11Y-3** | **Missing Focus Indicators** | `input[type="range"].clinical-slider` sets `outline: none` in `src/index.css` with no `:focus-visible` ring; most buttons lack explicit `focus-visible:ring-2` styles. | WCAG 2.4.7 (Level AA) | **High** |
| **A11Y-4** | **Insufficient Secondary Text Contrast** | `text-slate-500` (`#64748b`) on `bg-slate-900` (`#0f172a`) computes to ~`3.8:1` contrast (below `4.5:1` minimum for normal/small text), compounded by `10px` font size. | WCAG 1.4.3 (Level AA) | **Medium-High** |
| **A11Y-5** | **Missing Semantic Landmarks** | Live DOM reports `landmarks: { main: 1, nav: 0, aside: 1, header: 0, h1: 1 }`. Primary navigation bar is a plain `<div>` instead of `<nav aria-label="Primary navigation">`. | WCAG 1.3.1 / 2.4.1 (Level A) | **Medium** |
| **A11Y-6** | **Modal Focus Trap & Escape Handling** | `AboutPage.tsx`, `SomaliReviewModal.tsx`, and Curriculum drawer do not enforce focus trapping, focus return on close, or consistent `Escape` key dismissal. | WCAG 2.1.2 / 2.4.3 (Level A) | **Medium** |
| **A11Y-7** | **Global `select-none` on `<body>`** | `index.html` sets `select-none` on `<body>`, preventing students from selecting/copying Latin anatomical terms or definitions for study notes. | Usability / Assistive Tech | **Medium** |

### Accessibility Recommendations (Best Practices for UX-B+)
- Respect `prefers-reduced-motion: reduce` for camera transitions and UI drawers.
- Provide `aria-live="polite"` announcements when a 3D anatomical structure is selected, hidden, isolated, or when offline/online state changes.
- Ensure every interactive control has `min-h-[40px]` on desktop and `min-h-[44px]` on touch viewports.
- Establish a clean heading hierarchy (`<h1>` 20–24px page/workspace title, `<h2>` 16–18px section titles, `14px` base body text, `12px` minimum metadata).
