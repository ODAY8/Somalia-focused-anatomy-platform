import bpy
import mathutils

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

print("=== INTEGUMENT / SKIN CANDIDATES ===")
for col_name in ["Integument", "9: Regions of human body", "Main divisions"]:
    col = bpy.data.collections.get(col_name)
    if col:
        meshes = [o for o in col.all_objects if o.type == 'MESH' and not any(p in o.name for p in ("-txt", ".t", ".j", ".g"))]
        print(f"Collection '{col_name}': {len(meshes)} meshes")
        for m in meshes[:25]:
            verts = len(m.data.vertices) if m.data else 0
            print(f"  - {m.name} (verts={verts}, bbox={bbox_world([m])})")

print("\n=== SEARCH ALL OBJECTS WITH SKIN/BODY/INTEGUMENT ===")
for o in bpy.data.objects:
    if o.type == 'MESH' and any(k in o.name.lower() for k in ("skin", "body", "integument", "epiderm", "dermis", "surface", "shell", "human")):
        if not any(p in o.name for p in ("-txt", ".t", ".j", ".g")):
            print(f"  - {o.name} (verts={len(o.data.vertices)}, cols={[c.name for c in o.users_collection]}, bbox={bbox_world([o])})")

print("\n=== SKELETON & PELVIS BOUNDS (BLENDER Z-UP) ===")
skel_col = bpy.data.collections.get("1: Skeletal system")
if skel_col:
    skel_meshes = [o for o in skel_col.all_objects if o.type == 'MESH' and not any(p in o.name for p in ("-txt", ".t", ".j", ".g"))]
    print("Skeleton bbox:", bbox_world(skel_meshes))
    pelvis = [o for o in skel_meshes if any(k in o.name.lower() for k in ("hip bone", "sacrum", "coccyx", "pubic", "ischium", "ilium"))]
    print("Pelvis objs:", [o.name for o in pelvis])
    print("Pelvis bbox:", bbox_world(pelvis))

print("\n=== VISCERAL SYSTEMS: URINARY & GENITAL MESHES ===")
visc_col = bpy.data.collections.get("8: Visceral systems")
if visc_col:
    visc_objs = [o for o in visc_col.all_objects if o.type in {'MESH','CURVE'} and not any(p in o.name for p in ("-txt", ".t", ".j", ".g", "-profile"))]
    print(f"Total visceral objs: {len(visc_objs)}")
    for o in visc_objs:
        print(f"  - {o.name} ({o.type}) cols={[c.name for c in o.users_collection]}")

gen_col = bpy.data.collections.get("Genital systems'")
if gen_col:
    print("\nGenital systems' subcollection objects:", [o.name for o in gen_col.all_objects if not any(p in o.name for p in ("-txt", ".t", ".j", ".g"))])
uri_col = bpy.data.collections.get("Urinary system")
if uri_col:
    print("\nUrinary system subcollection objects:", [o.name for o in uri_col.all_objects if not any(p in o.name for p in ("-txt", ".t", ".j", ".g"))])
    print("Urinary bbox:", bbox_world([o for o in uri_col.all_objects if o.type in {'MESH','CURVE'} and not any(p in o.name for p in ("-txt", ".t", ".j", ".g"))]))
