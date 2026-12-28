# UX-A — Screen-by-Screen UI Audit

**Date:** 2026-12-28 | **Mode:** Read-Only Audit (Zero Source Modifications)  
**Genuine Screenshots:** `asset_evaluation/ux_a/screenshots/01_*.png` through `09_*.png`

---

## 1. Authentication Screens (`AccountBackupPanel.tsx`)

| Screen | Entry Point | Primary Action | Secondary Actions | Key UX / Layout / A11y Findings |
|---|---|---|---|---|
| **Sign In** (`/sign-in`) | Top toolbar `Account` → `Sign In` tab | Submit email + password | Forgot password reset link; switch to `Register` | Rendered inside a narrow `420px` right drawer over the 3D canvas instead of a calm dedicated view. Inputs rely on `placeholder` without visible `<label>` elements. |
| **Registration** (`/register`) | Top toolbar `Account` → `Register` tab | Create Student account (name, email, password) | Switch to `Sign In` | Clear explanation that public registration assigns Student role. Same missing visible `<label>` issue; password policy hint only in placeholder. |
| **Password Reset** | `Sign In` tab → `Forgot password?` button | Request reset email using email field above | None | Requires user to type email in the Sign In field first, then click a tiny `10px` text link; no dedicated reset confirmation step. |
| **Account Recovery** | Not implemented as a separate flow | — | — | Only Supabase password reset email exists; no dedicated account recovery or MFA screen is implemented. |
| **Sign-Out Experience** | `Profile & Sync` tab → `Sign Out` button | Sign out to anonymous offline mode | Merge local anonymous progress prompt on sign-in | Safe and non-destructive (preserves local IndexedDB), but tucked inside the profile card with a small `10px` rose button. |

---

## 2. Student Experience Screens

### 2.1 Home Dashboard
- **Status:** **Not implemented as a dedicated Home screen.** Navigating to `/` drops a first-time medical student directly into the dense 3D workspace (`01_desktop_1440x900_workspace.png`) with 30 visible buttons, 11 floating toolbar pills, and zero onboarding guidance.

### 2.2 3D Anatomy Workspace & Male/Female Selection (`App.tsx`, `LayerControls.tsx`, `AnatomyCanvas.tsx`)
- **Primary Action:** Explore 3D human anatomy, toggle systems, click structures to inspect.
- **Secondary Actions:** Switch Male/Female, switch EN/EN+SO/SO, search structures, adjust 6 opacity sliders, filter 5 male muscle subcategories, open 11 floating workspace tools.
- **Visual Complexity:** **Very High** — 30 visible buttons before any structure is clicked; floating top bar wraps to 2 rows on Desktop (`73px`), 3 rows on Tablet (`106px`), and a vertical `415px` wall on Mobile, covering the 3D human head.
- **Brand Inconsistency:** Page `<title>` is `Virtual Anatomy Lab`, while `LayerControls` `<h1>` reads `Z-Anatomy 3D`.

### 2.3 Structure Information (`ClinicalInspector.tsx` + `AnatomyLearningPanel.tsx` + `AnatomyExplanationPanel.tsx`)
- **Critical UX Finding:** Selecting a single structure opens **TWO competing right-side panels simultaneously**:
  1. `AnatomyLearningPanel` (floating overlay inside `<main>` with Study / Relationships / Dashboard tabs)
  2. `ClinicalInspector` (docked `w-80` right `<aside>` with terminology, Latin, citations, Hide/Isolate/Focus)
- **Confusion:** Students see duplicate structure titles, duplicate Latin/verification badges, and two separate Close (`X`) buttons.

### 2.4 Relationships (`AnatomyRelationshipsPanel.tsx`, `AnatomyRelationshipGraph.tsx`)
- **Entry Point:** Select structure → `AnatomyLearningPanel` → `Relationships` tab.
- **Findings:** High educational value (100 evidence-based relationships + 3D highlighting + 2-level interactive graph), but buried inside a floating panel tab and uses dense `10px–11px` badges.

### 2.5 Guided Study, Curriculum, Courses, Modules, Lessons (`AnatomyCurriculumDashboard.tsx`, `AnatomyCourseDetail.tsx`, `AnatomyLessonView.tsx`)
- **Entry Point:** Top toolbar `Curriculum` (or `/learning`).
- **Screenshot:** `04_desktop_1440x900_curriculum.png`.
- **Findings:** Opens as a large absolute overlay (`inset-3 top-14`) inside `<main>`, leaving the 256px `LayerControls` sidebar permanently stuck on the left even though the 3D canvas is completely covered! Deep 4-level hierarchy (`Pathway → Course → Module → Lesson`) lacks a persistent breadcrumb bar.

