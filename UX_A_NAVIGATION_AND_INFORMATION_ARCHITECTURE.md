# UX-A — Navigation and Information Architecture Audit

**Date:** 2026-12-28 | **Mode:** Audit-Only (No Navigation Changes Implemented)

---

## 1. Current Navigation Inventory (Complete Tree)

A first-time medical student landing on `/` immediately encounters **three separate navigation regions** with **23+ distinct interactive destinations**:

```text
Virtual Anatomy Lab (Root: /)
├── [Region 1: Fixed Left Sidebar — LayerControls.tsx (256px, always visible)]
│   ├── Reset Camera Button (DUPLICATED in Views & Depth)
│   ├── Sex Switcher: Male | Female
│   ├── Language Switcher: EN | EN + SO | SO
│   ├── Structure Search Input
│   ├── Systems Accordion (6 systems × toggle + opacity slider)
│   │   └── Male Muscles Subcategories (5 chips: Muscles, Tendons, Fasciae, Sheaths, Bursae)
│   ├── Terminology Review Modal (internal research console — student noise)
│   └── About & Licences Modal
│
├── [Region 2: Floating Top Toolbar over 3D Canvas — App.tsx (11–14 pills)]
│   ├── 1. Curriculum ──────────► Drawer: Pathways → Courses → Modules → Lessons
│   ├── 2. Revision ────────────► Drawer: Due Queue / Spaced Repetition / Flashcards
│   ├── 3. Study Dashboard ─────► Floating Panel (mode="dashboard") [OVERLAPS Assessments Analytics]
│   ├── 4. Exam Mode ───────────► Drawer: 3D Blindfolded & MCQ Exam [OVERLAPS Assessments]
│   ├── 5. Dissection Lab ──────► Right Drawer: 8 Regions → Guided Steps → Layer Navigator
│   ├── 6. Simulations ─────────► Right Drawer: 6 Body-System Physiological Simulations
│   ├── 7. Cases ───────────────► Right Drawer: 12 Clinical Scenarios → Case Workspace
│   ├── 8. Assessments ─────────► Right Drawer: Assessments | Analytics | Weak Topics | Study Plan
│   ├── 9. Account ─────────────► Right Drawer (/account):
│   │   ├── Profile & Sync (/account) ──► RolePlatformDashboard (Student / Teacher / Admin)
│   │   ├── Sign In (/sign-in) ─────────► Forgot Password
│   │   ├── Register (/register)
│   │   ├── Storage & Sync Diagnostics
│   │   ├── PWA Install & Offline Cache Controls
│   │   └── Export / Import Backup JSON
│   ├── 10. Views & Depth ──────► Popover (6 camera views, Reset, 6 spatial presets, Dim, Restore ×2)
│   ├── 11. Sectional ──────────► Popover (Enable, 3 planes, slider, Reverse, Reset)
│   └── [Conditional on Selection: +3 more buttons]
│       ├── 12. Hide/Show Label
│       ├── 13. Hide/Show Study Guide
│       └── 14. Restore Complete Model
│
└── [Region 3: Right Inspection Area (when a structure is selected)]
    ├── AnatomyLearningPanel (Floating overlay: Study | Relationships | Dashboard)
    └── ClinicalInspector (Docked right aside: Info | Hide | Isolate | Focus)
```

---

## 2. Quantified Information Architecture Problems

| Problem Category | Evidence in Current Codebase |
|---|---|
| **Excessive Top-Level Destinations** | Students must parse **11 top-level toolbar controls + 2 sidebar modals + 6 system toggles** simultaneously before understanding where to begin. |
| **Duplicated / Overlapping Destinations** | 1) `Exam Mode` vs `Assessments` (both run anatomy exams).<br>2) `Study Dashboard` vs `Assessments → Analytics` vs `Revision` (progress fragmented across 3 places).<br>3) `Reset Camera` in left sidebar header vs `Views & Depth → Reset`.<br>4) `Systems` toggles in left sidebar vs `Exploration Presets` in `Views & Depth` vs `Layer Navigator` in `Dissection Lab`.<br>5) `ClinicalInspector` vs `AnatomyLearningPanel` both open on structure click. |
| **Inconsistent URL Routing** | Only 3 of 9 top-bar destinations update the URL (`/learning`, `/assessments`, `/account`); the other 6 (`Revision`, `Study Dashboard`, `Exam Mode`, `Dissection Lab`, `Simulations`, `Cases`) are non-bookmarkable React booleans. |
| **Conflicting Container Patterns** | Some destinations open as absolute overlays inside `<main>` (`Curriculum`), some as docked right `<aside>` drawers (`Account`, `Dissection`, `Simulations`, `Cases`, `Assessments`), and some as floating cards (`AnatomyLearningPanel`). |
| **Mobile Navigation Failure** | No mobile drawer toggle or bottom navigation bar exists. The `256px` left sidebar stays pinned on 360px/390px screens, collapsing `<main>` to `104px–134px` and stacking the 11 top buttons into a `415px`-tall vertical column. |
| **Internal Tool Exposure** | `Terminology Review` (for Somali medical/language reviewers) sits permanently in the primary student sidebar footer. |

---

## 3. Evaluation of Proposed 5-Destination Student Navigation

The project owner proposed evaluating a 5-destination student navigation:
**1. Home · 2. Explore · 3. Learn · 4. Assess · 5. Profile**

**Verdict: Strongly Recommended.** Every existing feature maps cleanly with zero feature removal:
- **Home:** New calm clinical landing dashboard (Resume learning, Quick launch Male/Female 3D Atlas, Due revision count, Enrolled class assignments if signed in, Progress summary).
- **Explore:** Full-viewport 3D Anatomy Atlas (Male/Female, Search, Systems/Layers drawer, unified Structure Inspector with Overview/Relationships tabs, and collapsible 3D Tools bar for Views, Sectional Clipping, and Guided Dissection).
- **Learn:** Unified Learning Hub with clean sub-tabs: `Curriculum` (Pathways/Courses/Lessons), `Guided Dissection`, `Simulations` (6 physiological systems), and `Revision` (Spaced Repetition queue).
- **Assess:** Unified Assessment Hub with clean sub-tabs: `Assessments & Exams` (merging Exam Mode + Structured Assessments), `Clinical Cases`, `Analytics & Weak Topics`, and `Personal Study Plan`.
- **Profile:** Unified Account & Settings page: Sign In / Register / Profile, Role Dashboard link (for Teachers/Admins), Offline Cache & PWA Installation, Progress Backup Export/Import, Language (`EN / EN+SO / SO`), Theme (`Light / Dark`), About & Licences, and an expandable `Reviewer Tools` link for `Terminology Review`.

*(Note: Not implemented in UX-A; awaits explicit owner approval before UX-B.)*
