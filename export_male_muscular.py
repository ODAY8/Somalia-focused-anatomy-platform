import bpy
import bmesh
import os
import json
import math
import mathutils
from collections import defaultdict

WORKSPACE = r"c:\src\projects\medical_system"
SRC_GLB = os.path.join(WORKSPACE, "male_base_muscular_anatomy.glb")
SKELETON_GLB = os.path.join(WORKSPACE, "public", "models", "male", "skeleton.glb")
OUT_GLB = os.path.join(WORKSPACE, "public", "models", "male", "muscles.glb")
DB_PATH = os.path.join(WORKSPACE, "public", "data", "anatomy_data.json")

MUSCLE_INFO = {
    "Facial Muscles": ("Musculi faciei", "Muscles of facial expression surrounding the orbits, nose, and mouth."),
    "Cranial & Temporal Muscles": ("Musculus epicranius / temporalis", "Muscles covering the cranial vault and temporal fossa, including temporalis and occipitofrontalis."),
    "Neck Muscles (Sternocleidomastoid)": ("Musculus sternocleidomastoideus", "Superficial cervical musculature responsible for head rotation, flexion, and stabilization."),
    "Pectoralis Major": ("Musculus pectoralis major", "Large fan-shaped superficial muscle of the anterior chest wall that adducts and medially rotates the humerus."),
    "Rectus Abdominis": ("Musculus rectus abdominis", "Paired anterior abdominal wall muscle segmented by tendinous intersections, responsible for trunk flexion."),
    "Left External Oblique": ("Musculus obliquus externus abdominis sinister", "Left lateral abdominal wall muscle assisting trunk rotation, lateral flexion, and core stability."),
    "Right External Oblique": ("Musculus obliquus externus abdominis dexter", "Right lateral abdominal wall muscle assisting trunk rotation, lateral flexion, and core stability."),
    "Trapezius": ("Musculus trapezius", "Large superficial muscle of the upper back and posterior neck that elevates, retracts, and rotates the scapula."),
    "Latissimus Dorsi": ("Musculus latissimus dorsi", "Broad superficial muscle of the mid and lower back responsible for shoulder extension, adduction, and internal rotation."),
    "Lower Back (Erector Spinae)": ("Musculus erector spinae", "Deep and intermediate lumbar spinal musculature supporting posture and vertebral extension."),
    "Left Deltoid": ("Musculus deltoideus sinister", "Left multipennate shoulder muscle responsible for arm abduction, flexion, and extension."),
    "Right Deltoid": ("Musculus deltoideus dexter", "Right multipennate shoulder muscle responsible for arm abduction, flexion, and extension."),
    "Left Biceps Brachii": ("Musculus biceps brachii sinister", "Left anterior upper arm muscle that flexes the elbow and supinates the forearm."),
    "Right Biceps Brachii": ("Musculus biceps brachii dexter", "Right anterior upper arm muscle that flexes the elbow and supinates the forearm."),
    "Left Triceps Brachii": ("Musculus triceps brachii sinister", "Left posterior upper arm muscle responsible for elbow extension."),
    "Right Triceps Brachii": ("Musculus triceps brachii dexter", "Right posterior upper arm muscle responsible for elbow extension."),
    "Left Forearm Muscles": ("Musculi antebrachii sinistri", "Left anterior flexor and posterior extensor muscle compartments of the forearm."),
    "Right Forearm Muscles": ("Musculi antebrachii dextri", "Right anterior flexor and posterior extensor muscle compartments of the forearm."),
    "Left Hand Muscles": ("Musculi manus sinistrae", "Intrinsic musculature of the left hand controlling fine finger and thumb movements."),
    "Right Hand Muscles": ("Musculi manus dextrae", "Intrinsic musculature of the right hand controlling fine finger and thumb movements."),
    "Left Gluteus Maximus": ("Musculus gluteus maximus sinister", "Left gluteal muscle group responsible for hip extension, external rotation, and pelvic stability."),
    "Right Gluteus Maximus": ("Musculus gluteus maximus dexter", "Right gluteal muscle group responsible for hip extension, external rotation, and pelvic stability."),
    "Left Quadriceps Femoris": ("Musculus quadriceps femoris sinister", "Left anterior thigh muscle group (rectus femoris and vastus muscles) responsible for knee extension."),
    "Right Quadriceps Femoris": ("Musculus quadriceps femoris dexter", "Right anterior thigh muscle group (rectus femoris and vastus muscles) responsible for knee extension."),
    "Left Hamstrings": ("Musculi posteriores femoris sinistri", "Left posterior thigh muscles (biceps femoris, semitendinosus, semimembranosus) that flex the knee and extend the hip."),
    "Right Hamstrings": ("Musculi posteriores femoris dexteri", "Right posterior thigh muscles (biceps femoris, semitendinosus, semimembranosus) that flex the knee and extend the hip."),
    "Left Tibialis Anterior": ("Musculus tibialis anterior sinister", "Left anterior lower leg musculature responsible for ankle dorsiflexion and foot inversion."),
    "Right Tibialis Anterior": ("Musculus tibialis anterior dexter", "Right anterior lower leg musculature responsible for ankle dorsiflexion and foot inversion."),
    "Left Calf (Gastrocnemius & Soleus)": ("Musculus triceps surae sinister", "Left posterior lower leg calf musculature responsible for plantarflexion of the ankle."),
    "Right Calf (Gastrocnemius & Soleus)": ("Musculus triceps surae dexter", "Right posterior lower leg calf musculature responsible for plantarflexion of the ankle."),
    "Left Foot Muscles": ("Musculi pedis sinistri", "Intrinsic dorsal and plantar musculature of the left foot."),
    "Right Foot Muscles": ("Musculi pedis dexteri", "Intrinsic dorsal and plantar musculature of the right foot."),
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

def classify_tpose_muscle(fc, fn, torso_y_mid):
    """Classify each face BEFORE bending arms (in clean T-pose space) so arm/torso boundaries are 100% crisp!"""
    x, y, z = fc.x, fc.y, fc.z
    ax = abs(x)
    side = "Left" if x >= 0 else "Right"
    is_back = (y > torso_y_mid + 0.015) or (fn.y > 0.35)

    if z >= 1.50:
        return "Facial Muscles" if y < torso_y_mid - 0.01 else "Cranial & Temporal Muscles"
    if z >= 1.40 and ax < 0.11:
        return "Trapezius" if is_back else "Neck Muscles (Sternocleidomastoid)"

    if z >= 1.20 and ax > 0.17:
        if ax < 0.27:
            return f"{side} Deltoid"
        if ax < 0.50:
            return f"{side} Triceps Brachii" if is_back else f"{side} Biceps Brachii"
        if ax < 0.74:
            return f"{side} Forearm Muscles"
        return f"{side} Hand Muscles"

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

# 2. Import male_base_muscular_anatomy.glb & align to Z-Anatomy skeleton height/center
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
bpy.context.view_layer.update()

body_src = bpy.data.objects.get("body_low__Body_Low_SP_blinn1SG1_0")
if not body_src:
    raise RuntimeError("Could not find 'body_low__Body_Low_SP_blinn1SG1_0'")

dg = bpy.context.evaluated_depsgraph_get()
eo = body_src.evaluated_get(dg)
baked_me = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=dg)
baked_me.transform(eo.matrix_world)
body_obj = bpy.data.objects.new("MuscularBody", baked_me)
bpy.context.scene.collection.objects.link(body_obj)

