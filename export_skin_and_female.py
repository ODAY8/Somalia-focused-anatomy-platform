import bpy
import os
import re
import json
import mathutils

WORKSPACE = r"c:\src\projects\medical_system"
FEMALE_RAW_PATH = os.path.join(WORKSPACE, "female_reproductive_and_urinary_systems.glb")
MALE_DIR = os.path.join(WORKSPACE, "public", "models", "male")
FEMALE_DIR = os.path.join(WORKSPACE, "public", "models", "female")
DATA_DIR = os.path.join(WORKSPACE, "public", "data")

os.makedirs(MALE_DIR, exist_ok=True)
os.makedirs(FEMALE_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

EXCLUDE_PATTERNS = ("-txt", ".t", ".j", ".g", "-profile", "-labels", "_label")

MALE_ONLY_AND_REPLACED_ORGANS = {
    # Male genital system
    "Testis.r", "Testis.l",
    "Epididymis.r", "Epididymis.l",
    "Ductus deferens.l", "Ductus deferens.r",
    "Seminal gland.r", "Seminal gland.l",
    "Prostate",
    "Ejaculatory duct.l", "Ejaculatory duct.r",
    "Glans penis",
    "Corpus cavernosum of penis",
    "Corpus spongiosum of penis",
    # Urinary & adrenal structures replaced by female_reproductive_and_urinary_systems.glb
    "Kidney.l", "Kidney.r",
    "Urinary bladder", "Urethra",
    "Renal pelvis.l", "Renal pelvis.r",
    "Ureter.l", "Ureter.r",
    "Suprarenal gland.l", "Suprarenal gland.r",
}

FEMALE_ORGAN_RENAME = {
    "Object_3":  ("Uterus", "Uterus", "Midline"),
    "Object_28": ("Uterine tube.l", "Uterine tube", "Left"),
    "Object_29": ("Uterine tube.r", "Uterine tube", "Right"),
    "Object_30": ("Ligament of ovary", "Ligament of ovary", "Midline"),
    "Object_31": ("Ovary", "Ovary", "Midline"),
    "Object_16": ("Urinary bladder (Female)", "Urinary bladder", "Midline"),
    "Object_32": ("Suprarenal gland.l (Female)", "Suprarenal gland", "Left"),
    "Object_33": ("Suprarenal gland.r (Female)", "Suprarenal gland", "Right"),
    "Object_34": ("Kidneys (Female)", "Kidney", "Midline"),
    "Object_35": ("Ureters (Female)", "Ureter", "Midline"),
}

FEMALE_SKIN_OBJ = "Object_2"
FEMALE_PELVIS_REFS = {"Object_17", "Object_18", "Object_19", "Object_20"}

def is_anatomical_object(obj):
    if obj.type not in {"MESH", "CURVE", "SURFACE", "META"}:
        return False
    for pat in EXCLUDE_PATTERNS:
        if pat in obj.name:
            return False
    return True

def enable_all_layer_collections(layer_col):
    layer_col.exclude = False
    layer_col.hide_viewport = False
    for child in layer_col.children:
        enable_all_layer_collections(child)

def unhide_collection_tree(col):
    col.hide_viewport = False
    col.hide_render = False
    for child in col.children:
        unhide_collection_tree(child)

def clean_base_name(name):
    base = re.sub(r"\.\d{3}$", "", name.strip())
    if base.endswith((".r", ".l", ".R", ".L")):
        base = base[:-2]
    return base.strip()

def detect_side(name):
    n = re.sub(r"\.\d{3}$", "", name.strip())
    if n.endswith((".l", ".L")):
        return "Left"
    if n.endswith((".r", ".R")):
        return "Right"
    return "Midline"

def bbox_world_blender(objs):
    mn = [float("inf")] * 3
    mx = [float("-inf")] * 3
    for o in objs:
        if not o.bound_box:
            continue
        for c in o.bound_box:
            v = o.matrix_world @ mathutils.Vector(c)
            mn[0] = min(mn[0], v.x); mn[1] = min(mn[1], v.y); mn[2] = min(mn[2], v.z)
            mx[0] = max(mx[0], v.x); mx[1] = max(mx[1], v.y); mx[2] = max(mx[2], v.z)
    if mn[0] == float("inf"):
        return None
    return {
        "min": mn,
        "max": mx,
        "size": [mx[i] - mn[i] for i in range(3)],
        "center": [(mn[i] + mx[i]) / 2.0 for i in range(3)],
    }

def gltf_center_of(obj):
    if not obj.bound_box:
        return [0.0, 0.0, 0.0]
    corners = [obj.matrix_world @ mathutils.Vector(c) for c in obj.bound_box]
    cx = sum(v.x for v in corners) / 8.0
    cy = sum(v.y for v in corners) / 8.0
    cz = sum(v.z for v in corners) / 8.0
    return [round(cx, 4), round(cz, 4), round(-cy, 4)]

def normalize_materials_for_gltf(materials=None):
    mats = materials if materials is not None else bpy.data.materials
    count = 0
    for mat in mats:
        if not mat:
            continue
        color = list(mat.diffuse_color) if hasattr(mat, "diffuse_color") else [0.8, 0.72, 0.66, 1.0]
        roughness = getattr(mat, "roughness", 0.5)

        if mat.use_nodes and mat.node_tree:
            for node in mat.node_tree.nodes:
                if node.type == 'BSDF_PRINCIPLED':
                    bc = node.inputs.get("Base Color")
                    if bc and not bc.is_linked:
                        c = list(bc.default_value)
                        if not (abs(c[0] - 0.8) < 0.01 and abs(c[1] - 0.8) < 0.01 and abs(c[2] - 0.8) < 0.01):
                            color = c
                    r_in = node.inputs.get("Roughness")
                    if r_in and not r_in.is_linked:
                        roughness = float(r_in.default_value)
                    break
                elif node.type == 'GROUP':
                    for sock_name in ("Base Color", "Color", "Color 1", "Diffuse"):
                        inp = node.inputs.get(sock_name)
                        if inp and not inp.is_linked and hasattr(inp, "default_value") and len(inp.default_value) == 4:
                            c = list(inp.default_value)
                            if not (abs(c[0] - 0.8) < 0.01 and abs(c[1] - 0.8) < 0.01 and abs(c[2] - 0.8) < 0.01):
                                color = c
                                break

        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.inputs["Base Color"].default_value = (color[0], color[1], color[2], 1.0)
        bsdf.inputs["Roughness"].default_value = max(0.25, min(0.85, roughness))
        if "Metallic" in bsdf.inputs:
            bsdf.inputs["Metallic"].default_value = 0.02
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        count += 1
    print(f"Normalized {count} materials for glTF export.")

def export_selected_draco(filepath):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_materials='EXPORT',
        export_normals=True,
        export_texcoords=False,
        export_colors=False,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
    )
    size_mb = os.path.getsize(filepath) / (1024 * 1024)
    print(f"  Exported {filepath} ({size_mb:.2f} MB)")

