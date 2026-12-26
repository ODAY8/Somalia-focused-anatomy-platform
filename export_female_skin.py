import bpy
import bmesh
import os
import json
import math
import mathutils
from collections import defaultdict

WORKSPACE = r"c:\src\projects\medical_system"
SRC_GLB = os.path.join(WORKSPACE, "female_muscular_bikini_figure.glb")
REGIONS_GLB = r"C:\Users\KIIT\.gemini\antigravity\brain\69ca6e2d-e1f7-4eea-b6b4-bd0773c942b1\scratch\z_anatomy_regions.glb"
SKELETON_GLB = os.path.join(WORKSPACE, "public", "models", "female", "skeleton.glb")
OUT_GLB = os.path.join(WORKSPACE, "public", "models", "female", "skin.glb")

SKIP_REGION_KEYWORDS = ("hair", "eyelash", "nail", "perionyx")

def map_region_to_body_part(rname, fc):
    low = rname.lower()
    if low.endswith(".l"):
        side = "Left"
    elif low.endswith(".r"):
        side = "Right"
    else:
        side = "Left" if fc.x >= 0 else "Right"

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
    if any(k in low for k in ("neck", "cervic", "sternocleido", "carotid", "supraclavic", "omoclavic", "muscular triangle", "jugular")):
        return "Neck"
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
    if any(k in low for k in ("foot", "sole", "heel", "calcane", "plantar", "toe", "digits of foot", "arch of foot", "malleol")):
        return f"{side} Foot"
    if any(k in low for k in ("knee", "patell", "poplite")):
        return f"{side} Knee"
    if any(k in low for k in ("thigh", "femor")):
        return f"{side} Thigh"
    if any(k in low for k in ("leg", "sural", "crural", "ankle", "talocrural", "retromalleol")):
        return f"{side} Lower Leg"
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

# 1. Load Z-Anatomy body regions for 35 whole-body-part spatial labeling
bpy.ops.import_scene.gltf(filepath=REGIONS_GLB)
bpy.context.view_layer.update()
region_meshes = [
    o for o in bpy.data.objects
    if o.type == 'MESH' and not any(k in o.name.lower() for k in SKIP_REGION_KEYWORDS)
]

dg = bpy.context.evaluated_depsgraph_get()
region_points = []
for ro in region_meshes:
    eo = ro.evaluated_get(dg)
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

# 2. Load skeleton for height & torso Y reference
bpy.ops.import_scene.gltf(filepath=SKELETON_GLB)
bpy.context.view_layer.update()
skel_meshes = [o for o in bpy.data.objects if o.type == 'MESH']
skel_pts, skel_bb = collect_world_verts(skel_meshes)
torso_skel_y = [p.y for p in skel_pts if 0.9 <= p.z <= 1.45 and abs(p.x) <= 0.18]
ref_torso_y_mid = (min(torso_skel_y) + max(torso_skel_y)) / 2.0

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

# 3. Load & join female_muscular_bikini_figure.glb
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

# Merge duplicate vertices across chunk boundaries & decimate gently for fast web rendering
bm_clean = bmesh.new()
bm_clean.from_mesh(body_obj.data)
bmesh.ops.remove_doubles(bm_clean, verts=bm_clean.verts, dist=0.0003)
bm_clean.to_mesh(body_obj.data)
bm_clean.free()
body_obj.data.update()

print(f"Merged female mesh: {len(body_obj.data.vertices)} verts, {len(body_obj.data.polygons)} faces")

# Decimate to ~25% (~50k-70k faces) preserving UVs cleanly
dec = body_obj.modifiers.new("Decimate", type='DECIMATE')
dec.ratio = 0.25
bpy.context.view_layer.objects.active = body_obj
bpy.ops.object.modifier_apply(modifier=dec.name)
print(f"Decimated female mesh: {len(body_obj.data.vertices)} verts, {len(body_obj.data.polygons)} faces")

# female_muscular_bikini_figure already faces forward (-Y in Blender -> +Z in Three.js)
pts0, bb0 = collect_world_verts([body_obj])

# Align to Z-Anatomy skeleton height & torso Y center
target_height = (skel_bb["max"][2] - skel_bb["min"][2]) * 1.018
scale = target_height / bb0["size"][2]

body_torso_y = [p.y * scale for p in pts0 if 0.9 <= (p.z - bb0["min"][2]) * scale <= 1.45 and abs(p.x * scale) <= 0.18]
body_torso_y_mid = (min(body_torso_y) + max(body_torso_y)) / 2.0

dx = skel_bb["center"][0] - bb0["center"][0] * scale
dy = (ref_torso_y_mid - body_torso_y_mid) - 0.006
dz = (skel_bb["min"][2] - 0.006) - bb0["min"][2] * scale

xform = (
    mathutils.Matrix.Translation((dx, dy, dz))
    @ mathutils.Matrix.Diagonal((scale * 1.03, scale * 1.04, scale, 1.0))
)
body_obj.data.transform(xform)
body_obj.data.update()
body_obj.matrix_world = mathutils.Matrix.Identity(4)

print("Aligned female bikini figure bbox:", collect_world_verts([body_obj])[1])

# 4. Partition into 35 clean whole body parts with warm natural skin tone (if untextured)
src_me = body_obj.data
shared_mats = list(src_me.materials)
if not bpy.data.images:
    skin_mat = bpy.data.materials.new("FemaleSkin")
    skin_mat.use_nodes = True
    nt = skin_mat.node_tree
    nt.nodes.clear()
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (0.83, 0.65, 0.56, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.52
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    shared_mats = [skin_mat]

bm_src = bmesh.new()
bm_src.from_mesh(src_me)
bm_src.faces.ensure_lookup_table()
uv_layer = bm_src.loops.layers.uv.active

faces_by_part = defaultdict(list)
for f in bm_src.faces:
    fc = f.calc_center_median()
    _, idx, _ = kd.find(fc)
    rname = region_points[idx][1]
    pname = map_region_to_body_part(rname, fc)
    faces_by_part[pname].append(f.index)

print(f"Partitioned female skin into {len(faces_by_part)} whole body parts.")
export_objs = []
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

bm_src.free()

# 5. Export Draco + JPEG compressed public/models/female/skin.glb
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
print(f"Exported {OUT_GLB} ({size_mb:.2f} MB)")
