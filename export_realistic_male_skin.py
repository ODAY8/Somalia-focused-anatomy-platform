import bpy
import bmesh
import os
import json
import math
import mathutils
from collections import defaultdict

WORKSPACE = r"c:\src\projects\medical_system"
SRC_GLB = os.path.join(WORKSPACE, "realistic_male_character__survivor.glb")
REGIONS_GLB = r"C:\Users\KIIT\.gemini\antigravity\brain\69ca6e2d-e1f7-4eea-b6b4-bd0773c942b1\scratch\z_anatomy_regions.glb"
MUSCLES_GLB = os.path.join(WORKSPACE, "public", "models", "male", "muscles.glb")
SKELETON_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skeleton.glb")
OUT_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skin.glb")
DB_PATH = os.path.join(WORKSPACE, "public", "data", "anatomy_data.json")

SKIP_REGION_KEYWORDS = ("hair", "eyelash", "nail", "perionyx")

bpy.ops.wm.read_factory_settings(use_empty=True)

# 1. Import Z-Anatomy body regions (256 named anatomical surface regions)
bpy.ops.import_scene.gltf(filepath=REGIONS_GLB)
bpy.context.view_layer.update()
region_meshes = [
    o for o in bpy.data.objects
    if o.type == 'MESH' and not any(k in o.name.lower() for k in SKIP_REGION_KEYWORDS)
]
print(f"Loaded {len(region_meshes)} Z-Anatomy anatomical body regions.")

# Build KDTree of region vertices (world space) -> region name
depsgraph = bpy.context.evaluated_depsgraph_get()
region_points = []  # (Vector, region_name)
for ro in region_meshes:
    eo = ro.evaluated_get(depsgraph)
    me = eo.to_mesh()
    mw = eo.matrix_world
    rname = ro.name
    for v in me.vertices:
        region_points.append((mw @ v.co, rname))
    eo.to_mesh_clear()

kd = mathutils.kdtree.KDTree(len(region_points))
for idx, (pt, _) in enumerate(region_points):
    kd.insert(pt, idx)
kd.balance()
print(f"Built KDTree with {len(region_points)} region reference points.")

# Remove region objects from scene so they don't clutter export
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# 2. Import Z-Anatomy muscles + skeleton for exact height & torso Y-depth reference
bpy.ops.import_scene.gltf(filepath=SKELETON_GLB)
bpy.ops.import_scene.gltf(filepath=MUSCLES_GLB)
bpy.context.view_layer.update()
ref_meshes = [o for o in bpy.data.objects if o.type == 'MESH']

def collect_world_verts(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    mn = [float("inf")] * 3
    mx = [float("-inf")] * 3
    for o in objs:
        eo = o.evaluated_get(dg)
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

# Remove ref meshes
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# 3. Import realistic_male_character__survivor.glb
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
bpy.context.view_layer.update()
char_objs = list(bpy.data.objects)

armature = next((o for o in char_objs if o.type == 'ARMATURE'), None)
if not armature:
    raise RuntimeError("Armature not found in realistic_male_character__survivor.glb")

def rotate_pose_bone_world(arm_obj, bone_name, axis_world, angle_deg):
    pb = arm_obj.pose.bones.get(bone_name)
    if not pb:
        return
    bone_world_mat = arm_obj.matrix_world @ pb.matrix
    bone_world_rot = bone_world_mat.to_3x3().normalized()
    local_axis = bone_world_rot.inverted() @ mathutils.Vector(axis_world).normalized()
    q_delta = mathutils.Quaternion(local_axis, math.radians(angle_deg))
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = pb.rotation_quaternion @ q_delta
    bpy.context.view_layer.update()

# Pose Mixamo arms & legs into Z-Anatomy anatomical stance
rotate_pose_bone_world(armature, "mixamorig:LeftArm_016", (0, 1, 0), +16.5)
rotate_pose_bone_world(armature, "mixamorig:LeftForeArm_017", (0, 1, 0), +3.5)
rotate_pose_bone_world(armature, "mixamorig:RightArm_043", (0, 1, 0), -16.5)
rotate_pose_bone_world(armature, "mixamorig:RightForeArm_00", (0, 1, 0), -3.5)
rotate_pose_bone_world(armature, "mixamorig:LeftUpLeg_02", (0, 1, 0), +6.5)
rotate_pose_bone_world(armature, "mixamorig:RightUpLeg_07", (0, 1, 0), -6.5)
rotate_pose_bone_world(armature, "mixamorig:LeftLeg_03", (0, 1, 0), +1.5)
rotate_pose_bone_world(armature, "mixamorig:RightLeg_08", (0, 1, 0), -1.5)
bpy.context.view_layer.update()

# Bake posed world-space body & eye meshes
dg = bpy.context.evaluated_depsgraph_get()
def bake_mesh(raw_name):
    src = next((o for o in char_objs if o.name == raw_name), None)
    if not src:
        return None
    eo = src.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=dg)
    me.transform(eo.matrix_world)
    obj = bpy.data.objects.new(raw_name + "_baked", me)
    bpy.context.scene.collection.objects.link(obj)
    return obj

