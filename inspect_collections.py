import bpy

print("=== SCENE COLLECTIONS ===")
def print_col(col, depth=0, max_depth=2):
    indent = "  " * depth
    mesh_count = sum(1 for o in col.all_objects if o.type == 'MESH')
    total_count = len(col.all_objects)
    print(f"{indent}- {col.name} (meshes: {mesh_count}, total: {total_count}, hide_viewport={col.hide_viewport}, hide_render={col.hide_render})")
    if depth < max_depth:
        for child in col.children:
            print_col(child, depth + 1, max_depth)

for col in bpy.context.scene.collection.children:
    print_col(col, 0, 2)

print("\n=== EMBEDDED TEXTS (bpy.data.texts) ===")
for txt in bpy.data.texts:
    lines = txt.as_string().splitlines()
    print(f"- {txt.name}: {len(lines)} lines")
    for line in lines[:3]:
        print(f"    {line[:120]}")

print("\n=== SAMPLE MESH NAMES PER TOP COLLECTION ===")
for col in bpy.context.scene.collection.children:
    meshes = [o for o in col.all_objects if o.type == 'MESH']
    if meshes:
        samples = [o.name for o in meshes[:8]]
        print(f"[{col.name}]: {samples}")
        # Check custom properties on first mesh
        props = {k: str(v)[:80] for k, v in meshes[0].items() if not k.startswith('_')}
        if props:
            print(f"    custom props on {meshes[0].name}: {props}")
