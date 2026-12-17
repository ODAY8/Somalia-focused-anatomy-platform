# Comparison: Official Marrow Downloads vs. Existing Virtual Anatomy Lab Assets

> **Phase:** Phase B & Phase C Evaluation Only — Zero Existing Assets Modified or Replaced  
> **Audit Date:** 2026-12-17  
> **Preserved Existing Assets:** `skeletal.glb`, `muscular.glb`, `skeletal-female.glb`, and in-development `muscular-female-lower-limb.glb` (DU Visible Human Female, CC BY 4.0)

---

## 1. Executive Comparison Matrix

| Representation & System | Existing Virtual Anatomy Lab Asset | Marrow Download Equivalent | Relationship | Recommended Action |
|---|---|---|---|---|
| **Male Skeletal** | `frontend/public/models/skeletal.glb` (`1.57 MB`, `108` nodes) | `skeletal.lo.b602e2c58d.glb` (`1.57 MB`, `108` nodes) + `7` `.hi` tiles (`3.05 MB`) | **100% BIT-FOR-BIT IDENTICAL** (exact SHA-256 match) | **KEEP `skeletal.glb` as-is** (zero duplication). Optionally add the `7` `.hi` regional tiles later for progressive high-LOD zoom. |
| **Male Muscular** | `frontend/public/models/muscular.glb` (`20.63 MB`, `131` nodes, `126` muscles, 2K PBR fibre textures) | `muscular.lo.1da11560a8.glb` (`2.53 MB`, `245` nodes, `122` IDs) + `8` `.hi` tiles (`7.68 MB`, `245` nodes) | **Same upstream lineage (Z-Anatomy + BodyParts3D), different pipelines** | **DUAL-TRACK / PHASED EVALUATION:** Keep existing `muscular.glb` working today; adopt Marrow `muscular.lo` + `.hi` for **multi-system overlay** (native `1.74 m` frame + `8.2×` smaller + `245` nodes vs `126`!), OR keep `muscular.glb` as an optional high-texture studio Muscular Lab mode until metadata migration completes. |
| **Female Skeletal** | `frontend/public/models/skeletal-female.glb` (`1.36 MB`, `39` nodes, `513,916` tris, **CC BY 4.0**, Draco) | `female-skeletal.lo.b86a9274bd.glb` (`0.40 MB`, `21` nodes, `80,017` tris, **CC BY-SA 4.0**, Meshopt) | **Same HuBMAP HRA v1.5 Visible Human Female source, fundamentally different granularity & coverage** | **DO NOT REPLACE `skeletal-female.glb`.** Retain `skeletal-female.glb` for high-detail Pelvis & individual `C1–L6` Spine study (`CC BY 4.0`); use Marrow `female-skeletal.lo` strictly as the **co-registered Female Multi-System Context Skeleton** (adding femur, patella, tibia, fibula, laryngeal cartilages aligned natively with `female-organs/vascular/nervous/ligaments/skin`). |
| **Female Muscular** | `frontend/public/models/muscular-female-lower-limb.glb` (`5.40 MB`, `128` nodes: `76` muscles + `52` context, **CC BY 4.0**, Draco — DU Visible Human Female) | **NONE** (Marrow provides **0** female muscular GLBs) | **No Marrow equivalent exists** | **KEEP DU VISIBLE HUMAN FEMALE REGIONAL ASSET.** Never substitute male-derived Marrow muscles for female muscular anatomy. |

---

## 2. Detailed Comparison — Male Skeletal

