# -*- coding: utf-8 -*-
import re, os
p = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico\preview.html"
s = open(p, encoding="utf-8-sig").read()
print("length:", len(s))
# 找 fetch / 文件名 / 动画名 / script src
for kw in ["fetch", "Pico.json", "Pico.atlas", "Pico.png", ".json", ".atlas", ".png", "anims", "animations", "idle", "walk", "jump"]:
    idxs = [m.start() for m in re.finditer(re.escape(kw), s)]
    print(kw, "count=", len(idxs), "first=", idxs[:5])
print("--- head 500 ---")
print(s[:500])
print("--- script tags ---")
for m in re.finditer(r"<script[^>]*>", s):
    print(m.group(0))
