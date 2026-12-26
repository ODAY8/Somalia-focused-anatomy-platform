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

# Clean whole-body part definitions: (Latin TA2 term, description)
BODY_PART_INFO = {
    "Nose": ("Nasus", "External nasal structure located centrally on the face, forming the primary entrance to the respiratory tract."),
    "Left Ear": ("Auris sinistra", "Left external ear (auricle/pinna) responsible for collecting and funneling sound waves into the external acoustic meatus."),
    "Right Ear": ("Auris dextra", "Right external ear (auricle/pinna) responsible for collecting and funneling sound waves into the external acoustic meatus."),
    "Left Eye": ("Oculus sinister", "Left orbital region and eye surface, including the eyelids and ocular globe."),
    "Right Eye": ("Oculus dexter", "Right orbital region and eye surface, including the eyelids and ocular globe."),
    "Forehead": ("Frons", "Anterior cranial region extending from the eyebrows superiorly to the hairline."),
    "Head & Scalp": ("Caput / Cranium", "Cranial vault and scalp covering the parietal, temporal, and occipital regions of the head."),
    "Left Cheek": ("Bucca sinistra", "Left lateral facial region overlying the zygomatic arch, maxilla, and buccinator/masseter muscles."),
    "Right Cheek": ("Bucca dextra", "Right lateral facial region overlying the zygomatic arch, maxilla, and buccinator/masseter muscles."),
    "Mouth & Lips": ("Os / Labia oris", "Oral region and upper/lower lips surrounding the oral fissure."),
    "Chin & Jaw": ("Mentum / Mandibula", "Mental and submandibular region forming the lower anterior contour of the face."),
    "Neck": ("Collum / Cervix", "Cervical region connecting the head to the thorax, containing the airway, major vessels, and cervical spine."),
    "Chest": ("Thorax / Pectus", "Anterior thoracic wall overlying the pectoral muscles, sternum, rib cage, heart, and lungs."),
    "Abdomen": ("Abdomen", "Anterior and lateral abdominal wall between the costal margin and pelvis, enclosing the digestive viscera."),
    "Pelvis & Groin": ("Pelvis / Regio pubica", "Lower anterior trunk and pelvic/inguinal region bridging the abdomen and lower limbs."),
    "Upper Back": ("Dorsum superius", "Posterior thoracic region overlying the scapulae, trapezius, and thoracic vertebral column."),
    "Lower Back": ("Lumbus / Regio lumbalis", "Posterior lumbar and sacral region supporting the lower spine."),
    "Left Buttock": ("Clunis sinistra", "Left gluteal region overlying the gluteus maximus, medius, and minimus muscles."),
    "Right Buttock": ("Clunis dextra", "Right gluteal region overlying the gluteus maximus, medius, and minimus muscles."),
    "Left Shoulder": ("Humerus / Regio deltoidea sinistra", "Left deltoid and shoulder region surrounding the glenohumeral joint."),
    "Right Shoulder": ("Humerus / Regio deltoidea dextra", "Right deltoid and shoulder region surrounding the glenohumeral joint."),
    "Left Upper Arm": ("Brachium sinistrum", "Left upper arm between the shoulder and elbow, enclosing the humerus, biceps, and triceps."),
    "Right Upper Arm": ("Brachium dextrum", "Right upper arm between the shoulder and elbow, enclosing the humerus, biceps, and triceps."),
    "Left Elbow": ("Cubitus sinister", "Left cubital region surrounding the elbow joint."),
    "Right Elbow": ("Cubitus dexter", "Right cubital region surrounding the elbow joint."),
    "Left Forearm": ("Antebrachium sinistrum", "Left forearm between the elbow and wrist, enclosing the radius, ulna, and flexor/extensor muscles."),
    "Right Forearm": ("Antebrachium dextrum", "Right forearm between the elbow and wrist, enclosing the radius, ulna, and flexor/extensor muscles."),
    "Left Hand": ("Manus sinistra", "Left wrist, palm, dorsum, and digits of the hand."),
    "Right Hand": ("Manus dextra", "Right wrist, palm, dorsum, and digits of the hand."),
    "Left Thigh": ("Femur / Regio femoralis sinistra", "Left upper leg between the hip and knee, enclosing the femur and quadriceps/hamstring muscles."),
    "Right Thigh": ("Femur / Regio femoralis dextra", "Right upper leg between the hip and knee, enclosing the femur and quadriceps/hamstring muscles."),
    "Left Knee": ("Genu sinistrum", "Left knee region surrounding the patella and tibiofemoral joint."),
    "Right Knee": ("Genu dextrum", "Right knee region surrounding the patella and tibiofemoral joint."),
    "Left Lower Leg": ("Crus sinistrum", "Left lower leg and ankle between the knee and foot, enclosing the tibia, fibula, and calf muscles."),
    "Right Lower Leg": ("Crus dextrum", "Right lower leg and ankle between the knee and foot, enclosing the tibia, fibula, and calf muscles."),
    "Left Foot": ("Pes sinister", "Left foot including the dorsum, sole, heel, and toes."),
    "Right Foot": ("Pes dexter", "Right foot including the dorsum, sole, heel, and toes."),
}

