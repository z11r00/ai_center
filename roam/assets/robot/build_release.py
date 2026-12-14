# -*- coding: utf-8 -*-
"""把 3.8.75 导出的 LittleRobot.json 降级为 Spine 3.7.94 目标格式 (Pico.json)，
并复制图集/贴图到 Pico 目录。
- skeleton.spine: 3.8.75 -> 3.7.94, 补 width/height, 去 audio/hash
- skins: 数组 -> dict（3.7 格式），附件 path 由 ./images/part-N.png -> part-N（atlas region 名）
- slots: 补 attachment 字段 = 骨骼名（= 默认附件名）
- animations: 规范化关键帧（首帧 curve 对象补 time/默认属性值；去 3.8 的 c2/c3/c4 曲线细节，保留 curve 标记供播放器忽略）
"""
import json, os, shutil

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "export")
DST = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico"
os.makedirs(DST, exist_ok=True)

d = json.load(open(os.path.join(SRC, "LittleRobot.json"), encoding="utf-8"))

# ---- skeleton ----
sk = d["skeleton"]
sk["spine"] = "3.7.94"
sk["width"] = 300
sk["height"] = 450
sk["images"] = "./images/"
sk.pop("audio", None)
sk.pop("hash", None)

# ---- bones: 绝对坐标 -> 相对父骨骼偏移 ----
# 导出工具的骨骼 x/y 是绝对画布坐标；Spine 要求相对父骨骼。
# 原样使用会导致子骨骼位置逐层累加而错位（部件散开）。
# 先快照原始绝对坐标，避免父骨骼被修改后污染计算。
abs_xy = {b["name"]: (b.get("x", 0), b.get("y", 0)) for b in d["bones"]}
for b in d["bones"]:
    p = b.get("parent")
    if p and p in abs_xy:
        b["x"] = round(b.get("x", 0) - abs_xy[p][0], 4)
        b["y"] = round(b.get("y", 0) - abs_xy[p][1], 4)

# ---- skins: 数组 -> dict ----
skins_out = {}
if isinstance(d["skins"], list):
    for s in d["skins"]:
        name = s.get("name", "default")
        atts = s.get("attachments", {})
        skins_out[name] = atts
else:
    skins_out = d["skins"]

# 附件 path: ./images/part-N.png -> part-N
def fix_att(att):
    out = {}
    for key, v in att.items():
        v2 = dict(v)
        p = v2.get("path")
        if p:
            base = os.path.basename(p.replace("\\", "/"))
            region = os.path.splitext(base)[0]  # part-N
            v2["path"] = region
        out[key] = v2
    return out

for sname, slots in skins_out.items():
    for slot, atts in slots.items():
        skins_out[sname][slot] = fix_att(atts)
d["skins"] = skins_out

# ---- slots: 补 attachment = 骨骼名, 补 order（从正确站姿骨架取绘制顺序）----
order_map = {
    "slot-legL_upper": 2, "slot-legL_lower": 2, "slot-footL": 2,
    "slot-legR_upper": 3, "slot-legR_lower": 3, "slot-footR": 3,
    "slot-torso": 5,
    "slot-armL_upper": 6, "slot-armR_upper": 6,
    "slot-armL_lower": 7, "slot-armR_lower": 7,
    "slot-head": 8,
}
for s in d["slots"]:
    bone = s["bone"]
    # 找该 slot 在 default skin 里的附件名（取第一个 key）
    att = skins_out.get("default", {}).get(s["name"], {})
    if att:
        s["attachment"] = list(att.keys())[0]
    else:
        s["attachment"] = bone
    if "order" not in s:
        s["order"] = order_map.get(s["name"], 0)

# ---- animations: 规范化关键帧 ----
# 首个 keyframe 是 curve-only 对象（无 time），补 time=0 与默认属性值
DEFAULT_PROP = {
    "rotate": ("angle", 0),
    "translate": ("x", 0),
    "scale": ("x", 1),
    "shear": ("x", 0),
}
for an, a in d["animations"].items():
    bones = a.get("bones", {})
    # 计算动画时长 = 所有关键帧中最大 time
    max_t = 0.0
    for bn, ba in bones.items():
        for tl, frames in ba.items():
            for f in frames:
                if isinstance(f, dict) and "time" in f:
                    max_t = max(max_t, f["time"])
    a["duration"] = round(max_t, 4)
    for bn, ba in bones.items():
        for tl, frames in list(ba.items()):
            prop, default = DEFAULT_PROP.get(tl, ("angle", 0))
            norm = []
            for f in frames:
                if not isinstance(f, dict):
                    continue
                if "time" not in f:
                    # curve-only 首帧 -> 变成 time=0 的默认属性帧
                    f = dict(f)
                    f["time"] = 0.0
                    f[prop] = default
                # 去掉 3.8 曲线细节字段，保留 curve 标记（播放器 val 会忽略）
                f = dict(f)
                f.pop("c2", None); f.pop("c3", None); f.pop("c4", None)
                norm.append(f)
            # 确保 scale 帧有 y 默认
            if tl == "scale":
                for f in norm:
                    f.setdefault("y", 1)
            if tl == "translate":
                for f in norm:
                    f.setdefault("y", 0)
            norm.sort(key=lambda x: x["time"])
            ba[tl] = norm

# ---- 写出 Pico.json ----
out_json = os.path.join(DST, "Pico.json")
with open(out_json, "w", encoding="utf-8") as f:
    json.dump(d, f, ensure_ascii=False, indent=2)
print("wrote:", out_json)

# ---- 复制 atlas / png ----
for fn in ("robot.atlas", "robot.png"):
    src = os.path.join(SRC, fn)
    dst = os.path.join(DST, "Pico." + ("atlas" if fn.endswith(".atlas") else "png"))
    shutil.copyfile(src, dst)
    print("copied:", src, "->", dst)

print("animations:", list(d["animations"].keys()))
print("durations:", {k: v.get("duration") for k, v in d["animations"].items()})
print("slot attachment sample:", [(s["name"], s["attachment"]) for s in d["slots"][:4]])
