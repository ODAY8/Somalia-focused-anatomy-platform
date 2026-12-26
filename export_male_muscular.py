import bpy
import bmesh
import os
import json
import math
import mathutils
from collections import defaultdict

WORKSPACE = r"c:\src\projects\medical_system"
SRC_GLB = os.path.join(WORKSPACE, "human_male_muscular_anatomy_model.glb")
SKELETON_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skeleton.glb")
OUT_GLB = os.path.join(WORKSPACE, "public", "models", "male", "muscles.glb")
DB_PATH = os.path.join(WORKSPACE, "public", "data", "anatomy_data.json")

MUSCLE_INFO = {
    "Facial Muscles": (
        "Musculi faciei",
        "Primary Job: Control facial expressions (smiling, frowning, blinking), close the eyelids and lips, and assist chewing and speech."
    ),
    "Cranial & Temporal Muscles": (
        "Musculus epicranius / temporalis",
        "Primary Job: Elevate and retract the lower jaw (mandible) during chewing (temporalis) and raise the eyebrows / tense the scalp (occipitofrontalis)."
    ),
    "Neck Muscles (Sternocleidomastoid)": (
        "Musculus sternocleidomastoideus",
        "Primary Job: Rotate the head to the opposite side, tilt the head laterally, flex the neck forward, and stabilize the cervical spine."
    ),
    "Pectoralis Major": (
        "Musculus pectoralis major",
        "Primary Job: Adduct (pull inward), flex (raise forward), and medially rotate the upper arm at the shoulder joint; assists pushing movements and deep breathing."
    ),
    "Rectus Abdominis": (
        "Musculus rectus abdominis",
        "Primary Job: Flex the lumbar spine (bending the trunk forward), stabilize the pelvis during movement, and protect/compress the abdominal organs."
    ),
    "Left External Oblique": (
        "Musculus obliquus externus abdominis sinister",
        "Primary Job: Rotate the trunk to the opposite side, bend the torso sideways (lateral flexion), and stabilize the core wall."
    ),
    "Right External Oblique": (
        "Musculus obliquus externus abdominis dexter",
        "Primary Job: Rotate the trunk to the opposite side, bend the torso sideways (lateral flexion), and stabilize the core wall."
    ),
    "Trapezius": (
        "Musculus trapezius",
        "Primary Job: Elevate (shrug), retract (pull back), and rotate the shoulder blade (scapula), and extend or stabilize the neck."
    ),
    "Latissimus Dorsi": (
        "Musculus latissimus dorsi",
        "Primary Job: Pull the arm downward and backward (extension and adduction), medially rotate the shoulder, and power pulling/climbing motions."
    ),
    "Lower Back (Erector Spinae)": (
        "Musculus erector spinae",
        "Primary Job: Extend (straighten) the vertebral column, maintain upright posture, and control forward bending of the lower back."
    ),
    "Left Deltoid": (
        "Musculus deltoideus sinister",
        "Primary Job: Lift (abduct) the left arm out to the side, raise it forward (anterior fibers), and swing it backward (posterior fibers)."
    ),
    "Right Deltoid": (
        "Musculus deltoideus dexter",
        "Primary Job: Lift (abduct) the right arm out to the side, raise it forward (anterior fibers), and swing it backward (posterior fibers)."
    ),
    "Left Biceps Brachii": (
        "Musculus biceps brachii sinister",
        "Primary Job: Bend (flex) the left elbow joint, rotate the forearm palm-up (supination), and assist lifting the arm at the shoulder."
    ),
    "Right Biceps Brachii": (
        "Musculus biceps brachii dexter",
        "Primary Job: Bend (flex) the right elbow joint, rotate the forearm palm-up (supination), and assist lifting the arm at the shoulder."
    ),
    "Left Triceps Brachii": (
        "Musculus triceps brachii sinister",
        "Primary Job: Straighten (extend) the left elbow joint and stabilize the shoulder during pushing movements."
    ),
    "Right Triceps Brachii": (
        "Musculus triceps brachii dexter",
        "Primary Job: Straighten (extend) the right elbow joint and stabilize the shoulder during pushing movements."
    ),
    "Left Forearm Muscles": (
        "Musculi antebrachii sinistri",
        "Primary Job: Flex and extend the left wrist and fingers, power grip strength, and rotate the forearm (pronation and supination)."
    ),
    "Right Forearm Muscles": (
        "Musculi antebrachii dextri",
        "Primary Job: Flex and extend the right wrist and fingers, power grip strength, and rotate the forearm (pronation and supination)."
    ),
    "Left Hand Muscles": (
        "Musculi manus sinistrae",
        "Primary Job: Perform fine precision movements of the left fingers and thumb (pinching, grasping, and spreading digits)."
    ),
    "Right Hand Muscles": (
        "Musculi manus dextrae",
        "Primary Job: Perform fine precision movements of the right fingers and thumb (pinching, grasping, and spreading digits)."
    ),
    "Left Gluteus Maximus": (
        "Musculus gluteus maximus sinister",
        "Primary Job: Extend and externally rotate the left hip, power standing up, climbing stairs, and running, and keep the pelvis level."
    ),
    "Right Gluteus Maximus": (
        "Musculus gluteus maximus dexter",
        "Primary Job: Extend and externally rotate the right hip, power standing up, climbing stairs, and running, and keep the pelvis level."
    ),
    "Left Quadriceps Femoris": (
        "Musculus quadriceps femoris sinister",
        "Primary Job: Straighten (extend) the left knee joint for walking, running, kicking, and standing up; rectus femoris also flexes the hip."
    ),
    "Right Quadriceps Femoris": (
        "Musculus quadriceps femoris dexter",
        "Primary Job: Straighten (extend) the right knee joint for walking, running, kicking, and standing up; rectus femoris also flexes the hip."
    ),
    "Left Hamstrings": (
        "Musculi posteriores femoris sinistri",
        "Primary Job: Bend (flex) the left knee joint, extend the hip backward during walking and sprinting, and decelerate the swinging leg."
    ),
    "Right Hamstrings": (
        "Musculi posteriores femoris dexteri",
        "Primary Job: Bend (flex) the right knee joint, extend the hip backward during walking and sprinting, and decelerate the swinging leg."
    ),
    "Left Tibialis Anterior": (
        "Musculus tibialis anterior sinister",
        "Primary Job: Lift the front of the left foot upward (dorsiflexion) to clear the ground while walking and invert the foot."
    ),
    "Right Tibialis Anterior": (
        "Musculus tibialis anterior dexter",
        "Primary Job: Lift the front of the right foot upward (dorsiflexion) to clear the ground while walking and invert the foot."
    ),
    "Left Calf (Gastrocnemius & Soleus)": (
        "Musculus triceps surae sinister",
        "Primary Job: Point the left foot downward (plantarflexion) to push off the ground when walking, running, or jumping."
    ),
    "Right Calf (Gastrocnemius & Soleus)": (
        "Musculus triceps surae dexter",
        "Primary Job: Point the right foot downward (plantarflexion) to push off the ground when walking, running, or jumping."
    ),
    "Left Foot Muscles": (
        "Musculi pedis sinistri",
        "Primary Job: Support the arches of the left foot, absorb impact, maintain balance, and flex/extend the toes."
    ),
    "Right Foot Muscles": (
        "Musculi pedis dexteri",
        "Primary Job: Support the arches of the right foot, absorb impact, maintain balance, and flex/extend the toes."
    ),
}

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

