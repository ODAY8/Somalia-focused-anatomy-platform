# UX-A — Proposed Premium Clinical Design Architecture

**Date:** 2026-12-28 | **Status:** Proposal Only — Awaiting Project Owner Approval (Not Implemented)  
**Visual Direction:** Premium Clinical (Light Mode + Dark Mode)

---

## A. Student Navigation Architecture (5 Primary Destinations)

| # | Destination | Route | Everything Accessible Inside (Zero Features Removed) |
|---|---|---|---|
| 1 | **Home** | `/` | Welcome header, Continue Learning card, Quick Launch Male / Female 3D Atlas, Due Revisions summary, Study Progress snapshot, Enrolled Class Assignments (if signed in) |
| 2 | **Explore** | `/anatomy-lab` | Full-viewport 3D Atlas, Male/Female toggle, Search, collapsible Layers & Systems drawer (with expandable Muscle Subcategories), unified Structure Inspector (`Overview`, `Relationships`, `Terminology`), and compact 3D Tool Dock (`Views`, `Sectional`, `Dissection`, `Reset`) |
| 3 | **Learn** | `/learning` | Sub-tabs: **Curriculum** (Pathways → Courses → Modules → Lessons), **Guided Dissection** (8 regions), **Simulations** (6 body systems), **Revision** (Spaced Repetition queue) |
| 4 | **Assess** | `/assessments` | Sub-tabs: **Exams & Quizzes** (unified Exam Mode + Structured Assessments), **Clinical Cases** (12 scenarios), **Analytics & Weak Topics**, **Personal Study Plan** |
| 5 | **Profile** | `/account` | Sign In / Register / Profile, Sync Status, Offline Cache & PWA Install, Backup Export/Import, Preferences (Theme Light/Dark, Language EN/EN+SO/SO), About & Licences, expandable Reviewer Tools (`Terminology Review`) |

## B. Teacher Navigation Architecture
When signed in with `role === 'teacher'`, the primary sidebar adds one clear role destination:
- `Home` · `Explore` · `Learn` · `Assess` · **`Teaching`** (full-width Classes, Student Enrollment, Assignments, Class Progress) · `Profile`.

## C. Institution Administrator Navigation Architecture
When signed in with `role === 'institution_admin'`, the primary sidebar adds:
- `Home` · `Explore` · `Learn` · `Assess` · **`Institution`** (full-width Institution Overview, Departments, Member Roles, Classes) · `Profile`.

---

## D. Desktop Sidebar & E. Mobile Bottom Navigation

- **Desktop (`>= 1024px`):** Slim collapsible left navigation rail (`64px` icon rail or `220px` labeled clinical sidebar) with **Virtual Anatomy Lab** crest, the 5 destinations, compact Theme toggle (`Light / Dark`), and user avatar/status at bottom. When entering **Explore**, the main nav collapses to a `64px` icon rail so the 3D canvas gets maximum width!
- **Mobile (`< 1024px`):** Fixed `56px` bottom navigation bar (`Home`, `Explore`, `Learn`, `Assess`, `Profile`) with `>= 44×44px` touch targets and `env(safe-area-inset-bottom)` padding. Zero pinned left sidebar on mobile — 3D viewport gets **100% width**.

---

## F. 3D Anatomy Workspace Layout & G. Unified Structure Inspector

- **Clean Top Workspace Bar (`48px`):** Structure Search input (with proper `<label>`), Male / Female segmented pill, and `Layers` toggle button. **No global app buttons over the 3D head.**
- **Collapsible Left `Layers` Sheet (`260px` on desktop, bottom sheet on mobile):** 6 system toggles + opacity sliders; 5 Male Muscle Subcategory chips tucked inside a clean collapsible disclosure under `Muscles`.
- **Compact Bottom-Center 3D Tool Dock:** Visually calm pill bar for `Views` (6 camera presets + Reset), `Sectional` (Sagittal/Coronal/Transverse), `Dim Surrounding`, and `Restore Model`.
- **Single Unified Right Structure Inspector (`360px` desktop, swipeable bottom sheet on mobile):**
  - Replaces the competing `ClinicalInspector` + `AnatomyLearningPanel` pair with **one** inspector.
  - Header: Preferred anatomical name, verified Latin (or `Latin terminology under review`), system/region badges, and action strip (`Focus`, `Isolate`, `Hide`, `Toggle Label`).
  - Clean 3-tab body: **Study Guide** (Overview, Location, Function, Blood/Nerve Supply, Clinical Relevance, Knowledge Check), **Relationships** (List + 2-level Graph + 3D highlight), and **Terminology & Sources** (Citations, Verification badges, Somali translation status).

