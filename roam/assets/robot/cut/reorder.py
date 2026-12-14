# -*- coding: utf-8 -*-
"""按父子层级顺序重新编号部件：父部件编号 < 子部件编号。
原 cut/part-N.png -> cut2/part-M.png（M 按层级顺序）"""
import json, os, shutil

BASE = os.path.dirname(os.path.abspath(__file__))          # .../cut
with open(os.path.join(BASE, "partsMeta.json"), encoding="utf-8") as f:
    meta = json.load(f)

orig = {p["name"]: p for p in meta["parts"]}  # part-0..11 -> meta

# 逻辑名 -> 原 part key
name_to_key = {
    "head": "part-0",
    "armL_upper": "part-1",
    "armR_upper": "part-2",
    "torso": "part-3",
    "armL_lower": "part-4",
    "armR_lower": "part-5",
    "legL_upper": "part-6",
    "legR_upper": "part-7",
    "legL_lower": "part-8",
    "footL": "part-9",
    "legR_lower": "part-10",
    "footR": "part-11",
}

# 层级顺序：父在前
order = [
    "torso", "head",
    "armL_upper", "armL_lower",
    "armR_upper", "armR_lower",
    "legL_upper", "legL_lower", "footL",
    "legR_upper", "legR_lower", "footR",
]

out_dir = os.path.join(BASE, "cut2")
os.makedirs(out_dir, exist_ok=True)

new_meta_parts = []
name_to_new = {}
for i, logical in enumerate(order):
    okey = name_to_key[logical]
    o = orig[okey]
    nkey = "part-%d" % i
    name_to_new[logical] = nkey
    # 复制图片
    src = os.path.join(BASE, o["file"])
    dst = os.path.join(out_dir, nkey + ".png")
    shutil.copyfile(src, dst)
    new_meta_parts.append({
        "id": i, "name": nkey, "file": nkey + ".png",
        "width": o["width"], "height": o["height"],
        "x": o["x"], "y": o["y"],
        "centroidX": o["centroidX"], "centroidY": o["centroidY"],
        "area": o["area"],
    })

new_meta = {
    "sourceSize": meta["sourceSize"],
    "baseDir": out_dir.replace("\\", "/"),
    "parts": new_meta_parts,
}
with open(os.path.join(out_dir, "partsMeta.json"), "w", encoding="utf-8") as f:
    json.dump(new_meta, f, ensure_ascii=False, indent=2)

# 装配索引（x,y 为画布中心坐标，pivot 为归一化轴心）
layout = {
    "torso":       (150, 180, 0.50, 0.85, 5, "root"),
    "head":        (150, 82,  0.50, 0.90, 8, "torso"),
    "armL_upper":  (100, 158, 0.50, 0.12, 6, "torso"),
    "armL_lower":  (92,  220, 0.50, 0.12, 7, "armL_upper"),
    "armR_upper":  (200, 158, 0.50, 0.12, 6, "torso"),
    "armR_lower":  (208, 220, 0.50, 0.12, 7, "armR_upper"),
    "legL_upper":  (128, 268, 0.50, 0.10, 2, "torso"),
    "legL_lower":  (124, 338, 0.50, 0.10, 2, "legL_upper"),
    "footL":       (120, 400, 0.50, 0.18, 2, "legL_lower"),
    "legR_upper":  (172, 268, 0.50, 0.10, 3, "torso"),
    "legR_lower":  (176, 338, 0.50, 0.10, 3, "legR_upper"),
    "footR":       (180, 400, 0.50, 0.18, 3, "legR_lower"),
}
idx = {"canvas": {"width": 300, "height": 450}, "parts": {}}
for logical, (x, y, px, py, order_n, parent) in layout.items():
    nkey = name_to_new[logical]
    idx["parts"][nkey] = {
        "name": logical, "parent": parent,
        "x": x, "y": y, "pivotX": px, "pivotY": py, "order": order_n,
    }
with open(os.path.join(out_dir, "partsIndex.json"), "w", encoding="utf-8") as f:
    json.dump(idx, f, ensure_ascii=False, indent=2)

print("new dir:", out_dir)
print("name->new:", json.dumps(name_to_new, ensure_ascii=False))
print("partsIndex:", json.dumps(idx, ensure_ascii=False))