def classify_apose_muscle(fc, fn, torso_y_mid):
    """Classify each face of the aligned A-pose muscular mesh into a clean, separate anatomical muscle group."""
    x, y, z = fc.x, fc.y, fc.z
    ax = abs(x)
    side = "Left" if x >= 0 else "Right"
    is_back = (y > torso_y_mid + 0.012) or (fn.y > 0.35)

    # 1. Head & Neck
    if z >= 1.50:
        return "Facial Muscles" if y < torso_y_mid - 0.01 else "Cranial & Temporal Muscles"
    if z >= 1.41 and ax < 0.10:
        return "Trapezius" if is_back else "Neck Muscles (Sternocleidomastoid)"

    # 2. A-Pose Arms (lateral to torso boundary)
    # Torso half-width narrows slightly from ~0.18 at shoulders (z=1.38) to ~0.15 at waist (z=1.0)
    torso_half_w = 0.18 if z >= 1.25 else 0.165
    if z >= 0.72 and ax > torso_half_w:
        if z >= 1.28 and ax < 0.28:
            return f"{side} Deltoid"
        if z >= 1.07:
            return f"{side} Triceps Brachii" if is_back else f"{side} Biceps Brachii"
        if z >= 0.87:
            return f"{side} Forearm Muscles"
        return f"{side} Hand Muscles"

    # 3. Trunk
    if z >= 1.15:
        if is_back:
            return "Trapezius" if z >= 1.28 else "Latissimus Dorsi"
        return "Pectoralis Major"
    if z >= 0.88:
        if is_back:
            return "Latissimus Dorsi" if z >= 1.02 else "Lower Back (Erector Spinae)"
        if ax < 0.085:
            return "Rectus Abdominis"
        return f"{side} External Oblique"
    if z >= 0.74:
        if is_back:
            return f"{side} Gluteus Maximus"
        return "Rectus Abdominis" if ax < 0.09 else f"{side} Quadriceps Femoris"

    # 4. Lower Limbs
    if z >= 0.44:
        return f"{side} Hamstrings" if is_back else f"{side} Quadriceps Femoris"
    if z >= 0.09:
        return f"{side} Calf (Gastrocnemius & Soleus)" if is_back else f"{side} Tibialis Anterior"
    return f"{side} Foot Muscles"

