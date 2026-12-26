import bpy
import os
import json
import shutil
import mathutils

WORKSPACE = r"c:\src\projects\medical_system"
MALE_DIR = os.path.join(WORKSPACE, "public", "models", "male")
FEMALE_DIR = os.path.join(WORKSPACE, "public", "models", "female")
DATA_DIR = os.path.join(WORKSPACE, "public", "data")

os.makedirs(MALE_DIR, exist_ok=True)
os.makedirs(FEMALE_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)

LAYER_MAP = {
    "skeleton": "1: Skeletal system",
    "muscles": "4: Muscular system",
    "organs": "8: Visceral systems",
    "nerves": "7: Nervous system & Sense organs",
    "vessels": "5: Cardiovascular system",
}

EXCLUDE_PATTERNS = ("-txt", ".t", ".j", ".g", "-profile", "-labels", "_label")

def is_anatomical_object(obj):
    if obj.type not in {"MESH", "CURVE", "SURFACE", "META"}:
        return False
    name = obj.name
    for pat in EXCLUDE_PATTERNS:
        if pat in name:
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
    base = name.strip()
    # Strip trailing Blender numeric suffixes like .001
    import re
    base = re.sub(r"\.\d{3}$", "", base)
    # Strip .r / .l / .R / .L
    if base.endswith((".r", ".l", ".R", ".L")):
        base = base[:-2]
    # Strip leading/trailing parens or brackets
    base = base.strip()
    return base

def detect_side(name):
    import re
    n = re.sub(r"\.\d{3}$", "", name.strip())
    if n.endswith((".l", ".L")):
        return "Left"
    if n.endswith((".r", ".R")):
        return "Right"
    return "Midline"

def normalize_materials_for_gltf():
    """Replace Z-Anatomy's complex Blender 3.x custom node groups with clean
    glTF-compatible Principled BSDF materials while preserving anatomical colors."""
    count = 0
    for mat in bpy.data.materials:
        if not mat:
            continue
        # Start from viewport diffuse_color (Z-Anatomy maintains accurate anatomical colors here)
        color = list(mat.diffuse_color) if hasattr(mat, "diffuse_color") else [0.8, 0.8, 0.8, 1.0]
        roughness = getattr(mat, "roughness", 0.5)

        # If node tree has a Principled BSDF or Group with a direct Base Color / Color value, prefer it when non-white
        if mat.use_nodes and mat.node_tree:
            for node in mat.node_tree.nodes:
                if node.type == 'BSDF_PRINCIPLED':
                    bc = node.inputs.get("Base Color")
                    if bc and not bc.is_linked:
                        c = list(bc.default_value)
                        # Only override if not pure default gray (0.8, 0.8, 0.8)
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
    print(f"Normalized {count} materials to clean Principled BSDF for glTF export.")

print("Normalizing materials for glTF export...")
normalize_materials_for_gltf()

print("Enabling all view layer collections...")
enable_all_layer_collections(bpy.context.view_layer.layer_collection)

# Track metadata for Phase 2 terminology DB
exported_objects = {}
overall_min = [float("inf")] * 3
overall_max = [float("-inf")] * 3

for layer_key, col_name in LAYER_MAP.items():
    col = bpy.data.collections.get(col_name)
    if not col:
        print(f"ERROR: Collection '{col_name}' not found!")
        continue

    unhide_collection_tree(col)

    # Deselect everything first
    bpy.ops.object.select_all(action='DESELECT')

    targets = [o for o in col.all_objects if is_anatomical_object(o)]
    print(f"\n[{layer_key}] Collection '{col_name}': {len(targets)} anatomical objects")

    selected_count = 0
    for obj in targets:
        try:
            obj.hide_viewport = False
            obj.hide_render = False
            obj.hide_set(False)
            obj.select_set(True)
            selected_count += 1

            # Record object metadata
            base = clean_base_name(obj.name)
            side = detect_side(obj.name)
            # Compute world bounding box center in Blender coords -> glTF Y-up (x, z, -y)
            if obj.bound_box:
                corners = [obj.matrix_world @ mathutils.Vector(c) for c in obj.bound_box]
                cx = sum(v.x for v in corners) / 8.0
                cy = sum(v.y for v in corners) / 8.0
                cz = sum(v.z for v in corners) / 8.0
                gltf_center = [round(cx, 4), round(cz, 4), round(-cy, 4)]
                for v in corners:
                    gx, gy, gz = v.x, v.z, -v.y
                    overall_min[0] = min(overall_min[0], gx)
                    overall_min[1] = min(overall_min[1], gy)
                    overall_min[2] = min(overall_min[2], gz)
                    overall_max[0] = max(overall_max[0], gx)
                    overall_max[1] = max(overall_max[1], gy)
                    overall_max[2] = max(overall_max[2], gz)
            else:
                gltf_center = [0.0, 0.0, 0.0]

            exported_objects[obj.name] = {
                "name": obj.name,
                "baseName": base,
                "system": layer_key,
                "collection": col_name,
                "side": side,
                "type": obj.type,
                "center": gltf_center,
            }
        except Exception as e:
            print(f"  WARN: Could not select {obj.name}: {e}")

    print(f"  Selected {selected_count} objects. Exporting Draco GLB...")

    male_out = os.path.join(MALE_DIR, f"{layer_key}.glb")
    female_out = os.path.join(FEMALE_DIR, f"{layer_key}.glb")

    bpy.ops.export_scene.gltf(
        filepath=male_out,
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

    if os.path.exists(male_out):
        size_mb = os.path.getsize(male_out) / (1024 * 1024)
        print(f"  Exported {male_out} ({size_mb:.2f} MB)")
        shutil.copy2(male_out, female_out)
        print(f"  Copied placeholder to {female_out}")
    else:
        print(f"  ERROR: Failed to create {male_out}")

# Extract embedded text definitions for matched structures (and all texts for fallback)
print("\nExtracting embedded anatomical terminology texts...")
texts_map = {}
for txt in bpy.data.texts:
    if txt.name.endswith(".py") or txt.name in {"1.Licence", "Layer-as-list", "List_3D", "List_Definitions", "List_labels", "obj_list"}:
        continue
    content = txt.as_string().strip()
    if content:
        texts_map[txt.name] = content

meta_out = os.path.join(DATA_DIR, "raw_blender_metadata.json")
with open(meta_out, "w", encoding="utf-8") as f:
    json.dump({
        "bounds": {
            "min": [round(v, 4) for v in overall_min],
            "max": [round(v, 4) for v in overall_max],
            "center": [round((overall_min[i] + overall_max[i]) / 2.0, 4) for i in range(3)],
            "size": [round(overall_max[i] - overall_min[i], 4) for i in range(3)],
        },
        "objects": exported_objects,
        "texts": texts_map,
    }, f, ensure_ascii=False)

print(f"\nSaved raw metadata ({len(exported_objects)} objects, {len(texts_map)} texts) to {meta_out}")
print(f"Overall glTF bounds: min={overall_min}, max={overall_max}")
print("DONE!")
