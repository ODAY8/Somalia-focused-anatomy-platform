# UX-A — Complete Application Inventory

**Project:** Virtual Anatomy Lab (`C:\src\projects\medical_system`)  
**Phase:** UX-A (Audit-Only — Zero Source Modifications)  
**Audited Git Baseline:** `5e6b376` (`feat(pwa): implement service worker and asset cache management`)  
**Date:** 2026-12-28

---

## 1. Frontend Stack & Versions (`package.json`)

| Dependency / Tool | Version | Role |
|---|---|---|
| React / React DOM | `^18.3.1` | UI component framework |
| TypeScript | `^5.7.2` | Strict static typing |
| Vite | `^6.2.0` | Build tool & dev/preview server |
| Tailwind CSS / `@tailwindcss/vite` | `^4.0.9` | Utility-first CSS framework (v4) |
| Three.js / `@types/three` | `^0.170.0` | WebGL 3D rendering |
| `@react-three/fiber` / `@react-three/drei` | `^8.17.10` / `^9.120.4` | Declarative React Three.js bindings |
| `three-mesh-bvh` | `^0.10.1` | Accelerated BVH raycasting |
| `@supabase/supabase-js` | `^2.121.0` | Local Supabase Auth & PostgreSQL client |
| `lucide-react` | `^0.468.0` | Icon library (only icon library installed) |

---

## 2. Entry Points & Application Shell

- **`index.html`** (20 lines): Hardcodes `<html lang="en" class="dark">`, `<meta name="theme-color" content="#020617">`, `<link rel="manifest" href="/manifest.webmanifest">`, and `<body class="bg-slate-950 text-slate-100 antialiased overflow-hidden select-none">`.
- **`src/main.tsx`** (12 lines): Mounts `<App />` wrapped in `<AuthProvider>` inside `React.StrictMode`.
- **`src/App.tsx`** (1,753 lines): Monolithic application shell managing **all** 3D state, 14+ mutually-exclusive overlay/panel boolean flags, data fetching for 12+ JSON datasets, History API routing sync, IndexedDB persistence, Supabase sync, PWA install prompt, and Service Worker lifecycle.

---

## 3. Routing & View-Switching Architecture

- **`src/utils/appRouter.ts`** (50 lines): Lightweight `window.history.pushState` / `popstate` router supporting 7 paths (`/`, `/anatomy-lab`, `/learning`, `/assessments`, `/account`, `/sign-in`, `/register`) plus `not_found`.
- **Dual State Model:** Most workspaces (`Revision`, `Study Dashboard`, `Exam Mode`, `Dissection Lab`, `Simulations`, `Cases`, `RolePlatformDashboard`, `AboutPage`, `SomaliReviewModal`) are **not** URL-routed — they are toggled via boolean React state inside `App.tsx`, while `Curriculum` (`/learning`), `Assessments` (`/assessments`), and `Account` (`/account`, `/sign-in`, `/register`) sync with `appRouter.ts`.

---

## 4. Complete Source File Inventory (84 files in `src/`)

### Core Layout & 3D Viewport (7 files)
- `src/App.tsx` (1,753 lines) — Master state & layout orchestrator
- `src/components/AnatomyCanvas.tsx` (482 lines) — R3F `<Canvas frameloop="demand">`, OrbitControls, camera focus, clipping plane
- `src/components/LayerModel.tsx` (489 lines) — GLB loader, BVH setup/disposal, hover/selection/related highlight & clipping filter
- `src/components/LayerControls.tsx` (408 lines) — Fixed `w-64` left sidebar (Male/Female, EN/EN+SO/SO, search, 6 system toggles, opacity sliders, 5 male muscle subcategory chips, Terminology Review & About buttons)
- `src/components/AnatomyCalloutLayer.tsx` (124 lines) — Single-structure projected 3D callout pointer line & label
- `src/components/AnatomyViewControls.tsx` (180 lines) — Popover for 6 camera views, 6 spatial presets, dim surrounding, restore buttons
- `src/components/AnatomySectionalControls.tsx` (153 lines) — Popover for Sagittal/Coronal/Transverse clipping plane, slider, reverse & reset

### Structure Inspection, Explanations & Relationships (5 files)
- `src/components/ClinicalInspector.tsx` (359 lines) — Right `<aside>` technical/terminology inspector (hide/isolate/focus/citations)
- `src/components/AnatomyLearningPanel.tsx` (622 lines) — Floating overlay inside `<main>` with 3 modes (`study`, `relationships`, `dashboard`)
- `src/components/AnatomyExplanationPanel.tsx` (362 lines) — Structured anatomical explanation sections & collapsible citations
- `src/components/AnatomyRelationshipsPanel.tsx` (305 lines) — Evidence-based anatomical relationships list & 3D highlight controls
- `src/components/AnatomyRelationshipGraph.tsx` (213 lines) — Interactive 2-level SVG/node relationship diagram