for o in list(bpy.data.objects):
    if o != body_obj:
        bpy.data.objects.remove(o, do_unlink=True)

body_pts, body_bb = collect_world_verts([body_obj])
target_height = (skel_bb["max"][2] - skel_bb["min"][2]) * 1.005
scale = target_height / body_bb["size"][2]

body_torso_y = [p.y * scale for p in body_pts if 0.9 <= (p.z - body_bb["min"][2]) * scale <= 1.45 and abs(p.x * scale) <= 0.18]
body_torso_y_mid = (min(body_torso_y) + max(body_torso_y)) / 2.0

dx = skel_bb["center"][0] - body_bb["center"][0] * scale
dy = (ref_torso_y_mid - body_torso_y_mid) - 0.016
dz = skel_bb["min"][2] - body_bb["min"][2] * scale

# Slight Y-depth envelope (1.16) so ribcage and sternum sit cleanly inside the muscular chest
xform = (
    mathutils.Matrix.Translation((dx, dy, dz))
    @ mathutils.Matrix.Diagonal((scale * 1.02, scale * 1.16, scale, 1.0))
)
body_obj.data.transform(xform)
body_obj.data.update()
body_obj.matrix_world = mathutils.Matrix.Identity(4)

# Classify faces while in clean T-pose (stored by face index so labels survive armature posing!)
face_labels = []
bm_tmp = bmesh.new()
bm_tmp.from_mesh(body_obj.data)
bm_tmp.faces.ensure_lookup_table()
for f in bm_tmp.faces:
    face_labels.append(classify_tpose_muscle(f.calc_center_median(), f.normal, ref_torso_y_mid))
