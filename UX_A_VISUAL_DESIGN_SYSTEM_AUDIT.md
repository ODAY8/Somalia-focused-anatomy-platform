# UX-A — Visual Design System Audit

**Date:** 2026-12-28 | **Mode:** Audit-Only (Zero Theme Tokens or CSS Modified)

---

## 1. Typography Audit

- **Font Family (`src/index.css`):** `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`. Note: `Inter` is declared in CSS, **but not loaded via `@font-face` or local font files** — browsers fall back to system UI (`Segoe UI` on Windows).
- **Critical Readability Issue — Pervasive Micro-Typography:**
  - Live DOM inspection measured **34 visible text elements under `12px`** on the initial screen alone (`text-[9px]`, `text-[10px]`, `text-[11px]`).
  - Across components (`AccountBackupPanel.tsx`, `PwaInstallCard.tsx`, `RolePlatformDashboard.tsx`, `AnatomyExplanationPanel.tsx`), body copy, badges, and buttons routinely use `10px–11px` text, which falls below clinical legibility standards (`14px` body, `12px` minimum for metadata/labels) and causes eye strain during multi-hour medical study sessions.
- **Heading Hierarchy:** Only `1 <h1>` (`14px` `text-sm` in `LayerControls.tsx`!) exists on the main screen — smaller than standard body text (`16px`).

---

## 2. Colour & Surface Audit

| Token Role | Current Implementation | Audit Finding |
|---|---|---|
| Page Background | Hardcoded `#020617` (`bg-slate-950`) | Deep navy-black; strong for 3D contrast, but zero Light Mode alternative |
| Surface / Cards | `bg-slate-900/80`, `bg-slate-950/92`, `bg-slate-950/95` | Inconsistent opacity levels (`/80`, `/90`, `/92`, `/95`, `/96`, `/97`) across 30+ components |
| Primary Accent | Cyan (`cyan-400`, `cyan-500/20`, `cyan-200`) | Clean clinical accent in Dark Mode, but `cyan-200`/`cyan-300` will fail WCAG AA contrast (`< 4.5:1`) on any Light Mode surface |
| Secondary Text | `text-slate-400`, `text-slate-500` | `text-slate-500` (`#64748b`) on `#0f172a` (`slate-900`) yields ~`3.8:1` contrast — **fails WCAG AA (`4.5:1`) for small text**! |
| Semantic Status | Emerald (success), Amber (warning/offline), Rose (danger/muscles) | Rose is overloaded for both destructive actions (`Sign Out`, error banners) AND positive anatomical muscle category chips (`Muscles 470`) |
| Borders | `border-slate-800`, `border-slate-800/80`, `border-slate-700` | High visual noise from nested double/triple bordered cards (`border` inside `border` inside `border`) |

---

## 3. Spacing, Density & Component Consistency

- **Density:** Overly compressed (`p-2`, `p-2.5`, `px-2 py-1`, `gap-1`, `space-y-1.5`) across almost every panel.
- **No Shared Primitives:** There is no `src/components/ui/` directory. Buttons, tabs, cards, badges, inputs, modals, and progress bars are hand-coded inline in 40+ files, leading to:
  - 6+ different button heights (`24px`, `26px`, `28px`, `30px`, `32px`, `36px`).
  - 4+ different modal/drawer header styles and close button styles.
  - Mixed border radii (`rounded`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-full`).

---

## 4. Light & Dark Theme Audit (Independent Assessment)

| Theme | Current Coverage | Specific Findings |
|---|---|---|
| **Dark Mode** | **100% (Hardcoded Default)** | Functional and visually coherent for 3D viewing, but suffers from low-contrast `slate-500` secondary text, excessive border clutter, and `10px–11px` micro-text. |
| **Light Mode** | **0% (Not Implemented)** | `<html class="dark">` and `html, body, #root { background-color: #020617; color: #f1f5f9; }` are hardcoded. Every component uses hardcoded `bg-slate-950`, `bg-slate-900`, `text-slate-100` without `dark:` variants or semantic CSS variables. Switching `<html class="dark">` off today leaves the entire UI dark. |

**Recommendation for UX-B:** Introduce semantic CSS custom properties (`--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--accent-primary`) mapped to `[data-theme="light"]` and `[data-theme="dark"]` (plus `prefers-color-scheme` and a persistent user toggle), keeping the 3D WebGL stage softly lit in Light Mode (warm clinical alabaster `#f1f5f9`–`#e2e8f0` studio gradient) and deep slate (`#0b1120`) in Dark Mode so anatomical structures retain crisp edge separation in both themes.
