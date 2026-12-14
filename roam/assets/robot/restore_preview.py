# -*- coding: utf-8 -*-
"""从 Pico-Spine37.zip 还原旧版 preview.html（PICO / 01，45048 字节），
重命名保存到 Pico 目录为 preview-codex.html，不影响当前的机器人 preview.html。"""
import zipfile, os, hashlib

ZIP = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico-Spine37.zip"
DST_DIR = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico"
OUT = os.path.join(DST_DIR, "preview-codex.html")

with zipfile.ZipFile(ZIP) as f:
    data = f.read("Pico/preview.html")

# 校验：确认是旧版 PICO / 01（含 "PICO / 01" 与自制播放器）
txt = data.decode("utf-8-sig", errors="replace")
assert "PICO / 01" in txt, "zip 内不是旧版预览页"
assert "LITTLE ROBOT" not in txt, "zip 内疑似新版"

open(OUT, "wb").write(data)
print("restored:", OUT)
print("bytes:", len(data))
print("md5:", hashlib.md5(data).hexdigest())
print("title snippet:", txt[:80].replace("\n", " "))

# 列出当前目录确认
print("\n=== Pico 目录现状 ===")
for fn in sorted(os.listdir(DST_DIR)):
    p = os.path.join(DST_DIR, fn)
    sz = os.path.getsize(p) if os.path.isfile(p) else "<dir>"
    print("  %-20s %s" % (fn, sz))