bpy.ops.wm.read_factory_settings(use_empty=True)

# 1. Import Z-Anatomy skeleton for exact height & torso Y reference
bpy.ops.import_scene.gltf(filepath=SKELETON_GLB)
bpy.context.view_layer.update()
skel_meshes = [o for o in bpy.data.objects if o.type == 'MESH']
skel_pts, skel_bb = collect_world_verts(skel_meshes)
torso_skel_y = [p.y for p in skel_pts if 0.9 <= p.z <= 1.45 and abs(p.x) <= 0.18]
ref_torso_y_mid = (min(torso_skel_y) + max(torso_skel_y)) / 2.0

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# 2. Import human_male_muscular_anatomy_model.glb and join its meshes
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
bpy.context.view_layer.update()
imported_meshes = [o for o in bpy.data.objects if o.type == 'MESH']
if not imported_meshes:
    raise RuntimeError("No meshes found in human_male_muscular_anatomy_model.glb")

# Bake world transforms into each mesh and join into one clean object
bpy.ops.object.select_all(action='DESELECT')
baked_parts = []
dg = bpy.context.evaluated_depsgraph_get()
for src in imported_meshes:
    eo = src.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=dg)
    me.transform(eo.matrix_world)
    obj = bpy.data.objects.new(src.name + "_baked", me)
    bpy.context.scene.collection.objects.link(obj)
    baked_parts.append(obj)

for o in list(bpy.data.objects):
    if o not in baked_parts:
        bpy.data.objects.remove(o, do_unlink=True)

bpy.ops.object.select_all(action='DESELECT')
for o in baked_parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = baked_parts[0]
if len(baked_parts) > 1:
    bpy.ops.object.join()
body_obj = bpy.context.view_layer.objects.active

# Merge duplicate vertices along the Object_2/Object_3 seam so ARMATURE_AUTO bone-heat weighting succeeds cleanly
bm_clean = bmesh.new()
bm_clean.from_mesh(body_obj.data)
bmesh.ops.remove_doubles(bm_clean, verts=bm_clean.verts, dist=0.0005)
bm_clean.to_mesh(body_obj.data)
bm_clean.free()
body_obj.data.update()

# Auto-detect facing direction from foot vertices (toes stick out in facing direction!)
pts0, bb0 = collect_world_verts([body_obj])
foot_z_cutoff = bb0["min"][2] + bb0["size"][2] * 0.06
foot_ys = [p.y for p in pts0 if p.z <= foot_z_cutoff]
foot_y_mid = (min(foot_ys) + max(foot_ys)) / 2.0
print(f"Foot Y range: [{min(foot_ys):.4f}, {max(foot_ys):.4f}], mid={foot_y_mid:.4f}")
# If feet extend further toward +Y than -Y, model faces +Y -> rotate 180 deg around Z to face -Y!
if abs(max(foot_ys)) > abs(min(foot_ys)) + 0.02:
    print("Detected +Y facing direction -> rotating 180 deg around Z to face -Y.")
    body_obj.data.transform(mathutils.Matrix.Rotation(math.pi, 4, 'Z'))
    body_obj.data.update()
    pts0, bb0 = collect_world_verts([body_obj])

# Scale & align to Z-Anatomy skeleton
target_height = (skel_bb["max"][2] - skel_bb["min"][2]) * 1.008
scale = target_height / bb0["size"][2]