def map_region_to_body_part(rname, fc):
    """Map any fine-grained Z-Anatomy region name (+ face center fallback) to a clean whole body part."""
    low = rname.lower()
    # Determine anatomical side from suffix or X coordinate (+X is anatomical Left, -X is Right)
    if low.endswith(".l"):
        side = "Left"
    elif low.endswith(".r"):
        side = "Right"
    else:
        side = "Left" if fc.x >= 0 else "Right"

    # Head & Face
    if any(k in low for k in ("nasal", "nose", "nostril", "naris")):
        return "Nose"
    if any(k in low for k in ("auric", "ear", "helix", "tragus", "concha", "lobule", "triangular fossa", "scapha", "cymba", "incisura", "mastoid", "crus of")):
        return f"{side} Ear"
    if any(k in low for k in ("orbital", "eyelid", "palpebr", "eyebrow", "canthus")):
        return f"{side} Eye"
    if "frontal" in low:
        return "Forehead"
    if any(k in low for k in ("oral", "lip", "philtrum", "mouth")):
        return "Mouth & Lips"
    if any(k in low for k in ("mental", "submandib", "chin")):
        return "Chin & Jaw"
    if any(k in low for k in ("buccal", "zygomat", "parotid", "cheek", "infra-orbital", "infraorbital")):
        return f"{side} Cheek"
    if any(k in low for k in ("parietal", "occipital", "temporal", "epicran", "vertex")):
        return "Head & Scalp"

    # Neck
    if any(k in low for k in ("neck", "cervic", "sternocleido", "carotid", "supraclavic", "omoclavic", "muscular triangle", "jugular")):
        return "Neck"

    # Upper Limbs
    if "deltoid" in low:
        return f"{side} Shoulder"
    if any(k in low for k in ("hand", "palm", "wrist", "carpal", "thenar", "hypothenar", "radial foveola", "digit of hand", "digits of hand", "finger", "thumb")):
        return f"{side} Hand"
    if any(k in low for k in ("forearm", "antebrach")):
        return f"{side} Forearm"
    if any(k in low for k in ("elbow", "cubit")):
        return f"{side} Elbow"
    if any(k in low for k in ("arm", "brach")):
        return f"{side} Upper Arm"

    # Lower Limbs
    if any(k in low for k in ("foot", "sole", "heel", "calcane", "plantar", "toe", "digits of foot", "arch of foot", "malleol")):
        return f"{side} Foot"
    if any(k in low for k in ("knee", "patell", "poplite")):
        return f"{side} Knee"
    if any(k in low for k in ("thigh", "femor")):
        return f"{side} Thigh"
    if any(k in low for k in ("leg", "sural", "crural", "ankle", "talocrural", "retromalleol")):
        return f"{side} Lower Leg"

    # Trunk (Chest, Abdomen, Pelvis, Back, Buttocks)
    if any(k in low for k in ("glute", "buttock", "hip")):
        return f"{side} Buttock"
    if any(k in low for k in ("lumbar", "sacral")):
        return "Lower Back"
    if any(k in low for k in ("scapul", "vertebr", "auscultation", "back", "dorsal")):
        return "Upper Back"
    if any(k in low for k in ("pector", "prestern", "mammar", "infraclavic", "axill", "thorac", "sternal", "chest")):
        return "Chest"
    if any(k in low for k in ("pubic", "urogenit", "perine", "anal", "pudend", "inguin")):
        return "Pelvis & Groin"
    if any(k in low for k in ("epigast", "umbilic", "hypochondr", "hypogast", "abdom", "flank")):
        return "Abdomen"

    # Geometric fallback by height/depth
    if fc.z > 1.50:
        return "Head & Scalp"
    if fc.z > 1.38:
        return "Neck"
    if fc.z > 1.12:
        return "Upper Back" if fc.y > 0.02 else "Chest"
    if fc.z > 0.90:
        return "Lower Back" if fc.y > 0.02 else "Abdomen"
    if fc.z > 0.78:
        return f"{side} Buttock" if fc.y > 0.02 else "Pelvis & Groin"
    return f"{side} Thigh"

bpy.ops.wm.read_factory_settings(use_empty=True)