| Metric | Existing `frontend/public/models/skeletal.glb` | Marrow `skeletal.lo.b602e2c58d.glb` | Marrow `skeletal-*.hi` (7 tiles combined) |
|---|---|---|---|
| **SHA-256** | `b602e2c58dbbb504d39aeccde3a7ac72c1b49e340fc68b67f5065ba42340a6c7` | `b602e2c58dbbb504d39aeccde3a7ac72c1b49e340fc68b67f5065ba42340a6c7` | 7 distinct regional hashes |
| **File Size** | `1,574,768` bytes (`1.50 MiB`) | `1,574,768` bytes (`1.50 MiB`) | `3,048,192` bytes (`2.91 MiB`) |
| **Nodes / Meshes** | `108` / `108` (`61` unique `extras.id`) | `108` / `108` (`61` unique `extras.id`) | `108` / `108` (`61` unique `extras.id`, exact partition) |
| **Vertices / Triangles** | `158,344` / `315,729` | `158,344` / `315,729` | `351,342` / `701,877` (`2.22×` detail) |
| **Generator / Compression** | `marrow-pipeline` / Meshopt + Quantization | `marrow-pipeline` / Meshopt + Quantization | `marrow-pipeline` / Meshopt + Quantization |
| **Native Bounding Box (m)** | `[-0.335, 0.009, -0.113]` → `[0.335, 1.705, 0.137]` | `[-0.335, 0.009, -0.113]` → `[0.335, 1.705, 0.137]` | Exact same shared standing frame |
| **License** | CC BY-SA 4.0 | CC BY-SA 4.0 | CC BY-SA 4.0 |

**Conclusion:** Our production `skeletal.glb` **already IS** Marrow's `skeletal.lo.b602e2c58d.glb` down to the last bit. Zero replacement or re-mapping is required, and all 108 entries in `skeletalMeshMap.ts` already use Marrow's canonical `{ id, side }` identifiers!

---

## 3. Detailed Comparison — Male Muscular

| Metric | Existing `frontend/public/models/muscular.glb` (Anatomy Atlas) | Marrow `muscular.lo.1da11560a8.glb` | Marrow `muscular-*.hi` (8 tiles combined) |
|---|---|---|---|
| **Upstream Source** | Z-Anatomy rev `6271cab1422c` + BodyParts3D via `SirwanAfifi/anatomy-atlas` | Z-Anatomy commit `6c7f901` + BodyParts3D via `marrow-pipeline` | Z-Anatomy commit `6c7f901` + BodyParts3D via `marrow-pipeline` |
| **File Size** | **`20,633,668` bytes (`19.68 MiB`)** | **`2,527,896` bytes (`2.41 MiB`)** *(8.2× smaller!)* | `7,679,600` bytes (`7.32 MiB`) *(2.7× smaller!)* |
| **Selectable Nodes / Unique IDs** | `126` muscles + `5` context (`63` anatomical regions) | **`245` nodes (`122` canonical `extras.id` regions — nearly 2× broader coverage!)** | **`245` nodes (`122` canonical `extras.id` regions)** |
| **Vertices / Triangles** | `1,338,686` / `2,246,073` (`240` primitives) | `241,115` / `480,996` | `961,239` / `1,927,098` |
| **Materials & Textures** | `8` PBR materials + `2×` 2K fibre normal & roughness maps (rich visual surface detail) | `1` uniform material (`default` — relies on runtime shader/color assignment) | `1` uniform material (`default`) |
| **Coordinate Height & Frame** | **`2.000 m`** (`Y: 0.000 → 2.000 m`) — requires runtime height normalization to approximate `skeletal.glb` | **`1.671 m`** (`Y: 0.007 → 1.678 m`) — **natively sub-millimeter co-registered** with `skeletal.glb` (`Y: 0.009 → 1.705 m`) and all 6 other Marrow male systems | Exact same native `1.74 m` Marrow standing frame |
| **Granularity Trade-Off** | Splits multi-head muscles into separate heads (e.g., 3 deltoid parts, 3 pectoralis major parts, 3 trapezius parts, 2 biceps brachii heads, 3 triceps heads) with 45 verified textbook profiles & 8 guided tracks already mapped | Groups some multi-head muscles into single canonical IDs (e.g., `deltoid`, `pectoralis-major`, `trapezius`, `biceps-brachii`, `gastrocnemius`), **but** includes **59+ additional anatomical muscles** absent from `muscular.glb` (e.g., facial/mastication, neck/suprahyoid/infrahyoid/scalenes, diaphragm, intercostals, rotator-cuff/deep-hip/pelvic-floor, deep forearm/hand/foot muscles!) | Same 245-node canonical partitioning at 4× mesh resolution |
| **License** | CC BY-SA 4.0 | CC BY-SA 4.0 | CC BY-SA 4.0 |

