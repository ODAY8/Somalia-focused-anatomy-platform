import bpy
import bmesh
import os
import json
import math
import mathutils
from collections import Counter, defaultdict

WORKSPACE = r"c:\src\projects\medical_system"
SRC_GLB = os.path.join(WORKSPACE, "human_male_muscular_anatomy_model.glb")
Z_MUSCLES_GLB = r"C:\Users\KIIT\.gemini\antigravity\brain\69ca6e2d-e1f7-4eea-b6b4-bd0773c942b1\scratch\z_anatomy_muscles.glb"
SKELETON_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skeleton.glb")
OUT_GLB = os.path.join(WORKSPACE, "public", "models", "male", "muscles.glb")
DB_PATH = os.path.join(WORKSPACE, "public", "data", "anatomy_data.json")

SKIP_Z_KEYWORDS = ("fascia", "sheath", "bursa", "retinaculum", "aponeurosis", "ligament", "septum")

MUSCLE_INFO = {
    "Facial Muscles": ("Musculi faciei", "Primary Job: Control facial expressions (smiling, frowning, blinking), close the eyelids and lips, and assist chewing and speech."),
    "Cranial & Temporal Muscles": ("Musculus epicranius / temporalis", "Primary Job: Elevate and retract the lower jaw during chewing (temporalis) and move the scalp and eyebrows."),
    "Left Sternocleidomastoid": ("Musculus sternocleidomastoideus sinister", "Primary Job: Rotate the head to the right, tilt the head to the left, and flex the neck forward."),
    "Right Sternocleidomastoid": ("Musculus sternocleidomastoideus dexter", "Primary Job: Rotate the head to the left, tilt the head to the right, and flex the neck forward."),
    "Neck Muscles": ("Musculi colli", "Primary Job: Stabilize the cervical spine, assist swallowing and breathing, and support head movement."),
    "Left Pectoralis Major": ("Musculus pectoralis major sinister", "Primary Job: Pull the left arm inward across the chest (adduction), raise it forward (flexion), and rotate the shoulder medially during pushing movements."),
    "Right Pectoralis Major": ("Musculus pectoralis major dexter", "Primary Job: Pull the right arm inward across the chest (adduction), raise it forward (flexion), and rotate the shoulder medially during pushing movements."),
    "Left Serratus Anterior": ("Musculus serratus anterior sinister", "Primary Job: Protract (pull forward) and stabilize the left shoulder blade against the rib cage when punching or reaching."),
    "Right Serratus Anterior": ("Musculus serratus anterior dexter", "Primary Job: Protract (pull forward) and stabilize the right shoulder blade against the rib cage when punching or reaching."),
    "Left Rectus Abdominis": ("Musculus rectus abdominis sinister", "Primary Job: Flex the lumbar spine (crunching forward), stabilize the pelvis, and compress/protect the abdominal organs."),
    "Right Rectus Abdominis": ("Musculus rectus abdominis dexter", "Primary Job: Flex the lumbar spine (crunching forward), stabilize the pelvis, and compress/protect the abdominal organs."),
    "Left External Oblique": ("Musculus obliquus externus abdominis sinister", "Primary Job: Rotate the trunk to the right, bend the torso to the left, and stabilize the lateral abdominal wall."),
    "Right External Oblique": ("Musculus obliquus externus abdominis dexter", "Primary Job: Rotate the trunk to the left, bend the torso to the right, and stabilize the lateral abdominal wall."),
    "Left Trapezius": ("Musculus trapezius sinister", "Primary Job: Elevate (shrug), retract, and rotate the left shoulder blade, and support the neck."),
    "Right Trapezius": ("Musculus trapezius dexter", "Primary Job: Elevate (shrug), retract, and rotate the right shoulder blade, and support the neck."),
    "Left Latissimus Dorsi": ("Musculus latissimus dorsi sinister", "Primary Job: Pull the left arm downward and backward (extension and adduction) during pulling and climbing."),
    "Right Latissimus Dorsi": ("Musculus latissimus dorsi dexter", "Primary Job: Pull the right arm downward and backward (extension and adduction) during pulling and climbing."),
    "Lower Back (Erector Spinae)": ("Musculus erector spinae", "Primary Job: Extend (straighten) the spine, maintain upright posture, and control forward bending."),
    "Left Deltoid": ("Musculus deltoideus sinister", "Primary Job: Lift (abduct) the left arm out to the side, raise it forward, and swing it backward."),
    "Right Deltoid": ("Musculus deltoideus dexter", "Primary Job: Lift (abduct) the right arm out to the side, raise it forward, and swing it backward."),
    "Left Biceps Brachii": ("Musculus biceps brachii sinister", "Primary Job: Bend (flex) the left elbow joint and rotate the forearm palm-up (supination)."),
    "Right Biceps Brachii": ("Musculus biceps brachii dexter", "Primary Job: Bend (flex) the right elbow joint and rotate the forearm palm-up (supination)."),
    "Left Triceps Brachii": ("Musculus triceps brachii sinister", "Primary Job: Straighten (extend) the left elbow joint and stabilize the shoulder during pushing."),
    "Right Triceps Brachii": ("Musculus triceps brachii dexter", "Primary Job: Straighten (extend) the right elbow joint and stabilize the shoulder during pushing."),
    "Left Forearm Muscles": ("Musculi antebrachii sinistri", "Primary Job: Flex and extend the left wrist and fingers, generate grip strength, and rotate the forearm."),
    "Right Forearm Muscles": ("Musculi antebrachii dextri", "Primary Job: Flex and extend the right wrist and fingers, generate grip strength, and rotate the forearm."),
    "Left Hand Muscles": ("Musculi manus sinistrae", "Primary Job: Control fine precision movements of the left fingers and thumb."),
    "Right Hand Muscles": ("Musculi manus dextrae", "Primary Job: Control fine precision movements of the right fingers and thumb."),
    "Left Gluteus Maximus": ("Musculus gluteus maximus sinister", "Primary Job: Extend and externally rotate the left hip during standing, climbing stairs, and running."),
    "Right Gluteus Maximus": ("Musculus gluteus maximus dexter", "Primary Job: Extend and externally rotate the right hip during standing, climbing stairs, and running."),
    "Left Quadriceps Femoris": ("Musculus quadriceps femoris sinister", "Primary Job: Straighten (extend) the left knee joint for walking, running, kicking, and standing up."),
    "Right Quadriceps Femoris": ("Musculus quadriceps femoris dexter", "Primary Job: Straighten (extend) the right knee joint for walking, running, kicking, and standing up."),
    "Left Sartorius & Hip Flexors": ("Musculus sartorius sinister", "Primary Job: Flex, abduct, and externally rotate the left hip while flexing the knee."),
    "Right Sartorius & Hip Flexors": ("Musculus sartorius dexter", "Primary Job: Flex, abduct, and externally rotate the right hip while flexing the knee."),
    "Left Adductors": ("Musculi adductores femoris sinistri", "Primary Job: Pull the left thigh inward toward the midline and stabilize the pelvis while walking."),
    "Right Adductors": ("Musculi adductores femoris dextri", "Primary Job: Pull the right thigh inward toward the midline and stabilize the pelvis while walking."),
    "Left Hamstrings": ("Musculi posteriores femoris sinistri", "Primary Job: Bend (flex) the left knee joint and extend the hip backward while walking and sprinting."),
    "Right Hamstrings": ("Musculi posteriores femoris dexteri", "Primary Job: Bend (flex) the right knee joint and extend the hip backward while walking and sprinting."),
    "Left Tibialis Anterior": ("Musculus tibialis anterior sinister", "Primary Job: Lift the front of the left foot upward (dorsiflexion) during walking and invert the ankle."),
    "Right Tibialis Anterior": ("Musculus tibialis anterior dexter", "Primary Job: Lift the front of the right foot upward (dorsiflexion) during walking and invert the ankle."),
    "Left Calf (Gastrocnemius & Soleus)": ("Musculus triceps surae sinister", "Primary Job: Point the left foot downward (plantarflexion) to push off the ground when walking or jumping."),
    "Right Calf (Gastrocnemius & Soleus)": ("Musculus triceps surae dexter", "Primary Job: Point the right foot downward (plantarflexion) to push off the ground when walking or jumping."),
    "Left Foot Muscles": ("Musculi pedis sinistri", "Primary Job: Support the arches of the left foot, absorb shock, and move the toes."),
    "Right Foot Muscles": ("Musculi pedis dexteri", "Primary Job: Support the arches of the right foot, absorb shock, and move the toes."),
}

