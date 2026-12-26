import bpy
from collections import Counter

target_cols = [
    "1: Skeletal system",
    "4: Muscular system",
    "5: Cardiovascular system",
    "7: Nervous system & Sense organs",
    "8: Visceral systems",
]

label_suffixes = (".t", ".j", ".g", "-txt", ".r-txt", ".l-txt", "-profile")

for cname in target_cols:
    col = bpy.data.collections.get(cname)
    if not col:
        print(f"MISSING: {cname}")
        continue
    types_all = Counter(o.type for o in col.all_objects)
    kept = [
        o for o in col.all_objects
        if o.type in ('MESH', 'CURVE', 'SURFACE', 'META')
        and not any(s in o.name for s in ("-txt", ".t", ".j", ".g", "-profile"))
    ]
    types_kept = Counter(o.type for o in kept)
    print(f"\n[{cname}]")
    print(f"  All types: {dict(types_all)}")
    print(f"  Kept (non-label geo): {len(kept)} -> {dict(types_kept)}")
    print(f"  Sample kept: {[ (o.name, o.type, o.hide_viewport, o.hide_get()) for o in kept[:8] ]}")

print("\n=== CHECK TEXTS FOR CSV/TA2/TRANSLATIONS ===")
special = [t.name for t in bpy.data.texts if any(k in t.name.lower() for k in ("ta2", "csv", "translat", "latin", "dict", "index", "list"))]
print("Special texts:", special[:30])

print("\n=== SAMPLE TEXT CONTENT ===")
for name in ["Femur", "Heart", "Abdominal aorta", "Biceps brachii muscle", "Sciatic nerve"]:
    t = bpy.data.texts.get(name)
    if t:
        print(f"\n--- TEXT: {name} ---")
        print("\n".join(t.as_string().splitlines()[:25]))
    else:
        # try partial match
        matches = [tx.name for tx in bpy.data.texts if name.lower() in tx.name.lower()]
        print(f"\n--- NO EXACT '{name}', matches: {matches[:5]} ---")
        if matches:
            print("\n".join(bpy.data.texts[matches[0]].as_string().splitlines()[:20]))
