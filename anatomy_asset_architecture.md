# Virtual Anatomy Lab — Marrow-First Multi-System Anatomical Asset Architecture

> **Phase:** Phase D Architecture & Migration Blueprint (Evaluation Only — No Production Code Modified)  
> **Date:** 2026-12-17  
> **Primary Asset Source:** Marrow (`https://marrow.akhan.me/downloads/`, `marrow-pipeline`, Meshopt + Quantization)  
> **Preserved Complementary Sources:** NIH HuBMAP HRA v1.5 (`skeletal-female.glb`, CC BY 4.0), University of Denver Visible Human Female (`muscular-female-lower-limb.glb`, CC BY 4.0), Anatomy Atlas (`muscular.glb`, CC BY-SA 4.0)

---

## 1. Review of Existing Architecture & Gaps Identified

Auditing `frontend/src/assets/anatomy/representationRegistry.ts`, `frontend/src/components/anatomy/AnatomyViewer.tsx`, `frontend/src/components/anatomy/AnatomyComparisonView.tsx`, and `frontend/src/features/anatomy/hooks/useAnatomyLab.ts` reveals strong foundations alongside **five structural constraints** that must be solved cleanly before onboarding all 7 Marrow systems:

| Current Implementation | Location | Constraint for 7-System Marrow Architecture | Required Architectural Evolution |
|---|---|---|---|
| **Per-GLB auto-scaling (`normalizeSceneToClinicalStandingHeight`)** | `AnatomyViewer.tsx` L140–160, L669, L905 | Scales **every** loaded GLB independently to `maxAxis = 1.75 m` and shifts `min.y` to `0`. Overlay of `organs.lo` (`Y: 0.727–1.620 m`) or `female-ligaments.lo` (`Y: 0.338–0.453 m`) onto `skeletal.lo` would blow them up `2×–15×` and drop them onto the floor! | Replace blind per-file normalization with **Coordinate Frame Policies** (`native-marrow-male`, `native-marrow-female`, `standalone-normalized`). All co-registered Marrow GLBs mount at `scale = 1.0`, `position = [0, 0, 0]` in their native metric standing frame. |
| **Hardcoded two-stage viewer (`SkeletalGltfStage` + `MuscularGltfStage`)** | `AnatomyViewer.tsx` L594–1342 | Only renders `skeletalUrl` and `muscularUrl` explicitly; cannot lazily mount Organs, Vascular, Nervous, Ligaments, Lymphoid, or Skin layers or progressive `.hi` regional tiles. | Introduce a unified, system-agnostic **`MarrowSystemLayerStage`** driven by an array of active `AnatomicalAssetDescriptor` objects so any subset of the 7 systems mounts lazily via `<Suspense>`. |
| **6-system enum (`cardiovascular/respiratory/digestive` vs. Marrow's `organs/vascular/ligaments/skin`)** | `types/anatomy.ts`, `data/systems.ts`, `representationRegistry.ts` | Marrow groups Thoracic/Abdominal/Pelvic viscera (heart-excluded) into `organs` + `lymphoid`, Heart + Vessels into `vascular`, and adds `ligaments` and `skin`. | Adopt the **7 core anatomical viewer systems** (`skeletal`, `muscular`, `organs`, `vascular`, `nervous`, `ligaments`, `skin` — with `lymphoid` integrated as an `organs` sub-layer) while retaining semantic clinical sub-filters (e.g., *Respiratory*, *Digestive*, *Urinary*, *Reproductive*, *Lymphoid* tags inside `organs`). |
| **Single `assetPath` per `(system, sex)`** | `representation.ts` L61–76 | Cannot represent a whole-body `.lo` base file alongside `2–8` regional `.hi` detail tiles, or coexist high-detail regional CC BY 4.0 assets (`skeletal-female.glb`, `muscular-female-lower-limb.glb`) beside Marrow `.lo` multi-system context layers. | Extend `AnatomicalAssetConfig` with `scope` (`whole-body` \| `regional`), `lod` (`lo` \| `hi`), `regionalTiles?: RegionalTileDescriptor[]`, `coordinateFrame`, and `companionDetailAssetId`. |
| **Single-material Marrow GLBs (`default`)** | All 67 Marrow GLBs | Marrow GLBs ship with 1 uncolored `default` material; rendering Organs + Vascular + Nervous + Muscular together without per-system/per-structure clinical materials would turn the whole body flat grey. | Add a deterministic **Clinical Tissue Material Registry** (`skeletal` ivory, `muscular` striated crimson, `vascular` arterial red / venous blue / cardiac rose by canonical ID, `nervous` myelin gold, `organs` tissue palette, `ligaments` collagen cream, `skin` translucent dermal shader). |

---

## 2. Target 7-System Asset Architecture

```mermaid
flowchart TB
    UI["AnatomyPage / Controls / Compare Mode"]
    Reg["Unified Representation & Asset Registry\n(Keyed by System × Sex × Scope/LOD)"]
    Loader["Lazy System Loader (useGLTF + MeshoptDecoder + Local Draco)"]
    FrameM["Male Native Frame\n(Y: 0–1.744 m · Z-Anatomy/Marrow)"]
    FrameF["Female Native Frame\n(Y: 0–1.667 m · HuBMAP/Marrow)"]
    FrameReg["Standalone Regional Frames\n(CC BY 4.0 Detail Assets)"]
    Meta["Canonical Anatomy Resolver\n(extras.id + side + body)"]
    Mat["Clinical Tissue Material Registry\n(Per-System & Vessel/Organ Palette)"]

    UI --> Reg
    Reg --> Loader
    Loader --> FrameM
    Loader --> FrameF
    Loader --> FrameReg
    Loader --> Meta
    Loader --> Mat
```

### 2.1 System-to-Asset Mapping Across All 7 Core Systems

| # | Core System ID | Male Whole-Body Base (`.lo`) | Male Regional Detail (`.hi`) | Female Base (Multi-System Native) | Female High-Detail / Regional Specialist (CC BY 4.0 — Separate!) |
|---:|---|---|---|---|---|
| 1 | **`skeletal`** | `skeletal.glb` *(existing = Marrow `skeletal.lo`, 108 nodes, 1.57 MB, CC BY-SA 4.0)* | `7` Marrow `.hi` tiles (`3.05 MB`) | Marrow `female-skeletal.lo` (`21` nodes, `0.40 MB`, CC BY-SA 4.0 — adds femur/patella/tibia/fibula/larynx for multi-system overlay) | **Preserved** `skeletal-female.glb` (`39` nodes, `1.36 MB`, **CC BY 4.0** — Pelvis compact/spongy & individual `C1–L6` vertebrae) |
| 2 | **`muscular`** | Phase-in Marrow `muscular.lo` (`245` nodes, `2.53 MB`, CC BY-SA 4.0) *(existing `muscular.glb` 20.6 MB preserved during transition)* | `8` Marrow `.hi` tiles (`7.68 MB`) | **NONE in Marrow** *(never substitute male muscles)* | **Preserved** DU Visible Human Female `muscular-female-lower-limb.glb` (`76` muscles + `52` co-registered context, `5.40 MB`, **CC BY 4.0**, Regional Lower Extremity only) |
| 3 | **`organs`** *(+ `lymphoid` sub-layer)* | Marrow `organs.lo` (`38` nodes, `0.86 MB`) + `lymphoid.lo` (`21` nodes, `0.30 MB`, CC BY-SA 4.0) | `6` organs `.hi` (`1.74 MB`) + `7` lymphoid `.hi` (`0.49 MB`) | Marrow `female-organs.lo` (`32` nodes, `0.48 MB`, CC BY-SA 4.0 — includes uterus/ovaries/breasts + spleen/thymus/tonsils) | — |
| 4 | **`vascular`** | Marrow `vascular.lo` (`92` nodes, `1.29 MB`, CC BY-SA 4.0) | `8` Marrow `.hi` tiles (`5.49 MB`) | Marrow `female-vascular.lo` (`28` nodes, `0.37 MB`, CC BY-SA 4.0) | — |
| 5 | **`nervous`** | Marrow `nervous.lo` (`106` nodes, `1.42 MB`, CC BY-SA 4.0) | `8` Marrow `.hi` tiles (`6.42 MB`) | Marrow `female-nervous.lo` (`37` nodes, `0.39 MB`, CC BY-SA 4.0) | — |
| 6 | **`ligaments`** | Marrow `ligaments.lo` (`46` nodes, `0.48 MB`, CC BY-SA 4.0) | `7` Marrow `.hi` tiles (`1.56 MB`) | Marrow `female-ligaments.lo` (`10` nodes, `0.07 MB`, CC BY-SA 4.0 — regional knee ligaments & menisci only) | — |
| 7 | **`skin`** | Marrow `skin.lo` (`3` nodes, `0.15 MB`, CC BY-SA 4.0) | `2` Marrow `.hi` tiles (`0.15 MB`) | Marrow `female-skin.lo` (`1` node, `0.24 MB`, CC BY-SA 4.0) | — |

---

## 3. Core Technical Mechanisms

### 3.1 Proposed `AnatomicalAssetDescriptor` Schema (Backwards-Compatible Extension)

```ts
export type CoreAnatomySystemId =
  | 'skeletal'
  | 'muscular'
  | 'organs'
  | 'vascular'
  | 'nervous'
  | 'ligaments'
  | 'skin';

export type AnatomicalBodyRegion =
  | 'whole-body'
  | 'head'
  | 'neck'
  | 'thorax'
  | 'abdomen'
  | 'pelvis'
  | 'back'
  | 'upper-limb'
  | 'lower-limb';

export type CoordinateFrameId =
  | 'marrow-male-standing-v1'     // Native Y: 0.00–1.744 m (scale 1.0, origin [0,0,0])
  | 'marrow-female-standing-v1'   // Native Y: 0.00–1.667 m (scale 1.0, origin [0,0,0])
  | 'standalone-normalized-175';  // Legacy/regional standalone models (skeletal-female.glb, DU lower-limb, legacy muscular.glb)

export interface RegionalTileAsset {
  readonly region: Exclude<AnatomicalBodyRegion, 'whole-body'>;
  readonly assetPath: string;
  readonly lod: 'hi';
  readonly byteSize: number;
  readonly nodeCount: number;
  readonly sha256: string;
}

export interface ExtendedAnatomicalAssetConfig extends AnatomicalAssetConfig {
  readonly scope: 'whole-body' | 'regional';
  readonly regionalScopeLabel?: string;
  readonly coordinateFrame: CoordinateFrameId;
  readonly compression: 'meshopt' | 'draco' | 'uncompressed';
  readonly regionalTiles?: readonly RegionalTileAsset[];
  readonly subLayerAssetPaths?: readonly {
    readonly id: string;
    readonly label: string;
    readonly assetPath: string;
    readonly sha256: string;
  }[];
  readonly companionDetailAssetId?: string;
}
```

### 3.2 Coordinate Frame & Co-Registration Policy
1. **Shared Native Frame (Zero Per-File Distortion):**
   - All Marrow Male `.lo` and `.hi` GLBs render directly in `marrow-male-standing-v1` (`scale = 1.0`, `position = [0, 0, 0]`). Because `skeletal.glb` is bit-identical to Marrow `skeletal.lo`, **all 8 male systems align natively with sub-millimeter precision** (`Y ∈ [0, 1.744 m]`).
   - All 6 Marrow Female `.lo` GLBs render directly in `marrow-female-standing-v1` (`scale = 1.0`, `position = [0, 0, 0]`, `Y ∈ [0, 1.667 m]`).
   - When toggling `skin`, `organs`, `vascular`, `nervous`, `ligaments`, or `skeletal` on or off, **zero rescaling or re-centering occurs**, preventing anatomical drift.
2. **Standalone Regional Specialist Models (Strict Isolation):**
   - `skeletal-female.glb` (Pelvis & C1–L6 detail, CC BY 4.0) and `muscular-female-lower-limb.glb` (DU Lower-Extremity 76 muscles + 52 context, CC BY 4.0) render in their own standalone regional inspection view (`standalone-normalized-175`), explicitly displaying a regional scope badge and **never** being forcibly warped onto a different coordinate frame.

### 3.3 Lazy Loading & Progressive `.lo` → `.hi` LOD Strategy
- **Initial Load Budget:** Preload **only** `skeletal.glb` (`1.57 MB`). Every other system GLB loads strictly on demand when the user enables that system or switches representation.
- **Whole-Body Fast Path:** Enabling any male system loads its `.lo` file (`0.15–2.53 MB` — total for ALL 8 male `.lo` files combined is only `8.60 MB`, and ALL 6 female `.lo` files combined is only `1.95 MB`!).
- **Optional On-Demand `.hi` Regional Upgrade:** When a user focuses a structure or selects a body region (`head`, `thorax`, `lower-limb`, etc.) in Male mode and requests High Detail, the stage fetches only that single regional `.hi` tile (`0.04–3.36 MB`), hides the matching `.lo` node IDs via `Set<string>`, and mounts the `.hi` meshes seamlessly in the exact same world coordinates. Because `.lo` and `.hi` have **100% identical node names and `extras.id`**, selection, isolation, hover, and camera focus remain completely uninterrupted!
- **Memory Disposal:** Unmounted system stages dispose cloned Three.js materials immediately on unmount (preserving existing `AnatomyViewer.tsx` discipline) and optionally evict unused `useGLTF.clear(url)` cache entries if mobile memory thresholds are approached.

### 3.4 Canonical Anatomical Identifiers & Cross-Sex Compare Mode
- **Primary Canonical Key:** Standardize on Marrow's `kebab-case` `extras.id` (e.g., `hip-bone`, `heart`, `aorta`, `cerebellum`, `anterior-cruciate-ligament`, `rectus-femoris`, `uterus`) + `side` (`l` \| `r` \| `m`) + `body` (`m` \| `f`).
- **Node Identity Resolution:** Extend `resolveMeshIdentity()` in `anatomyAssetService.ts` to read `{ id, side, body }` from `node.userData` (already populated automatically by Three.js `GLTFLoader` from glTF `node.extras`), stripping any `@f` suffix when matching canonical IDs across Male and Female viewports.
- **Compare Mode (`AnatomyComparisonView.tsx`) Compatibility:**
  - Across Marrow Male and Female, **100% of non-sex-specific IDs match verbatim**: `15/15` skeletal IDs, `21/21` vascular IDs, `19/19` nervous IDs, `5/5` ligament IDs, `18/25` organ/lymphoid IDs, `1/1` skin ID.
  - Selecting `heart` on Male and `heart@f` on Female immediately triggers the existing **Matched Structure** badge and filters `COMPARATIVE_ANATOMY_NOTES`!
  - For **Muscular Compare Mode**, the Male viewport can display full-body Male Muscular while the Female viewport displays the **DU Regional Female Lower-Extremity Muscular Asset** (`muscular-female-lower-limb.glb`), clearly badged *"Regional Lower Extremity Only (76 Muscles · CC BY 4.0)"*, matching canonical lower-limb muscle IDs (`gluteus-maximus`, `rectus-femoris`, `vastus-lateralis`, `gastrocnemius`, `soleus`, etc.) while honestly indicating upper-body muscles are outside female regional scope.

### 3.5 Selection, Search, Filtering, Isolation & Layer Controls
- **Independent Picking (`StagePointerController`):** Keep the existing sorted-AABB front-to-back raycaster (`AnatomyViewer.tsx` L379–578) unchanged in design — each mounted `MarrowSystemLayerStage` registers its individual mesh entries into the shared `pickablesRef` and `objectLookupRef`, enabling O(1) hover/selection across all active systems with zero React re-renders during camera orbit.
- **Unified Search & Faceted Filtering (`AnatomyControls.tsx`):**
  - Search by canonical name, Latin/TA2 name, common name, system, body region (`head`, `neck`, `thorax`, `abdomen`, `pelvis`, `back`, `upper-limb`, `lower-limb`), laterality (`Left` / `Right` / `Midline`), and — for Muscular — `Superficial` / `Deep` layer depth.
  - Filter results strictly to structures present in the **currently active representation** (never showing male-only structures in Female mode or upper-body muscles in Female Lower-Extremity Muscular mode).
- **Visibility, Opacity & Isolation:**
  - Per-system visibility toggle + opacity slider (including translucent **Skin** ghosting at `20%` default opacity when overlaid with internal systems!).
  - Non-destructive per-structure **Isolate**, **Hide**, **Focus**, and **Restore All** work identically across all 7 systems and regional detail models.
- **Per-Asset Source & License Metadata:**
  - Every `ExtendedAnatomicalAssetConfig` carries its own `source`, `license` (`spdxId`, `shareAlikeRequired`, `attributionText`), `sha256`, and `scope` — `AnatomyInfoPanel.tsx` renders attribution dynamically for **every currently mounted asset** (listing CC BY-SA 4.0 Marrow credits and/or CC BY 4.0 HuBMAP / DU credits distinctly whenever both licensing lanes are active!).

---

## 4. Recommended Phased Migration & Integration Plan (Awaiting Approval)

No production changes will start until explicitly approved. Recommended low-risk, incremental rollout:

| Phase | Scope & Deliverables | Risk Level | Acceptance Gate |
|---|---|---|---|
| **Phase 1 — Core Multi-System Engine & Coordinate Frame Refactor** | Refactor `AnatomyViewer.tsx` to support `CoordinateFrameId` (native shared frame vs. standalone normalized) and a generic `MarrowSystemLayerStage` + Clinical Tissue Material Registry, preserving `skeletal.glb`, `muscular.glb`, and `skeletal-female.glb` 100% backwards-compatible. | Low | Existing `skeletal.test.ts`, `muscular.test.ts`, `representation.test.ts` pass unchanged; zero visual regression on Male/Female Skeletal & Male Muscular. |
| **Phase 2 — Integrate DU Regional Female Lower-Extremity Muscular Asset (`CC BY 4.0`)** | Wire the already-built & Blender-verified `muscular-female-lower-limb.glb` (`76` muscles + `52` co-registered DU bones/cartilages/ligaments) as the Regional Female Muscular view with verified-only metadata, L/R & superficial/deep filters, skeleton/muscle visibility controls, and CC BY 4.0 attribution. | Low | 128/128 GLB node parity test, `npm test`, `typecheck`, `build`, desktop + mobile Chrome verification. |
| **Phase 3 — Onboard Marrow Whole-Body `.lo` Systems (Organs + Lymphoid, Vascular, Nervous, Ligaments, Skin + Female `.lo` Suite)** | Copy vetted Marrow `.lo` GLBs into `frontend/public/models/marrow/` (`~8.5 MB` new files total — reusing existing `skeletal.glb` with zero duplication!), register all 7 systems (Male & Female where available) in `representationRegistry.ts`, add canonical structure index tables, and enable multi-system overlays (e.g., Female Skeleton + Organs + Vascular + Nervous + Translucent Skin). | Medium | Automated GLB parity tests for every onboarded file, Compare Mode matched-ID verification across all 6 Female systems, strict license display audit. |
| **Phase 4 — Male Muscular Consolidation & Optional `.hi` Progressive LOD** | Evaluate migrating Male Muscular default from `20.6 MB` `muscular.glb` to Marrow `muscular.lo` (`2.53 MB`, `245` nodes) + `8` regional `.hi` tiles (`7.68 MB`) with procedural fibre shader and remapped `MUSCULAR_METADATA_RECORDS` / guided tracks, plus optional `.hi` regional LOD streaming for Head/Thorax/Limbs across all male systems. | Medium | Full parity verification of all verified muscular profiles, actions, guided tracks, quizzes, and visual side-by-side sign-off before deprecating `muscular.glb`. |
| **Phase 5 — Verified Clinical Metadata Expansion & Somali (`so`) Localization** | Incrementally author medically reviewed profiles (citing OpenStax A&P 2e, Gray's Anatomy, TA2 — zero unverified text) for newly onboarded Marrow Vascular, Nervous, Organs, Ligaments, and DU Female lower-limb muscles. | Low | Faculty/reference review checklist per canonical record. |
