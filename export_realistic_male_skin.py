import bpy
import os
import json
import mathutils

WORKSPACE = r"c:\src\projects\medical_system"
SRC_GLB = os.path.join(WORKSPACE, "realistic_male_character__survivor.glb")
OUT_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skin.glb")
DB_PATH = os.path.join(WORKSPACE, "public", "data", "anatomy_data.json")

# Z-Anatomy male body surface reference bounds (Blender Z-up)
Z_BODY_MIN_Z = -0.0004
Z_BODY_MAX_Z = 1.7433
Z_BODY_HEIGHT = Z_BODY_MAX_Z - Z_BODY_MIN_Z  # 1.7437 m
Z_BODY_CENTER_Y = 0.0013

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
bpy.context.view_layer.update()

KEEP_MAP = {
    "Object_89": ("Male body surface (Skin)", "Male body surface", "Midline"),
    "Olho_D_Olho_0": ("Right eye (Surface)", "Eye", "Right"),
    "Olho_E_Olho_0": ("Left eye (Surface)", "Eye", "Left"),
}

def eval_mesh_bbox_world(objs):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mn = [float("inf")] * 3
    mx = [float("-inf")] * 3
    for o in objs:
        eo = o.evaluated_get(depsgraph)
        me = eo.to_mesh()
        for v in me.vertices:
            w = eo.matrix_world @ v.co
            mn[0] = min(mn[0], w.x); mn[1] = min(mn[1], w.y); mn[2] = min(mn[2], w.z)
            mx[0] = max(mx[0], w.x); mx[1] = max(mx[1], w.y); mx[2] = max(mx[2], w.z)
        eo.to_mesh_clear()
    return {
        "min": mn,
        "max": mx,
        "size": [mx[i] - mn[i] for i in range(3)],
        "center": [(mn[i] + mx[i]) / 2.0 for i in range(3)],
    }

# Bake evaluated world-space meshes FIRST while armature & hierarchy are intact
depsgraph = bpy.context.evaluated_depsgraph_get()
baked_objs = []
for raw_name, (clean_name, base_name, side) in KEEP_MAP.items():
    src = bpy.data.objects.get(raw_name)
    if not src:
        print(f"WARN: Missing {raw_name}")
        continue
    eo = src.evaluated_get(depsgraph)
    new_mesh = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=depsgraph)
    # Transform vertices into exact world space so pose + armature + parent rotations are permanently baked
    new_mesh.transform(eo.matrix_world)
    new_obj = bpy.data.objects.new(clean_name, new_mesh)
    bpy.context.scene.collection.objects.link(new_obj)
    baked_objs.append((new_obj, clean_name, base_name, side))

body_obj = baked_objs[0][0]
bb = eval_mesh_bbox_world([body_obj])
print("Baked upright body bbox BEFORE scaling:", bb)

# Verify upright (Z should be the largest dimension ~2.0m)
assert bb["size"][2] > bb["size"][1] and bb["size"][2] > bb["size"][0], f"Body is not upright! size={bb['size']}"

scale = Z_BODY_HEIGHT / bb["size"][2]
dx = 0.0 - bb["center"][0] * scale
dy = Z_BODY_CENTER_Y - bb["center"][1] * scale
dz = Z_BODY_MIN_Z - bb["min"][2] * scale

xform = mathutils.Matrix.Translation((dx, dy, dz)) @ mathutils.Matrix.Scale(scale, 4)

bpy.ops.object.select_all(action='DESELECT')
exported_meta = {}
for obj, clean_name, base_name, side in baked_objs:
    obj.data.transform(xform)
    obj.data.update()
    obj.matrix_world = mathutils.Matrix.Identity(4)
    obj.select_set(True)

    obb = eval_mesh_bbox_world([obj])
    cx, cy, cz = obb["center"]
    exported_meta[clean_name] = {
        "id": clean_name,
        "name": clean_name,
        "englishName": base_name,
        "latinTerm": "integumentum commune" if base_name == "Male body surface" else "oculus",
        "ta2Id": "",
        "system": "skin",
        "systemLabel": "Integumentary System (Skin)",
        "side": side,
        "definition": (
            "Outer integumentary body surface of the realistic male character model, aligned to the Z-Anatomy skeletal and internal organ layers."
            if base_name == "Male body surface"
            else f"{side} ocular surface mesh belonging to the realistic male character outer layer."
        ),
        "center": [round(cx, 4), round(cz, 4), round(-cy, 4)],
    }

final_bb = eval_mesh_bbox_world([body_obj])
print("FINAL aligned upright body bbox (Blender Z-up):", final_bb)

bpy.ops.export_scene.gltf(
    filepath=OUT_GLB,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_materials='EXPORT',
    export_normals=True,
    export_texcoords=True,
    export_image_format='JPEG',
    export_jpeg_quality=82,
    export_colors=False,
    export_cameras=False,
    export_lights=False,
    export_animations=False,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
)

size_mb = os.path.getsize(OUT_GLB) / (1024 * 1024)
print(f"Exported {OUT_GLB} ({size_mb:.2f} MB)")

if os.path.exists(DB_PATH):
    with open(DB_PATH, "r", encoding="utf-8") as f:
        db = json.load(f)
    db["structures"].update(exported_meta)
    db["stats"]["totalStructures"] = len(db["structures"])
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False)
    print(f"Updated {DB_PATH} (total structures: {len(db['structures'])})")
