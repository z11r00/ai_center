# -*- coding: utf-8 -*-
import json, os
BASE = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(BASE, "export", "LittleRobot.json"), encoding="utf-8"))
print("animations:", list(d["animations"].keys()))
for an, a in d["animations"].items():
    bones = a.get("bones", {})
    timelines = set()
    sample = {}
    for bn, ba in bones.items():
        for tl, frames in ba.items():
            timelines.add(tl)
            if tl not in sample and frames:
                sample[tl] = frames[0]
    print(an, "timelines:", sorted(timelines), "sample:", json.dumps(sample, ensure_ascii=False)[:300])
