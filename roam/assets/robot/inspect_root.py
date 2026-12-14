# -*- coding: utf-8 -*-
import os
d = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center"
print("=== ai_center 根目录 ===")
for f in sorted(os.listdir(d)):
    p = os.path.join(d, f)
    sz = os.path.getsize(p) if os.path.isfile(p) else "<dir>"
    print("  %-24s %s" % (f, sz))
p = os.path.join(d, "index.html")
print("\nindex.html exists:", os.path.exists(p))
if os.path.exists(p):
    print("size:", os.path.getsize(p))
    print("=== content (first 3000 chars) ===")
    print(open(p, encoding="utf-8-sig", errors="replace").read()[:3000])