body_obj = bake_mesh("Object_89")
eye_r_obj = bake_mesh("Olho_D_Olho_0")
eye_l_obj = bake_mesh("Olho_E_Olho_0")

body_pts, body_bb = collect_world_verts([body_obj])
target_height = (ref_bb["max"][2] - ref_bb["min"][2]) * 1.02
scale = target_height / body_bb["size"][2]

body_torso_y = [p.y * scale for p in body_pts if 0.9 <= (p.z - body_bb["min"][2]) * scale <= 1.45 and abs(p.x * scale) <= 0.18]
body_torso_y_mid = (min(body_torso_y) + max(body_torso_y)) / 2.0

dx = ref_bb["center"][0] - body_bb["center"][0] * scale
dy = (ref_torso_y_mid - body_torso_y_mid) - 0.006
dz = (ref_bb["min"][2] - 0.008) - body_bb["min"][2] * scale

xform = (
    mathutils.Matrix.Translation((dx, dy, dz))
    @ mathutils.Matrix.Diagonal((scale * 1.03, scale * 1.04, scale, 1.0))
)

for o in (body_obj, eye_r_obj, eye_l_obj):
    if o:
        o.data.transform(xform)
        o.data.update()
        o.matrix_world = mathutils.Matrix.Identity(4)

# 4. Partition body_obj into named Z-Anatomy body region meshes while preserving UVs & shared PBR material!
src_me = body_obj.data
shared_mats = list(src_me.materials)

bm_src = bmesh.new()
bm_src.from_mesh(src_me)
bm_src.faces.ensure_lookup_table()
uv_layer = bm_src.loops.layers.uv.active

faces_by_region = defaultdict(list)
for f in bm_src.faces:
    fc = f.calc_center_median()
    _, idx, _ = kd.find(fc)
    rname = region_points[idx][1]
    faces_by_region[rname].append(f.index)

print(f"Partitioned realistic male body ({len(bm_src.faces)} faces) into {len(faces_by_region)} named anatomical regions!")

export_objs = []
region_centers = {}

for rname, face_indices in sorted(faces_by_region.items()):
    if len(face_indices) == 0:
        continue
    bm_part = bmesh.new()
    uv_part = bm_part.loops.layers.uv.new("UVMap") if uv_layer else None
    vert_map = {}

    for fi in face_indices:
        sf = bm_src.faces[fi]
        new_verts = []
        for v in sf.verts:
            nv = vert_map.get(v.index)
            if nv is None:
                nv = bm_part.verts.new(v.co)
                vert_map[v.index] = nv
            new_verts.append(nv)
        try:
            nf = bm_part.faces.new(new_verts)
            nf.smooth = True
            nf.material_index = sf.material_index
            if uv_layer and uv_part:
                for sl, nl in zip(sf.loops, nf.loops):
                    nl[uv_part].uv = sl[uv_layer].uv.copy()
        except ValueError:
            pass

    part_me = bpy.data.meshes.new(rname)
    bm_part.to_mesh(part_me)
    bm_part.free()
    for m in shared_mats:
        part_me.materials.append(m)
    part_me.update()

    part_obj = bpy.data.objects.new(rname, part_me)
    bpy.context.scene.collection.objects.link(part_obj)
    export_objs.append(part_obj)

    _, obb = collect_world_verts([part_obj])
    cx, cy, cz = obb["center"]
    region_centers[rname] = [round(cx, 4), round(cz, 4), round(-cy, 4)]

bm_src.free()

# Include realistic eyes as named surface meshes too
if eye_r_obj:
    eye_r_obj.name = "Right eye (Surface)"
    export_objs.append(eye_r_obj)
if eye_l_obj:
    eye_l_obj.name = "Left eye (Surface)"
    export_objs.append(eye_l_obj)

# 5. Export all named realistic skin region meshes + eyes to public/models/male/skin.glb
bpy.ops.object.select_all(action='DESELECT')
for o in export_objs:
    o.hide_viewport = False
    o.hide_render = False
    o.hide_set(False)
    o.select_set(True)

print(f"Exporting {len(export_objs)} named realistic body region meshes to {OUT_GLB}...")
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

# Update centers in anatomy_data.json for all partitioned skin regions so "Center Camera" targets them accurately
if os.path.exists(DB_PATH):
    with open(DB_PATH, "r", encoding="utf-8") as f:
        db = json.load(f)
    updated = 0
    for rname, center in region_centers.items():
        if rname in db["structures"]:
            db["structures"][rname]["center"] = center
            updated += 1
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False)
    print(f"Updated camera centers for {updated} anatomical skin regions in {DB_PATH}")
