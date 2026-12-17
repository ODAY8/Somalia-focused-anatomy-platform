# Phase 0 Inspection Report — Female Muscular Anatomy Asset Evaluation

> **Evaluation Status:** Phase 0 Complete (Evaluation-Only — No Production Integration Performed)  
> **Evaluation Date:** 2026-12-17  
> **Production Application Impact:** None. No existing production code, `skeletal-female.glb`, male `skeletal.glb`, or male `muscular.glb` files were modified. Female Muscular remains in **Model Pending** status. Cardiovascular development was not started.

---

## Executive Summary

Two open-access anatomical asset packages were downloaded into separate evaluation directories and audited for provenance, licensing, geometry integrity, anatomical scope, and registration against our active female skeletal asset (`frontend/public/models/skeletal-female.glb`):

1. **University of Denver — Visible Human Female Final 3D STL Models (`CC BY 4.0`):**
   - **Verdict:** **APPROVED FOR PHASE 1 AS A REGIONAL LOWER-EXTREMITY FEMALE MUSCULAR ASSET** (explicitly scoped and labeled as *Pelvis/Hip, Thigh, Leg & Ankle — 76 Individual Muscles*; **never** represented as a complete female muscular system).
   - **Strengths:** Verified **CC BY 4.0** license (confirmed both on Digital Commons and in-package `README.txt`), `76/76` individually separated watertight female muscles (`38` Left + `38` Right), consistent outward normals, single connected component per muscle, zero degenerate triangles, `100%` independent selectability on import, and `28` co-registered lower-extremity bones (`16` cartilages, `8` ligaments) from the same NLM Visible Human Female segmentation.
   - **Key Technical & Scope Findings:** Strictly lower-extremity scope (zero upper-body, torso, pelvic floor, or intrinsic foot muscles; lateral compartment contains *Peroneus longus* only, omitting *Peroneus brevis/tertius*). Native coordinates are in **millimeters** in **RAS** orientation (`+X = Right, +Y = Anterior, +Z = Superior`), requiring unit conversion (`×0.001`) and a 180° Z rotation to align with glTF/LPS space. Contains `4` Left/Right filename mismatches, `2` bilateral spelling typos (`Illiacus`, `Calcaneous`), and `2` severe remesh triangle-density outliers (`Right QuadratisFemoris` at `69,148` tris; `Left Pectineus` at `44,456` tris).
   - **Registration vs. `skeletal-female.glb`:** Both originate from the **same NLM Visible Human Female donor**, confirmed by rigid-body ICP pelvic alignment (`1.93 mm` mean / `1.51 mm` median DU→SF, optimal scale `1.0063`, and visual match of *Psoas major* along T12–L6). However, they **do not align natively** (`1000×` unit mismatch + 180° RAS↔LPS flip + scanner offset), `skeletal-female.glb` **lacks all lower-limb bones** (femur, patella, tibia, fibula, foot), and residual artist-sculpting vs. cryosection-segmentation differences (`SF→DU`: `3.05 mm` mean / `8.14 mm` p95 / `20.04 mm` max; `skeletal-female.glb` pelvis is `19.9 mm` wider at the iliac wings) prevent clean direct bone-muscle overlay without distorting geometry. Therefore, **neither model should be distorted**; Phase 1 should embed DU's own co-registered CC BY 4.0 lower-extremity bones as contextual skeletal reference.

2. **University of West Bohemia — Female Pelvic Floor Visualiser (`Zenodo 17423100`):**
   - **Verdict:** **BLOCKED / DO NOT USE FOR PHASE 1.**
   - **Blocking Reason (Provenance & Licensing):** `License.txt` is an MIT **software** license (`Copyright (c) 2025 University of West Bohemia in Pilsen`), while the application's `Help > About` dialog displays `(© All rights reserved for UWB)`. Nowhere in `License.txt`, `User_manual.pdf`, `Material.txt`, `Basic_model.json`, or `Advanced_model.json` is the underlying anatomical imaging source or an explicit open-content redistribution/modification license for the bundled 3D meshes declared.
   - **Technical / Anatomical Findings:** Although geometry is technically readable as plain JSON (`Basic_model.json`: `22` parts; `Advanced_model.json`: `43` L/R-split sub-parts covering `10` bilateral pelvic-floor muscles/perineal body), its bony pelvis is **bilaterally mirrored** and belongs to a **different, narrower clinical MRI female donor** (`278.95 mm` bi-iliac width vs. `297.22 mm` DU / `316.84 mm` HRA; `4.17 mm` mean / `11.50 mm` p95 / `29.95 mm` max rigid mismatch against DU pelvis).

---

## 1. Downloaded Assets & SHA-256 Checksums