body_torso_y = [p.y * scale for p in pts0 if 0.9 <= (p.z - bb0["min"][2]) * scale <= 1.45 and abs(p.x * scale) <= 0.18]
body_torso_y_mid = (min(body_torso_y) + max(body_torso_y)) / 2.0

dx = skel_bb["center"][0] - bb0["center"][0] * scale
dy = (ref_torso_y_mid - body_torso_y_mid) - 0.010
dz = skel_bb["min"][2] - bb0["min"][2] * scale

xform = (
    mathutils.Matrix.Translation((dx, dy, dz))
    @ mathutils.Matrix.Diagonal((scale * 1.01, scale * 1.08, scale, 1.0))
)
body_obj.data.transform(xform)
body_obj.data.update()
body_obj.matrix_world = mathutils.Matrix.Identity(4)

aligned_pts, aligned_bb = collect_world_verts([body_obj])
print("Aligned A-pose muscular bbox:", aligned_bb)

# Measure actual A-pose arm endpoints to compute exact bone positions & gentle inward rotation
arm_pts_l = [p for p in aligned_pts if p.x > 0.20 and 0.70 <= p.z <= 1.45]
hand_l = max(arm_pts_l, key=lambda p: p.x) if arm_pts_l else mathutils.Vector((0.65, ref_torso_y_mid, 0.90))
print(f"Detected Left hand tip: ({hand_l.x:.3f}, {hand_l.y:.3f}, {hand_l.z:.3f})")

# Classify faces BEFORE gentle A-pose arm rotation so arm/torso boundaries are razor-sharp
face_labels = []
bm_tmp = bmesh.new()
bm_tmp.from_mesh(body_obj.data)
bm_tmp.faces.ensure_lookup_table()
for f in bm_tmp.faces:
    face_labels.append(classify_apose_muscle(f.calc_center_median(), f.normal, ref_torso_y_mid))
bm_tmp.free()

# 3. Gently pose A-pose arms inward to match Z-Anatomy skeleton & realistic skin!
ym = ref_torso_y_mid
sh_l = mathutils.Vector((0.175, ym, 1.39))
arm_vec = hand_l - sh_l
current_arm_angle_deg = math.degrees(math.atan2(arm_vec.x, -arm_vec.z))
# Z-Anatomy arms hang at ~9 deg from vertical
target_arm_angle_deg = 9.0
arm_rot_deg = max(0.0, current_arm_angle_deg - target_arm_angle_deg)
print(f"Current A-pose arm angle: {current_arm_angle_deg:.1f} deg -> rotating inward by {arm_rot_deg:.1f} deg")

arm_data = bpy.data.armatures.new("AutoPoseArm")
arm_obj = bpy.data.objects.new("AutoPoseArm", arm_data)
bpy.context.scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode='EDIT')

def add_bone(name, head, tail, parent=None):
    b = arm_data.edit_bones.new(name)
    b.head = mathutils.Vector(head)
    b.tail = mathutils.Vector(tail)
    if parent:
        b.parent = parent
    return b

hips = add_bone("Hips", (0, ym, 0.85), (0, ym, 1.05))
spine = add_bone("Spine", (0, ym, 1.05), (0, ym, 1.42), hips)
head = add_bone("Head", (0, ym, 1.42), (0, ym, 1.72), spine)

elbow_l = sh_l.lerp(hand_l, 0.48)
elbow_r = mathutils.Vector((-elbow_l.x, elbow_l.y, elbow_l.z))
sh_r = mathutils.Vector((-sh_l.x, sh_l.y, sh_l.z))
hand_r = mathutils.Vector((-hand_l.x, hand_l.y, hand_l.z))

l_arm = add_bone("LeftArm", sh_l, elbow_l, spine)
l_fore = add_bone("LeftForeArm", elbow_l, hand_l, l_arm)
r_arm = add_bone("RightArm", sh_r, elbow_r, spine)
r_fore = add_bone("RightForeArm", elbow_r, hand_r, r_arm)

l_leg = add_bone("LeftLeg", (0.095, ym, 0.86), (0.115, ym, 0.44), hips)
l_shin = add_bone("LeftShin", (0.115, ym, 0.44), (0.125, ym, 0.02), l_leg)
r_leg = add_bone("RightLeg", (-0.095, ym, 0.86), (-0.115, ym, 0.44), hips)
r_shin = add_bone("RightShin", (-0.115, ym, 0.44), (-0.125, ym, 0.02), r_leg)

