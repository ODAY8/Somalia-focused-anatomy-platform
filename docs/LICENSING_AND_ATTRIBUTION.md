# Licensing & Attribution — 3D Anatomical Assets

Virtual Anatomy Lab preserves full upstream copyright notices, source attributions, and open-content licence obligations for every integrated 3D anatomical dataset.

---

## 1. Integrated Skeletal Model (`frontend/public/models/skeletal.glb`)

| Property | Value |
| --- | --- |
| **File Path** | `frontend/public/models/skeletal.glb` |
| **Format** | glTF 2.0 Binary (`.glb`), `1,574,768` bytes |
| **SHA-256** | `B602E2C58DBBB504D39AECCDE3A7AC72C1B49E340FC68B67F5065BA42340A6C7` |
| **Extensions Required** | `EXT_meshopt_compression`, `KHR_mesh_quantization` |
| **Scene Structure** | `1` scene, `108` nodes, `108` individual meshes, `1` material (`default`), `158,344` vertices |
| **Generator** | `marrow-pipeline` |
| **Effective License** | **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** |

### Embedded GLB Copyright Statement (Preserved Verbatim)

> Derived from Z-Anatomy (CC BY-SA 4.0, z-anatomy.com) and BodyParts3D, (c) The Database Center for Life Science (CC BY-SA 2.1 Japan). Converted, renamed, merged, simplified and compressed by Marrow. Licensed CC BY-SA 4.0.

---

## 2. Integrated Muscular Model (`frontend/public/models/muscular.glb`)

| Property | Value |
| --- | --- |
| **File Path** | `frontend/public/models/muscular.glb` |
| **Format** | glTF 2.0 Binary (`.glb`), `20,633,668` bytes (`20.6 MB`) |
| **SHA-256** | `ad14e4f0b9d32e497a7594771c1ffb6cb37e8a61404e93dfb3703ecb51220b2b` |
| **Extensions Used / Required** | `EXT_meshopt_compression`, `KHR_mesh_quantization`, `KHR_materials_specular` |
| **Scene Structure** | `1` scene, `131` top-level nodes (`126` selectable muscle/tendon nodes across `63` paired anatomical regions + `5` contextual reference nodes), `240` mesh primitives, `8` PBR materials, `2` 2K textures (fibre normal & roughness maps), `1,338,686` vertices |
| **Generator** | `glTF-Transform v4.5.1` (exported from Blender 4.5.10 LTS) |
| **Effective License** | **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** |

### Upstream Provenance & Attribution

1. **Z-Anatomy — The libre 3D atlas of anatomy**
   - Repository: https://github.com/Z-Anatomy/Models-of-human-anatomy
   - Source revision: `6271cab1422c5b7baf7ee2a16ac21695da1bb295`
   - Design, 3D, anatomy: Gauthier Kervyn; Blender add-on: Marcin Zielinski
   - License: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
2. **BodyParts3D**
   - Rights Holder: © The Database Center for Life Science (DBCLS); Original model: Kousaku Okubo
   - Website: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
   - License: [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)
3. **Anatomy Atlas Adapted GLB & Manifest (`SirwanAfifi/anatomy-atlas`)**
   - Repository: https://github.com/SirwanAfifi/anatomy-atlas (`public/assets/anatomy/male.glb`)
   - Upstream modifications documented in `NOTICE.txt`: selected muscle, tendon, and supporting bone surfaces; normalized height & +Z anterior orientation; authored illustrative 2K PBR directional fibre normal/roughness maps; bounded smoothing; corrected swapped upper/lower trapezius labels; compressed with Meshopt without geometry decimation.
   - License: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

*Note: The source authors do not endorse Virtual Anatomy Lab or downstream adaptations. The fibre normal map is illustrative teaching detail, not measured fascicle data.*

---

## 3. CC BY-SA 4.0 Compliance Obligations

Because both `skeletal.glb` and `muscular.glb` are licensed under **CC BY-SA 4.0**, Virtual Anatomy Lab and any downstream distributor must maintain:

