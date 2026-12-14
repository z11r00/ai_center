# -*- coding: utf-8 -*-
import json, os
BASE = os.path.dirname(os.path.abspath(__file__))
p = os.path.join(BASE, "export", "LittleRobot.json")
d = json.load(open(p, encoding="utf-8"))
print("skeleton:", d.get("skeleton"))
print("top keys:", list(d.keys()))
print("animations:", list(d.get("animations", {}).keys()))
att = d["skins"][0]["attachments"]["slot-torso"]
print("skins sample slot-torso:", json.dumps(att, ensure_ascii=False))
anim = d.get("animations", {})
for name, a in anim.items():
    print("anim", name, "keys:", list(a.keys()), "bones:", list(a.get("bones", {}).keys())[:6])
    break
# 检查是否有 3.8 特有字段：骨骼 transform / 附件 type / animation 的 timelines
bone_keys = set()
for b in d["bones"]:
    bone_keys.update(b.keys())
print("all bone keys:", sorted(bone_keys))
timeline_keys = set()
for name, a in anim.items():
    for bn, ba in a.get("bones", {}).items():
        timeline_keys.update(ba.keys())
print("all bone-animation timeline keys:", sorted(timeline_keys))
att_keys = set()
for sk in d["skins"]:
    for slot, atts in sk.get("attachments", {}).items():
        for an, av in atts.items():
            att_keys.update(av.keys())
print("all attachment keys:", sorted(att_keys))
