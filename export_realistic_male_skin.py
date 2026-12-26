import bpy
import os
import json
import math
import mathutils

WORKSPACE = r"c:\src\projects\medical_system"
SRC_GLB = os.path.join(WORKSPACE, "realistic_male_character__survivor.glb")
MUSCLES_GLB = os.path.join(WORKSPACE, "public", "models", "male", "muscles.glb")
SKELETON_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skeleton.glb")
OUT_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skin.glb")
DB_PATH = os.path.join(WORKSPACE, "public", "data", "anatomy_data.json")

bpy.ops.wm.read_factory_settings(use_empty=True)

# 1. Import Z-Anatomy muscles + skeleton for exact height & torso Y-depth reference
bpy.ops.import_scene.gltf(filepath=SKELETON_GLB)
bpy.ops.import_scene.gltf(filepath=MUSCLES_GLB)
bpy.context.view_layer.update()

ref_meshes = [o for o in bpy.data.objects if o.type == 'MESH']

def collect_world_verts(objs):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    pts = []
    mn = [float("inf")] * 3
    mx = [float("-inf")] * 3
    for o in objs:
        eo = o.evaluated_get(depsgraph)
        me = eo.to_mesh()
        mw = eo.matrix_world
        for v in me.vertices:
            w = mw @ v.co
            pts.append(w)
            if w.x < mn[0]: mn[0] = w.x
            if w.y < mn[1]: mn[1] = w.y
            if w.z < mn[2]: mn[2] = w.z
            if w.x > mx[0]: mx[0] = w.x
            if w.y > mx[1]: mx[1] = w.y
            if w.z > mx[2]: mx[2] = w.z
        eo.to_mesh_clear()
    return pts, {
        "min": mn,
        "max": mx,
        "size": [mx[i] - mn[i] for i in range(3)],
        "center": [(mn[i] + mx[i]) / 2.0 for i in range(3)],
    }

ref_pts, ref_bb = collect_world_verts(ref_meshes)
torso_ref_y = [p.y for p in ref_pts if 0.9 <= p.z <= 1.45 and abs(p.x) <= 0.18]
ref_torso_y_mid = (min(torso_ref_y) + max(torso_ref_y)) / 2.0

# 2. Import realistic_male_character__survivor.glb
before_objs = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
bpy.context.view_layer.update()
char_objs = [o for o in bpy.data.objects if o not in before_objs]

armature = next((o for o in char_objs if o.type == 'ARMATURE'), None)
if not armature:
    raise RuntimeError("Armature not found in realistic_male_character__survivor.glb")

def rotate_pose_bone_world(arm_obj, bone_name, axis_world, angle_deg):
    pb = arm_obj.pose.bones.get(bone_name)
    if not pb:
        print(f"WARN: Bone {bone_name} not found")
        return
    bone_world_mat = arm_obj.matrix_world @ pb.matrix
    bone_world_rot = bone_world_mat.to_3x3().normalized()
    local_axis = bone_world_rot.inverted() @ mathutils.Vector(axis_world).normalized()
    q_delta = mathutils.Quaternion(local_axis, math.radians(angle_deg))
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = pb.rotation_quaternion @ q_delta
    bpy.context.view_layer.update()

# Rotate around +Y (front-to-back):
# +angle moves +X (left side) toward -Z (down/inward)!
# -angle moves -X (right side) toward -Z (down/inward)!
# Arms: bring A-pose arms smoothly inward to wrap Z-Anatomy's anatomical-position arms
rotate_pose_bone_world(armature, "mixamorig:LeftArm_016", (0, 1, 0), +16.5)
rotate_pose_bone_world(armature, "mixamorig:LeftForeArm_017", (0, 1, 0), +3.5)
rotate_pose_bone_world(armature, "mixamorig:RightArm_043", (0, 1, 0), -16.5)
rotate_pose_bone_world(armature, "mixamorig:RightForeArm_00", (0, 1, 0), -3.5)

# Legs: bring thighs/shins INWARD (+angle for LeftUpLeg, -angle for RightUpLeg!)
rotate_pose_bone_world(armature, "mixamorig:LeftUpLeg_02", (0, 1, 0), +6.5)
rotate_pose_bone_world(armature, "mixamorig:RightUpLeg_07", (0, 1, 0), -6.5)
rotate_pose_bone_world(armature, "mixamorig:LeftLeg_03", (0, 1, 0), +1.5)
rotate_pose_bone_world(armature, "mixamorig:RightLeg_08", (0, 1, 0), -1.5)

bpy.context.view_layer.update()

KEEP_MAP = {
    "Object_89": ("Male body surface (Skin)", "Male body surface", "Midline"),
    "Olho_D_Olho_0": ("Right eye (Surface)", "Eye", "Right"),
    "Olho_E_Olho_0": ("Left eye (Surface)", "Eye", "Left"),
}

depsgraph = bpy.context.evaluated_depsgraph_get()
baked = []
for raw_name, (clean_name, base_name, side) in KEEP_MAP.items():
    src = next((o for o in char_objs if o.name == raw_name), None)
    if not src:
        continue
    eo = src.evaluated_get(depsgraph)
    new_mesh = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=depsgraph)
    new_mesh.transform(eo.matrix_world)
    new_obj = bpy.data.objects.new(clean_name, new_mesh)
    bpy.context.scene.collection.objects.link(new_obj)
    baked.append((new_obj, clean_name, base_name, side))

body_obj = baked[0][0]
body_pts, body_bb = collect_world_verts([body_obj])
print("Posed body bbox BEFORE scaling:", body_bb)

target_height = (ref_bb["max"][2] - ref_bb["min"][2]) * 1.02
scale = target_height / body_bb["size"][2]

body_torso_y = [p.y * scale for p in body_pts if 0.9 <= (p.z - body_bb["min"][2]) * scale <= 1.45 and abs(p.x * scale) <= 0.18]
body_torso_y_mid = (min(body_torso_y) + max(body_torso_y)) / 2.0

dx = ref_bb["center"][0] - body_bb["center"][0] * scale
dy = (ref_torso_y_mid - body_torso_y_mid) - 0.006
dz = (ref_bb["min"][2] - 0.008) - body_bb["min"][2] * scale

# Smooth, uniform anatomical envelope (zero spiky vertex artifacts)
xform = (
    mathutils.Matrix.Translation((dx, dy, dz))
    @ mathutils.Matrix.Diagonal((scale * 1.03, scale * 1.04, scale, 1.0))
)

bpy.ops.object.select_all(action='DESELECT')
exported_meta = {}
for obj, clean_name, base_name, side in baked:
    obj.data.transform(xform)
    obj.data.update()
    obj.matrix_world = mathutils.Matrix.Identity(4)
    obj.select_set(True)

    _, obb = collect_world_verts([obj])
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
            "Outer integumentary body surface of the realistic male character model, posed and aligned to enclose the Z-Anatomy skeletal and internal organ layers."
            if base_name == "Male body surface"
            else f"{side} ocular surface mesh belonging to the realistic male character outer layer."
        ),
        "center": [round(cx, 4), round(cz, 4), round(-cy, 4)],
    }

print("FINAL aligned body bbox:", collect_world_verts([body_obj])[1])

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
