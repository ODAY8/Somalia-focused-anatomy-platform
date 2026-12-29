# Phase UX-C3A — Component Migration Map

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-ux-c3a`

---

## 1. Migrated Files & Semantic Token Mapping

| File | Previous Hardcoded Dark Patterns | Semantic Light/Dark Replacement | Functional Changes |
| :--- | :--- | :--- | :--- |
| `src/index.css` | Missing `@custom-variant dark`; no semantic status CSS variables | Added `@custom-variant dark` bound to `.dark` / `[data-theme="dark"]`; added `--status-success-*`, `--status-warning-*`, `--status-danger-*` for Light & Dark | None (CSS tokens only) |
| `src/components/AccountBackupPanel.tsx` | 28 `bg-slate-9*`, 20 `text-slate-*`, 26 `border-slate-*`, hardcoded `text-white`, `cyan-*`, `amber-*`, `emerald-*`, `rose-*` | 100% `var(--bg-app)`, `var(--bg-surface)`, `var(--bg-subtle)`, `var(--border-default/strong)`, `var(--text-primary/secondary/muted)`, `var(--accent-*)`, `var(--status-*)`; added `<label htmlFor>`, `role="tablist"`, `Escape` close, `min-h-[44px]` | Zero auth/sync/backup/migration logic changes; all `data-testid` hooks and 7 sync labels preserved |
| `src/components/PwaInstallCard.tsx` | 9 `bg-slate-9*`, 12 `text-slate-*`, 9 `border-slate-*`, dark-only emerald/amber/cyan/rose pills | 100% semantic `var(--*)` & `--status-*` tokens; `min-h-[44px]` on all buttons (`Install`, `Not now`, `Apply Update`, `Refresh`, `Clear Cached Assets`) | Zero PWA/SW/Cache logic changes; all `data-testid` hooks preserved |
| `src/components/RolePlatformDashboard.tsx` | 37 `bg-slate-9*`, 16 `text-slate-*`, 37 `border-slate-*`, hardcoded `text-white` | 100% semantic `var(--*)` & `--status-*` tokens; `aria-label` on form controls and icon buttons; `Escape` close; `min-h-[44px] min-w-[44px]` touch targets | Zero Student/Teacher/Institution Admin service or RLS logic changes |
| `src/App.tsx` | `unknown-route-banner` (`bg-slate-950/95 text-amber-100`), `dbError` (`bg-red-950/90`), `offline-status-banner` (`amber-600/rose-600` + small Dismiss button) | Migrated all 3 status banners to `var(--bg-surface)`, `var(--status-warning-*)`, `var(--status-danger-*)`, and `min-h-[44px]` Dismiss / Go to Anatomy Lab actions | Zero routing or offline-status logic changes |
| `tests/verify.mjs` | 39 tests | Added Test 40 verifying UX-C3A semantic tokens, zero hardcoded dark classes, honest 7-state sync labels, and accessibility bindings | Regression coverage only |

---

## 2. Preserved Honest Synchronization Statuses (`AccountBackupPanel.tsx`)

| `SyncStatus` Key | UI Label (Unchanged) | Semantic Token Tone |
| :--- | :--- | :--- |
| `local_only` | `Saved locally` | `--text-primary` |
| `sync_pending` | `Synchronization pending` | `--status-warning-text` |
| `syncing` | `Synchronizing…` | `--accent-text` |
| `synced` | `Synchronized` | `--status-success-text` |
| `sync_failed` | `Synchronization failed` | `--status-danger-text` |
| `auth_required` | `Authentication required` | `--status-warning-text` |
| `offline` | `Offline` | `--status-warning-text` |