### Recommendation for Male Muscular
- **Do NOT delete or immediately overwrite `muscular.glb`** because `45` verified textbook profiles (`90` meshes), `9` Muscle Action Learning modules, `8` Muscular Guided Tracks, and all passing `muscular.test.ts` assertions currently bind to `muscular.glb`'s 126 split-head nodes and 2K PBR fibre textures.
- **Recommended Strategy:**
  1. For **Multi-System Male Overlays** (e.g., viewing Skeletal + Muscular + Vascular + Nervous + Organs simultaneously), Marrow `muscular.lo` (+ regional `.hi` upgrade) is **dramatically superior**: `8.2×` smaller (`2.53 MB` vs `20.6 MB`), native sub-millimeter registration with all other Marrow systems (zero scaling hack!), and `122` whole-body canonical IDs covering head, neck, diaphragm, deep back, and extremities.
  2. During a dedicated future migration sprint (after approval), map Marrow's `245` muscular nodes to canonical `MUSCULAR_METADATA_RECORDS` (retaining existing verified profiles and authoring a lightweight runtime procedural muscle-fibre PBR material so Marrow's single `default` material renders with rich clinical myology shading). Until that migration passes full visual & quiz QA, preserve `muscular.glb` untouched.

---

## 4. Detailed Comparison — Female Skeletal (`skeletal-female.glb` vs. Marrow `female-skeletal.lo`)

Both models derive from the **exact same upstream NIH HuBMAP Human Reference Atlas `United, Female v1.5`** (`doi:10.48539/HBM352.BTSQ.586`, Visible Human Female, CC BY 4.0), yet they differ dramatically in anatomical coverage, mesh resolution, node granularity, and licensing:

| Criterion | Existing `frontend/public/models/skeletal-female.glb` | Marrow `female-skeletal.lo.b86a9274bd.glb` | Winner / Impact |
|---|---|---|---|
| **File Size & Compression** | `1,356,072` B (`1.29 MB`), **Draco** (`/draco/` decoder) | `401,928` B (`0.38 MB`), **Meshopt + Quantization** | Marrow is `3.4×` smaller and needs no Draco WASM |
| **License** | **CC BY 4.0** (no ShareAlike!) | **CC BY-SA 4.0** (re-licensed ShareAlike by Marrow) | **Existing asset is more permissive (CC BY 4.0)** |
| **Node / Mesh Count** | **`39` individual meshes** | `21` meshes (`15` unique IDs) | Existing has `1.9×` more granular spine/pelvis nodes |
| **Vertex / Triangle Count** | **`257,278` verts / `513,916` tris** | `39,961` verts / `80,017` tris | **Existing has `6.4×` higher anatomical detail** on pelvis & vertebrae |
| **Pelvis Granularity** | **12 separate hip-bone components** (compact & trabecular ilium, ischium, pubis L/R) + sacrum + coccyx | **2 merged hip bones** (`hip-bone.l@f`, `hip-bone.r@f`) + `sacrum@f` + `coccyx@f` | Existing excels for osteology & compact/spongy detail |
| **Vertebral Column Granularity** | **25 individually selectable vertebrae (`C1`–`C7`, `T1`–`T12`, `L1`–`L6` transitional variant)** | **5 grouped/individual nodes** (`atlas@f`, `axis@f`, merged `cervical-vertebrae@f`, merged `thoracic-vertebrae@f`, merged `lumbar-vertebrae@f`) | **Existing is vastly superior for individual vertebral identification & `L6` variant teaching** |
| **Lower-Limb Bones** | **NONE** | **8 individual lower-limb bones** (`femur.l/r`, `patella.l/r`, `tibia.l/r`, `fibula.l/r`) | **Marrow adds femurs, patellae, tibiae & fibulae!** |
| **Laryngeal Cartilages** | **NONE** | **4 cartilages** (`cricoid-cartilage`, `thyroid-cartilage`, `laryngeal-cartilages.l/r`) | Marrow adds laryngeal reference |
| **Still Missing in BOTH** | Skull, mandible, ribs, sternum, upper limbs, foot bones | Skull, mandible, ribs, sternum, upper limbs, foot bones | Neither is a complete female skeleton (HuBMAP HRA v1.5 limitation) |
| **Multi-System Co-Registration** | Standalone pelvis+spine coordinate frame (`0.765 m` tall) | **Natively co-registered** (`Y: 0.062 → 1.513 m`) with Marrow's `female-organs.lo`, `female-vascular.lo`, `female-nervous.lo`, `female-ligaments.lo`, and `female-skin.lo` | **Marrow is essential for multi-system Female overlays!** |
| **Canonical Compare IDs** | Uses `VH_F_*` names mapped via `femaleSkeletalMeshMap.ts` | Uses exact Marrow `extras: { id, side, body: "f" }` matching Male `skeletal.glb` `1-to-1` (`15/15` IDs!) | Marrow matches Male Compare Mode natively |