Both evaluation datasets are stored in strictly separate directories under `source-assets/evaluation/` (outside `frontend/public/`). Complete per-file SHA-256 checksums for all `140` source files are recorded in [phase0-sha256sums.txt](file:///c:/src/projects/medical_system/source-assets/evaluation/phase0-sha256sums.txt).

### 1.1 University of Denver — Visible Human Female Dataset
- **Local Directory:** `source-assets/evaluation/visible-human-female/`
- **Official Dataset URL:** https://digitalcommons.du.edu/visiblehuman/1/
- **Download Date:** `2026-12-17` (downloaded via browser due to Cloudflare Managed Challenge on `digitalcommons.du.edu/cgi/viewcontent.cgi` and extracted preserving original folder and file names)
- **Contents:** `137` files total (`122,930,826` bytes / `117.24 MiB` uncompressed)

| Package Component | Preserved Local Path | File Count | Total Size (Bytes) | SHA-256 Checksum |
|---|---|---:|---:|---|
| Final 3D STL Models (tree aggregate) | `visible-human-female/Final 3D STL Models-stl/` | 129 (128 `.stl` + 1 `README.txt`) | 122,859,995 | `d25d336b5399bfa5b1150c5d4f69878ff19892988ebdb2ecf2fbe65108fb359d` *(deterministic sorted tree manifest)* |
| Dataset Metadata (tree aggregate) | `visible-human-female/MetaData/` | 8 | 70,831 | `95d2c474dd0dc47d4e083e92ce92e0482577273e40ebf4eb093eabe4d3ddc1f4` *(deterministic sorted tree manifest)* |
| Package README | `Final 3D STL Models-stl/Final 3D STL Models-stl/README.txt` | 1 | 2,507 | `e91a46952ff48e16773afc3eb1a5e9aa80cac3c727a9ae61e5a011bcee13fdb1` |
| Metadata README | `MetaData/MetaData/README.txt` | 1 | 2,507 | `e91a46952ff48e16773afc3eb1a5e9aa80cac3c727a9ae61e5a011bcee13fdb1` |
| Overclosure README | `MetaData/MetaData/Overclosure Data/README.txt` | 1 | 530 | `fd261a0f075bf77a96bd0a3febefd5659e04fb801af6971bf2f2bfb7fcfb3a67` |
| Left Overclosure Table | `MetaData/MetaData/Overclosure Data/VHFL_Overclosure.xlsx` | 1 | 12,655 | `cb44ff5c07b4cf5d472b8da6ba486b4815a025e9ab1892ae69eb90a3f6b8c609` |
| Right Overclosure Table | `MetaData/MetaData/Overclosure Data/VHFR_Overclosure.xlsx` | 1 | 12,678 | `0e1e6b4a8e0a8c2ae4eda3f1d37f817f9f85a19d975ac9a1d8e326358799bf69` |
| Left Final Volumes | `MetaData/MetaData/Volume Data/VHFL_Final_volumes.xlsx` | 1 | 10,647 | `706206b216542594d74826a284508c034d227a3a85e8c3c17cd2c2c15531d34e` |
| Left Initial Volumes | `MetaData/MetaData/Volume Data/VHFL_Initial_volumes.xlsx` | 1 | 10,641 | `299804dac4bc01c152d6cef8fa4ded79b21f1bd6ba47e021262475eb82524548` |
| Right Final Volumes | `MetaData/MetaData/Volume Data/VHFR_Final_volumes.xlsx` | 1 | 10,587 | `aeeafa0edcfef40657ef60657cb79fbc371707cf32b8613bc477105a0225ab1a` |
| Right Initial Volumes | `MetaData/MetaData/Volume Data/VHFR_Initial_volumes.xlsx` | 1 | 10,586 | `7a7095d6f4d521b2d3b56d015939c3f837195619316927c8cd2faef62129ae35` |

### 1.2 Female Pelvic Floor Visualiser (Zenodo Record 17423100)
- **Local Directory:** `source-assets/evaluation/female-pelvic-floor-visualiser/`
- **Official Record URL:** https://zenodo.org/records/17423100 (DOI: `10.5281/zenodo.17423100`)
- **Download Date:** `2026-12-17` (all three files verified bit-for-bit against Zenodo API MD5 hashes)

| Preserved Filename | Size (Bytes) | Verified MD5 (Zenodo Match) | SHA-256 Checksum |
|---|---:|---|---|
| `License.txt` | 1,100 | `2d01994c178391055ffc014d629451e4` (EXACT) | `61138d413e2e389da68e4896fdec93c5e54a218ec806a978d7a23dbdd6761a69` |
| `User_manual.pdf` | 4,127,155 | `b690a912da808ff7c2dbf6f86a808c75` (EXACT) | `711c6eb78eb946f08113ff869441e7d08d91469addee5e9a607e80e1eae68a89` |
| `Pelvic_Visualiser.zip` | 347,849,367 | `27d99a75e3eacf7a890c9adc0346d1b7` (EXACT) | `21ed60ce4d47deb23ba20d6b3bd37cd529abb3b94d640ae6e8c8e3cf6f00308d` |

---

## 2. Provenance & Licensing Audit

### 2.1 University of Denver — Visible Human Female Musculoskeletal Geometries

| Field | Verified Record |
|---|---|
| **Dataset Title** | Visible Human Female |
| **Institution / Lab** | Center for Orthopaedic Biomechanics, University of Denver |
| **Original Authors** | Thor E. Andreassen, Donald R. Hume, Landon D. Hamilton, Karen E. Walker, Sean E. Higinbotham, Kevin B. Shelburne |
| **Primary Publication** | Andreassen et al., *"Three-dimensional lower extremity musculoskeletal geometry of the Visible Human Female and Male"*, **Scientific Data** (2022), DOI: https://doi.org/10.1038/s41597-022-01905-2 |
| **Overclosure Methodology Paper** | Andreassen et al., *"An Automated Process for 2D and 3D Finite Element Overclosure and Gap Adjustment using Radial Basis Function Networks"*, arXiv (2022), DOI: https://doi.org/10.48550/arXiv.2209.06948 |
| **Dataset URL & DOIs** | https://digitalcommons.du.edu/visiblehuman/1/ · Female DOI: https://doi.org/10.56902/COB.vh.2022.1 · Collection DOI: https://doi.org/10.56902/COB.vh.2022.0 |
| **Upstream Donor Data** | U.S. National Library of Medicine (NIH) Visible Human Female cryosection & CT dataset (59-year-old female donor) |
| **Funding Attribution** | NIH grant `U01 AR072989` (NIAMS, NIBIB, NICHD) |
| **Verified License** | **Creative Commons Attribution 4.0 International (CC BY 4.0)** — explicitly confirmed both on Digital Commons HTML metadata (`https://creativecommons.org/licenses/by/4.0/`) and verbatim inside `Final 3D STL Models-stl/README.txt` and `MetaData/README.txt` |
| **Redistribution & Modification Rights** | **Permitted** (commercial and non-commercial use, adaptation, format conversion to `.glb`, remeshing/compression, and redistribution with attribution and indication of changes; no ShareAlike obligation; compatible with our CC BY 4.0 female asset licensing lane and kept separate from CC BY-SA 4.0 male assets) |

### 2.2 Female Pelvic Floor Visualiser (Zenodo 17423100)

| Field | Verified Record |
|---|---|
| **Record Title** | Female Pelvic Floor Visualiser (Report `NTC-ASW-25-001`, Plzeň, October 2025) |
| **Authors & Institution** | Abbas Talimian, Hana Čechová, Magdalena Jansová, Luděk Hynčík — Department of Biomechanical Human Body Models, New Technologies – Research Centre (NTC), University of West Bohemia in Pilsen |
| **Zenodo URL & DOI** | https://zenodo.org/records/17423100 · DOI: `10.5281/zenodo.17423100` |
| **Software License (`License.txt`)** | **MIT License**, `Copyright (c) 2025 University of West Bohemia in Pilsen`, applying explicitly to `"this software and associated documentation files (the 'Software')"` |
| **Conflicting Notice in App** | `User_manual.pdf` Fig. 35b (p. 37, `Help > About` dialog) displays `(© All rights reserved for UWB)` |
| **Bundled Anatomical Geometry Provenance** | **UNSPECIFIED IN PACKAGE.** Neither `License.txt`, `User_manual.pdf`, `Material.txt`, `Basic_model.json`, nor `Advanced_model.json` identifies the donor, medical imaging dataset, ethics/consent status, or separate data license for the bundled `Basic_model.json` and `Advanced_model.json` 3D pelvic meshes. Related UWB/UPMD Prague literature (Krofta, Havelková, Čechová, Jansová, Hynčík; e.g., *Int Urogynecol J* 2017 & FINESSE 3T MRI studies) indicates these finite-element meshes originate from Czech clinical 3T MRI pelvic floor research models used with ESI Virtual Performance Solution (`Visual-Crash PAM`). |
| **Redistribution & Modification Status** | **BLOCKED — DO NOT USE.** The MIT software license cannot be assumed to cover third-party or clinical MRI-derived anatomical mesh geometry with undocumented provenance and an in-app `"All rights reserved for UWB"` notice. |

---

## 3. University of Denver Asset Inventory & Anatomical Scope

> **Strict Scope Warning:** The University of Denver Visible Human Female dataset is strictly a **lower-extremity** dataset (pelvis/hip through foot bones). It does **not** include the head, neck, thorax, abdomen, back, shoulders, arms, forearms, hands, pelvic floor diaphragm, or intrinsic foot muscles. It must **never** be presented as a complete female muscular system.

### 3.1 Full STL Package Breakdown (`128` STL Files)

| Tissue Category | Left Files | Right Files | Total STL Files | Notes |
|---|---:|---:|---:|---|
| **Muscle** | 38 | 38 | **76** | Complete 38 bilateral muscle pairs; all independently selectable |
| **Bone** | 15 | 13 | **28** | Midline `Sacrum` and `Coccyx` are stored in `Left/` only (no duplicates in `Right/`) |
| **Cartilage** | 8 | 8 | **16** | Acetabulum, femoral head, distal femur, patella, medial/lateral/distal tibia, talus |
| **Ligament** | 4 | 4 | **8** | Knee ligaments only: `ACL`, `PCL`, `MCL`, `LCL` |
| **Total** | **65** | **63** | **128** | `1,304,042` muscle triangles; `2,331,082` total triangles across all 128 STLs |

### 3.2 Complete 76-Muscle Inventory (Grouped by Anatomical Region)

| # | Anatomical Region | Canonical Muscle | Left Filename | Left Tris | Left Vol (cm³) | Right Filename | Right Tris | Right Vol (cm³) | Naming / Quality Note |
|---:|---|---|---|---:|---:|---|---:|---:|---|
| 1 | Pelvis & Gluteal | GluteusMaximus | `VHF_Left_Muscle_GluteusMaximus_smooth.stl` | 45,776 | 797.44 | `VHF_Right_Muscle_GluteusMaximus_smooth.stl` | 48,436 | 821.84 | Clean |
| 2 | Pelvis & Gluteal | GluteusMedius | `VHF_Left_Muscle_GluteusMedius_smooth.stl` | 30,072 | 370.08 | `VHF_Right_Muscle_GluteusMedius_smooth.stl` | 26,158 | 301.74 | Clean |
| 3 | Pelvis & Gluteal | GluteusMinimus | `VHF_Left_Muscle_GluteusMinimus_smooth.stl` | 16,994 | 129.85 | `VHF_Right_Muscle_GluteusMinimus_smooth.stl` | 15,914 | 122.73 | Clean |
| 4 | Pelvis & Gluteal | TensorFasciaeLatae | `VHF_Left_Muscle_TensorFasciaeLatae_smooth.stl` | 9,282 | 58.32 | `VHF_Right_Muscle_TensorFasciaeLatae_smooth.stl` | 9,328 | 64.58 | Clean |
| 5 | Pelvis & Gluteal (Deep Rotators) | InferiorGemellus | `VHF_Left_Muscle_InferiorGemellus_smooth.stl` | 1,154 | 2.35 | `VHF_Right_Muscle_InferiorGemellus_smooth.stl` | 2,078 | 2.32 | Clean |
| 6 | Pelvis & Gluteal (Deep Rotators) | ObturatorExternus | `VHF_Left_Muscle_ObturatorExternus_smooth.stl` | 14,558 | 44.63 | `VHF_Right_Muscle_ObturatorExternus_smooth.stl` | 15,444 | 49.06 | Clean |
| 7 | Pelvis & Gluteal (Deep Rotators) | ObturatorInternus | `VHF_Left_Muscle_ObturatorInternus_smooth.stl` | 18,262 | 42.86 | `VHF_Right_Muscle_ObturatorInternus_smooth.stl` | 25,500 | 45.19 | Clean |
| 8 | Pelvis & Gluteal (Deep Rotators) | Piriformis | `VHF_Left_Muscle_Piriformis_smooth.stl` | 6,486 | 44.60 | `VHF_Right_Muscle_Piriformis_smooth.stl` | 6,188 | 43.59 | Clean |
| 9 | Pelvis & Gluteal (Deep Rotators) | QuadratusFemoris | `VHF_Left_Muscle_QuadratusFemoris_smooth.stl` | 5,392 | 38.28 | `VHF_Right_Muscle_QuadratisFemoris_smooth.stl` | **69,148** | 31.55 | **L/R typo (`QuadratisFemoris`) + 12.8× remesh density spike** |
| 10 | Pelvis & Gluteal (Deep Rotators) | SuperiorGemellus | `VHF_Left_Muscle_SuperiorGemellus_smooth.stl` | 904 | 2.16 | `VHF_Right_Muscle_SuperiorGemellus_smooth.stl` | 1,060 | 3.04 | Clean |
| 11 | Pelvis & Hip Flexors | Illiacus | `VHF_Left_Muscle_Illiacus_smooth.stl` | 22,330 | 143.56 | `VHF_Right_Muscle_Illiacus_smooth.stl` | 20,536 | 127.96 | **Spelling typo both sides (`Illiacus` → *Iliacus*)** |
| 12 | Pelvis & Hip Flexors | PsoasMajor | `VHF_Left_Muscle_PsoasMajor_smooth.stl` | 19,692 | 167.10 | `VHF_Right_Muscle_PsoasMajor_smooth.stl` | 17,756 | 154.04 | Clean |
| 13 | Hip & Adductors (Medial Thigh) | AdductorBrevis | `VHF_Left_Muscle_AdductorBrevis_smooth.stl` | 11,120 | 64.66 | `VHF_Right_Muscle_AdductorBrevis_smooth.stl` | 10,938 | 78.69 | Clean |
| 14 | Hip & Adductors (Medial Thigh) | AdductorLongus | `VHF_Left_Muscle_AdductorLongus_smooth.stl` | 12,440 | 88.46 | `VHF_Right_Muscle_AdductorLongus_smooth.stl` | 12,850 | 87.02 | Clean |
| 15 | Hip & Adductors (Medial Thigh) | AdductorMagnus | `VHF_Left_Muscle_AdductorMagnus_smooth.stl` | 31,500 | 424.31 | `VHF_Right_Muscle_AdductorMagnus_smooth.stl` | 31,630 | 416.27 | Clean |
| 16 | Hip & Adductors (Medial Thigh) | Gracilis | `VHF_Left_Muscle_Gracilis_smooth.stl` | 13,356 | 69.65 | `VHF_Right_Muscle_Gracilis_smooth.stl` | 13,012 | 67.14 | Clean |
| 17 | Hip & Adductors (Medial Thigh) | Pectineus | `VHF_Left_Muscle_Pectineus_smooth.stl` | **44,456** | 45.93 | `VHF_Right_Muscle_Pectineus_smooth.stl` | 6,470 | 38.80 | **6.9× remesh density spike on Left** |
| 18 | Anterior Thigh (Superficial) | Sartorius | `VHF_Left_Muscle_Sartorius_smooth.stl` | 18,894 | 95.23 | `VHF_Right_Muscle_Sartorius_smooth.stl` | 19,524 | 98.03 | Clean |
| 19 | Quadriceps Femoris | RectusFemoris | `VHF_Left_Muscle_RectusFemoris_smooth.stl` | 16,282 | 135.14 | `VHF_Right_Muscle_RectusFemoris_smooth.stl` | 15,296 | 122.05 | Clean |
| 20 | Quadriceps Femoris | VastusIntermedius | `VHF_Left_Muscle_VastusIntermedius_smooth.stl` | 37,284 | 282.14 | `VHF_Right_Muscle_VastusIntermedius_smooth.stl` | 35,670 | 273.75 | Clean |
| 21 | Quadriceps Femoris | VastusLateralis | `VHF_Left_Muscle_VastusLateralis_smooth.stl` | 42,150 | 397.97 | `VHF_Right_Muscle_VastusLateralis_smooth.stl` | 40,734 | 390.42 | Clean |
| 22 | Quadriceps Femoris | VastusMedialis | `VHF_Left_Muscle_VastusMedialis_smooth.stl` | 27,300 | 267.24 | `VHF_Right_Muscle_VastusMedialis_smooth.stl` | 24,358 | 248.13 | Clean |
| 23 | Hamstrings (Posterior Thigh) | BicepsFemorisLong | `VHF_Left_Muscle_BicepsFemorisLong_smooth.stl` | 17,786 | 182.67 | `VHF_Right_Muscle_BicepsFemorisLongHead_smooth.stl` | 17,434 | 174.57 | **L/R name mismatch (`Long` vs `LongHead`)** |
| 24 | Hamstrings (Posterior Thigh) | BicepsFemorisShort | `VHF_Left_Muscle_BicepsFemorisShort_smooth.stl` | 12,238 | 64.81 | `VHF_Right_Muscle_BicepsFemorisShortHead_smooth.stl` | 11,098 | 59.67 | **L/R name mismatch (`Short` vs `ShortHead`)** |
| 25 | Hamstrings (Posterior Thigh) | Semimembranosus | `VHF_Left_Muscle_Semimembranosus_smooth.stl` | 20,610 | 221.76 | `VHF_Right_Muscle_Semimembranosus_smooth.stl` | 19,864 | 207.35 | Clean |
| 26 | Hamstrings (Posterior Thigh) | Semitendinosus | `VHF_Left_Muscle_Semitendinosus_smooth.stl` | 13,626 | 98.76 | `VHF_Right_Muscle_Semitendonosus_smooth.stl` | 13,716 | 98.23 | **L/R typo (`Semitendinosus` vs `Semitendonosus`)** |
| 27 | Lower Leg (Anterior) | ExtensorDigitorumLongus | `VHF_Left_Muscle_ExtensorDigitorumLongus_smooth.stl` | 8,852 | 32.07 | `VHF_Right_Muscle_ExtensorDigitorumLongus_smooth.stl` | 9,920 | 36.58 | Clean |
| 28 | Lower Leg (Anterior) | ExtensorHallucisLongus | `VHF_Left_Muscle_ExtensorHallucisLongus_smooth.stl` | 4,062 | 12.02 | `VHF_Right_Muscle_ExtensorHallucisLongus_smooth.stl` | 3,674 | 10.62 | Clean |
| 29 | Lower Leg (Anterior) | TibialisAnterior | `VHF_Left_Muscle_TibialisAnterior_smooth.stl` | 12,420 | 82.23 | `VHF_Right_Muscle_TibialisAnterior_smooth.stl` | 11,886 | 76.32 | Clean |
| 30 | Lower Leg (Lateral) | PeroneusLongus | `VHF_Left_Muscle_PeroneusLongus_smooth.stl` | 16,216 | 99.55 | `VHF_Right_Muscle_PeroneusLongus_smooth.stl` | 16,506 | 95.19 | Clean *(Peroneus brevis/tertius omitted)* |
| 31 | Calf (Superficial Posterior) | GastrocnemiusLateral | `VHF_Left_Muscle_GastrocnemiusLateral_smooth.stl` | 11,314 | 85.94 | `VHF_Right_Muscle_GastrocnemiusLateral_smooth.stl` | 12,038 | 83.74 | Minor mid-belly cryosection crease on Right |
| 32 | Calf (Superficial Posterior) | GastrocnemiusMedial | `VHF_Left_Muscle_GastrocnemiusMedial_smooth.stl` | 19,858 | 202.07 | `VHF_Right_Muscle_GastrocnemiusMedial_smooth.stl` | 19,080 | 176.54 | Clean |
| 33 | Calf (Superficial Posterior) | Plantaris | `VHF_Left_Muscle_Plantaris_smooth.stl` | 1,880 | 1.78 | `VHF_Right_Muscle_Plantaris_smooth.stl` | 1,672 | 3.77 | Clean (belly only) |
| 34 | Calf (Superficial Posterior) | Soleus | `VHF_Left_Muscle_Soleus_smooth.stl` | 28,452 | 320.04 | `VHF_Right_Muscle_Soleus_smooth.stl` | 28,560 | 304.66 | Clean |
| 35 | Lower Leg (Deep Posterior) | FlexorDigitorumLongus | `VHF_Left_Muscle_FlexorDigitorumLongus_smooth.stl` | 6,264 | 23.59 | `VHF_Right_Muscle_FlexorDigitorumLongus_smooth.stl` | 6,282 | 22.34 | Clean |
| 36 | Lower Leg (Deep Posterior) | FlexorHallucisLongus | `VHF_Left_Muscle_FlexorHallucisLongus_smooth.stl` | 9,216 | 54.41 | `VHF_Right_Muscle_FlexorHallucisLongus_smooth.stl` | 9,074 | 50.64 | Clean |
| 37 | Lower Leg (Deep Posterior) | Popliteus | `VHF_Left_Muscle_Popliteus_smooth.stl` | 3,056 | 12.19 | `VHF_Right_Muscle_Popliteus_smooth.stl` | 3,100 | 12.79 | Clean |
| 38 | Lower Leg (Deep Posterior) | TibialisPosterior | `VHF_Left_Muscle_TibialisPosterior_smooth.stl` | 10,622 | 60.65 | `VHF_Right_Muscle_TibialisPosterior_smooth.stl` | 9,954 | 61.39 | Clean |

### 3.3 Regional Completeness Summary

| Region Evaluated | Muscles Present | Notable Omissions (Do NOT Synthesize) |
|---|---:|---|
| Pelvis & Gluteal (incl. deep rotators & hip flexors) | 24 (12 pairs) | No pelvic floor muscles (*levator ani*, *coccygeus*, *perineal* muscles); no *psoas minor* |
| Hip & Adductors + Superficial Anterior Thigh | 12 (6 pairs) | Complete for primary adductors + *pectineus*, *gracilis*, *sartorius* |
| Quadriceps Femoris | 8 (4 pairs) | Complete (*rectus femoris*, *vastus lateralis/medialis/intermedius*); no *articularis genus* |
| Hamstrings | 8 (4 pairs) | Complete (*biceps femoris* long & short heads separated, *semitendinosus*, *semimembranosus*) |
| Lower Leg (Anterior & Lateral) | 8 (4 pairs) | *Fibularis (peroneus) brevis* and *fibularis tertius* are not segmented |
| Calf & Deep Posterior Leg | 16 (8 pairs) | Complete (*gastrocnemius* medial & lateral heads separated, *soleus*, *plantaris*, *popliteus*, *tibialis posterior*, *FDL*, *FHL*) |
| **Feet** | **0 intrinsic muscles** | **Bones only** (`Calcaneous`, `Talus`, `Navicular`, `Cuboid`, 3 `Cuneiforms`, combined `Phalanges`/metatarsals); extrinsic lower-leg muscles terminate distally around the malleoli (`Z ≈ 151–220 mm`). |

---

## 4. Geometry & Mesh Quality Audit

**Inspection Tooling Note:** All `128` STL files (`76` muscles + `52` bones/cartilages/ligaments) were audited programmatically and visually in **Blender 4.1.1** (`bpy`, `bmesh`, `BVHTree`, Cycles CPU). **3D Slicer** was not installed on this evaluation machine; notably, the evaluated `87.8 MB` University of Denver package contains surface `.stl` meshes only (the separate 3D Slicer `.nrrd` segmentation volume archive is `2.08 GB` and was not part of the requested STL evaluation).

### 4.1 Aggregate Geometry Statistics (76 Female Muscles)

| Metric | Value | Assessment |
|---|---|---|
| **Individual Muscle Meshes** | `76` (`38` Left, `38` Right) | Exact match to specification |
| **Independently Selectable on Import** | `76 / 76` (`100%`) | Each STL imports as a distinct Blender object preserving filename |
| **Total Vertices / Triangles (Muscles)** | `652,173` verts / `1,304,042` tris | High raw density (~`17,158` mean / `14,137` median tris/muscle); requires Phase 1 decimation + Meshopt/Draco for web |
| **Triangle Range** | `904` (`Left SuperiorGemellus`) to `69,148` (`Right QuadratisFemoris`) | 2 remesh outliers inflate polygon count unnecessarily |
| **Total Muscle Volume** | `10,328.84 cm³` (`1.78 cm³` min `Left Plantaris` to `821.84 cm³` max `Right GluteusMaximus`) | Matches `MetaData/Volume Data/VHF*_Final_volumes.xlsx` |
| **Watertight / Manifold Meshes** | `76 / 76` (`100%`) | `0` boundary edges, `0` non-manifold edges |
| **Surface Normals** | `76 / 76` outward (`100%`) | `0` inverted signed volumes, `0` non-contiguous edges |
| **Connected Components** | `76 / 76` single component (`100%`) | `0` stray islands or floating fragments |
| **Zero-Area / Degenerate Triangles** | `0` across all `76` muscles | Clean topology (`STL Importer` removed 7 duplicate tris across 3 bone/cartilage STLs only) |
| **Native Units & Coordinate System** | **Millimeters (`mm`)**, **RAS** (`+X = Right`, `+Y = Anterior`, `+Z = Superior`) | Right-handed; rotated `180°` around Z vs. LPS (`skeletal-female.glb` in Blender) |
| **Native Bounding Box (All 128 STLs)** | `X: [368.72, 711.26]`, `Y: [337.30, 554.23]`, `Z: [8.04, 1174.60] mm` (`342.5 × 216.9 × 1166.6 mm`) | Raw scanner-space offset (must re-center in Phase 1) |
| **Native Bounding Box (76 Muscles)** | `X: [368.72, 711.26]`, `Y: [337.62, 515.85]`, `Z: [151.02, 1174.60] mm` (`342.5 × 178.2 × 1023.6 mm`) | Confirms distal muscle termination above foot (`Z_min = 151.0 mm` vs. toes `Z_min = 8.0 mm`) |

### 4.2 Mesh Intersections & Overclosures

1. **Upstream DU Overclosure Spreadsheets (`MetaData/Overclosure Data/`):**
   - `VHFL_Overclosure.xlsx`: `108` neighboring tissue pairs recorded (`0` manual-fix flags; `19` pairs `> 1.0 mm`; max `7.10 mm` between Left Femur and Left Vastus Lateralis; max muscle-muscle overclosure `1.76 mm` between Left Adductor Magnus and Quadratus Femoris).
   - `VHFR_Overclosure.xlsx`: `113` neighboring pairs recorded, including **`21` pairs flagged `1000 mm`** (per DU's `Overclosure Data/README.txt`, `1000 mm` indicates regions where manual remeshing was required due to smoothed-surface errors — concentrated on `Right InferiorGemellus`, `Right QuadratisFemoris`, and `Right VastusIntermedius`/`Lateralis`). Max non-flagged overclosure: `8.76 mm` (`Right InferiorGemellus` vs. `Right SuperiorGemellus`).
2. **Direct Blender `BVHTree` Surface Intersection Audit (Final STLs):**
   - Out of `2,850` muscle-muscle pairs, only **`33` pairs (`1.16%`)** show minor residual triangle intersections after DU's RBF overclosure adjustment. Highest counts:
     - `Left VastusIntermedius` vs. `Left VastusLateralis`: `104` intersecting triangle pairs
     - `Right ExtensorDigitorumLongus` vs. `Right ExtensorHallucisLongus`: `94` pairs
     - `Left VastusIntermedius` vs. `Left VastusMedialis`: `48` pairs
     - `Right AdductorMagnus` vs. `Right Semitendonosus`: `36` pairs
     - `Left FlexorDigitorumLongus` vs. `Left Soleus`: `24` pairs
   - Out of muscle-bone pairs against pelvis/sacrum/coccyx/femur/tibia, **`17` pairs** show localized origin/insertion contact intersections (max `252` tri pairs on `Right Piriformis` vs. `Sacrum`; `178` on `Right ObturatorInternus` vs. `Right Pelvis`). None produce noticeable visual z-fighting in renders.

---

## 5. Registration Comparison Against Active `skeletal-female.glb`

We compared the University of Denver Visible Human Female dataset against our active female skeletal asset (`frontend/public/models/skeletal-female.glb`, NIH HuBMAP Human Reference Atlas `ref-organ/united-female v1.5`, `39` meshes, `CC BY 4.0`) without distorting or non-uniformly scaling either model.

### 5.1 Metadata, Coordinate Systems & Landmark Availability

| Criterion | Active `skeletal-female.glb` (NIH HRA v1.5) | DU Visible Human Female STLs | Alignment Finding |
|---|---|---|---|
| **Donor Identity** | NLM Visible Human Female (59 y/o female; includes documented `L6`) | NLM Visible Human Female (59 y/o female) | **Same biological donor** |
| **Modeling Method** | Sculpted/modeled in 3D (compact + spongy shells) from VHF reference | Direct ScanIP voxel segmentation of offset-corrected VHF cryosections + CT, smoothed & RBF overclosure-adjusted | **Different geometric pipelines** |
| **Units** | **Meters (`m`)** | **Millimeters (`mm`)** | **`1000×` unit mismatch** |
| **Coordinate Axes (Blender Z-Up)** | **LPS** (`+X = Left`, `+Y = Posterior`, `+Z = Superior`; glTF `+Z` anterior) | **RAS** (`+X = Right`, `+Y = Anterior`, `+Z = Superior`) | **`180°` Z-axis orientation flip** |
| **Origin / Translation** | Pelvis centered near `[-0.009, 0.091, 0.059] m` | Pelvis centered at `[538.7, 424.9, 924.4] mm` | **Scanner-space offset (~1.14 m from origin)** |
| **Pelvis & Sacrum Landmarks** | Present (`14` pelvic bone components + `C1`–`L6`) | Present (`Left/Right Pelvis`, `Sacrum`, `Coccyx`) | Directly comparable |
| **Femur & Tibia Landmarks** | **ABSENT** (`skeletal-female.glb` contains **no lower-limb bones**) | Present (`Femur`, `Patella`, `Tibia`, `Fibula`, foot bones L/R) | **Cannot be registered to `skeletal-female.glb`** (no target geometry exists) |

### 5.2 Quantitative Rigid-Body Pelvic Registration (Strict `0.001` mm→m, No Scaling or Distortion)

| Alignment Test | Rotation (Euler XYZ deg) | Translation (m) | Mean Dist (mm) | Median Dist (mm) | 95th Pct (mm) | Max Dist (mm) | % Verts ≤ 5 mm |
|---|---|---|---:|---:|---:|---:|---:|
| **Pure Translation Only** (`mm→m`, `0°` rot, DU→SF) | `[0°, 0°, 0°]` | `[-0.539, -0.326, -0.859]` | `24.24` | `22.62` | `55.82` | `77.56` | `18.33%` |
| **Rigid ICP (DU → SF, All Pelvis+Sacrum+Coccyx)** | `[0.631°, 0.983°, -178.358°]` | `[0.533, 0.523, -0.862]` | **`1.93`** | **`1.51`** | `5.39` | `11.95` | **`93.59%`** |
| **Rigid ICP (SF → DU, Bidirectional Check)** | *(same rigid transform)* | *(same)* | **`3.05`** | **`2.40`** | **`8.14`** | **`20.04`** | **`80.84%`** |

- **Per-Bone Rigid Discrepancy (`SF → DU`):**
  - `VH_F_sacrum`: `3.48 mm` mean / `9.93 mm` p95 / `20.04 mm` max (anterior sacral promontory/alae)
  - `VH_F_ilium_compact_bone_L`: `3.39 mm` mean / `8.77 mm` p95 / `14.26 mm` max (iliac crest)
  - `VH_F_pubis_compact_bone_R`: `3.20 mm` mean / `6.85 mm` p95 / `8.76 mm` max
  - `VH_F_coccyx`: `2.97 mm` mean / `7.58 mm` p95 / `8.43 mm` max
  - `VH_F_ilium_compact_bone_R`: `2.62 mm` mean / `7.27 mm` p95 / `11.89 mm` max
- **Pelvic Bounding-Box Comparison (After Rigid Alignment):**
  - **DU Pelvis + Sacrum + Coccyx:** `296.92 mm` (X width) × `171.38 mm` (Y depth) × `212.74 mm` (Z height)
  - **`skeletal-female.glb` Pelvis + Sacrum + Coccyx:** `316.84 mm` (X width) × `182.74 mm` (Y depth) × `211.49 mm` (Z height)
  - **Root Cause:** Although overall pelvic height (`212.7` vs `211.5 mm`, `-0.6%`) and diagnostic optimal scale (`1.0063`) prove identical donor identity, the HuBMAP artist-modeled pelvis is **`19.9 mm` (`+6.7%`) wider** across the iliac crests and **`11.4 mm` (`+6.6%`) deeper** anteriorly than DU's cryosection-segmented pelvis. As clearly visible in Render 10 and Render 11 below, the `skeletal-female.glb` iliac crests protrude outward beyond DU's *Iliacus* and *Gluteus medius* muscles.
- **Architectural Implication:** Do **not** distort DU muscles or `skeletal-female.glb` to force a match. For Phase 1, the DU muscles must ship with **DU's own co-registered 28 CC BY 4.0 lower-extremity bones** as contextual skeletal reference inside the regional female muscular `.glb` (mirroring how `muscular.glb` includes its own contextual reference skeleton independently of `skeletal.glb`).

---

## 6. Visual Evidence (Blender 4.1.1 Studio Renders)

All renders were generated in Blender 4.1.1 (Cycles CPU with OpenImageDenoise) and saved in `source-assets/evaluation/visible-human-female/blender-renders/`.

| # | Required View | Rendered File | Key Visual Observations |
|---:|---|---|---|
| 1 | **Anterior View** | [01_anterior_view.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/01_anterior_view.png) | Crisp individual separation of *Psoas major*, *Iliacus*, *TFL*, *Sartorius*, *Quadriceps*, *Adductors*, *Tibialis anterior*, *EDL*, and *Peroneus longus*; clear lower-limb scope boundary. |
| 2 | **Posterior View** | [02_posterior_view.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/02_posterior_view.png) | Distinct *Gluteus maximus/medius*, separated *Hamstrings*, medial & lateral *Gastrocnemius* heads, *Soleus*, and deep posterior tendons. |
| 3 | **Left Lateral View** | [03_left_lateral_view.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/03_left_lateral_view.png) | Clean anatomical profile from iliac crest/gluteals down to lateral malleolus and plantar-flexed foot bones. |
| 4 | **Right Lateral View** | [04_right_lateral_view.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/04_right_lateral_view.png) | Consistent contralateral profile; natural donor asymmetry preserved (not artificially mirrored). |
| 5 | **Pelvic Muscles** | [05_pelvic_muscles.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/05_pelvic_muscles.png) | Color-coded isolation of all 12 bilateral pelvic/hip/deep-rotator pairs (*Psoas major*, *Iliacus*, *Gluteals*, *Piriformis*, *Obturator internus/externus*, *Gemelli*, *Quadratus femoris*, *TFL*, *Pectineus*); visibly confirms pelvic floor diaphragm is open/absent. |
| 6 | **Individual Quadriceps Isolation** | [06_quadriceps_isolation.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/06_quadriceps_isolation.png) | All 4 bilateral quadriceps heads independently selectable and cleanly separated (*Rectus femoris*, *Vastus lateralis*, *Vastus medialis*, *Vastus intermedius*) around DU femur & patella. |
| 7 | **Individual Hamstring Isolation** | [07_hamstring_isolation.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/07_hamstring_isolation.png) | All 4 bilateral hamstring components separated (*Biceps femoris* long & short heads, *Semitendinosus*, *Semimembranosus*) with clear ischial-to-tibial/fibular geometry. |
| 8 | **Calf Muscle Isolation** | [08_calf_isolation.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/08_calf_isolation.png) | Distinct medial & lateral *Gastrocnemius*, *Soleus*, *Plantaris*, *Popliteus*, *Tibialis posterior*, *FDL*, and *FHL*; reveals minor horizontal cryosection step crease on Right Lateral Gastrocnemius. |
| 9 | **Foot Muscle Isolation** | [09_foot_muscle_isolation.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/09_foot_muscle_isolation.png) | Visual proof that **zero intrinsic foot muscles** exist in the dataset — extrinsic leg muscles terminate above the ankle while the feet contain bones only in a supine plantar-flexed cadaver posture. |
| 10 | **Female Skeleton & Muscle Alignment** | [10_skeleton_muscle_alignment.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/10_skeleton_muscle_alignment.png) | Rigidly registered `skeletal-female.glb` (blue) + 76 DU muscles (no DU bones): *Psoas major* tracks T12–L6 naturally, confirming same donor, while blue iliac crests clip outside DU *Iliacus* and no femurs/tibiae exist in `skeletal-female.glb`. |
| 11 | **Pelvis Registration Close-Up** *(Bonus)* | [11_pelvis_registration_closeup.png](file:///c:/src/projects/medical_system/source-assets/evaluation/visible-human-female/blender-renders/11_pelvis_registration_closeup.png) | Close-up rigid overlay of `skeletal-female.glb` pelvis (blue) vs. DU segmented pelvis (amber), visualizing the `19.9 mm` wider iliac wings and `20.0 mm` max sacral promontory divergence. |

---

## 7. Female Pelvic Floor Visualiser Candidate Evaluation (Zenodo 17423100)

We inspected `License.txt`, `User_manual.pdf`, and the archive contents of `Pelvic_Visualiser.zip` (`17` entries, including `Basic_model.json`, `Advanced_model.json`, `Material.txt`, `Morphs/land_marks_{1..3}.json`) directly without running `Pelvic_visualiser.exe`.

### 7.1 Represented Pelvic Floor Muscles & Model Inventory
- **`Basic_model.json`** (`36.47 MB`, `22` unseparated parts, `130,146` verts, `271,775` tris): `3` bone groups, `8` muscle/perineal-body parts (*Obturator internus*, *Coccygeus*, *Levator ani*, *Anal sphincter*, *Bulbospongiosus*, *Ischiocavernosus*, *Transversus perinei superficialis*, *Perineal body*), `6` connective tissues, `5` organs.
- **`Advanced_model.json`** (`36.73 MB`, `43` sub-parts, `133,874` verts, `271,771` tris): splits bones, muscles, and connective tissues into Left (`_L`) and Right (`_R`) sub-parts and subdivides *Levator ani* into **`Iliococcygeus`**, **`Puborectalis`**, and **`Pubovisceral (pubococcygeus)`** — totaling `10` bilateral muscle/perineal-body pairs (`20` sub-meshes):
  - `Obturator_L/R` (`14,604` tris/side)
  - `Coccygeus_L/R` (`3,220` tris/side)
  - `Iliococcygeus_L/R` (`6,746` tris/side)
  - `Puborectalis_L/R` (`1,698` tris/side)
  - `Pubovisceral (pubococcygeus)_L/R` (`3,480` tris/side)
  - `Anal sphincter_L/R` (`2,370` tris/side)
  - `Bulbospongiosus_L/R` (`1,038` tris/side)
  - `Ischiocavernosus_L/R` (`2,024` tris/side)
  - `Transversus superficialis_L/R` (`1,184` tris/side)
  - `Perineal body_L/R` (`306` tris/side)

### 7.2 Exportability, Licensing & Alignment Assessment

| Evaluation Question | Finding |
|---|---|
| **Can geometry be exported / is export technically possible?** | **Yes.** The application includes `Export > (Mesh) --> .json` and `Export > (VPS) --> .pc` (ESI Virtual Performance Solution). Furthermore, `Basic_model.json` and `Advanced_model.json` inside `Pelvic_Visualiser.zip` are unencrypted plain JSON storing `[vertices_mm, vtk_flat_triangle_indices]`, making conversion to STL/OBJ/GLB technically trivial. |
| **Does the model's license permit reuse and modification?** | **NO — NOT ESTABLISHED.** `License.txt` is an MIT license covering `"the Software"` only; the app's `Help > About` dialog states `(© All rights reserved for UWB)`; and **zero** anatomical source or open-content mesh license metadata is provided anywhere in the repository or user manual. **Reuse and redistribution are strictly prohibited until written licensing/provenance clearance is obtained from UWB.** |
| **Can it be aligned rigidly with the University of Denver dataset?** | **NO (Different Donor + Mirror Symmetry).** Rigid ICP alignment of Zenodo pelvic bones (`278.95 × 169.93 × 221.66 mm`) onto DU pelvic bones (`297.22 × 175.22 × 214.34 mm`) yields **`4.17 mm` mean / `3.24 mm` median / `11.50 mm` p95 / `29.95 mm` max** error (`69.8%` ≤ 5 mm; diagnostic scale ratio `1.0361`). Every bone/muscle L/R pair in `Advanced_model.json` has identical vertex/triangle counts and mirrored X centroids, confirming a symmetrized Czech clinical MRI model from a smaller/narrower female donor that would require non-rigid morphing (distortion) to fit DU's Visible Human Female pelvis. |

---

## 8. Technical Issues Summary (Actionable for Phase 1)

1. **Naming Hygiene Defects (DU Dataset):**
   - `4` Left/Right filename mismatches: `BicepsFemorisLong` vs. `BicepsFemorisLongHead`, `BicepsFemorisShort` vs. `BicepsFemorisShortHead`, `QuadratusFemoris` vs. `QuadratisFemoris`, and `Semitendinosus` vs. `Semitendonosus`.
   - `2` bilateral typos: `Illiacus` (should map canonically to *Iliacus*) and bone `Calcaneous` (*Calcaneus*).
   - *Phase 1 Mitigation:* Preserve raw source filenames untouched in `source-assets/evaluation/`, and normalize canonical node names + TA2/display labels inside the Phase 1 Blender export script and TypeScript mesh manifest.
2. **Severe Triangle-Density Outliers & Web Budget (DU Dataset):**
   - Total raw muscle geometry is `1,304,042` triangles (`122.9 MB` uncompressed STL across all 128 meshes).
   - `VHF_Right_Muscle_QuadratisFemoris_smooth.stl` (`69,148` tris vs. `5,392` Left — `12.8×`) and `VHF_Left_Muscle_Pectineus_smooth.stl` (`44,456` tris vs. `6,470` Right — `6.9×`) are massively over-tessellated relative to their physical volumes (`31.6–45.9 cm³`).
   - *Phase 1 Mitigation:* Apply controlled, topology-preserving quadric decimation (targeting uniform edge density / ~`200k–350k` total triangles across 76 muscles + 28 contextual bones) followed by `EXT_meshopt_compression` + `KHR_mesh_quantization` (target `.glb` ≤ `6–10 MB`), verifying zero manifold/normal regressions.
3. **Coordinate System & Posture Normalization (DU Dataset):**
   - Native DU coordinates are `mm` in **RAS** offset ~`1.14 m` from origin, with plantar-flexed cadaver feet (from supine freezing).
   - *Phase 1 Mitigation:* Apply strict uniform `0.001` (`mm → m`), `180°` Z rotation (RAS → LPS / glTF `+Y` up, `+Z` anterior), and pelvis/ground-plane centering without distorting anatomical proportions; document supine cadaver foot posture in educational metadata.
4. **Minor Surface Step Artifact & Attachment Overlaps (DU Dataset):**
   - `VHF_Right_Muscle_GastrocnemiusLateral_smooth.stl` shows a slight horizontal cryosection slice-offset crease mid-belly; `33` muscle-muscle pairs and `17` muscle-bone pairs have small residual BVH intersections (`≤ 104` muscle-muscle tri pairs). Both are acceptable for educational visualization without altering anatomical shape.
5. **Licensing Block on Zenodo Pelvic Floor Visualiser:**
   - Cannot be included in Phase 1 or any derivative `.glb` without explicit written CC BY 4.0 (or compatible) geometry license and anatomical provenance documentation from the University of West Bohemia in Pilsen.

---

## 9. Recommendation for Phase 1 (Awaiting Approval)

### Recommended Decision: **GO for University of Denver Lower-Extremity Female Muscular Asset · NO-GO for Zenodo Pelvic Floor Visualiser**

1. **Proceed with University of Denver Visible Human Female (`CC BY 4.0`) as a Scoped Regional Asset:**
   - Build a clean, standalone CC BY 4.0 **`muscular-female-lower-limb.glb`** (never merged with CC BY-SA 4.0 male `muscular.glb` or replacing `skeletal-female.glb`) containing all **76 individually selectable female lower-extremity muscles** plus **28 co-registered DU lower-extremity bones** as subtle contextual skeletal reference.
   - Explicitly label the asset in the UI, manifest, and documentation as **Regional Female Muscular Anatomy — Lower Extremity (Pelvis, Hip, Thigh & Leg, 76 Individual Muscles)** so users clearly understand that trunk, upper-limb, pelvic-floor, and intrinsic foot muscles are not yet covered — matching the exact scientific transparency pattern already established for regional `skeletal-female.glb` (*Pelvis & C1–L6 Vertebral Column*).
   - Preserve full CC BY 4.0 attribution (`Andreassen et al., Scientific Data 2022, DOI: 10.1038/s41597-022-01905-2`, University of Denver Center for Orthopaedic Biomechanics, NIH Visible Human Female, NIH grant `U01 AR072989`) in both `docs/LICENSING_AND_ATTRIBUTION.md` and the user-facing `AnatomyInfoPanel`.
2. **Exclude Zenodo Female Pelvic Floor Visualiser (`17423100`) from Phase 1:**
   - Keep archived strictly in `source-assets/evaluation/female-pelvic-floor-visualiser/` only. Do not extract, convert, or integrate its meshes unless UWB confirms explicit open-content geometry licensing and source provenance in writing.
3. **Hold All Implementation Until Approval:**
   - Female Muscular remains in **Model Pending** status and no production files have been touched. Ready to proceed to **Phase 1 (Blender Normalization, Optimization, GLB Packaging & Regional Female Muscular Integration)** upon your explicit approval.
