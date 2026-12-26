import bpy
import mathutils

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=r"c:\src\projects\medical_system\realistic_male_character__survivor.glb")

def bbox_world(objs):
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
    size = [round(mx[i]-mn[i], 4) for i in range(3)]
    center = [round((mn[i]+mx[i])/2, 4) for i in range(3)]
    return {"min": [round(v,4) for v in mn], "max": [round(v,4) for v in mx], "size": size, "center": center}

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
armatures = [o for o in bpy.data.objects if o.type == 'ARMATURE']
print(f"=== realistic_male_character__survivor.glb: {len(bpy.data.objects)} total, {len(meshes)} meshes, {len(armatures)} armatures ===")
print("Overall mesh bbox (Blender Z-up):", bbox_world(meshes))
for o in meshes:
    mats = [m.name for m in o.data.materials if m]
    has_uv = len(o.data.uv_layers) > 0
    print(f"  - {o.name} | verts={len(o.data.vertices)} | uv={has_uv} | mats={mats} | bbox={bbox_world([o])}")
print("Images embedded:", [(img.name, img.size[0], img.size[1]) for img in bpy.data.images])
