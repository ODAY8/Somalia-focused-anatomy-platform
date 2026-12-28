# UX-A — Top 10 UX Problems (Prioritised by Medical Student Impact)

**Date:** 2026-12-28 | **Perspective:** First-time & returning medical students, teachers, and institution admins

---

### 1. Mobile & Small-Screen Layout Collapse (Critical)
- **Evidence:** On `390×844` (`08_mobile_390x844_workspace.png`) and `360×800` (`09_small_mobile_360x800_workspace.png`), the fixed `256px` left sidebar leaves only `134px` (34%) / `104px` (29%) width for the 3D canvas, while the 11-button toolbar wraps `415px` tall over the model.
- **User Impact:** Medical students on phones cannot view, rotate, or tap anatomical structures at all.
- **Scope:** Mobile & Tablet.
- **Recommended Improvement:** Replace the fixed sidebar on `< 1024px` with a slide-over `Layers` sheet + clean mobile bottom navigation bar (`Home`, `Explore`, `Learn`, `Assess`, `Profile`).

### 2. Severe Top-Bar Navigation & Control Overload (Critical)
- **Evidence:** 11 floating pills (`Curriculum`, `Revision`, `Study Dashboard`, `Exam Mode`, `Dissection Lab`, `Simulations`, `Cases`, `Assessments`, `Account`, `Views & Depth`, `Sectional`) plus 3 dynamic buttons sit in a single wrapping bar (`73px` on desktop, `106px` on tablet) that overlaps the 3D cranium (`01_desktop_1440x900_workspace.png`).
- **User Impact:** High immediate cognitive overload; global app destinations are visually indistinguishable from 3D camera/clipping tools.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Separate global navigation (5-item sidebar/bottom nav) from contextual 3D viewport tools (compact floating 3D Tool Dock).

### 3. Dual Competing Structure Inspector Panels on Selection (High)
- **Evidence:** Clicking a structure opens **both** `AnatomyLearningPanel` (floating overlay inside `<main>`) and `ClinicalInspector` (right `<aside>`) simultaneously (`src/App.tsx`), duplicating the structure title, Latin name, badges, and close buttons.
- **User Impact:** Visual confusion, duplicated reading effort, and severe horizontal squeezing of the 3D viewport on 1366px laptops.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Merge into **one unified Structure Inspector** with clear tabs (`Overview`, `Relationships`, `Terminology & Sources`) and integrated `Isolate` / `Hide` / `Focus` / `Label` actions.

### 4. Fragmented & Confusing Assessment / Progress Entry Points (High)
- **Evidence:** Students see **five** overlapping study/testing buttons in the top bar: `Revision`, `Study Dashboard`, `Exam Mode`, `Cases`, and `Assessments`. `Exam Mode` and `Assessments` both run exams; `Study Dashboard` and `Assessments → Analytics` both show progress.
- **User Impact:** New students do not know where to take a quiz, review mistakes, or see overall progress.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Consolidate into `Learn` (`Curriculum`, `Dissection`, `Simulations`, `Revision`) and `Assess` (`Exams & Quizzes`, `Clinical Cases`, `Analytics & Study Plan`).

### 5. Zero Light Mode Support Despite Approved Dual-Theme Requirement (High)
- **Evidence:** `<html class="dark">` and `#020617` are hardcoded in `index.html` and `src/index.css`; 0% of components have Light Mode tokens.
- **User Impact:** Students studying in bright lecture halls, libraries, or clinical wards cannot switch to a high-legibility Light clinical theme.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Implement a semantic CSS-variable token system supporting both **Light Mode** and **Dark Mode** with a one-click theme toggle and system preference detection.

### 6. No Dedicated Home Dashboard or Guided First-Run Onboarding (High)
- **Evidence:** Visiting `/` drops a new student directly into 30 visible controls without explaining where to start, what their study progress is, or how to choose between exploring 3D vs. starting a structured lesson.
- **User Impact:** High friction for first-time learners and returning students looking to resume their last lesson or due revision cards.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Introduce a calm clinical **Home** destination showing Continue Learning, Quick Launch Male/Female 3D Atlas, Due Revisions, and Class Assignments.

### 7. Pervasive Micro-Typography (`9px–11px`) & Low Secondary Contrast (Medium-High)
- **Evidence:** 34 visible elements on the main screen use `< 12px` font sizes; `text-slate-500` on `bg-slate-900` (~`3.8:1`) fails WCAG AA `4.5:1`.
- **User Impact:** Eye fatigue during extended 1–2 hour medical study sessions and poor readability for visually impaired users.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Enforce a clinical typography scale (`14px` body, `12px` minimum label/metadata, `18–24px` headings) and WCAG AA `>= 4.5:1` contrast across both themes.

### 8. Sub-44px Touch Targets & Missing Form Labels / Focus Rings (Medium-High)
- **Evidence:** 30/30 initial buttons are `< 44×44px` (23 are `< 32px` tall); Search and Auth inputs lack `<label>` / `aria-label`; range sliders disable `outline` with no `focus-visible` ring.
- **User Impact:** Difficult tapping on phones/tablets and degraded keyboard/screen-reader accessibility.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Standardize button heights (`36–40px` desktop, `44px` touch), add visible `<label>`/`aria-label` to all inputs, and add universal `focus-visible` rings.

### 9. Brand Mismatch & Internal Admin Tool Exposed to Students (Medium)
- **Evidence:** Browser tab reads `Virtual Anatomy Lab`, while the sidebar `<h1>` reads `Z-Anatomy 3D`; `Terminology Review` (an internal reviewer console) sits permanently in the student sidebar footer.
- **User Impact:** Dilutes institutional product identity and distracts students with a 1,214-line internal curation modal.
- **Scope:** Both Desktop & Mobile.
- **Recommended Improvement:** Standardize branding to **Virtual Anatomy Lab** (keeping full Z-Anatomy attribution on About & Licences) and move `Terminology Review` under `Profile → Reviewer & Governance Tools`.

### 10. Cramped Drawer Layout for Teacher & Institution Admin Workflows (Medium)
- **Evidence:** `RolePlatformDashboard.tsx` (classes, student enrollments, assignments, department/member management) renders inside a narrow `420px` right side drawer over the 3D canvas and requires 3 clicks (`Account` → `Profile` → `Open Dashboard`).
- **User Impact:** Teachers and university administrators lack comfortable screen space for managing classes, rosters, and institutional roles.
- **Scope:** Desktop & Tablet.
- **Recommended Improvement:** Provide dedicated full-width workspace views for Teacher and Institution Admin roles accessible directly from the primary navigation when signed in with those roles.