---

## H. Advanced Tools & I. Home Dashboard Hierarchy

- **Beginner vs. Advanced Separation:** On first launch in **Explore**, only Search, Male/Female, and `Layers` are prominent. Advanced controls (`Sectional Clipping`, `Spatial Presets`, `Dim Surrounding`, `Muscle Subcategories`, `Language Mode`, `Terminology Review`) stay cleanly collapsed until requested.
- **Home Dashboard Hierarchy:**
  1. Primary CTA banner: **Continue Last Lesson** or **Open 3D Anatomy Atlas (Male / Female)**.
  2. Compact 3-card clinical KPI strip: Explored Structures, Lessons Completed, Due Revisions.
  3. Recommended Next Actions (Spaced Repetition due cards, Weak Topics, or Teacher Assignments).

---

## J. Light Theme & K. Dark Theme Design Principles (Semantic Tokens)

| Semantic Token | Light Mode (Premium Clinical) | Dark Mode (Clinical Studio) |
|---|---|---|
| `--bg-app` | `#F8FAFC` (Clinical Alabaster) | `#090E1A` (Deep Slate Obsidian) |
| `--bg-surface` | `#FFFFFF` (Pure Card White) | `#111827` (Elevated Slate) |
| `--bg-subtle` | `#F1F5F9` (Soft Neutral Wash) | `#1E293B` (Muted Panel Surface) |
| `--bg-3d-stage` | Radial `#F1F5F9` → `#CBD5E1` (Soft Medical Studio) | Radial `#0F172A` → `#020617` (Deep Studio) |
| `--border-default` | `#E2E8F0` (1px hairline) | `#1E293B` (1px subtle hairline) |
| `--text-primary` | `#0F172A` (Contrast > 15:1) | `#F8FAFC` (Contrast > 15:1) |
| `--text-secondary` | `#475569` (Contrast > 7:1 — passes AAA) | `#94A3B8` (Contrast > 6:1 — passes AA+) |
| `--accent-primary` | `#0284C7` (Medical Cerulean — AA safe on white) | `#22D3EE` (Clinical Cyan — AA safe on dark) |
| `--accent-soft` | `#E0F2FE` | `rgba(34, 211, 238, 0.14)` |
| `--status-success` | `#059669` / `#ECFDF5` | `#34D399` / `rgba(16, 185, 129, 0.14)` |
| `--status-warning` | `#D97706` / `#FFFBEB` | `#FBBF24` / `rgba(245, 158, 11, 0.14)` |
| `--status-danger` | `#DC2626` / `#FEF2F2` | `#FB7185` / `rgba(244, 63, 94, 0.14)` |

---

## L. Reusable Design System Primitives (`src/components/ui/` — Proposed for UX-B)

1. `Button` (variants: `primary`, `secondary`, `ghost`, `danger`; sizes: `sm` 32px, `md` 38px, `touch` 44px; built-in `focus-visible` ring).
2. `Card` & `PanelHeader` (consistent padding, hairline border, elevation, accessible close button).
3. `Tabs` (ARIA `tablist`/`tab`/`tabpanel` with keyboard arrow navigation).
4. `Badge` (semantic tone variants: `neutral`, `info`, `success`, `warning`, `danger` — never overloading danger for anatomy).
5. `Drawer` / `Modal` (responsive desktop side-drawer / mobile bottom-sheet with `Escape` key & focus trap).
6. `FormField` (paired `<label htmlFor>`, `<input>`, helper text, and error message).
7. `ProgressBar` & `EmptyState` (calm academic visual hierarchy).
8. `ThemeProvider` (`light | dark | system`, synced with `localStorage`, `<html data-theme>`, and `<meta name="theme-color">`).
