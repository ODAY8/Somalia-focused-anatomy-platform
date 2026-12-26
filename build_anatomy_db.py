import os
import re
import csv
import json

WORKSPACE = r"c:\src\projects\medical_system"
DATA_DIR = os.path.join(WORKSPACE, "public", "data")
RAW_META_PATH = os.path.join(DATA_DIR, "raw_blender_metadata.json")
SKIN_FEMALE_META_PATH = os.path.join(DATA_DIR, "skin_and_female_metadata.json")
OUT_PATH = os.path.join(DATA_DIR, "anatomy_data.json")

SYSTEM_LABELS = {
    "skin": "Integumentary System (Skin)",
    "skeleton": "Skeletal System",
    "muscles": "Muscular System",
    "organs": "Visceral Systems (Organs)",
    "nerves": "Nervous System & Sense Organs",
    "vessels": "Cardiovascular System (Vessels)",
}

# Common anatomical English -> Latin TA2 fallback roots for structures whose text doesn't explicitly state "(Latin: ...)"
LATIN_HINTS = {
    "bone": "os",
    "muscle": "musculus",
    "artery": "arteria",
    "vein": "vena",
    "nerve": "nervus",
    "ligament": "ligamentum",
    "gland": "glandula",
    "cartilage": "cartilago",
    "joint": "articulatio",
    "tendon": "tendo",
    "plexus": "plexus",
    "ganglion": "ganglion",
    "duct": "ductus",
    "sinus": "sinus",
    "vertebra": "vertebra",
    "rib": "costa",
    "lung": "pulmo",
    "heart": "cor",
    "liver": "hepar",
    "kidney": "ren",
    "stomach": "gaster",
    "spleen": "splen",
    "brain": "encephalon",
    "femur": "os femoris",
    "tibia": "tibia",
    "fibula": "fibula",
    "humerus": "humerus",
    "radius": "radius",
    "ulna": "ulna",
    "clavicle": "clavicula",
    "scapula": "scapula",
    "sternum": "sternum",
    "patella": "patella",
    "sacrum": "os sacrum",
    "mandible": "mandibula",
    "maxilla": "maxilla",
    "aorta": "aorta",
    "uterus": "uterus",
    "uterine tube": "tuba uterina",
    "ovary": "ovarium",
    "ligament of ovary": "ligamentum ovarii proprium",
    "urinary bladder": "vesica urinaria",
    "ureter": "ureter",
    "suprarenal gland": "glandula suprarenalis",
    "female body surface": "integumentum commune",
}

def find_ta2_csv():
    for root, _, files in os.walk(WORKSPACE):
        if "node_modules" in root or ".git" in root:
            continue
        for fn in files:
            if fn.lower() == "ta2.csv":
                return os.path.join(root, fn)
    return None

def load_ta2_csv(csv_path):
    ta2_map = {}
    if not csv_path or not os.path.exists(csv_path):
        return ta2_map
    with open(csv_path, "r", encoding="utf-8-sig", errors="replace") as f:
        reader = csv.DictReader(f)
        for row in reader:
            # Handle flexible column names across TA2 CSV distributions
            en = (
                row.get("English")
                or row.get("English term")
                or row.get("Preferred English")
                or row.get("name")
                or row.get("US English")
                or ""
            ).strip()
            la = (
                row.get("Latin")
                or row.get("Latin term")
                or row.get("TA2 Latin")
                or row.get("latin")
                or ""
            ).strip()
            ta2_id = (
                row.get("TA2")
                or row.get("TA2 ID")
                or row.get("id")
                or row.get("Code")
                or ""
            ).strip()
            notes = (
                row.get("Definition")
                or row.get("Notes")
                or row.get("Description")
                or ""
            ).strip()
            if en:
                ta2_map[en.lower()] = {
                    "english": en,
                    "latin": la,
                    "ta2Id": ta2_id,
                    "notes": notes,
                }
    return ta2_map