### Curriculum, Dissection, Revision & Knowledge Checks (9 files)
- `src/components/AnatomyCurriculumDashboard.tsx` (150 lines)
- `src/components/AnatomyCourseDetail.tsx` (183 lines)
- `src/components/AnatomyLessonView.tsx` (252 lines)
- `src/components/AnatomyKnowledgeCheck.tsx` (149 lines)
- `src/components/AnatomyDissectionWorkspace.tsx` (579 lines)
- `src/components/AnatomyLayerNavigator.tsx` (175 lines)
- `src/components/AnatomyStructureIdentification.tsx` (192 lines)
- `src/components/AnatomyRevisionDashboard.tsx` (323 lines)
- `src/components/AnatomyRevisionCard.tsx` (180 lines)

### Simulations (7 files in `src/components/simulations/`)
- `src/components/AnatomySimulationDashboard.tsx` (296 lines)
- `SimulationControlShell.tsx` (257 lines), `CardiovascularSimulation.tsx` (98), `NervousSystemSimulation.tsx` (98), `RespiratorySimulation.tsx` (81), `MusculoskeletalSimulation.tsx` (78), `DigestiveSimulation.tsx` (41), `UrinarySimulation.tsx` (39)

### Cases, Exams, Assessments & Analytics (10 files)
- `src/components/AnatomyCaseDashboard.tsx` (187 lines)
- `src/components/AnatomyCaseWorkspace.tsx` (467 lines)
- `src/components/AnatomyExamMode.tsx` (521 lines)
- `src/components/AnatomyIdentificationExam.tsx` (114 lines)
- `src/components/AnatomyExamResults.tsx` (172 lines)
- `src/components/AnatomyAssessmentDashboard.tsx` (287 lines)
- `src/components/AnatomyAssessmentWorkspace.tsx` (266 lines)
- `src/components/AnatomyAssessmentResults.tsx` (163 lines)
- `src/components/AnatomyPerformanceDashboard.tsx` (126 lines)
- `src/components/AnatomyPersonalStudyPlan.tsx` (98 lines)
- `src/components/AnatomyWeakTopicsPanel.tsx` (63 lines)

### Auth, Accounts, Roles, PWA & Governance Modals (5 files)
- `src/components/AccountBackupPanel.tsx` (615 lines) — Auth (Sign In / Register / Reset), Profile, Anonymous Migration, Storage/Sync diagnostics, Backup Export/Import, embeds `PwaInstallCard`
- `src/components/PwaInstallCard.tsx` (247 lines) — PWA install prompt, online/offline badge, SW status, cache counts, Apply Update, Clear Cached Assets
- `src/components/RolePlatformDashboard.tsx` (632 lines) — Student / Teacher / Institution Admin role dashboards, classes, memberships, assignments
- `src/components/AboutPage.tsx` (212 lines) — Licensing, Z-Anatomy attribution & clinical disclaimer modal
- `src/components/SomaliReviewModal.tsx` (1,214 lines) — Internal Somali terminology research & review queue modal

### Services, Contexts, Types & Engines (40 files)
- **Context:** `src/contexts/AuthContext.tsx` (194)
- **Services (8):** `storageAdapter.ts`, `indexedDbStore.ts`, `progressBackup.ts`, `accountSyncService.ts`, `platformService.ts`, `supabaseClient.ts`, `pwaCapabilities.ts`, `swRegistration.ts`
- **Engines / Utils (15):** `anatomyLearningProgress.ts`, `anatomyRevisionEngine.ts`, `anatomyAdaptiveLearning.ts`, `anatomyDissectionEngine.ts`, `anatomySimulationEngine.ts`, `anatomyRelationshipGraph.ts`, `anatomyCaseEngine.ts`, `anatomyAssessmentEngine.ts`, `anatomyClipping.ts`, `somaliLocalization.ts`, `muscleCategories.ts`, `bvh.ts`, `appRouter.ts`, `structureDiscovery.ts`, `hoverStore.ts`
- **Types (11):** `anatomy.ts`, `terminology.ts`, `terminologyReview.ts`, `anatomyExplanation.ts`, `anatomyAssessment.ts`, `anatomyCurriculum.ts`, `anatomyRevision.ts`, `anatomyRelationship.ts`, `anatomyDissection.ts`, `anatomySimulation.ts`, `anatomyCase.ts`, `platform.ts`

---

## 5. Theme, Styling, Responsive & Accessibility Baseline

- **Theme Implementation:** Hardcoded Dark Mode only (`<html class="dark">`, `background-color: #020617` in `src/index.css`). Zero CSS custom properties (`--surface`, `--text`, etc.) and zero Light Mode classes.
- **Shared UI Component Library:** None. Every panel, card, badge, button, tab bar, and modal re-declares raw Tailwind utility classes inline (`rounded-lg border border-slate-800 bg-slate-900/80 ...`).
- **Responsive Breakpoints:** Only sporadic `sm:` / `md:` prefixes on drawers/panels; `LayerControls.tsx` has **no responsive breakpoint at all** (`w-64 shrink-0` permanently visible even on 360px screens).
- **Accessibility Baseline:** `1 <main>`, `1 <aside>`, `1 <h1>`, `0 <nav>`, `0 <header>` on initial workspace load; search input lacks an accessible label; custom range sliders use `outline: none` without a `focus-visible` ring; 100% of initial workspace buttons are below `44×44px`.