### 2.6 Guided Dissection (`AnatomyDissectionWorkspace.tsx`, `AnatomyLayerNavigator.tsx`, `AnatomyStructureIdentification.tsx`)
- **Entry Point:** Top toolbar `Dissection Lab`.
- **Findings:** Docked right drawer alongside the 3D model. Honest layer availability notices (`Transparency view — geometry remains unchanged`, `3D asset not available for this layer`) are strong academically, but the label "Dissection Lab" competes with "Explore", "Sectional", and "Systems" in the same top bar.

### 2.7 Body-System Simulations (`AnatomySimulationDashboard.tsx`, `SimulationControlShell.tsx` + 6 system simulators)
- **Entry Point:** Top toolbar `Simulations`.
- **Findings:** Interactive sliders and 3D highlighting work well, but opened as a right drawer (`w-[420px]`) competing with the left sidebar, squeezing the 3D viewport on 1366px laptops.

### 2.8 Examination Mode, Case-Based Learning & Assessment Centre (`AnatomyExamMode.tsx`, `AnatomyCaseDashboard.tsx`, `AnatomyAssessmentDashboard.tsx`)
- **Screenshot:** `05_desktop_1440x900_assessments.png`.
- **Critical Confusion:** **Four overlapping assessment/study entry points** exist side by side in the top bar: `Revision`, `Study Dashboard`, `Exam Mode`, `Cases`, and `Assessments`! A new student cannot tell the difference between `Exam Mode` (Phase 5B-12) and `Assessments` (Phase 5B-20), or between `Study Dashboard` and the `Analytics` tab inside `Assessments`.

### 2.9 Assessment Results, Analytics, Weak Topics & Personal Study Plan
- **Components:** `AnatomyExamResults.tsx`, `AnatomyAssessmentResults.tsx`, `AnatomyPerformanceDashboard.tsx`, `AnatomyWeakTopicsPanel.tsx`, `AnatomyPersonalStudyPlan.tsx`.
- **Findings:** Strong evidence-based disclaimers and honest analytics, but split across two different surfaces (`Study Dashboard` vs `Assessments → Analytics / Study Plan`).

### 2.10 Profile, Backup & PWA (`AccountBackupPanel.tsx`, `PwaInstallCard.tsx`)
- **Screenshot:** `03_desktop_1440x900_account_pwa.png`.
- **Findings:** Single scrollable `420px` drawer stacking 6 dense cards (Profile, Anonymous Migration, Storage/Sync Diagnostics, PWA Install + SW Cache Diagnostics, Export JSON, Import/Merge JSON). Clear functional grouping, but `10px` typography makes extended reading fatiguing.

---

## 3. Institution Experience (`RolePlatformDashboard.tsx`)

| Role View | Entry Point | Primary Actions | Findings |
|---|---|---|---|
| **Student Dashboard** | `Account` → `Open Student Dashboard` | View enrolled classes, view assignments, deep-link into Curriculum/Assessments/Cases/Simulations/Dissection | Requires 3 clicks (`Account` → `Profile` → `Open Student Dashboard`) to reach; no top-level entry. |
| **Teacher Dashboard** | `Account` → `Open Teacher Dashboard` | Create classes, enroll students, create curriculum/assessment assignments, view class summaries | Functional and RLS-backed, but housed in a `420px` side drawer (`AccountBackupPanel` width) which feels cramped for class tables and assignment management. |
| **Institution Admin Dashboard** | `Account` → `Open Institution Dashboard` | Manage institution, departments, member roles (`student`/`teacher`), classes | Same narrow drawer constraint; institutional administration needs a full-width workspace layout. |

---

## 4. Internal / Governance Modals (`SomaliReviewModal.tsx`, `AboutPage.tsx`)
- **`Terminology Review`** (`LayerControls` footer) opens a 1,214-line internal terminology research/review console. Exposing an internal curation workflow at the same visual prominence as core student controls adds cognitive noise for students.
- **`About & Licences`** (`AboutPage.tsx`) cleanly presents Z-Anatomy CC BY-SA 4.0 attribution and educational disclaimers.
