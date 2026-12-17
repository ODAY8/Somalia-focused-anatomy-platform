# Anatomical Representation Architecture — Male, Female & Comparative Anatomy

This document defines the multi-representation 3D asset, metadata, and side-by-side comparison architecture for **Virtual Anatomy Lab**, designed to support **Male Anatomy**, **Female Anatomy**, and **Comparative Anatomy** across all current and future organ systems.

---

## 1. Design Principles & Scientific Integrity

1. **Male Remains the Default Selection:** Existing skeletal (`/models/skeletal.glb`) and muscular (`/models/muscular.glb`) assets remain untouched and active under the default `male` representation.
2. **Never Mislabel or Fabricate Female Anatomy:** A male 3D mesh is never displayed under the `female` label, and no synthetic or unverified female structures are generated.
3. **Distinguish Population Averages from Individual Variation:** Comparative educational notes explicitly separate documented population-level average patterns (e.g., pelvic inlet shape and subpubic angle) from individual human variation.
4. **System-Agnostic Configuration:** Viewer components consume `AnatomicalAssetConfig` via `getAssetConfig(systemId, representation)` rather than hardcoding male-specific file paths, enabling Cardiovascular, Respiratory, Nervous, and Digestive systems to adopt the exact same architecture.

---

## 2. Asset Research & Provenance Audit

| Repository | License | Female Asset Findings | Suitability & Status |
| --- | --- | --- | --- |
| **Z-Anatomy** (`github.com/Z-Anatomy/Models-of-human-anatomy`) | CC BY-SA 4.0 | Master `.blend` archive (`86.7 MB`) is derived from a single male reference body (BodyParts3D). Includes reproductive organ overlays in Blender, not a complete standalone female whole-body skeletal/muscular GLB. | Source of current male skeletal & muscular models; full-body female GLB pending. |
| **BodyParts3D / DBCLS** (`dbarchive.biosciencedbc.jp/en/bodyparts3d/`) | CC BY-SA 2.1 JP (v3) / CC BY 4.0 (v4) | Original MRI polygon dataset is derived from a single adult male subject. | Foundational geometry for male systems; not a female whole-body dataset. |
| **Anatomy Atlas** (`github.com/SirwanAfifi/anatomy-atlas`) | CC BY-SA 4.0 | Contains only `male.glb` (`20.6 MB`, 126 muscle meshes) + `manifest.json`. No `female.glb` present. | Integrated as `muscular-male`; female muscular pending. |
| **NIH / HuBMAP Human Reference Atlas** (`github.com/hubmapconsortium/ccf-3d-reference-object-library`) | **CC BY 4.0** | Native `.glb` files derived from the NLM **Visible Human Male (`VH_M`)** and **Visible Human Female (`VH_F`)** datasets: `VH_F_Pelvis.glb` (`1.59 MB`), `VH_F_Vertebrae.glb` (`7.70 MB`), `VH_F_Heart.glb` (`1.75 MB`), `VH_F_Blood_Vasculature.glb` (`7.26 MB`), `VH_F_Lung.glb` (`11.24 MB`), `Allen_F_Brain.glb`, `VH_F_Liver.glb`, `VH_F_Uterus.glb`, `VH_F_Ovary_L/R.glb`, plus paired male equivalents (`VH_M_Heart.glb`, `VH_M_Blood_Vasculature.glb`, `VH_M_Pelvis.glb`, `VH_M_Prostate.glb`, etc.). | **Strongest verified CC BY 4.0 source for paired Male & Female Cardiovascular, Respiratory, Nervous, Digestive, and Regional Pelvic Comparison.** Does not include a complete 108-bone female skeleton or complete whole-body female muscular GLB. |

### Current Asset Availability Matrix

| System | Male Asset (`male`) | Female Asset (`female`) | Compare Readiness |
| --- | --- | --- | --- |
| **Skeletal** | Available (`/models/skeletal.glb`, 108 meshes, CC BY-SA 4.0) | **Available** (`/models/skeletal-female.glb`, 39 meshes: female pelvis & C1–L6 vertebral column, NIH HRA v1.5, **CC BY 4.0**) | **Live side-by-side Male vs. Female 3D Skeletal Comparison** (Pelvis & C1–L6 Spine detail) |
| **Muscular** | Available (`/models/muscular.glb`, 126 meshes, CC BY-SA 4.0) | **Model Pending** (awaiting anatomically accurate individual-muscle female GLB; `anatomy-female.glb` archived) | Male live; Female clean Model Pending state + local GLB upload supported |
| **Cardiovascular** | Planned (`VH_M_Heart.glb` + `VH_M_Blood_Vasculature.glb`, CC BY 4.0) | Planned (`VH_F_Heart.glb` + `VH_F_Blood_Vasculature.glb`, CC BY 4.0) | Ready for full paired M/F integration in the next milestone |
| **Respiratory** | Planned (`3d-vh-m-lung.glb`, `trachea`, `larynx`, CC BY 4.0) | Planned (`VH_F_Lung.glb`, CC BY 4.0) | Ready for paired M/F integration |
| **Nervous** | Planned (`VH_M_Spinal_Cord.glb`, CC BY 4.0) | Planned (`Allen_F_Brain.glb`, `VH_F_Spinal_Cord.glb`, CC BY 4.0) | Ready for paired M/F integration |
| **Digestive** | Planned (`VH_M_Liver.glb`, intestines, pancreas, CC BY 4.0) | Planned (`VH_F_Liver.glb`, intestines, pancreas, CC BY 4.0) | Ready for paired M/F integration |

