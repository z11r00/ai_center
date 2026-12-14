# -*- coding: utf-8 -*-
import json, os
BASE = os.path.dirname(os.path.abspath(__file__))
# 正确站姿骨架（翻转后，绝对坐标）
s38 = json.load(open(os.path.join(BASE, "robot_skeleton_38.json"), encoding="utf-8"))
bones38 = {b["name"]: b for b in s38["bones"]}
print("=== 3.8 正确站姿绝对坐标 ===")
for n in ["root", "torso", "head", "armL_upper", "armL_lower", "footL"]:
    b = bones38[n]
    print(n, "x=", b.get("x", 0), "y=", b.get("y", 0), "parent=", b.get("parent"))
# 转成相对坐标
print("=== 相对坐标 ===")
rel = {}
for b in s38["bones"]:
    n = b["name"]
    p = b.get("parent")
    ax, ay = b.get("x", 0), b.get("y", 0)
    if p and p in bones38:
        px, py = bones38[p].get("x", 0), bones38[p].get("y", 0)
    else:
        px, py = 0, 0
    rel[n] = (ax - px, ay - py)
    print(n, "x=", rel[n][0], "y=", rel[n][1])