1. **Attribution (BY):** Preserve all upstream credits for **Z-Anatomy**, **BodyParts3D (© DBCLS)**, **Marrow** (skeletal), and **Anatomy Atlas / SirwanAfifi** (muscular) in both repository documentation (`docs/LICENSING_AND_ATTRIBUTION.md`) and user-facing UI (`AnatomyInfoPanel.tsx`), alongside links to the [CC BY-SA 4.0 license](https://creativecommons.org/licenses/by-sa/4.0/).
2. **Indicate Changes:** Both `skeletal.glb` and `muscular.glb` are currently hosted **bit-identically unmodified** (verified by SHA-256). Runtime scale normalization, highlighting, and opacity adjustments occur solely in memory in Three.js.
3. **ShareAlike (SA) for Derivative 3D Assets:** Any modified, remixed, re-textured, split, or combined derivative `.glb`/`.gltf` asset redistributed publicly must be licensed under **CC BY-SA 4.0** (or a compatible ShareAlike license under Section 3(b) of CC BY-SA 4.0) with full upstream attribution preserved.
4. **No Additional Restrictions:** Do not apply legal terms or DRM/technological measures that legally restrict exercise of CC BY-SA 4.0 permissions on the licensed 3D assets.

---

## 4. Integrated Female Skeletal Model (`frontend/public/models/skeletal-female.glb`)

> **Strict License Separation Notice:** `skeletal-female.glb` is licensed under **CC BY 4.0** (no ShareAlike requirement) and is stored, mapped (`femaleSkeletalMeshMap.ts`), and attributed independently from the CC BY-SA 4.0 male assets (`skeletal.glb` and `muscular.glb`). The files are never merged into a single binary.

| Property | Value |
| --- | --- |
| **File Path** | `frontend/public/models/skeletal-female.glb` |
| **Format** | glTF 2.0 Binary (`.glb`), `1,356,072` bytes (`1.29 MB`) |
| **SHA-256** | `be7a2d4866a9fe96a6870ed4e70faafaff963c4c2954891ff73002575c1b9747` |
| **Extensions Required** | `KHR_draco_mesh_compression` (decoded offline via `frontend/public/draco/`) |
| **Scene Structure** | `1` scene, `39` nodes, `39` individual meshes (`14` pelvic bone components + `25` individual vertebrae `C1`–`L6`), `0` embedded materials (clinical ivory material applied in memory at runtime) |
| **Anatomical Scope** | Regional female pelvis and complete vertebral column (`C1`–`L6`, including the donor's documented `L6` lumbosacral transitional vertebra) |
| **Effective License** | **Creative Commons Attribution 4.0 International (CC BY 4.0)** |

### Upstream Provenance & Attribution

1. **Human Reference Atlas (HRA) 3D Reference Organ Library — `ref-organ/united-female v1.5`**
   - Authors / Consortium: Katy Börner, HuBMAP Consortium / NIH
   - Source: https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/
   - License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
2. **Visible Human Project (Female)**
   - Rights Holder: U.S. National Library of Medicine, National Institutes of Health (NIH)
   - Website: https://www.nlm.nih.gov/research/visible/visible_human.html
3. **Anatria3D Extraction & Draco Compression (`Nurkan1/Anatria-3D`)**
   - Source asset: `public/anatomy/skeletal_female.glb` (explicitly licensed under **CC BY 4.0** per upstream `public/anatomy/LICENSE` and `public/anatomy/NOTICE`, separate from Anatria3D's application license).
   - Repository: https://github.com/Nurkan1/Anatria-3D

*Status:* Active female skeletal detail asset at `frontend/public/models/skeletal-female.glb` (`39` meshes, female pelvis & C1–L6 vertebral column).

---

## 5. Integrated Regional Female Lower-Extremity Muscular Model (`frontend/public/models/muscular-female-lower-limb.glb`)

> **Strict License & Scope Separation Notice:** `muscular-female-lower-limb.glb` is licensed under **CC BY 4.0** (no ShareAlike requirement) and is stored, mapped (`femaleMuscularDuMeshMap.ts`), rendered (`du-vhf-lower-extremity-v1`), and attributed strictly separately from the CC BY-SA 4.0 male assets (`skeletal.glb` and `muscular.glb`) and from NIH HRA `skeletal-female.glb` (`hra-female-pelvis-spine-v1`).

| Property | Value |
| --- | --- |
| **File Path** | `frontend/public/models/muscular-female-lower-limb.glb` |
| **Format** | glTF 2.0 Binary (`.glb`), `5,403,800` bytes (`5.15 MB`) |
| **SHA-256** | `be91993328d5850f5e7f9add8eb28218a8c8269278ae92b7c0de85f0e764ae5c` |
| **Extensions Required** | `KHR_draco_mesh_compression` (decoded offline via `frontend/public/draco/`) |
| **Scene Structure** | `1` scene, `128` independently selectable mesh nodes: **`76` lower-extremity muscles** (`38` L + `38` R) + **`52` co-registered DU contextual structures** (`28` bones, `16` articular cartilages, `8` knee ligaments); `9` calibrated clinical PBR materials |
| **Anatomical Scope** | **Regional Female Lower Extremity only** (pelvis/hip, thigh, leg, ankle). Upper-body muscles, pelvic floor muscles, and intrinsic foot muscles are NOT included. |
| **Coordinate Frame** | `du-vhf-lower-extremity-v1` (native glTF Y-up meters, `scale = 1.0`, `origin = [0, 0, 0]`, `0.3426 × 1.1666 × 0.2170 m`, determinant `+1`, zero distortion) |
| **Effective License** | **Creative Commons Attribution 4.0 International (CC BY 4.0)** |

### Upstream Provenance & Attribution

1. **University of Denver Center for Orthopaedic Biomechanics — Visible Human Female Final 3D STL Models**
   - Dataset Repository: https://digitalcommons.du.edu/visiblehuman/1/
   - Dataset DOI: `10.56902/COB.vh.2022.1`
   - License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
2. **Primary Scientific Publication**
   - Citation: Andreassen TE, Hume DR, Hamilton LD, Higinbotham SE, Shelburne KB (2022). *Three-dimensional lower extremity musculoskeletal geometry of the Visible Human Female and Male.* Scientific Data.
   - Publication DOI: https://doi.org/10.1038/s41597-022-01905-2
   - Funding / Donor Credit: U.S. National Library of Medicine (NIH) Visible Human Female · NIH Grant `U01 AR072989`

### Documented Packaging Modifications (Preserving Source Provenance)

- Preserved all `128` original DU STL files untouched in `source-assets/evaluation/visible-human-female/` with recorded SHA-256 manifest (`source-assets/evaluation/phase0-sha256sums.txt`).
- Applied deterministic rigid-body RAS (mm) → glTF Y-up (m) conversion (`uniform scale = 0.001`, `180°` Z rotation, `det = +1`, centered X/Z, standing floor `Y = 0`) uniformly across all 128 structures.
- Normalized 4 Left/Right filename mismatches and 2 bilateral spelling typos in glTF node names while preserving exact raw source STL filenames inside glTF `node.extras.sourceFile`.
- Normalized 2 extreme remesh triangle-density outliers (`VHF_Right_Muscle_QuadratisFemoris_smooth.stl` and `VHF_Left_Muscle_Pectineus_smooth.stl`) via topology-preserving Collapse Decimation (`< 0.06 mm` max surface deviation, `< 0.03%` volume delta, `100%` watertight, `100%` outward normals). All other 126 meshes retain original geometry.
- Excluded the Zenodo Female Pelvic Floor Visualiser (`17423100`) because its MIT license covers software only and anatomical geometry provenance/redistribution rights are not established.

---

## 6. Onboarded Marrow Multi-System `.lo` Models (`frontend/public/models/marrow/` — Phase 3 Stage 3A)

> **Strict License & Scope Separation Notice:** All `10` Marrow `.lo` GLBs listed below are hosted **bit-identically unmodified** from `source-assets/evaluation/marrow/` under **CC BY-SA 4.0** (Lane A). They are strictly separate from CC BY 4.0 `skeletal-female.glb` and CC BY 4.0 `muscular-female-lower-limb.glb` (Lane B). Marrow `vascular.lo`, `female-vascular.lo`, `muscular.lo`, and all `.hi` regional tiles are **explicitly excluded** from Phase 3. Application source code (TypeScript/React) does **not** inherit the CC BY-SA 4.0 model license.

### 6.1 Male Marrow `.lo` Assets (`5` New Files · `3,212,752` Bytes · `214` Nodes; Reuses Existing `skeletal.glb`)

| File (`frontend/public/models/marrow/`) | System | Size (Bytes) | Nodes | SHA-256 |
|---|---|---:|---:|---|
| `organs.lo.b0eea96f94.glb` | Organs | `860,620` | `38` | `b0eea96f94842e9ef2f7f282bd33ca084da82e4fbb0886016c1979c0e8eccd8a` |
| `lymphoid.lo.f7f0fd392c.glb` | Organs (Lymphoid sub-layer) | `302,976` | `21` | `f7f0fd392cb80169536284a5698b83f9f0be06ca1b4f87b9a99234df8c5ad17d` |
| `nervous.lo.b84fc321b7.glb` | Nervous | `1,421,112` | `106` | `b84fc321b7c4c82f53547cd8a6e35588d554d83de468e742fbefd9538cc467fa` |
| `ligaments.lo.cba758cb20.glb` | Ligaments & Joints | `480,176` | `46` | `cba758cb207c7b83f7314b087f1805629882083a374596af06304cc1ba111d9e` |
| `skin.lo.617a473af0.glb` | Integumentary (Skin) | `147,868` | `3` | `617a473af08bf3741c2ef0540890df73152b1bbef33445179d1fa4313bccf76e` |

- **Embedded GLB Copyright Statement (Preserved Verbatim):**
  > `Derived from Z-Anatomy (CC BY-SA 4.0, z-anatomy.com) and BodyParts3D, (c) The Database Center for Life Science (CC BY-SA 2.1 Japan). Converted, renamed, merged, simplified and compressed by Marrow. Licensed CC BY-SA 4.0.`
- **Third-Party Z-Anatomy Sub-Credits (per https://marrow.akhan.me/credits/):** *"Brainder"* and *"White matter"* (University of Washington); *"Cranial Nerves and Foramina"* (University of Dundee CAHID, CC BY 4.0). Non-commercial inner-ear models (`CC BY-NC-SA`) were excluded upstream by Marrow.

### 6.2 Female Marrow `.lo` Assets (`5` New Files · `1,577,216` Bytes · `101` Nodes)

| File (`frontend/public/models/marrow/`) | System & Scope | Size (Bytes) | Nodes | SHA-256 |
|---|---|---:|---:|---|
| `female-skeletal.lo.b86a9274bd.glb` | Skeletal (Multi-System Context — 21 nodes; companion to CC BY 4.0 `skeletal-female.glb`) | `401,928` | `21` | `b86a9274bde13c7264df35ee1f1704ddfb7779d3982e1e22d1646644ff515b65` |
| `female-organs.lo.b62a625bbd.glb` | Organs (+ Female Reproductive, Spleen, Thymus, Tonsils) | `477,576` | `32` | `b62a625bbd0ec9bbfa90ca32a5558c16e03a6c1f31ea7dc11d332002f3c76a87` |
| `female-nervous.lo.54deb14d3d.glb` | Nervous (Central Nervous System Only) | `388,496` | `37` | `54deb14d3d6099f8363f00296dc9ec5ff7519f3a06930a38c01dbb939e170837` |
| `female-ligaments.lo.8d714ef0bb.glb` | Ligaments & Joints (Knee Ligaments & Menisci Only) | `66,212` | `10` | `8d714ef0bb43f5f8dac9da9f1eeaa65f529bfaa4cc9a047aacb2f19ca19fe375` |
| `female-skin.lo.cba38f13ec.glb` | Integumentary (Whole-Body Translucent Skin Shell) | `243,004` | `1` | `cba38f13ec57bf66f1b76b54803644bad481d784df6c11b164d8a8ed4c406211` |

- **Embedded GLB Copyright Statement (Preserved Verbatim):**
  > `Female body derived from the HuBMAP Human Reference Atlas: Kristen Browne and Heidi Schlehlein, 2023, 3D Reference Organ Set for Female (United, Female v1.5), https://doi.org/10.48539/HBM352.BTSQ.586, licensed CC BY 4.0. Source data: Visible Human Project, U.S. National Library of Medicine. Selected, renamed, simplified and compressed by Marrow; derived files licensed CC BY-SA 4.0.`
- **License Distinction Note:** Upstream HuBMAP HRA v1.5 is licensed **CC BY 4.0**; Marrow's derived `female-*.lo` GLBs carry **CC BY-SA 4.0**, whereas our preserved high-detail `skeletal-female.glb` (`39` meshes, via Anatria3D) remains strictly **CC BY 4.0**.

---

## 7. Archived / Non-Production Evaluation Asset (`source-assets/archive/anatomy-female.glb`)

> **Production Status: Disabled & Archived.** Evaluated and rejected for production use because its coarse grouped muscle compartments and overall visual geometry did not meet Virtual Anatomy Lab's medical education quality requirements. Preserved outside `frontend/public/` for archival/evaluation reference only.

| Property | Value |
| --- | --- |
| **Archive Path** | `source-assets/archive/anatomy-female.glb` (NOT served in production) |
| **Format** | glTF 2.0 Binary (`.glb`), `8,134,732` bytes (`7.76 MB`) |
| **SHA-256** | `2eee011f8cb7a189af0757f5e287754e84276dd084faeb2daca45572942f4ce2` |
| **Source** | Open Anatomy 3D (`https://github.com/MervinR07/open-anatomy-3d`, CC BY 4.0; BodyParts3D DBCLS CC BY 4.0, Human Reference Atlas HuBMAP CC BY 4.0, MakeHuman CC0) |
| **Evaluation Finding** | `muscles` group contains 41 coarse regional compartments (only 5 individual muscles) rather than clearly separated, anatomically distinct individual muscles. |
