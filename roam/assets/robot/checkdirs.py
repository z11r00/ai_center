# -*- coding: utf-8 -*-
import os
targets = [
    r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex",
    r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico",
    r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\roam\vendor",
]
for t in targets:
    print("===", t, "===")
    if os.path.isdir(t):
        for e in os.listdir(t):
            fp = os.path.join(t, e)
            sz = os.path.getsize(fp) if os.path.isfile(fp) else "<dir>"
            print("  ", e, sz)
    else:
        print("   不存在")
