import bpy
import mathutils

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=r"c:\src\projects\medical_system\human_male_muscular_anatomy_model.glb")

def bbox_world(objs):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mn = [float("inf")] * 3
    mx = [float("-inf")] * 3
    for o in objs:
        eo = o.evaluated_get(depsgraph)
        me = eo.to_mesh()
        mw = eo.matrix_world
        for v in me.vertices:
            w = mw @ v.co
            mn[0] = min(mn[0], w.x); mn[1] = min(mn[1], w.y); mn[2] = min(mn[2], w.z)
            mx[0] = max(mx[0], w.x); mx[1] = max(mx[1], w.y); mx[2] = max(mx[2], w.z)
        eo.to_mesh_clear()
    if mn[0] == float("inf"):
        return None
    size = [round(mx[i]-mn[i], 4) for i in range(3)]
    center = [round((mn[i]+mx[i])/2, 4) for i in range(3)]
    return {"min": [round(v,4) for v in mn], "max": [round(v,4) for v in mx], "size": size, "center": center}

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
armatures = [o for o in bpy.data.objects if o.type == 'ARMATURE']
print(f"=== male_base_muscular_anatomy.glb: {len(bpy.data.objects)} total, {len(meshes)} meshes, {len(armatures)} armatures ===")
print("Overall mesh bbox (Blender Z-up):", bbox_world(meshes))
for o in meshes[:40]:
    mats = [m.name for m in o.data.materials if m]
    has_uv = len(o.data.uv_layers) > 0
    print(f"  - {o.name} | verts={len(o.data.vertices)} | uv={has_uv} | mats={mats} | bbox={bbox_world([o])}")
if len(meshes) > 40:
    print(f"  ... ({len(meshes) - 40} more meshes)")
print("Images embedded:", [(img.name, img.size[0], img.size[1]) for img in bpy.data.images])