### Recommendation for Female Skeletal (Do NOT Replace!)
**Keep BOTH assets for distinct, complementary roles — do NOT delete or overwrite `skeletal-female.glb`:**
1. **Keep `skeletal-female.glb` (CC BY 4.0, 39 meshes, 513k tris)** as the **Female Pelvis & Individual Vertebrae (`C1–L6`) Detail Model** (preserving all 39 mapped nodes, compact/trabecular bone study, the documented `L6` transitional vertebra, `FEMALE_GUIDED_SKELETAL_TRACKS`, and CC BY 4.0 licensing).
2. **Adopt `female-skeletal.lo.b86a9274bd.glb` (CC BY-SA 4.0, 21 meshes, 402 KB)** as the **Female Multi-System Co-Registered Skeletal Layer** whenever the user views Female Organs, Vascular, Nervous, Ligaments, Skin, or Combined Female Systems (so female organs, vessels, brain, and knee ligaments sit accurately inside the female skeleton including femurs, tibiae, fibulae, and patellae!).

---

## 5. Phase C — Female Muscular Gap & Preservation of DU Visible Human Female Asset

- **Confirmed Gap in Marrow:** Auditing all `67` files on `https://marrow.akhan.me/downloads/` confirms that Marrow publishes **zero (`0`) female muscular GLBs**. Its `6` female files cover only `female-skeletal`, `female-organs`, `female-vascular`, `female-nervous`, `female-ligaments`, and `female-skin` (because upstream HuBMAP HRA v1.5 `United, Female` contains no segmented skeletal muscles).
- **Strict Policy:** Male-derived Marrow muscular models (`muscular.lo` and `muscular-*.hi`) must **NEVER** be displayed under the Female representation or mislabeled as female.
- **Preserved Regional Female Muscular Track:** Keep the **University of Denver Visible Human Female Regional Lower-Extremity Muscular Asset** (`CC BY 4.0`, `128` independently identifiable meshes: `76` individual muscles + `28` co-registered DU bones + `16` cartilages + `8` ligaments, built at `frontend/public/models/muscular-female-lower-limb.glb` — `5.15 MB` Draco, SHA-256 `be91993328d5850f5e7f9add8eb28218a8c8269278ae92b7c0de85f0e764ae5c`, `100%` passing Blender round-trip and visual acceptance) under its dedicated **CC BY 4.0 Regional Lower-Extremity** evaluation/validation track, clearly labeled as *Lower Extremity (Pelvis, Hip, Thigh & Leg)* and never merged into CC BY-SA 4.0 Marrow binaries.
