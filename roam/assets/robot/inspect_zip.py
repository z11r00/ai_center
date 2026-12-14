# -*- coding: utf-8 -*-
import zipfile, os
z = r"D:\set-soft\03_dev\phpstudy_pro\WWW\05_mine\ai_center\codex\Pico-Spine37.zip"
print("zip exists:", os.path.exists(z))
if os.path.exists(z):
    with zipfile.ZipFile(z) as f:
        for i in f.infolist():
            print("  %-40s %8d" % (i.filename, i.file_size))
