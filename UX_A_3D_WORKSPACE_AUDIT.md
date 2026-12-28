# UX-A — 3D Anatomy Workspace Audit

**Date:** 2026-12-28 | **Mode:** Audit-Only (Zero Changes to 3D Engine, BVH, Raycasting, Clipping, or GLBs)

---

## 1. Technical Strengths to Strictly Preserve

The underlying 3D engineering is high-performing and anatomically disciplined:
- `three-mesh-bvh@0.10.1` accelerated raycasting (`src/utils/bvh.ts`, `LayerModel.tsx`).
- Demand-based WebGL rendering (`frameloop="demand"` in `AnatomyCanvas.tsx`) with zero idle GPU churn.
- Isolated O(1) hover store (`src/utils/hoverStore.ts`) preventing React re-render cascades on pointer move.
- Single-structure 3D callout projection (`AnatomyCalloutLayer.tsx`) — only the selected structure gets a pointer line.
- Anatomically verified Sagittal (X), Coronal (Z), and Transverse (Y) clipping planes (`src/utils/anatomyClipping.ts`) with raycast clipping exclusion (`isPointClippedByPlane`).
- 659 independently selectable male muscular structures across 5 subcategories (`muscleCategories.ts`) + authentic female skeletal pelvis/organs.

---

## 2. Measured 3D Workspace UX Findings

### 2.1 Viewport Obstruction by Global Navigation
- **Evidence (`01_desktop_1440x900_workspace.png`, `07_tablet_768x1024_workspace.png`, `08_mobile_390x844_workspace.png`):**
  - On Desktop (`1440×900`), the floating top bar mixes **9 global app navigation buttons** (`Curriculum`, `Revision`, `Study Dashboard`, `Exam Mode`, `Dissection Lab`, `Simulations`, `Cases`, `Assessments`, `Account`) directly with **3D viewport tools** (`Views & Depth`, `Sectional`, `Hide Label`, `Hide Study Guide`, `Restore Complete Model`). It wraps onto 2 rows (`73px` tall), slicing across the top of the 3D human cranium.
  - On Tablet (`768×1024`), the bar wraps to 3 rows (`106px` tall), obscuring the entire head and neck.
  - On Mobile (`390×844` / `360×800`), the uncollapsible `256px` left sidebar leaves only `134px` (34%) / `104px` (29%) width for the 3D canvas, and the toolbar stacks `415px` tall over the model.

### 2.2 Dual Competing Structure Inspector Panels
- **Evidence (`src/App.tsx` lines 1345–1384 and 1785–1803):**
  - When a student clicks any anatomical structure, **both** `AnatomyLearningPanel` (floating overlay inside `<main>`) and `ClinicalInspector` (docked right `<aside>`) render simultaneously.
  - Both display the structure's name, Latin term, system badge, verification status, and close button.
  - This consumes up to `680px` of horizontal space combined with the `256px` left sidebar (`936px` total chrome out of `1366px` laptop width = only `430px` left for the 3D model!).

### 2.3 Control Grouping & Progressive Disclosure Audit

| Control Group | Current Placement | Cognitive Load Issue | Recommended Grouping (for UX-B+) |
|---|---|---|---|
| Male / Female & Search | Left sidebar top | Good discoverability, but permanently eats `256px` on mobile/tablet | Compact top workspace bar (Search + Male/Female pill) + collapsible Layers drawer |
| 6 Systems + Opacity Sliders + 5 Muscle Subcategories | Left sidebar (always expanded) | 17 interactive controls visible on first load; muscle subcategory chips (`470`, `22`, `49`, `40`, `78`) crowd the card | Collapsible `Layers` panel; muscle subcategories inside an expandable disclosure under `Muscles` |
| Camera Views (6) + Spatial Presets (6) + Dim Surrounding + Restore | `Views & Depth` popover | 15 controls inside one popover; `Reset Camera` duplicated in left sidebar | Dedicated compact bottom-center or right-edge 3D Tool Dock (`Camera`, `Section`, `Layers`, `Reset`) |
| Sectional Clipping (3 planes + slider + reverse + reset) | `Sectional` popover | Well-isolated as a popover, but visually identical to global navigation pills (`Curriculum`, `Cases`) | Move into dedicated 3D Tool Dock, visually distinct from global navigation |
| Language (`EN / EN+SO / SO`) | Left sidebar top (always prominent) | High visual weight for an infrequent setting (currently 0 reviewed Somali terms) | Move to compact header utility menu / Profile settings |
| `Hide Label` / `Hide Study Guide` / `Restore Complete Model` | Top bar (appears dynamically) | Causes toolbar layout shift when clicking a structure | Place `Hide Label` / `Isolate` / `Hide` inside the unified Structure Inspector header |

### 2.4 Pointer, Keyboard & Mobile Touch Interaction
- Orbit, zoom, and pan work smoothly via `OrbitControls` with desktop drag-hint (`Drag to orbit · Right-drag to pan · Scroll to zoom · Click any structure to inspect`).
- **Missing:** Touch gesture hint on mobile (`1 finger rotate · 2 fingers zoom/pan · Tap to select`), keyboard shortcuts for camera presets/Escape to deselect, and mobile-sized touch targets (all 30 visible buttons are `< 44×44px`).
