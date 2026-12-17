# Muscular System Architecture & Metadata Guide

## 1. 3D Asset Pipeline & Multi-Primitive Handling

- **Asset:** `frontend/public/models/muscular.glb` (`20.6 MB`, Meshopt + KHR_mesh_quantization compressed, CC BY-SA 4.0).
- **Lazy Loading (Performance):** Only `skeletal.glb` (`1.57 MB`) is preloaded on `/anatomy`. `muscular.glb` loads on demand when the user selects **Muscular** or **Combined** mode so initial page load stays fast.
- **Multi-Primitive Group Ownership:** Because individual muscles in `muscular.glb` combine a muscle-belly primitive (`Atlas muscle 1–4`) and a tendon primitive (`Atlas tendon and aponeurosis`) under a parent `THREE.Group` named `region-...`, `MuscularGltfStage` resolves clicks, hovers, highlighting, isolation, and bounding-box camera focus at the **top-level anatomical owner node** (`resolveTopLevelOwner`).
- **Combined Skeletal + Muscular View:** Both `skeletal.glb` and `muscular.glb` normalize to a `1.75 m` standing frame with feet at `Y = 0` and anterior facing `+Z`. When both are mounted together, `context-atlas-c1` and `context-body-of-sternum` inside `muscular.glb` are automatically hidden to prevent z-fighting with the 108 selectable bones of `skeletal.glb`.

---

## 2. Metadata & Reference Verification Policy

- **Schema:** `frontend/src/features/anatomy/types/muscularMetadata.ts`
- **Verified Records:** `frontend/src/features/anatomy/data/muscularMetadata.ts` (**45 canonical muscle/tendon structures = 90 GLB meshes**, grounded in *OpenStax Anatomy and Physiology 2e*, *Terminologia Anatomica TA2*, and *Gray's Anatomy for Students*).
- **Complete 126-Mesh Registry:** `frontend/src/features/anatomy/data/muscularMeshMap.ts` maps all **126 selectable muscle meshes** plus **5 contextual meshes** (`131` GLB top-level nodes total).
- **Pending Review:** The remaining **18 canonical forearm/erector-spinae/small structures (36 GLB meshes)** are honestly marked `indexed-pending-review` so no unverified origins, insertions, or innervations are displayed.
- **Somali Localization:** Every text/list field (`officialName`, `commonName`, `origin`, `insertion`, `mainActions`, `innervation`, `clinicalRelevance`, `description`, `quizExplanation`, `learningObjectives`) uses `LocalizedText` / `LocalizedList` (`{ en, so? }`) with fallback to English until medically reviewed Somali translations are supplied.

---

## 3. Preparing Additional Muscular Assets in Blender (Future Expansion)

The current Z-Anatomy adaptation covers trunk, shoulder, upper limb, gluteal, thigh, and leg muscles, while head/facial/neck muscles (e.g., sternocleidomastoid, masseter, temporalis) and deep visceral-wall muscles (pectoralis minor, internal oblique, transversus abdominis, diaphragm, iliopsoas, sartorius) are excluded or fused into `context-surface-head`.

To add separated head/neck or deep muscular meshes later:
1. Download the master Z-Anatomy `.blend` from https://github.com/Z-Anatomy/Models-of-human-anatomy (CC BY-SA 4.0).
2. Isolate the target muscle collection, keep individual muscle objects unmerged with `.l`/`.r` naming, normalize height to `2.0 m` (or `1.75 m`) with feet at `Y = 0` and anterior facing `+Z`.
3. Export as `.glb` (glTF 2.0 binary) and compress with `gltf-transform optimize --compress meshopt`.
4. Register the new mesh names in `muscularMeshMap.ts` and add verified textbook records to `muscularMetadata.ts`, preserving CC BY-SA 4.0 attribution.
