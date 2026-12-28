# UX-C2 — Unified Structure Inspector Component Architecture

**Date:** 2026-12-28 | **Component:** `src/components/StructureInspector.tsx`

---

## 1. Layout & Responsive Geometry

- **Desktop (`>= 1024px`):** Docked right `<aside>` (`w-[380px] max-w-[40vw]`, `h-full`, `border-l border-[var(--border-default)]`, `bg-[var(--bg-surface)]`).
- **Tablet & Mobile (`< 1024px`):** Fixed bottom sheet anchored at `bottom-14` (above the `56px` mobile bottom nav):
  - `peek`: `h-[55vh]` (`464px` at `390×844`, `440px` at `360×800`)
  - `expanded`: `h-[85vh]` (`680px` at `360×800`)
  - `minimized`: compact floating chip (`data-testid="inspector-minimized-chip"`) keeping the 3D selection active while leaving 100% of the 3D canvas unobstructed.

---

## 2. Tab & State Architecture

| Tab | Test ID | Content | Empty / Unavailable State |
|---|---|---|---|
| **Overview** | `inspector-tab-overview` | 3D Actions (`Focus`, `Isolate`, `Hide`, `Label`), System/Category/Region/Laterality, Summary | `"No detailed anatomical summary available for this structure yet."` |
| **Learn** | `inspector-tab-learn` | 6 authored explanation sections + Studied checkboxes, `AnatomyKnowledgeCheck`, `Next Recommended Structure` | `"Anatomical explanation not yet available."` |
| **Relationships** | `inspector-tab-relationships` | `AnatomyRelationshipsPanel` + `AnatomyRelationshipGraph` (filters, 3D highlight, Return to origin) | Built-in empty state when 0 curated relationships exist |
| **Clinical** | `inspector-tab-clinical` | `Clinical Relevance` + disclaimer, independent `Terminology` & `Clinical` status badges, collapsible `Terminology & Provenance` `<details>` (TA2/FMA/Canonical/Mesh IDs + merged citations) | `"Information under development."` |

- **State Integrity:** `selectedId` (mesh ID) and `canonicalConceptId` remain strictly distinct; active tab persists deterministically when clicking from one structure to another (`tabPersistedAcrossSwitch: true`); collapsible provenance drawer resets closed on structure change.
