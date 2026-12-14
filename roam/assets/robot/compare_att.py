# -*- coding: utf-8 -*-
import json, os
BASE = os.path.dirname(os.path.abspath(__file__))
s38 = json.load(open(os.path.join(BASE, "robot_skeleton_38.json"), encoding="utf-8"))
exp = json.load(open(os.path.join(BASE, "export", "LittleRobot.json"), encoding="utf-8"))

def get_att(d):
    sk = d["skins"][0] if isinstance(d["skins"], list) else d["skins"]["default"]
    atts = sk.get("attachments", sk)
    out = {}
    for slot, a in atts.items():
        for k, v in a.items():
            out[slot] = (v.get("path"), v.get("x"), v.get("y"))
    return out

a38 = get_att(s38)
aex = get_att(exp)
print("slot | 3.8json(path,x,y) | export(path,x,y)")
for k in sorted(set(a38) | set(aex)):
    print(k, "|", a38.get(k), "|", aex.get(k))
