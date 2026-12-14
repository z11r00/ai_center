# -*- coding: utf-8 -*-
import json, os
DST = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico"
print("=== 交付目录 ===")
for f in sorted(os.listdir(DST)):
    p = os.path.join(DST, f)
    sz = os.path.getsize(p) if os.path.isfile(p) else "<dir>"
    print("  %-16s %s" % (f, sz))
print("=== Pico.json 校验 ===")
d = json.load(open(os.path.join(DST, "Pico.json"), encoding="utf-8"))
print("  spine版本:", d["skeleton"]["spine"])
print("  骨骼数:", len(d["bones"]), "插槽数:", len(d["slots"]))
print("  皮肤格式:", type(d["skins"]).__name__)
print("  动画:", list(d["animations"].keys()))
print("  附件path样例:", d["skins"]["default"]["slot-head"]["head"].get("path"))
# 校验每个 slot 的附件在皮肤里存在、图片 region 存在
atlas = open(os.path.join(DST, "Pico.atlas"), encoding="utf-8").read()
regions = set()
for line in atlas.splitlines():
    line = line.strip()
    if line and not any(c in line for c in ":") and not line.startswith("robot.png") and line[0].isdigit() is False:
        regions.add(line)
missing = []
for s in d["slots"]:
    att = d["skins"]["default"].get(s["name"], {}).get(s["attachment"])
    if not att:
        missing.append((s["name"], "no attachment")); continue
    reg = att.get("path", "")
    if reg and reg not in regions:
        missing.append((s["name"], reg))
print("  引用完整性:", "全部OK" if not missing else missing)
# 校验动画首帧都有 time
bad = []
for an, a in d["animations"].items():
    for bn, ba in a.get("bones", {}).items():
        for tl, frames in ba.items():
            if frames and "time" not in frames[0]:
                bad.append((an, bn, tl))
print("  动画首帧规范:", "全部OK" if not bad else bad[:5])