bm_tmp.free()

# 3. Build a clean 10-bone armature and pose T-pose arms down & legs inward to match Z-Anatomy!
ym = ref_torso_y_mid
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

l_arm = add_bone("LeftArm", (0.17, ym, 1.40), (0.48, ym, 1.40), spine)
l_fore = add_bone("LeftForeArm", (0.48, ym, 1.40), (0.94, ym, 1.40), l_arm)
r_arm = add_bone("RightArm", (-0.17, ym, 1.40), (-0.48, ym, 1.40), spine)
r_fore = add_bone("RightForeArm", (-0.48, ym, 1.40), (-0.94, ym, 1.40), r_arm)

l_leg = add_bone("LeftLeg", (0.10, ym, 0.86), (0.15, ym, 0.44), hips)
l_shin = add_bone("LeftShin", (0.15, ym, 0.44), (0.19, ym, 0.02), l_leg)
r_leg = add_bone("RightLeg", (-0.10, ym, 0.86), (-0.15, ym, 0.44), hips)
r_shin = add_bone("RightShin", (-0.15, ym, 0.44), (-0.19, ym, 0.02), r_leg)

bpy.ops.object.mode_set(mode='OBJECT')

# Bind mesh to armature with automatic heat-map weights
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

# Rotate horizontal T-pose arms down into anatomical stance & legs cleanly around femur/tibia
rotate_bone_world("LeftArm", (0, 1, 0), +74.0)
rotate_bone_world("LeftForeArm", (0, 1, 0), +3.0)
rotate_bone_world("RightArm", (0, 1, 0), -74.0)
rotate_bone_world("RightForeArm", (0, 1, 0), -3.0)
rotate_bone_world("LeftLeg", (0, 1, 0), +4.0)
rotate_bone_world("LeftShin", (0, 1, 0), +1.0)
rotate_bone_world("RightLeg", (0, 1, 0), -4.0)
rotate_bone_world("RightShin", (0, 1, 0), -1.0)
bpy.context.view_layer.update()

# Bake posed mesh
dg = bpy.context.evaluated_depsgraph_get()
eo = body_obj.evaluated_get(dg)
posed_me = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=dg)
posed_me.transform(eo.matrix_world)
posed_obj = bpy.data.objects.new("PosedMuscular", posed_me)
bpy.context.scene.collection.objects.link(posed_obj)

print("FINAL posed muscular body bbox:", collect_world_verts([posed_obj])[1])

# 4. Split posed mesh by pre-computed clean muscle group labels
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
    latin, desc = MUSCLE_INFO.get(gname, (gname, f"{gname} — superficial muscular anatomy structure."))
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
    print(f"Indexed {len(muscle_metadata)} posed muscle groups in {DB_PATH}")