---

## 3. Software Architecture

### Asset Configuration Registry
- **Types:** `frontend/src/features/anatomy/types/representation.ts` (`AnatomicalRepresentation`, `AnatomyViewMode`, `AnatomicalAssetConfig`, `AnatomicalSexScope`, `ComparativeAnatomyNote`, `SystemComparisonReadiness`).
- **Registry:** `frontend/src/assets/anatomy/representationRegistry.ts` (`ANATOMICAL_ASSET_CONFIGS`, `getAssetConfig`, `getAvailableRepresentations`, `getSystemComparisonReadiness`).
- Optional environment overrides (`VITE_FEMALE_SKELETAL_MODEL_URL`, `VITE_FEMALE_MUSCULAR_MODEL_URL`) allow plugging in verified female GLBs with zero code edits.

### Metadata & Comparative Educational Support
- **Comparative Data:** `frontend/src/features/anatomy/data/comparativeAnatomy.ts` supports four sex scopes (`shared`, `sex-variable`, `male-specific`, `female-specific`) with English (`en`) and future Somali (`so`) `LocalizedText` / `LocalizedList` fields.
- Verified comparative notes (citing *OpenStax Anatomy and Physiology 2e*, *Gray's Anatomy for Students*, and *TA2*) surface automatically both in the **Compare** workspace and inline inside `AnatomyInfoPanel.tsx` / `MuscularInfoSection.tsx` when inspecting linked structures (e.g., `hip-bone`, `sacrum`, `femur`, `clavicle`, `sternum`, `pectoralis major`, `gluteus maximus`).

### User Interface & Side-by-Side Comparison Capabilities
- **`AnatomyRepresentationSelector.tsx`:** Compact `Male | Female | Compare` selector in the left control rail.
- **`AnatomyComparisonView.tsx`:** Side-by-side split clinical stage (`Male` left, `Female` right) featuring:
  - Independent `OrbitControls` camera, view presets (`Ant`, `Post`, `Left`, `Right`), and Reset Camera per pane.
  - Identical `1.75 m` standing normalization and `+Z` anterior orientation across both viewports.
  - Independent structure selection per pane with automatic **Matched Structure** badge when both panes select the same canonical anatomical structure.
  - Graceful clinical pending-asset card with a one-click **Load Female GLB** button for immediate side-by-side inspection of local verified female `.glb`/`.gltf` files.

---

### Active Female Skeletal Detail Asset (`frontend/public/models/skeletal-female.glb`)
- **Source & Provenance:** Visible Human Female (U.S. National Library of Medicine, NIH) via the **Human Reference Atlas (HRA) 3D Reference Organ Library** (`ref-organ/united-female v1.5`, HuBMAP Consortium), **CC BY 4.0** (`1.29 MB`, 39 meshes: 14 pelvic bone components + 25 individual vertebrae `C1`–`L6` including the documented `L6` variant). Decoded 100% offline via `frontend/public/draco/`.
- **Rejected & Archived Candidate:** Open Anatomy 3D `anatomy-female.glb` was evaluated and moved to `source-assets/archive/anatomy-female.glb` because its coarse grouped muscle compartments and visual appearance did not meet anatomical quality requirements. Female Muscular remains cleanly in **Model Pending** state until a high-quality, individual-muscle female myology asset is sourced.

## 4. Outstanding Work

1. **Cardiovascular System (Next Milestone):** Download, inspect, and integrate paired Male & Female NIH HuBMAP CCF CC BY 4.0 cardiovascular models (`VH_M_Heart.glb` / `VH_F_Heart.glb` and `VH_M_Blood_Vasculature.glb` / `VH_F_Blood_Vasculature.glb`) directly into `ANATOMICAL_ASSET_CONFIGS` so **Male**, **Female**, and **Compare** modes are all live with verified 3D assets.
2. **Full-Body Female Appendicular Skeleton & Female Muscular Datasets:** Integrate once verified open-license full-body female limbs/cranium and female whole-body myology GLBs become available or are adapted in Blender from licensed clinical data.
3. **Somali (`so`) Localization:** Populate medically reviewed Somali translations for all comparative notes and sex-scope explanations.