def map_z_muscle_name(zname, x_pos):
    low = zname.lower()
    if low.endswith(".l"):
        side = "Left"
    elif low.endswith(".r"):
        side = "Right"
    else:
        side = "Left" if x_pos >= 0 else "Right"

    # Chest & Thorax
    if "pectoralis" in low:
        return f"{side} Pectoralis Major"
    if "serratus anterior" in low:
        return f"{side} Serratus Anterior"

    # Abdomen
    if "rectus abdominis" in low or "pyramidalis" in low:
        return f"{side} Rectus Abdominis"
    if "oblique" in low or "transversus abdominis" in low:
        return f"{side} External Oblique"

    # Back
    if "trapezius" in low:
        return f"{side} Trapezius"
    if "latissimus" in low or "teres major" in low or "infraspinatus" in low or "rhomboid" in low:
        return f"{side} Latissimus Dorsi"
    if any(k in low for k in ("erector", "iliocostalis", "longissimus", "spinalis", "multifidus", "quadratus lumborum")):
        return "Lower Back (Erector Spinae)"

    # Neck & Head
    if "sternocleidomastoid" in low:
        return f"{side} Sternocleidomastoid"
    if any(k in low for k in ("platysma", "hyoid", "scalene", "splenius", "levator scapulae", "longus colli", "digastric")):
        return "Neck Muscles"
    if any(k in low for k in ("temporalis", "occipitofrontalis", "auricular", "epicran")):
        return "Cranial & Temporal Muscles"
    if any(k in low for k in ("orbicularis", "zygomatic", "masseter", "buccinator", "nasalis", "mentalis", "depressor", "levator labii", "corrugator", "procerus", "risorius", "pterygoid")):
        return "Facial Muscles"

    # Shoulder & Upper Limb
    if "deltoid" in low:
        return f"{side} Deltoid"
    if any(k in low for k in ("biceps brachii", "brachialis", "coracobrachialis")):
        return f"{side} Biceps Brachii"
    if "triceps" in low or "anconeus" in low:
        return f"{side} Triceps Brachii"
    if any(k in low for k in ("brachioradialis", "pronator", "supinator", "carpi", "digitorum", "pollicis longus", "indicis", "palmaris longus")):
        if "of foot" not in low and "hallucis" not in low:
            return f"{side} Forearm Muscles"
    if any(k in low for k in ("thenar", "lumbrical", "interosse", "abductor pollicis brevis", "flexor pollicis brevis", "opponens", "adductor pollicis", "palmaris brevis", "digiti minimi")):
        if "of foot" not in low:
            return f"{side} Hand Muscles"

    # Hip & Lower Limb
    if any(k in low for k in ("gluteus", "piriformis", "gemellus", "obturator", "quadratus femoris", "tensor fasciae")):
        return f"{side} Gluteus Maximus"
    if "sartorius" in low or "iliopsoas" in low or "psoas" in low or "iliacus" in low or "pectineus" in low:
        return f"{side} Sartorius & Hip Flexors"
    if any(k in low for k in ("adductor", "gracilis")):
        return f"{side} Adductors"
    if any(k in low for k in ("rectus femoris", "vastus")):
        return f"{side} Quadriceps Femoris"
    if any(k in low for k in ("biceps femoris", "semitendinosus", "semimembranosus")):
        return f"{side} Hamstrings"
    if any(k in low for k in ("gastrocnemius", "soleus", "plantaris", "popliteus", "tibialis posterior", "flexor hallucis longus", "flexor digitorum longus")):
        return f"{side} Calf (Gastrocnemius & Soleus)"
    if any(k in low for k in ("tibialis anterior", "fibularis", "peroneus", "extensor digitorum longus", "extensor hallucis longus")):
        return f"{side} Tibialis Anterior"
    if any(k in low for k in ("of foot", "hallucis", "plantar", "calcane")):
        return f"{side} Foot Muscles"

    return None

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

