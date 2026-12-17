# Marrow Master Anatomical Asset Inventory

> **Phase:** Evaluation & Architecture Only (No Production Code or GLB Changes Made)  
> **Audit Date:** 2026-12-17  
> **Official Source Catalogue:** https://marrow.akhan.me/downloads/  
> **Official Credits & Licences:** https://marrow.akhan.me/credits/  
> **Local Evaluation Archive:** `source-assets/evaluation/marrow/` (`67` GLB files + [SHA256SUMS.txt](file:///c:/src/projects/medical_system/source-assets/evaluation/marrow/SHA256SUMS.txt))

---

## 1. Executive Catalogue Summary

The complete official Marrow download catalogue was retrieved into `source-assets/evaluation/marrow/` (`67` binary glTF 2.0 `.glb` files totaling **`37,193,040` bytes / `35.47 MiB`**) and audited at the glTF JSON, accessor, node-extras, material, extension, and bounding-box levels.

### Technical Properties Shared Across All 67 Marrow GLBs
- **glTF Generator:** `marrow-pipeline` (glTF `2.0`)
- **Required Extensions:** `EXT_meshopt_compression`, `KHR_mesh_quantization` (zero Draco dependency; decoded cleanly by Three.js `MeshoptDecoder` already bundled in `frontend/`)
- **Material Schema:** Single uncolored clinical material (`default`) per GLB — intended for runtime PBR styling/coloring by anatomical system and selection state in Three.js
- **Canonical Structure Identification (`node.extras`):**
  - Male GLBs: `{ id: "<canonical-kebab-id>", side: "l" | "r" | "m" }` (node names use `<id>.l`, `<id>.r`, or `<id>`)
  - Female GLBs: `{ id: "<canonical-kebab-id>", side: "l" | "r" | "m", body: "f" }` (node names append `@f`, e.g., `hip-bone.l@f`, `uterus@f`)
- **LOD Architecture (Male Only):** Every male system ships **1 whole-body `.lo` GLB** (`0.15–2.53 MB`) plus **2 to 8 regional `.hi` GLB tiles** (`head`, `neck`, `thorax`, `abdomen`, `pelvis`, `back`, `upper-limb`, `lower-limb`). Across all 8 male systems, the disjoint union of `.hi` regional nodes equals the `.lo` whole-body node set with **100% exact parity (`0` missing, `0` duplicated)** while delivering `2.0×` to `5.3×` higher triangle fidelity.
- **Coordinate System:** All 8 male `.lo` GLBs share a single native standing metric coordinate frame (`Y ∈ [0.00, 1.744] m`, centered on `X = 0`, facing `+Z`). All 6 female `.lo` GLBs share a single native HuBMAP standing metric coordinate frame (`Y ∈ [0.00, 1.667] m`, standing on `Y = 0`).

---

## 2. System & Sex Coverage Matrix (Strict Sex Provenance)

> **Scientific Integrity Rule:** Male-derived Z-Anatomy / BodyParts3D geometry is **never** classified or displayed as female. Marrow provides female-derived HuBMAP HRA v1.5 GLBs for **6 of 8** catalogue systems and does **not** provide a female-specific **Muscular** or **Lymphoid** GLB.

| # | Virtual Anatomy Lab System | Marrow System Key | Male Whole-Body (`.lo`) | Male Regional (`.hi`) | Female (`.lo` Only — HuBMAP HRA v1.5) | Female Status & Notes |
|---:|---|---|---|---|---|---|
| 1 | **Skeletal** | `skeletal` | `1` file (`1.57 MB`, `108` nodes, `61` IDs) | `7` tiles (`3.05 MB`, `108` nodes) | `1` file (`0.40 MB`, `21` nodes, `15` IDs) | **Partial female skeleton** (spine groups, pelvis, femur, patella, tibia, fibula, laryngeal cartilages; **no** skull, ribs, sternum, upper limbs, or foot bones). |
| 2 | **Muscular** | `muscular` | `1` file (`2.53 MB`, `245` nodes, `122` IDs) | `8` tiles (`7.68 MB`, `245` nodes) | **NONE (0 files)** | **No female muscular GLB in Marrow.** Keep DU Visible Human Female regional lower-extremity model (`76` muscles, CC BY 4.0) under its own validation track. |
| 3 | **Organs** *(+ Lymphoid)* | `organs` + `lymphoid` | `organs.lo` (`0.86 MB`, `38` nodes, `31` IDs) + `lymphoid.lo` (`0.30 MB`, `21` nodes, `10` IDs) | `6` organs (`1.74 MB`) + `7` lymphoid (`0.49 MB`) | `female-organs.lo` (`0.48 MB`, `32` nodes, `25` IDs); **no** `female-lymphoid` | Includes female reproductive & mammary structures (`uterus`, `cervix`, `vagina`, `ovary`, `uterine-tube`, `breast`, `mammary-gland`) plus `spleen`, `thymus`, `tonsils` (folded into `female-organs.lo`). |
| 4 | **Vascular** | `vascular` | `1` file (`1.29 MB`, `92` nodes, `50` IDs) | `8` tiles (`5.49 MB`, `92` nodes) | `1` file (`0.37 MB`, `28` nodes, `21` IDs) | Heart, heart valves, coronary/cardiac vessels, aorta, venae cavae, pulmonary, carotid, subclavian, renal, hepatic, mesenteric, iliac & trunk/head minor vessels (no distal limb vessels). |
| 5 | **Nervous** | `nervous` | `1` file (`1.42 MB`, `106` nodes, `52` IDs) | `8` tiles (`6.42 MB`, `106` nodes) | `1` file (`0.39 MB`, `37` nodes, `19` IDs) | Complete female CNS (brain lobes, cerebellum, brainstem, thalamus, hypothalamus, basal ganglia, hippocampus, amygdala, spinal cord, CN I–II); no peripheral limb nerves. |
| 6 | **Ligaments & Joints** | `ligaments` | `1` file (`0.48 MB`, `46` nodes, `22` IDs) | `7` tiles (`1.56 MB`, `46` nodes) | `1` file (`0.07 MB`, `10` nodes, `5` IDs) | **Knee region only** (`anterior-cruciate-ligament`, `posterior-cruciate-ligament`, `knee-collateral-ligaments`, `menisci`, `ligaments-lower-limb` bilateral). |
| 7 | **Skin** | `skin` | `1` file (`0.15 MB`, `3` nodes, `1` ID) | `2` tiles (`0.15 MB`, `3` nodes) | `1` file (`0.24 MB`, `1` node, `1` ID) | Whole-body female outer skin shell (`skin@f`, `59,998` tris, height `1.666 m`) co-registered with all 5 other female GLBs. |
| — | **Catalogue Totals** | **8 keys** | **8 files (`8.60 MB`, `659` nodes, `328` IDs)** | **53 files (`26.57 MB`, `659` nodes)** | **6 files (`1.95 MB`, `129` nodes, `86` IDs)** | **67 files total (`37.19 MB` / `35.47 MiB`).** |

---

## 3. Complete 67-File Marrow Asset Inventory

Full 64-character SHA-256 hashes for every file are stored in [source-assets/evaluation/marrow/SHA256SUMS.txt](file:///c:/src/projects/medical_system/source-assets/evaluation/marrow/SHA256SUMS.txt).

| # | Filename | Sex | System | Region | LOD | Size (Bytes) | Nodes | Meshes | Verts | Tris | Unique IDs | SHA-256 (first 16) |
|---:|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---|
| 1 | `female-ligaments.lo.8d714ef0bb.glb` | Female | ligaments | Female body (HuBMAP HRA v1.5) | `.lo` | 66,212 | 10 | 10 | 5,612 | 11,160 | 5 | `8d714ef0bb43f5f8` |
| 2 | `female-nervous.lo.54deb14d3d.glb` | Female | nervous | Female body (HuBMAP HRA v1.5) | `.lo` | 388,496 | 37 | 37 | 35,824 | 66,014 | 19 | `54deb14d3d6099f8` |
| 3 | `female-organs.lo.b62a625bbd.glb` | Female | organs | Female body (HuBMAP HRA v1.5) | `.lo` | 477,576 | 32 | 32 | 46,726 | 87,611 | 25 | `b62a625bbd0ec9bb` |
| 4 | `female-skeletal.lo.b86a9274bd.glb` | Female | skeletal | Female body (HuBMAP HRA v1.5) | `.lo` | 401,928 | 21 | 21 | 39,961 | 80,017 | 15 | `b86a9274bde13c72` |
| 5 | `female-skin.lo.cba38f13ec.glb` | Female | skin | Female body (HuBMAP HRA v1.5) | `.lo` | 243,004 | 1 | 1 | 30,001 | 59,998 | 1 | `cba38f13ec57bf66` |
| 6 | `female-vascular.lo.7f3c51627d.glb` | Female | vascular | Female body (HuBMAP HRA v1.5) | `.lo` | 374,468 | 28 | 28 | 37,344 | 69,626 | 21 | `7f3c51627db14f93` |
| 7 | `ligaments-back.hi.ea4f1f8a81.glb` | Male | ligaments | back | `.hi` | 102,292 | 5 | 5 | 12,028 | 23,888 | 2 | `ea4f1f8a81b61943` |
| 8 | `ligaments-head.hi.891ced5bc9.glb` | Male | ligaments | head | `.hi` | 95,584 | 4 | 4 | 11,728 | 23,486 | 2 | `891ced5bc91a8192` |
| 9 | `ligaments-lower-limb.hi.d451cfc7a5.glb` | Male | ligaments | lower-limb | `.hi` | 401,708 | 16 | 16 | 47,300 | 93,156 | 8 | `d451cfc7a54b479e` |
| 10 | `ligaments-neck.hi.0d2abd6f3b.glb` | Male | ligaments | neck | `.hi` | 24,304 | 1 | 1 | 2,451 | 4,727 | 1 | `0d2abd6f3b2221ac` |
| 11 | `ligaments-pelvis.hi.21f3451249.glb` | Male | ligaments | pelvis | `.hi` | 206,448 | 8 | 8 | 22,283 | 44,310 | 4 | `21f3451249d08238` |
| 12 | `ligaments-thorax.hi.6b6f102d07.glb` | Male | ligaments | thorax | `.hi` | 521,316 | 6 | 6 | 63,296 | 126,072 | 4 | `6b6f102d07535edc` |
| 13 | `ligaments-upper-limb.hi.1ca6e19278.glb` | Male | ligaments | upper-limb | `.hi` | 205,560 | 6 | 6 | 21,904 | 41,656 | 3 | `1ca6e192786523b9` |
| 14 | `ligaments.lo.cba758cb20.glb` | Male | ligaments | whole-body | `.lo` | 480,176 | 46 | 46 | 47,716 | 89,178 | 22 | `cba758cb207c7b83` |
| 15 | `lymphoid-abdomen.hi.7ec057ea7d.glb` | Male | lymphoid | abdomen | `.hi` | 83,968 | 1 | 1 | 10,062 | 19,656 | 1 | `7ec057ea7dcb4e50` |
| 16 | `lymphoid-head.hi.677c97e283.glb` | Male | lymphoid | head | `.hi` | 53,680 | 4 | 4 | 5,848 | 11,424 | 2 | `677c97e28376ecb2` |
| 17 | `lymphoid-lower-limb.hi.74737bd1c3.glb` | Male | lymphoid | lower-limb | `.hi` | 15,344 | 3 | 3 | 1,290 | 2,520 | 1 | `74737bd1c33a0bd6` |
| 18 | `lymphoid-neck.hi.18e7cd9f19.glb` | Male | lymphoid | neck | `.hi` | 44,076 | 3 | 3 | 5,160 | 10,080 | 1 | `18e7cd9f19284bae` |
| 19 | `lymphoid-pelvis.hi.a1e8767ef1.glb` | Male | lymphoid | pelvis | `.hi` | 100,528 | 3 | 3 | 11,782 | 23,016 | 1 | `a1e8767ef19fae74` |
| 20 | `lymphoid-thorax.hi.cdb9144032.glb` | Male | lymphoid | thorax | `.hi` | 231,140 | 5 | 5 | 28,030 | 55,442 | 3 | `cdb9144032721195` |
| 21 | `lymphoid-upper-limb.hi.373b11be29.glb` | Male | lymphoid | upper-limb | `.hi` | 23,964 | 2 | 2 | 2,924 | 5,712 | 1 | `373b11be29200090` |
| 22 | `lymphoid.lo.f7f0fd392c.glb` | Male | lymphoid | whole-body | `.lo` | 302,976 | 21 | 21 | 33,218 | 63,962 | 10 | `f7f0fd392cb80169` |
| 23 | `muscular-abdomen.hi.28948cc1bf.glb` | Male | muscular | abdomen | `.hi` | 895,608 | 10 | 10 | 118,854 | 237,794 | 5 | `28948cc1bf90c07a` |
| 24 | `muscular-back.hi.df78db29dd.glb` | Male | muscular | back | `.hi` | 1,192,248 | 29 | 29 | 147,538 | 294,780 | 14 | `df78db29ddd45652` |
| 25 | `muscular-head.hi.5835d87e5e.glb` | Male | muscular | head | `.hi` | 898,928 | 40 | 40 | 108,452 | 216,784 | 20 | `5835d87e5ed41c92` |
| 26 | `muscular-lower-limb.hi.1288a81579.glb` | Male | muscular | lower-limb | `.hi` | 1,640,420 | 62 | 62 | 210,920 | 422,016 | 31 | `1288a81579078a60` |
| 27 | `muscular-neck.hi.1dc80a11c8.glb` | Male | muscular | neck | `.hi` | 409,716 | 17 | 17 | 48,553 | 101,540 | 8 | `1dc80a11c8f1ccfb` |
| 28 | `muscular-pelvis.hi.0aa32a6d7e.glb` | Male | muscular | pelvis | `.hi` | 329,892 | 18 | 18 | 37,898 | 75,732 | 9 | `0aa32a6d7e10ad6e` |
| 29 | `muscular-thorax.hi.2de3c52360.glb` | Male | muscular | thorax | `.hi` | 1,368,380 | 11 | 11 | 176,426 | 353,412 | 6 | `2de3c5236017ab8e` |
| 30 | `muscular-upper-limb.hi.051bd58a72.glb` | Male | muscular | upper-limb | `.hi` | 944,408 | 58 | 58 | 112,598 | 225,040 | 29 | `051bd58a724e2eb5` |
| 31 | `muscular.lo.1da11560a8.glb` | Male | muscular | whole-body | `.lo` | 2,527,896 | 245 | 245 | 241,115 | 480,996 | 122 | `1da11560a8d6e77a` |
| 32 | `nervous-abdomen.hi.81927503f1.glb` | Male | nervous | abdomen | `.hi` | 47,576 | 2 | 2 | 5,188 | 10,136 | 1 | `81927503f1e1d109` |
| 33 | `nervous-back.hi.5999c575c2.glb` | Male | nervous | back | `.hi` | 387,880 | 5 | 5 | 47,276 | 92,411 | 3 | `5999c575c272915a` |
| 34 | `nervous-head.hi.ee15daae64.glb` | Male | nervous | head | `.hi` | 3,357,188 | 58 | 58 | 376,760 | 757,057 | 28 | `ee15daae644f416c` |
| 35 | `nervous-lower-limb.hi.70627ab93b.glb` | Male | nervous | lower-limb | `.hi` | 519,608 | 11 | 11 | 62,641 | 122,564 | 5 | `70627ab93b88dddf` |
| 36 | `nervous-neck.hi.2462a78dc3.glb` | Male | nervous | neck | `.hi` | 112,912 | 3 | 3 | 12,913 | 24,983 | 2 | `2462a78dc3b8f971` |
| 37 | `nervous-pelvis.hi.b4c46d8d2d.glb` | Male | nervous | pelvis | `.hi` | 233,940 | 6 | 6 | 27,556 | 53,908 | 3 | `b4c46d8d2da3886a` |
| 38 | `nervous-thorax.hi.7ef9658e2a.glb` | Male | nervous | thorax | `.hi` | 1,192,752 | 11 | 11 | 147,977 | 291,427 | 6 | `7ef9658e2aa17734` |
| 39 | `nervous-upper-limb.hi.fea98297a7.glb` | Male | nervous | upper-limb | `.hi` | 563,552 | 10 | 10 | 68,212 | 134,508 | 5 | `fea98297a73ac7ec` |
| 40 | `nervous.lo.b84fc321b7.glb` | Male | nervous | whole-body | `.lo` | 1,421,112 | 106 | 106 | 145,863 | 278,113 | 52 | `b84fc321b7c4c82f` |
| 41 | `organs-abdomen.hi.13933a38d3.glb` | Male | organs | abdomen | `.hi` | 833,424 | 11 | 11 | 103,178 | 205,012 | 8 | `13933a38d3e9d1cd` |
| 42 | `organs-head.hi.ca227f66a7.glb` | Male | organs | head | `.hi` | 121,004 | 7 | 7 | 12,421 | 24,698 | 6 | `ca227f66a73d3b51` |
| 43 | `organs-lower-limb.hi.0bec46f393.glb` | Male | organs | lower-limb | `.hi` | 51,172 | 4 | 4 | 4,870 | 9,695 | 3 | `0bec46f393d59c17` |
| 44 | `organs-neck.hi.cf1722dadf.glb` | Male | organs | neck | `.hi` | 36,416 | 4 | 4 | 3,216 | 6,488 | 3 | `cf1722dadfabf6a9` |
| 45 | `organs-pelvis.hi.2735371e6c.glb` | Male | organs | pelvis | `.hi` | 338,560 | 6 | 6 | 39,264 | 78,442 | 5 | `2735371e6c53c435` |
| 46 | `organs-thorax.hi.ee0a0563ef.glb` | Male | organs | thorax | `.hi` | 363,412 | 6 | 6 | 43,112 | 85,822 | 6 | `ee0a0563ef1fd405` |
| 47 | `organs.lo.b0eea96f94.glb` | Male | organs | whole-body | `.lo` | 860,620 | 38 | 38 | 93,264 | 184,533 | 31 | `b0eea96f94842e9e` |
| 48 | `skeletal-back.hi.9e4ce5ef8c.glb` | Male | skeletal | back | `.hi` | 201,356 | 2 | 2 | 22,157 | 44,373 | 2 | `9e4ce5ef8c5a7a42` |
| 49 | `skeletal-head.hi.65093c6f6b.glb` | Male | skeletal | head | `.hi` | 835,268 | 31 | 31 | 95,258 | 190,277 | 17 | `65093c6f6bbfb1d6` |
| 50 | `skeletal-lower-limb.hi.90e938b12c.glb` | Male | skeletal | lower-limb | `.hi` | 229,684 | 28 | 28 | 23,718 | 47,180 | 14 | `90e938b12cb53495` |
| 51 | `skeletal-neck.hi.83adc1c20a.glb` | Male | skeletal | neck | `.hi` | 157,212 | 8 | 8 | 15,602 | 31,238 | 7 | `83adc1c20a17d4e0` |
| 52 | `skeletal-pelvis.hi.1e6cc681d0.glb` | Male | skeletal | pelvis | `.hi` | 96,632 | 4 | 4 | 10,184 | 20,418 | 3 | `1e6cc681d0d6ccb0` |
| 53 | `skeletal-thorax.hi.ecb69defd8.glb` | Male | skeletal | thorax | `.hi` | 1,126,420 | 5 | 5 | 137,449 | 274,707 | 3 | `ecb69defd894c122` |
| 54 | `skeletal-upper-limb.hi.99056f6f8f.glb` | Male | skeletal | upper-limb | `.hi` | 401,620 | 30 | 30 | 46,974 | 93,684 | 15 | `99056f6f8f399cb4` |
| 55 | `skeletal.lo.b602e2c58d.glb` | Male | skeletal | whole-body | `.lo` | 1,574,768 | 108 | 108 | 158,344 | 315,729 | 61 | `b602e2c58dbbb504` |
| 56 | `skin-pelvis.hi.9dffcfd489.glb` | Male | skin | pelvis | `.hi` | 125,792 | 2 | 2 | 12,872 | 28,927 | 1 | `9dffcfd489317103` |
| 57 | `skin-thorax.hi.c67130ae2b.glb` | Male | skin | thorax | `.hi` | 23,044 | 1 | 1 | 2,336 | 4,510 | 1 | `c67130ae2b97744a` |
| 58 | `skin.lo.617a473af0.glb` | Male | skin | whole-body | `.lo` | 147,868 | 3 | 3 | 15,208 | 33,437 | 1 | `617a473af08bf374` |
| 59 | `vascular-abdomen.hi.28b01abb46.glb` | Male | vascular | abdomen | `.hi` | 436,972 | 9 | 9 | 49,901 | 96,310 | 5 | `28b01abb469e4da9` |
| 60 | `vascular-back.hi.17a77211d0.glb` | Male | vascular | back | `.hi` | 37,672 | 2 | 2 | 3,964 | 7,742 | 1 | `17a77211d0fb9099` |
| 61 | `vascular-head.hi.7a36386d6b.glb` | Male | vascular | head | `.hi` | 2,061,608 | 15 | 15 | 249,821 | 487,674 | 7 | `7a36386d6ba229d2` |
| 62 | `vascular-lower-limb.hi.d676adb87c.glb` | Male | vascular | lower-limb | `.hi` | 709,272 | 17 | 17 | 84,487 | 162,492 | 8 | `d676adb87c292b1c` |
| 63 | `vascular-neck.hi.dbe0736497.glb` | Male | vascular | neck | `.hi` | 84,972 | 7 | 7 | 8,648 | 16,700 | 4 | `dbe07364972778e9` |
| 64 | `vascular-pelvis.hi.9c82e0c792.glb` | Male | vascular | pelvis | `.hi` | 339,452 | 7 | 7 | 39,611 | 75,540 | 3 | `9c82e0c7926a7fc5` |
| 65 | `vascular-thorax.hi.7c2bc8f922.glb` | Male | vascular | thorax | `.hi` | 1,295,988 | 19 | 19 | 148,418 | 286,244 | 16 | `7c2bc8f922d52429` |
| 66 | `vascular-upper-limb.hi.0b6db565e7.glb` | Male | vascular | upper-limb | `.hi` | 523,092 | 16 | 16 | 61,027 | 118,214 | 8 | `0b6db565e7ecdbe9` |
| 67 | `vascular.lo.88057c03a7.glb` | Male | vascular | whole-body | `.lo` | 1,290,976 | 92 | 92 | 138,802 | 234,280 | 50 | `88057c03a79360b0` |

---

## 4. Complete Canonical Structure IDs by System

### 4.1 Male Whole-Body Systems (`659` Nodes, `328` Unique Canonical IDs)

- **Skeletal (`108` nodes, `61` IDs):** `atlas`, `axis`, `calcaneus`, `capitate-bone`, `cervical-vertebrae`, `clavicle`, `coccyx`, `costal-cartilages`, `cricoid-cartilage`, `cuboid-bone`, `ethmoid-bone`, `femur`, `fibula`, `frontal-bone`, `hamate-bone`, `hip-bone`, `humerus`, `hyoid-bone`, `inferior-nasal-concha-bone`, `intermediate-cuneiform-bone`, `lacrimal-bone`, `laryngeal-cartilages`, `lateral-cuneiform-bone`, `lumbar-vertebrae`, `lunate-bone`, `mandible`, `maxilla`, `medial-cuneiform-bone`, `metacarpals`, `metatarsals`, `nasal-bone`, `nasal-cartilages`, `navicular-bone`, `occipital-bone`, `ossicles`, `palatine-bone`, `parietal-bone`, `patella`, `phalanges-of-foot`, `phalanges-of-hand`, `pisiform-bone`, `radius`, `ribs`, `sacrum`, `scaphoid-bone`, `scapula`, `sesamoid-bones-of-foot`, `sphenoid-bone`, `sternum`, `talus`, `teeth`, `temporal-bone`, `thoracic-vertebrae`, `thyroid-cartilage`, `tibia`, `trapezium-bone`, `trapezoid-bone`, `triquetrum-bone`, `ulna`, `vomer`, `zygomatic-bone`.
- **Muscular (`245` nodes, `122` IDs):** `abductor-hallucis`, `abductor-pollicis-longus`, `adductor-brevis`, `adductor-longus`, `adductor-magnus`, `adductor-minimus`, `adductor-pollicis`, `anconeus`, `biceps-brachii`, `biceps-femoris`, `brachialis`, `brachioradialis`, `bucinator`, `calcaneal-tendon`, `coracobrachialis`, `deltoid`, `diaphragm`, `digastric`, `erector-spinae`, `extensor-carpi-radialis-brevis`, `extensor-carpi-radialis-longus`, `extensor-carpi-ulnaris`, `extensor-digiti-minimi`, `extensor-digitorum`, `extensor-digitorum-longus`, `extensor-hallucis-longus`, `extensor-indicis`, `extensor-pollicis-brevis`, `extensor-pollicis-longus`, `external-abdominal-oblique`, `extra-ocular-muscles`, `facial-expression-muscles`, `fibularis-brevis`, `fibularis-longus`, `fibularis-tertius`, `flexor-carpi-radialis`, `flexor-carpi-ulnaris`, `flexor-digitorum-longus`, `flexor-digitorum-profundus`, `flexor-digitorum-superficialis`, `flexor-hallucis-longus`, `flexor-pollicis-longus`, `frontalis`, `gastrocnemius`, `gemelli-and-obturators`, `gluteus-maximus`, `gluteus-medius`, `gluteus-minimus`, `gracilis`, `hypothenar-muscles`, `iliacus`, `iliotibial-tract`, `infrahyoid-muscles`, `infraspinatus`, `inguinal-ligament`, `intercostal-muscles`, `internal-abdominal-oblique`, `laryngeal-muscles`, `lateral-pterygoid`, `latissimus-dorsi`, `levator-scapulae`, `longus-capitis`, `longus-colli`, `masseter`, `medial-pterygoid`, `occipitalis`, `orbicularis-oculi`, `orbicularis-oris`, `palmaris-longus`, `pectineus`, `pectoralis-major`, `pectoralis-minor`, `pelvic-floor`, `pharyngeal-constrictors`, `piriformis`, `plantaris`, `platysma`, `popliteus`, `pronator-quadratus`, `pronator-teres`, `psoas-major`, `pyramidalis`, `quadratus-lumborum`, `rectus-abdominis`, `rectus-anterior-capitis`, `rectus-femoris`, `rectus-lateralis-capitis`, `rhomboids`, `sartorius`, `scalenes`, `semimembranosus`, `semitendinosus`, `serratus-anterior`, `serratus-posterior`, `small-deep-back-muscles`, `small-muscles-of-foot`, `small-muscles-of-hand`, `soleus`, `splenius-capitis`, `splenius-colli`, `sternocleidomastoid`, `subclavius`, `suboccipital-muscles`, `subscapularis`, `supinator`, `suprahyoid-muscles`, `supraspinatus`, `temporalis`, `teres-major`, `teres-minor`, `thenar-muscles`, `tibialis-anterior`, `tibialis-posterior`, `tongue-muscles`, `transversospinales`, `transversus-abdominis`, `trapezius`, `triceps-brachii`, `vastus-intermedius`, `vastus-lateralis`, `vastus-medialis`, `zygomaticus-major`.
- **Organs (`38` nodes, `31` IDs):** `adrenal-gland`, `bronchi`, `colon`, `duodenum`, `epiglottis`, `gallbladder`, `kidney`, `liver`, `lungs`, `male-reproductive-ducts`, `oesophagus`, `omentum`, `pancreas`, `parathyroid-glands`, `penis`, `pharynx`, `pineal-gland`, `pituitary-gland`, `prostate`, `salivary-glands`, `small-intestine`, `soft-palate`, `stomach`, `testis`, `thyroid-gland`, `tongue`, `trachea`, `ureter`, `urethra`, `urinary-bladder`, `vermiform-appendix`.
- **Lymphoid (`21` nodes, `10` IDs; grouped under Organs in Marrow UI):** `lymph-nodes-abdomen`, `lymph-nodes-head`, `lymph-nodes-lower-limb`, `lymph-nodes-neck`, `lymph-nodes-pelvis`, `lymph-nodes-thorax`, `lymph-nodes-upper-limb`, `spleen`, `thymus`, `tonsils`.
- **Vascular (`92` nodes, `50` IDs):** `aorta`, `axillary-artery`, `azygos-vein`, `basilic-vein`, `brachial-artery`, `brachiocephalic-veins`, `cardiac-veins`, `carotid-arteries`, `cephalic-vein`, `cerebral-arteries`, `coeliac-trunk`, `coronary-arteries`, `dorsalis-pedis-artery`, `dural-venous-sinuses`, `facial-artery`, `femoral-artery`, `femoral-vein`, `great-saphenous-vein`, `heart`, `heart-valves`, `hepatic-portal-vein`, `hepatic-veins`, `iliac-arteries`, `iliac-veins`, `inferior-vena-cava`, `jugular-veins`, `median-cubital-vein`, `mesenteric-arteries`, `minor-vessels-abdomen`, `minor-vessels-back`, `minor-vessels-head`, `minor-vessels-lower-limb`, `minor-vessels-neck`, `minor-vessels-pelvis`, `minor-vessels-thorax`, `minor-vessels-upper-limb`, `palmar-arches`, `popliteal-artery`, `pulmonary-arteries`, `pulmonary-veins`, `radial-artery`, `renal-vessels`, `small-saphenous-vein`, `subclavian-arteries`, `subclavian-veins`, `superficial-temporal-artery`, `superior-vena-cava`, `tibial-arteries`, `ulnar-artery`, `vertebral-artery`.
- **Nervous (`106` nodes, `52` IDs):** `abducens-nerve`, `accessory-nerve`, `amygdala`, `axillary-nerve`, `basal-ganglia`, `brachial-plexus`, `cerebellum`, `cerebral-white-matter`, `common-fibular-nerve`, `eye`, `facial-nerve`, `femoral-nerve`, `frontal-lobe`, `glossopharyngeal-nerve`, `hippocampus`, `hypoglossal-nerve`, `hypothalamus`, `insula`, `intercostal-nerves`, `lacrimal-apparatus`, `limbic-lobe`, `median-nerve`, `medulla-oblongata`, `midbrain`, `minor-nerves-abdomen`, `minor-nerves-back`, `minor-nerves-lower-limb`, `minor-nerves-pelvis`, `minor-nerves-thorax`, `minor-nerves-upper-limb`, `musculocutaneous-nerve`, `obturator-nerve`, `occipital-lobe`, `oculomotor-nerve`, `olfactory-nerve`, `optic-nerve`, `parietal-lobe`, `pons`, `pudendal-nerve`, `radial-nerve`, `sciatic-nerve`, `spinal-cord`, `spinal-nerve-roots`, `sympathetic-trunk`, `temporal-lobe`, `thalamus`, `tibial-nerve`, `trigeminal-nerve`, `trochlear-nerve`, `ulnar-nerve`, `vagus-nerve`, `vestibulocochlear-nerve`.
- **Ligaments & Joints (`46` nodes, `22` IDs):** `ankle-ligaments`, `anterior-cruciate-ligament`, `elbow-joint-capsule`, `hip-joint-capsule`, `intercostal-membranes`, `interosseous-membranes`, `intervertebral-discs`, `knee-collateral-ligaments`, `knee-joint-capsule`, `laryngeal-ligaments`, `ligaments-back`, `ligaments-lower-limb`, `ligaments-pelvis`, `ligaments-thorax`, `ligaments-upper-limb`, `menisci`, `posterior-cruciate-ligament`, `pubic-symphysis`, `sacral-ligaments`, `shoulder-joint-capsule`, `spinal-ligaments`, `temporomandibular-joint`.
- **Skin (`3` nodes, `1` ID):** `skin` (`skin.l`, `skin`, `skin.r`).

### 4.2 Female Systems (`129` Nodes, `86` Unique Canonical IDs — HuBMAP HRA v1.5)

- **Female Skeletal (`21` nodes, `15` IDs — 100% overlap with Male IDs):** `atlas`, `axis`, `cervical-vertebrae`, `coccyx`, `cricoid-cartilage`, `femur`, `fibula`, `hip-bone`, `laryngeal-cartilages`, `lumbar-vertebrae`, `patella`, `sacrum`, `thoracic-vertebrae`, `thyroid-cartilage`, `tibia`.
- **Female Muscular:** **NONE** (`0` files, `0` nodes).
- **Female Organs (`32` nodes, `25` IDs — `15` shared with male `organs` + `3` shared with male `lymphoid` + `7` female-specific):** `breast`, `bronchi`, `cervix`, `colon`, `duodenum`, `epiglottis`, `gallbladder`, `kidney`, `liver`, `lungs`, `mammary-gland`, `ovary`, `pancreas`, `pineal-gland`, `small-intestine`, `spleen`, `thymus`, `tonsils`, `trachea`, `ureter`, `urinary-bladder`, `uterine-tube`, `uterus`, `vagina`, `vermiform-appendix`.
- **Female Vascular (`28` nodes, `21` IDs — 100% overlap with Male IDs):** `aorta`, `cardiac-veins`, `carotid-arteries`, `coeliac-trunk`, `coronary-arteries`, `heart`, `heart-valves`, `hepatic-portal-vein`, `hepatic-veins`, `iliac-veins`, `inferior-vena-cava`, `mesenteric-arteries`, `minor-vessels-abdomen`, `minor-vessels-head`, `minor-vessels-pelvis`, `minor-vessels-thorax`, `pulmonary-arteries`, `pulmonary-veins`, `renal-vessels`, `subclavian-arteries`, `superior-vena-cava`.
- **Female Nervous (`37` nodes, `19` IDs — 100% overlap with Male IDs):** `amygdala`, `basal-ganglia`, `cerebellum`, `cerebral-white-matter`, `frontal-lobe`, `hippocampus`, `hypothalamus`, `insula`, `limbic-lobe`, `medulla-oblongata`, `midbrain`, `occipital-lobe`, `olfactory-nerve`, `optic-nerve`, `parietal-lobe`, `pons`, `spinal-cord`, `temporal-lobe`, `thalamus`.
- **Female Ligaments & Joints (`10` nodes, `5` IDs — 100% overlap with Male IDs):** `anterior-cruciate-ligament`, `knee-collateral-ligaments`, `ligaments-lower-limb`, `menisci`, `posterior-cruciate-ligament`.
- **Female Skin (`1` node, `1` ID — 100% overlap with Male IDs):** `skin` (`skin@f`).

---

## 5. Native 3D Bounding Boxes & Shared Coordinate Frames (Meters, glTF Y-Up)

| GLB File | Sex Frame | Min XYZ (m) | Max XYZ (m) | Size W×H×D (m) | Native Alignment |
|---|---|---|---|---|---|
| `skin.lo.617a473af0.glb` | Male | `[-0.340, 0.000, -0.148]` | `[0.340, 1.743, 0.146]` | `0.680 × 1.744 × 0.294` | Master Male frame |
| `skeletal.lo.b602e2c58d.glb` | Male | `[-0.335, 0.009, -0.113]` | `[0.335, 1.705, 0.137]` | `0.669 × 1.696 × 0.250` | Exact native match |
| `muscular.lo.1da11560a8.glb` | Male | `[-0.330, 0.007, -0.130]` | `[0.330, 1.678, 0.128]` | `0.660 × 1.671 × 0.259` | Exact native match |
| `vascular.lo.88057c03a7.glb` | Male | `[-0.332, 0.004, -0.113]` | `[0.332, 1.702, 0.136]` | `0.664 × 1.698 × 0.249` | Exact native match |
| `nervous.lo.b84fc321b7.glb` | Male | `[-0.334, 0.007, -0.112]` | `[0.334, 1.699, 0.130]` | `0.668 × 1.692 × 0.243` | Exact native match |
| `ligaments.lo.cba758cb20.glb` | Male | `[-0.331, 0.009, -0.102]` | `[0.331, 1.587, 0.129]` | `0.662 × 1.579 × 0.231` | Exact native match |
| `lymphoid.lo.f7f0fd392c.glb` | Male | `[-0.226, -0.001, -0.093]` | `[0.226, 1.593, 0.103]` | `0.452 × 1.594 × 0.196` | Exact native match |
| `organs.lo.b0eea96f94.glb` | Male | `[-0.131, 0.727, -0.083]` | `[0.130, 1.620, 0.106]` | `0.261 × 0.893 × 0.190` | Exact native match (trunk elevation `Y ≥ 0.727 m`) |
| `female-skin.lo.cba38f13ec.glb` | Female | `[-0.490, 0.000, -0.223]` | `[0.478, 1.667, 0.107]` | `0.967 × 1.666 × 0.329` | Master Female frame (HuBMAP HRA v1.5) |
| `female-skeletal.lo.b86a9274bd.glb` | Female | `[-0.190, 0.062, -0.183]` | `[0.169, 1.513, 0.000]` | `0.360 × 1.451 × 0.183` | Exact native match |
| `female-organs.lo.b62a625bbd.glb` | Female | `[-0.150, 0.743, -0.156]` | `[0.138, 1.576, 0.089]` | `0.288 × 0.834 × 0.246` | Exact native match |
| `female-vascular.lo.7f3c51627d.glb` | Female | `[-0.090, 0.779, -0.151]` | `[0.108, 1.578, 0.034]` | `0.197 × 0.799 × 0.185` | Exact native match |
| `female-nervous.lo.54deb14d3d.glb` | Female | `[-0.074, 1.097, -0.148]` | `[0.062, 1.652, 0.019]` | `0.136 × 0.555 × 0.167` | Exact native match |
| `female-ligaments.lo.8d714ef0bb.glb` | Female | `[-0.189, 0.338, -0.120]` | `[0.168, 0.453, -0.014]` | `0.357 × 0.115 × 0.106` | Exact native match (knee elevation `Y ≈ 0.40 m`) |