# 1. Enable all collections & normalize Startup.blend materials
enable_all_layer_collections(bpy.context.view_layer.layer_collection)
normalize_materials_for_gltf()

# Compute Z-Anatomy reference bounds (Pelvis + Body height)
pelvis_objs = [
    bpy.data.objects[n]
    for n in ("Hip bone.r", "Hip bone.l", "Sacrum", "Coccyx")
    if n in bpy.data.objects
]
z_pelvis_bb = bbox_world_blender(pelvis_objs)
print("Z-Anatomy pelvis bbox:", z_pelvis_bb)

regions_col = bpy.data.collections.get("9: Regions of human body")
unhide_collection_tree(regions_col)
male_skin_objs = [
    o for o in regions_col.all_objects
    if is_anatomical_object(o) and o.type == 'MESH' and not o.name.endswith(".i")
]
z_body_bb = bbox_world_blender(male_skin_objs)
print(f"Z-Anatomy male skin ('9: Regions of human body'): {len(male_skin_objs)} meshes, bbox={z_body_bb}")

# 2. Export public/models/male/skin.glb
new_objects_meta = {}
bpy.ops.object.select_all(action='DESELECT')
for obj in male_skin_objs:
    obj.hide_viewport = False
    obj.hide_render = False
    obj.hide_set(False)
    obj.select_set(True)
    new_objects_meta[obj.name] = {
        "name": obj.name,
        "baseName": clean_base_name(obj.name),
        "system": "skin",
        "side": detect_side(obj.name),
        "center": gltf_center_of(obj),
    }

male_skin_out = os.path.join(MALE_DIR, "skin.glb")
print(f"\nExporting Male Skin ({len(male_skin_objs)} meshes)...")
export_selected_draco(male_skin_out)

# 3. Import female_reproductive_and_urinary_systems.glb into the scene
print(f"\nImporting {FEMALE_RAW_PATH}...")
before_objs = set(bpy.data.objects)
before_mats = set(bpy.data.materials)
bpy.ops.import_scene.gltf(filepath=FEMALE_RAW_PATH)
bpy.context.view_layer.update()

imported_objs = [o for o in bpy.data.objects if o not in before_objs]
imported_mats = [m for m in bpy.data.materials if m not in before_mats]
print(f"Imported {len(imported_objs)} objects and {len(imported_mats)} materials.")

# Normalize newly imported materials cleanly (keeping skin & organ colors)
normalize_materials_for_gltf(imported_mats)

# Find female skin & pelvis reference objects in imported set
by_name = {o.name: o for o in imported_objs}
female_skin = by_name.get(FEMALE_SKIN_OBJ)
female_pelvis_objs = [by_name[n] for n in FEMALE_PELVIS_REFS if n in by_name]

if not female_skin or not female_pelvis_objs:
    raise RuntimeError("Could not find expected skin or pelvis reference objects in female_reproductive_and_urinary_systems.glb")

f_skin_bb = bbox_world_blender([female_skin])
f_pelvis_bb = bbox_world_blender(female_pelvis_objs)
print("Female raw skin bbox:", f_skin_bb)
print("Female raw pelvis bbox:", f_pelvis_bb)