def extract_latin_from_text(text):
    if not text:
        return ""
    # Match patterns like "(Latin: musculus biceps brachii, ...)" or "Latin: os frontale"
    patterns = [
        r"Latin:\s*([A-Za-z][A-Za-z\s\-]{2,60}?)(?:[,;\)\.\n\"])",
        r"TA2?:\s*([A-Za-z][A-Za-z\s\-]{2,60}?)(?:[,;\)\.\n\"])",
        r"\(from Latin\s+([A-Za-z][A-Za-z\s\-]{2,40}?)(?:[,;\)\.\n\"])",
    ]
    for pat in patterns:
        m = re.search(pat, text, flags=re.IGNORECASE)
        if m:
            candidate = m.group(1).strip(" -.,;:")
            if 2 <= len(candidate) <= 65:
                return candidate
    return ""

def clean_definition(text, max_chars=750):
    if not text:
        return ""
    lines = [ln.strip() for ln in text.splitlines()]
    # Drop leading empty lines and ALL-CAPS title line
    cleaned = []
    skipped_title = False
    for ln in lines:
        if not ln:
            if cleaned:
                cleaned.append("")
            continue
        if not skipped_title and (ln.isupper() or ln.startswith("(") and ln.endswith(")")):
            skipped_title = True
            continue
        # Stop at Wikipedia-style deep subheadings after we have enough text
        if ln.startswith("==") and len(" ".join(cleaned)) > 220:
            break
        if ln.startswith("=="):
            continue
        # Clean stray empty parens like "(, pl. ...)"
        ln = re.sub(r"\(\s*,\s*", "(", ln)
        ln = re.sub(r"\s{2,}", " ", ln)
        cleaned.append(ln)

    paragraphs = []
    cur = []
    for ln in cleaned:
        if ln == "":
            if cur:
                paragraphs.append(" ".join(cur))
                cur = []
        else:
            cur.append(ln)
    if cur:
        paragraphs.append(" ".join(cur))

    result = "\n\n".join(paragraphs).strip()
    if len(result) > max_chars:
        cut = result[:max_chars].rsplit(".", 1)[0]
        result = (cut + ".") if len(cut) > 120 else (result[:max_chars].rstrip() + "...")
    return result

def lookup_text(base_name, texts_lower):
    candidates = [
        base_name,
        base_name.strip("()[]"),
        re.sub(r"\s+bone$", "", base_name, flags=re.IGNORECASE),
        re.sub(r"\s+muscle$", "", base_name, flags=re.IGNORECASE),
        f"{base_name} muscle",
        f"{base_name} bone",
    ]
    for c in candidates:
        key = c.strip().lower()
        if key in texts_lower:
            return texts_lower[key]
    return ""

def infer_latin_fallback(base_name, side):
    clean = base_name.strip("()[]")
    low = clean.lower()
    if low in LATIN_HINTS:
        term = LATIN_HINTS[low]
    else:
        term = clean
    if side == "Left":
        return f"{term} (sinister)"
    if side == "Right":
        return f"{term} (dexter)"
    return term