bpy.ops.wm.read_factory_settings(use_empty=True)

# 1. Load Z-Anatomy real muscles and build 3D anatomical KDTree
bpy.ops.import_scene.gltf(filepath=Z_MUSCLES_GLB)
bpy.context.view_layer.update()
z_muscle_objs = [
    o for o in bpy.data.objects
    if o.type == 'MESH' and not any(k in o.name.lower() for k in SKIP_Z_KEYWORDS)
]

dg = bpy.context.evaluated_depsgraph_get()
muscle_pts = []  # (Vector, clean_muscle_group)
for mo in z_muscle_objs:
    eo = mo.evaluated_get(dg)
    me = eo.to_mesh()
    mw = eo.matrix_world
    # Quick centroid X
    verts_w = [mw @ v.co for v in me.vertices]
    if not verts_w:
        eo.to_mesh_clear()
        continue
    cx = sum(v.x for v in verts_w) / len(verts_w)
    mgroup = map_z_muscle_name(mo.name, cx)
    if mgroup:
        # Subsample slightly if huge mesh for fast balanced KDTree
        step = max(1, len(verts_w) // 400)
        for v in verts_w[::step]:
            muscle_pts.append((v, mgroup))
    eo.to_mesh_clear()

kd = mathutils.kdtree.KDTree(len(muscle_pts))
for idx, (pt, _) in enumerate(muscle_pts):
    kd.insert(pt, idx)
kd.balance()
print(f"Built Z-Anatomy muscle KDTree with {len(muscle_pts)} points across {len(set(m for _, m in muscle_pts))} anatomical muscles.")

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# 2. Load Z-Anatomy skeleton for exact height & torso Y reference
bpy.ops.import_scene.gltf(filepath=SKELETON_GLB)
bpy.context.view_layer.update()
skel_meshes = [o for o in bpy.data.objects if o.type == 'MESH']
skel_pts, skel_bb = collect_world_verts(skel_meshes)
torso_skel_y = [p.y for p in skel_pts if 0.9 <= p.z <= 1.45 and abs(p.x) <= 0.18]
ref_torso_y_mid = (min(torso_skel_y) + max(torso_skel_y)) / 2.0

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# 3. Load, join, clean, align, and pose human_male_muscular_anatomy_model.glb
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
bpy.context.view_layer.update()
imported_meshes = [o for o in bpy.data.objects if o.type == 'MESH']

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

bm_clean = bmesh.new()
bm_clean.from_mesh(body_obj.data)
bmesh.ops.remove_doubles(bm_clean, verts=bm_clean.verts, dist=0.0005)
bm_clean.to_mesh(body_obj.data)
bm_clean.free()
body_obj.data.update()

pts0, bb0 = collect_world_verts([body_obj])
foot_z_cutoff = bb0["min"][2] + bb0["size"][2] * 0.06
foot_ys = [p.y for p in pts0 if p.z <= foot_z_cutoff]
if abs(max(foot_ys)) > abs(min(foot_ys)) + 0.02:
    body_obj.data.transform(mathutils.Matrix.Rotation(math.pi, 4, 'Z'))
    body_obj.data.update()
    pts0, bb0 = collect_world_verts([body_obj])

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

aligned_pts, _ = collect_world_verts([body_obj])
arm_pts_l = [p for p in aligned_pts if p.x > 0.20 and 0.70 <= p.z <= 1.45]
hand_l = max(arm_pts_l, key=lambda p: p.x) if arm_pts_l else mathutils.Vector((0.65, ref_torso_y_mid, 0.90))

ym = ref_torso_y_mid
sh_l = mathutils.Vector((0.175, ym, 1.39))
arm_vec = hand_l - sh_l
arm_rot_deg = max(0.0, math.degrees(math.atan2(arm_vec.x, -arm_vec.z)) - 9.0)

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

# 4. Classify every face of the POSED mesh by exact nearest Z-Anatomy 3D muscle in KDTree!
shared_mats = list(posed_me.materials)
bm_src = bmesh.new()
bm_src.from_mesh(posed_me)
bm_src.faces.ensure_lookup_table()
uv_layer = bm_src.loops.layers.uv.active

face_labels = []
for f in bm_src.faces:
    fc = f.calc_center_median()
    _, idx, _ = kd.find(fc)
    face_labels.append(muscle_pts[idx][1])

# Smooth muscle boundaries with 2 passes of neighbor majority voting (removes jagged triangles!)
for _ in range(2):
    next_labels = list(face_labels)
    for f in bm_src.faces:
        nbr_labels = [face_labels[f.index]]
        for e in f.edges:
            for lf in e.link_faces:
                if lf != f:
                    nbr_labels.append(face_labels[lf.index])
        most_common = Counter(nbr_labels).most_common(1)[0][0]
        next_labels[f.index] = most_common
    face_labels = next_labels

faces_by_group = defaultdict(list)
for fi, gname in enumerate(face_labels):
    faces_by_group[gname].append(fi)

print(f"Partitioned posed muscular model into {len(faces_by_group)} exact anatomical muscles:")
export_objs = []
muscle_metadata = {}

for gname, face_indices in sorted(faces_by_group.items()):
    if len(face_indices) < 5:
        continue
    print(f"  - {gname}: {len(face_indices)} faces")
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
    latin, desc = MUSCLE_INFO.get(gname, (gname, f"Primary Job: Anatomical muscle ({gname})."))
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
    print(f"Indexed {len(muscle_metadata)} anatomical muscles in {DB_PATH}")