# Compute exact scale (match body height) & translation (align pelvis centers)
scale_factor = z_body_bb["size"][2] / f_skin_bb["size"][2]
print(f"Computed uniform scale factor: {scale_factor:.6f}")

# Find root parent(s) of imported objects so we transform the entire hierarchy cleanly
imported_roots = [o for o in imported_objs if o.parent is None or o.parent not in imported_objs]
align_empty = bpy.data.objects.new("FemaleAlignRoot", None)
bpy.context.scene.collection.objects.link(align_empty)
for r in imported_roots:
    r.parent = align_empty
    r.matrix_parent_inverse = align_empty.matrix_world.inverted()

align_empty.scale = (scale_factor, scale_factor, scale_factor)
bpy.context.view_layer.update()

# Now compute pelvis offset after scaling
f_pelvis_scaled_bb = bbox_world_blender(female_pelvis_objs)
dx = z_pelvis_bb["center"][0] - f_pelvis_scaled_bb["center"][0]
dy = z_pelvis_bb["center"][1] - f_pelvis_scaled_bb["center"][1]
dz = z_pelvis_bb["center"][2] - f_pelvis_scaled_bb["center"][2]
align_empty.location = (dx, dy, dz)
bpy.context.view_layer.update()

print("Aligned female pelvis bbox:", bbox_world_blender(female_pelvis_objs))
print("Aligned female skin bbox:", bbox_world_blender([female_skin]))

# Bake world transform into female skin & female organ objects so they export cleanly at world origin (0,0,0)
def bake_world_transform(obj):
    mat = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = mat

# 4. Export public/models/female/skin.glb
bake_world_transform(female_skin)
female_skin.name = "Female body surface (Skin)"
# Give female skin a clean warm neutral skin tone
if female_skin.data.materials:
    smat = female_skin.data.materials[0]
    if smat and smat.use_nodes and smat.node_tree:
        for node in smat.node_tree.nodes:
            if node.type == 'BSDF_PRINCIPLED':
                node.inputs["Base Color"].default_value = (0.86, 0.71, 0.63, 1.0)
                node.inputs["Roughness"].default_value = 0.55

bpy.ops.object.select_all(action='DESELECT')
female_skin.hide_viewport = False
female_skin.hide_render = False
female_skin.hide_set(False)
female_skin.select_set(True)

female_skin_out = os.path.join(FEMALE_DIR, "skin.glb")
print("\nExporting Female Skin...")
export_selected_draco(female_skin_out)

new_objects_meta[female_skin.name] = {
    "name": female_skin.name,
    "baseName": "Female body surface",
    "system": "skin",
    "side": "Midline",
    "center": gltf_center_of(female_skin),
}

# 5. Merge Female Reproductive/Urinary Organs + Z-Anatomy non-male-reproductive visceral organs -> public/models/female/organs.glb
visc_col = bpy.data.collections.get("8: Visceral systems")
unhide_collection_tree(visc_col)
kept_visc = [
    o for o in visc_col.all_objects
    if is_anatomical_object(o) and o.name not in MALE_ONLY_AND_REPLACED_ORGANS
]

female_organ_objs = []
for raw_name, (clean_name, base_name, side) in FEMALE_ORGAN_RENAME.items():
    obj = by_name.get(raw_name)
    if not obj:
        print(f"  WARN: Missing expected female organ '{raw_name}'")
        continue
    bake_world_transform(obj)
    obj.name = clean_name
    female_organ_objs.append(obj)
    new_objects_meta[clean_name] = {
        "name": clean_name,
        "baseName": base_name,
        "system": "organs",
        "side": side,
        "center": gltf_center_of(obj),
    }

bpy.ops.object.select_all(action='DESELECT')
for obj in kept_visc + female_organ_objs:
    obj.hide_viewport = False
    obj.hide_render = False
    obj.hide_set(False)
    obj.select_set(True)

female_organs_out = os.path.join(FEMALE_DIR, "organs.glb")
print(f"\nExporting Female Organs ({len(kept_visc)} Z-Anatomy viscera + {len(female_organ_objs)} female reproductive/urinary organs)...")
export_selected_draco(female_organs_out)

# 6. Extract matching embedded texts for the new skin & female structures
texts_map = {}
for txt in bpy.data.texts:
    if txt.name.endswith(".py") or txt.name in {"1.Licence", "Layer-as-list", "List_3D", "List_Definitions", "List_labels", "obj_list"}:
        continue
    content = txt.as_string().strip()
    if content:
        texts_map[txt.name] = content

meta_out = os.path.join(DATA_DIR, "skin_and_female_metadata.json")
with open(meta_out, "w", encoding="utf-8") as f:
    json.dump({
        "objects": new_objects_meta,
        "texts": texts_map,
    }, f, ensure_ascii=False)

print(f"\nSaved skin & female metadata ({len(new_objects_meta)} structures) to {meta_out}")
print("ALL DONE!")