# 1. Import Z-Anatomy body regions as spatial label reference
bpy.ops.import_scene.gltf(filepath=REGIONS_GLB)
bpy.context.view_layer.update()
region_meshes = [
    o for o in bpy.data.objects
    if o.type == 'MESH' and not any(k in o.name.lower() for k in SKIP_REGION_KEYWORDS)
]

depsgraph = bpy.context.evaluated_depsgraph_get()
region_points = []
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

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# 3. Import & pose realistic_male_character__survivor.glb
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
bpy.context.view_layer.update()
char_objs = list(bpy.data.objects)

armature = next((o for o in char_objs if o.type == 'ARMATURE'), None)
if not armature:
    raise RuntimeError("Armature not found")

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

rotate_pose_bone_world(armature, "mixamorig:LeftArm_016", (0, 1, 0), +16.5)
rotate_pose_bone_world(armature, "mixamorig:LeftForeArm_017", (0, 1, 0), +3.5)
rotate_pose_bone_world(armature, "mixamorig:RightArm_043", (0, 1, 0), -16.5)
rotate_pose_bone_world(armature, "mixamorig:RightForeArm_00", (0, 1, 0), -3.5)
rotate_pose_bone_world(armature, "mixamorig:LeftUpLeg_02", (0, 1, 0), +6.5)
rotate_pose_bone_world(armature, "mixamorig:RightUpLeg_07", (0, 1, 0), -6.5)
rotate_pose_bone_world(armature, "mixamorig:LeftLeg_03", (0, 1, 0), +1.5)
rotate_pose_bone_world(armature, "mixamorig:RightLeg_08", (0, 1, 0), -1.5)
bpy.context.view_layer.update()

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

# 4. Partition body_obj into clean, whole body parts (Nose, Left Ear, Right Ear, Chest, Abdomen, Legs, etc.)
src_me = body_obj.data
shared_mats = list(src_me.materials)

bm_src = bmesh.new()
bm_src.from_mesh(src_me)
bm_src.faces.ensure_lookup_table()
uv_layer = bm_src.loops.layers.uv.active

faces_by_part = defaultdict(list)
for f in bm_src.faces:
    fc = f.calc_center_median()
    _, idx, _ = kd.find(fc)
    rname = region_points[idx][1]
    part_name = map_region_to_body_part(rname, fc)
    faces_by_part[part_name].append(f.index)

print(f"Grouped realistic male body ({len(bm_src.faces)} faces) into {len(faces_by_part)} clean whole body parts:")
for pname, fidx in sorted(faces_by_part.items()):
    print(f"  - {pname}: {len(fidx)} faces")

export_objs = []
part_metadata = {}

for pname, face_indices in sorted(faces_by_part.items()):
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

    part_me = bpy.data.meshes.new(pname)
    bm_part.to_mesh(part_me)
    bm_part.free()
    for m in shared_mats:
        part_me.materials.append(m)
    part_me.update()

    part_obj = bpy.data.objects.new(pname, part_me)
    bpy.context.scene.collection.objects.link(part_obj)
    export_objs.append(part_obj)

    _, obb = collect_world_verts([part_obj])
    cx, cy, cz = obb["center"]
    latin, desc = BODY_PART_INFO.get(pname, (pname, f"{pname} — outer body surface part."))
    side = "Left" if pname.startswith("Left ") else ("Right" if pname.startswith("Right ") else "Midline")
    part_metadata[pname] = {
        "id": pname,
        "name": pname,
        "englishName": pname,
        "latinTerm": latin,
        "ta2Id": "",
        "system": "skin",
        "systemLabel": "Integumentary System (Skin)",
        "side": side,
        "definition": desc,
        "center": [round(cx, 4), round(cz, 4), round(-cy, 4)],
    }

bm_src.free()

# Attach realistic eye meshes to "Right Eye" / "Left Eye" names so clicking the eyeball selects Right Eye / Left Eye!
if eye_r_obj:
    eye_r_obj.name = "Right Eye"
    export_objs.append(eye_r_obj)
if eye_l_obj:
    eye_l_obj.name = "Left Eye"
    export_objs.append(eye_l_obj)

# 5. Export clean whole-body-part skin.glb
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

# Replace old male skin entries in anatomy_data.json with our clean whole body parts (keeping female skin & all other systems!)
if os.path.exists(DB_PATH):
    with open(DB_PATH, "r", encoding="utf-8") as f:
        db = json.load(f)
    db["structures"].update(part_metadata)
    db["stats"]["totalStructures"] = len(db["structures"])
    with open(DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False)
    print(f"Indexed {len(part_metadata)} whole body parts in {DB_PATH} (total: {len(db['structures'])})")
