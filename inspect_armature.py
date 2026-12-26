import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=r"c:\src\projects\medical_system\realistic_male_character__survivor.glb")

for o in bpy.data.objects:
    if o.type == 'ARMATURE':
        print(f"ARMATURE: {o.name}, matrix_world=\n{o.matrix_world}")
        for b in o.pose.bones:
            head_w = o.matrix_world @ b.head
            tail_w = o.matrix_world @ b.tail
            print(f"  {b.name:30s} | parent={b.parent.name if b.parent else 'None':20s} | head=({head_w.x:+.3f},{head_w.y:+.3f},{head_w.z:+.3f}) -> tail=({tail_w.x:+.3f},{tail_w.y:+.3f},{tail_w.z:+.3f})")