bpy.ops.object.mode_set(mode='OBJECT')

bpy.ops.object.select_all(action='DESELECT')
body_obj.select_set(True)
arm_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.parent_set(type='ARMATURE_AUTO')

def rotate_bone_world(bone_name, axis_world, angle_deg):
    pb = arm_obj.pose.bones[bone_name]
    bmat = (arm_obj.matrix_world @ pb.matrix).to_3x3().normalized()
    local_axis = bmat.inverted() @ mathutils.Vector(axis_world).normalized()
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = pb.rotation_quaternion @ mathutils.Quaternion(local_axis, math.radians(angle_deg))
    bpy.context.view_layer.update()

if arm_rot_deg > 1.0:
    rotate_bone_world("LeftArm", (0, 1, 0), +arm_rot_deg * 0.88)
    rotate_bone_world("LeftForeArm", (0, 1, 0), +arm_rot_deg * 0.12)
    rotate_bone_world("RightArm", (0, 1, 0), -arm_rot_deg * 0.88)
    rotate_bone_world("RightForeArm", (0, 1, 0), -arm_rot_deg * 0.12)
rotate_bone_world("LeftLeg", (0, 1, 0), +4.5)
rotate_bone_world("LeftShin", (0, 1, 0), +1.0)
rotate_bone_world("RightLeg", (0, 1, 0), -4.5)
rotate_bone_world("RightShin", (0, 1, 0), -1.0)
bpy.context.view_layer.update()

dg = bpy.context.evaluated_depsgraph_get()
eo = body_obj.evaluated_get(dg)
posed_me = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=dg)
posed_me.transform(eo.matrix_world)
posed_obj = bpy.data.objects.new("PosedMuscular", posed_me)
bpy.context.scene.collection.objects.link(posed_obj)

print("FINAL posed muscular bbox:", collect_world_verts([posed_obj])[1])

# 4. Split posed mesh into 32 separate clickable muscle groups
shared_mats = list(posed_me.materials)
bm_src = bmesh.new()
bm_src.from_mesh(posed_me)
bm_src.faces.ensure_lookup_table()
uv_layer = bm_src.loops.layers.uv.active

faces_by_group = defaultdict(list)
for fi, gname in enumerate(face_labels):
    if fi < len(bm_src.faces):
        faces_by_group[gname].append(fi)

export_objs = []
muscle_metadata = {}

for gname, face_indices in sorted(faces_by_group.items()):
    if not face_indices:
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

    part_me = bpy.data.meshes.new(gname)
    bm_part.to_mesh(part_me)
    bm_part.free()
    for m in shared_mats:
        part_me.materials.append(m)
    part_me.update()

    part_obj = bpy.data.objects.new(gname, part_me)
    bpy.context.scene.collection.objects.link(part_obj)
    export_objs.append(part_obj)

    _, obb = collect_world_verts([part_obj])
    cx, cy, cz = obb["center"]
    latin, desc = MUSCLE_INFO.get(gname, (gname, f"Primary Job: Superficial muscular structure ({gname})."))
    side = "Left" if gname.startswith("Left ") else ("Right" if gname.startswith("Right ") else "Midline")
    muscle_metadata[gname] = {
        "id": gname,
        "name": gname,
        "englishName": gname,
        "latinTerm": latin,
        "ta2Id": "",
        "system": "muscles",
        "systemLabel": "Muscular System",
        "side": side,
        "definition": desc,
        "center": [round(cx, 4), round(cz, 4), round(-cy, 4)],
    }

bm_src.free()

# 5. Export Draco + JPEG compressed public/models/male/muscles.glb
bpy.ops.object.select_all(action='DESELECT')
for o in export_objs:
    o.hide_viewport = False
    o.hide_render = False
    o.hide_set(False)
    o.select_set(True)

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
print(f"\nExported {OUT_GLB} ({size_mb:.2f} MB)")

if os.path.exists(DB_PATH):
    with open(DB_PATH, "r", encoding="utf-8") as f:
        db = json.load(f)
    db["structures"].update(muscle_metadata)
    db["stats"]["totalStructures"] = len(db["structures"])
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False)
    print(f"Indexed {len(muscle_metadata)} muscle groups with Primary Job descriptions in {DB_PATH}")
