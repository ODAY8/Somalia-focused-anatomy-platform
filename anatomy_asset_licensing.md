# Anatomical Asset Licensing, Attribution & Provenance Audit

> **Phase:** Phase E Legal & Licensing Audit (Evaluation Only — No Production Files Modified)  
> **Audit Date:** 2026-12-17  
> **Primary Reference Sources:** https://marrow.akhan.me/credits/ · https://marrow.akhan.me/downloads/ · https://digitalcommons.du.edu/visiblehuman/1/ · Embedded glTF 2.0 `asset.copyright` Headers

---

## 1. Licensing Architecture Overview (Two Strictly Separate 3D Asset Lanes)

Virtual Anatomy Lab integrates open-licensed 3D anatomical models across **two strictly separated licensing lanes** — **never** merging CC BY 4.0 and CC BY-SA 4.0 geometry into a single binary file:

| Licensing Lane | Effective 3D Asset License | ShareAlike (`SA`) Required? | Assets in Lane | Mandatory Compliance Rule |
|---|---|---|---|---|
| **Lane A — ShareAlike Derived Models** | **CC BY-SA 4.0** | **Yes** (for derivative 3D models only) | All Marrow `.glb` models (Male `skeletal.glb`, `muscular.lo/.hi`, `organs`, `lymphoid`, `vascular`, `nervous`, `ligaments`, `skin`, and Marrow's 6 `female-*.lo` derivatives) + existing `muscular.glb` (Anatomy Atlas) | Preserve full upstream attribution, link CC BY-SA 4.0, indicate any modifications, and license any modified/redistributed derivative `.glb` under **CC BY-SA 4.0**. |
| **Lane B — Permissive Attribution Models** | **CC BY 4.0** | **No** | Existing `skeletal-female.glb` (NIH HuBMAP HRA v1.5 via Anatria3D) + DU Visible Human Female `muscular-female-lower-limb.glb` (Center for Orthopaedic Biomechanics, University of Denver) | Preserve full upstream attribution, publication/dataset DOIs, NIH funding notice, link CC BY 4.0, and indicate any modifications (e.g., glTF conversion, naming/outlier normalization). |
| **Lane C — Blocked / Excluded** | Unverified / Non-Commercial | **DO NOT USE** | University of West Bohemia *Female Pelvic Floor Visualiser* (Zenodo `17423100` — MIT software only, geometry provenance/license absent); University of Dundee Inner Ear (`CC BY-NC-SA`, already excluded by Marrow) | Kept strictly outside `frontend/public/models/`. Never integrate without explicit written open-content geometry clearance. |

---

## 2. Application Source Code vs. 3D Model License Independence

> **CRITICAL LEGAL CLARIFICATION:** Virtual Anatomy Lab's **application source code** (TypeScript, React, Three.js scene/UI components, CSS, tests, build configuration) does **NOT** automatically inherit the **CC BY-SA 4.0** ShareAlike license of the 3D `.glb` models it loads at runtime!

- Under **Creative Commons Attribution-ShareAlike 4.0 International** (Section 1(a), Section 3(b)), the ShareAlike obligation attaches **only to Adapted Material** (derivatives of the licensed 3D models themselves — e.g., edited, re-meshed, re-textured, merged, or re-exported `.glb`/`.gltf` geometry files).
- Loading an unmodified or separately licensed `.glb` file dynamically via HTTP (`useGLTF('/models/...')`) from a web application constitutes **mere aggregation / software runtime consumption** of distinct creative works, **not** creating an Adapted Material of the 3D mesh inside the TypeScript code.
- Marrow itself explicitly reflects this exact separation on https://marrow.akhan.me/credits/:
  - Marrow Application Code: **MIT**
  - Marrow Derived 3D Models: **CC BY-SA 4.0**
  - Marrow Free Card Text: **CC BY 4.0**
  - Marrow Paid Tour Text: **All Rights Reserved**
- **Practical Engineering Rule for Virtual Anatomy Lab:**
  1. Never bake CC BY-SA 4.0 3D mesh geometry into application source files; always host `.glb` assets as discrete static binary files in `frontend/public/models/`.
  2. Never copy Marrow's **paid supporter/school tour text** (`All rights reserved`). If any Marrow **free card text** (`CC BY 4.0`) were ever adapted, it would require explicit CC BY 4.0 attribution — however, Virtual Anatomy Lab authors its own verified educational text citing OpenStax A&P 2e (`CC BY 4.0`), Gray's Anatomy for Students, and TA2.
  3. Any **modified** CC BY-SA 4.0 `.glb` redistributed publicly must itself be released under CC BY-SA 4.0 with documented changes; unmodified Marrow `.glb` files hosted bit-identically satisfy ShareAlike automatically while requiring full attribution (`BY`).

---

## 3. Verified Upstream Credits & Embedded GLB Notices

### 3.1 Marrow Male 3D Models (`61` Files — `8` `.lo` + `53` `.hi`, including existing `skeletal.glb`)
- **Embedded glTF `asset.copyright` (Preserved Verbatim in Every Male Marrow GLB):**
  > `Derived from Z-Anatomy (CC BY-SA 4.0, z-anatomy.com) and BodyParts3D, (c) The Database Center for Life Science (CC BY-SA 2.1 Japan). Converted, renamed, merged, simplified and compressed by Marrow. Licensed CC BY-SA 4.0.`
- **Required Upstream Credits (per https://marrow.akhan.me/credits/):**
  1. **Marrow Atlas (`marrow-pipeline`)** — https://marrow.akhan.me/ · Converted Z-Anatomy FBX (`commit 6c7f901`) to glTF, renamed to stable canonical identifiers, merged small parts into groups, simplified meshes, compressed with Meshopt (`CC BY-SA 4.0`).
  2. **Z-Anatomy — The Open-Source Atlas of Anatomy** — Gauthier Kervyn and contributors (https://www.z-anatomy.com · https://github.com/LluisV/Z-Anatomy), licensed **CC BY-SA 4.0**.
  3. **BodyParts3D** — © The Database Center for Life Science (DBCLS), Japan (https://dbarchive.biosciencedbc.jp/en/bodyparts3d/), licensed **CC BY-SA 2.1 Japan**.
  4. **Third-Party Adaptations Included Within Z-Anatomy (Preserved in Credits):**
     - *"Brainder"* and *"White matter"* (University of Washington)
     - *"Cranial Nerves and Foramina"* by the University of Dundee, Centre for Anatomy and Human Identification (CAHID) (**CC BY 4.0**)
     - *Note:* University of Dundee non-commercial inner-ear models (`CC BY-NC-SA`) were explicitly **excluded** by Marrow on license grounds, keeping Marrow's catalogue 100% commercially compatible under CC BY-SA 4.0!

### 3.2 Marrow Female 3D Models (`6` Files — `female-*.lo.glb`)
- **Embedded glTF `asset.copyright` (Preserved Verbatim in All 6 Marrow Female GLBs):**
  > `Female body derived from the HuBMAP Human Reference Atlas: Kristen Browne and Heidi Schlehlein, 2023, 3D Reference Organ Set for Female (United, Female v1.5), https://doi.org/10.48539/HBM352.BTSQ.586, licensed CC BY 4.0. Source data: Visible Human Project, U.S. National Library of Medicine. Selected, renamed, simplified and compressed by Marrow; derived files licensed CC BY-SA 4.0.`
- **Important License Distinction (HuBMAP CC BY 4.0 vs. Marrow Derivative CC BY-SA 4.0):**
  - Upstream **HuBMAP Human Reference Atlas (`United, Female v1.5`, DOI `10.48539/HBM352.BTSQ.586`)** is licensed **CC BY 4.0** (compatible with one-way relicensing of derivatives under CC BY-SA 4.0 per CC BY 4.0 terms).
  - Because Marrow selected, renamed, stood on the floor, simplified, and Meshopt-compressed the meshes and released its **derived GLBs under CC BY-SA 4.0**, **Marrow's 6 `female-*.lo` GLBs carry CC BY-SA 4.0 obligations** while preserving full upstream HuBMAP HRA v1.5 + NLM Visible Human Project credits!
  - By contrast, our **existing `frontend/public/models/skeletal-female.glb`** (obtained from NIH HRA v1.5 via Anatria3D, NOT via Marrow) remains purely **CC BY 4.0** (no ShareAlike obligation) and preserves its separate CC BY 4.0 provenance!

### 3.3 Preserved Non-Marrow Assets

| Asset | Effective License | Mandatory Attribution Summary |
|---|---|---|
| **Existing `frontend/public/models/muscular.glb`** | **CC BY-SA 4.0** | Z-Anatomy (`rev. 6271cab1422c`, CC BY-SA 4.0), BodyParts3D (© DBCLS, CC BY-SA 2.1 Japan), Anatomy Atlas (`SirwanAfifi/anatomy-atlas`, CC BY-SA 4.0). |
| **Existing `frontend/public/models/skeletal-female.glb`** | **CC BY 4.0** | NIH Human Reference Atlas `ref-organ/united-female v1.5` (Katy Börner, Kristen Browne, Heidi Schlehlein, HuBMAP Consortium / NIH, CC BY 4.0), Visible Human Project (U.S. NLM / NIH), Anatria3D Draco extraction (`Nurkan1/Anatria-3D`, CC BY 4.0). |
| **DU Regional Female Lower-Extremity Muscular (`muscular-female-lower-limb.glb`)** | **CC BY 4.0** | University of Denver Center for Orthopaedic Biomechanics — Thor E. Andreassen, Donald R. Hume, Landon D. Hamilton, Karen E. Walker, Sean E. Higinbotham, Kevin B. Shelburne, *"Three-dimensional lower extremity musculoskeletal geometry of the Visible Human Female and Male"*, *Scientific Data* (2022), DOI `10.1038/s41597-022-01905-2`; Overclosure paper DOI `10.48550/arXiv.2209.06948`; Dataset DOI `10.56902/COB.vh.2022.1`; NLM Visible Human Female; NIH grant `U01 AR072989`. Modifications indicated (glTF 2.0 conversion, mm→m & RAS→Y-up rigid transform, 6 naming normalizations, 2 outlier remesh normalizations, Draco compression). |

---

## 4. Compliance Checklist for Production Integration (When Approved)

1. **Per-Asset Attribution in UI:** `AnatomyInfoPanel.tsx` and the Credits/About view must dynamically list the exact license (`CC BY-SA 4.0` vs. `CC BY 4.0`), clickable license URL, upstream source credits, and DOIs for **every currently mounted 3D model**.
2. **Preserve Embedded GLB Copyright Headers:** Host official Marrow `.glb` files **bit-identically unmodified** whenever possible (verified by `SHA256SUMS.txt`). Never strip `asset.copyright` or `node.extras`.
3. **Indicate Modifications Transparently:** Whenever Virtual Anatomy Lab transforms or packages a model (such as `muscular-female-lower-limb.glb`), explicitly record all geometric/naming/compression changes in both the GLB `asset.copyright` header and `docs/LICENSING_AND_ATTRIBUTION.md`.
4. **No Non-Commercial or Unlicensed Assets:** Continue excluding Zenodo `17423100` (unverified geometry license) and any `CC BY-NC` / `All Rights Reserved` models or text.
5. **No Endorsement Implied:** Include a standard notice that Z-Anatomy, BodyParts3D (DBCLS), Marrow, HuBMAP/NIH, and the University of Denver do not endorse Virtual Anatomy Lab or downstream adaptations.