def main():
    existing_structures = {}
    existing_bounds = None
    objects = {}
    raw_texts = {}

    if os.path.exists(RAW_META_PATH):
        with open(RAW_META_PATH, "r", encoding="utf-8") as f:
            meta = json.load(f)
        objects.update(meta.get("objects", {}))
        raw_texts.update(meta.get("texts", {}))
        existing_bounds = meta.get("bounds")
    elif os.path.exists(OUT_PATH):
        with open(OUT_PATH, "r", encoding="utf-8") as f:
            prev = json.load(f)
        existing_structures = prev.get("structures", {})
        existing_bounds = prev.get("bounds")
    else:
        raise FileNotFoundError(f"Missing both {RAW_META_PATH} and {OUT_PATH}. Run export_layers.py via Blender first.")

    if os.path.exists(SKIN_FEMALE_META_PATH):
        with open(SKIN_FEMALE_META_PATH, "r", encoding="utf-8") as f:
            sf_meta = json.load(f)
        objects.update(sf_meta.get("objects", {}))
        raw_texts.update(sf_meta.get("texts", {}))
        print(f"Merged {len(sf_meta.get('objects', {}))} skin & female structures from {SKIN_FEMALE_META_PATH}")

    ta2_csv = find_ta2_csv()
    ta2_map = load_ta2_csv(ta2_csv)
    if ta2_csv:
        print(f"Loaded {len(ta2_map)} TA2 records from {ta2_csv}")
    else:
        print("No external TA2.csv found; building terminology database from Z-Anatomy embedded texts & mesh catalog.")

    texts_lower = {k.strip().lower(): v for k, v in raw_texts.items()}
    structures = dict(existing_structures)

    matched_defs = 0
    matched_latin = 0

    for obj_name, info in sorted(objects.items()):
        base = info["baseName"]
        system_key = info["system"]
        side = info["side"]
        center = info.get("center", [0.0, 0.0, 0.0])

        ta2_entry = ta2_map.get(base.lower()) or ta2_map.get(base.strip("()[]").lower())
        raw_text = lookup_text(base, texts_lower)

        latin = ""
        ta2_id = ""
        definition = ""

        if ta2_entry:
            latin = ta2_entry.get("latin", "")
            ta2_id = ta2_entry.get("ta2Id", "")
            definition = ta2_entry.get("notes", "")

        if not latin and raw_text:
            latin = extract_latin_from_text(raw_text)

        if latin:
            matched_latin += 1
        else:
            latin = infer_latin_fallback(base, side)

        if not definition and raw_text:
            definition = clean_definition(raw_text)

        if definition:
            matched_defs += 1
        else:
            side_prefix = f"{side} " if side in ("Left", "Right") else ""
            definition = f"{side_prefix}{base} — anatomical structure belonging to the {SYSTEM_LABELS.get(system_key, system_key)}."

        display_name = f"{base} ({side})" if side in ("Left", "Right") else base

        structures[obj_name] = {
            "id": obj_name,
            "name": display_name,
            "englishName": base,
            "latinTerm": latin,
            "ta2Id": ta2_id,
            "system": system_key,
            "systemLabel": SYSTEM_LABELS.get(system_key, system_key),
            "side": side,
            "definition": definition,
            "center": center,
        }

    # Compute robust body bounds/center from skeleton structures (avoids outlier objects)
    skel_centers = [
        info["center"]
        for info in objects.values()
        if info.get("system") == "skeleton" and info.get("center")
    ]
    if skel_centers:
        xs = sorted(c[0] for c in skel_centers)
        ys = sorted(c[1] for c in skel_centers)
        zs = sorted(c[2] for c in skel_centers)
        n = len(xs)
        med_x = xs[n // 2]
        med_z = zs[n // 2]
        min_y, max_y = ys[0], ys[-1]
        robust_bounds = {
            "min": [round(xs[0], 4), round(min_y, 4), round(zs[0], 4)],
            "max": [round(xs[-1], 4), round(max_y, 4), round(zs[-1], 4)],
            "center": [round(med_x, 4), round((min_y + max_y) / 2.0, 4), round(med_z, 4)],
            "size": [round(xs[-1] - xs[0], 4), round(max_y - min_y, 4), round(zs[-1] - zs[0], 4)],
        }
    else:
        robust_bounds = existing_bounds

    total_with_defs = sum(
        1 for s in structures.values()
        if s.get("definition") and not s["definition"].endswith("anatomical structure belonging to the " + s.get("systemLabel", "") + ".")
    )

    output = {
        "bounds": robust_bounds,
        "stats": {
            "totalStructures": len(structures),
            "withDefinitions": total_with_defs,
            "withExplicitLatin": matched_latin,
            "ta2Source": os.path.basename(ta2_csv) if ta2_csv else "Z-Anatomy Embedded Terminology",
        },
        "structures": structures,
    }

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False)

    size_kb = os.path.getsize(OUT_PATH) / 1024
    print(f"Generated {OUT_PATH} ({size_kb:.1f} KB)")
    print(f"Stats: {output['stats']}")

if __name__ == "__main__":
    main()
