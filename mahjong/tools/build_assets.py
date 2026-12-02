# -*- coding: utf-8 -*-
"""Chroma-key AI tile blanks and bake a 35-cell mahjong sprite atlas (34 faces + back)."""
import os, json, math
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIBE = os.path.join(ROOT, "vibe_images")
OUT = os.path.join(ROOT, "assets")
FONT = "C:/Windows/Fonts/simkai.ttf"

BG = (254.0, 9.0, 166.0)


def key_magenta(img):
    src = img.convert("RGBA")
    px = src.load()
    w, h = src.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, _a = px[x, y]
            m = min(r, b) - g          # high on magenta, ~0 or negative on tile
            a = (100.0 - m) / 60.0
            a = 0.0 if a < 0.0 else (1.0 if a > 1.0 else a)
            if a <= 0.0:
                continue
            if a >= 1.0:
                op[x, y] = (r, g, b, 255)
            else:
                # un-premultiply the magenta bleed out of semi-transparent edge pixels
                fr = (r - (1 - a) * BG[0]) / a
                fg = (g - (1 - a) * BG[1]) / a
                fb = (b - (1 - a) * BG[2]) / a
                op[x, y] = (max(0, min(255, int(fr))), max(0, min(255, int(fg))),
                            max(0, min(255, int(fb))), int(a * 255))
    return out


def trim(img, pad=0):
    bbox = img.getbbox()
    if bbox is None:
        return img
    l, t, r, b = bbox
    l = max(0, l - pad); t = max(0, t - pad)
    r = min(img.width, r + pad); b = min(img.height, b + pad)
    return img.crop((l, t, r, b))


def keep_center_blob(img):
    """Drop disconnected specks (e.g. the AI watermark) keeping only the tile blob."""
    from collections import deque
    w, h = img.size
    px = img.load()
    sx, sy = w // 2, h // 2
    if px[sx, sy][3] == 0:
        return img
    seen = bytearray(w * h)
    dq = deque([(sx, sy)])
    seen[sy * w + sx] = 1
    while dq:
        x, y = dq.popleft()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and px[nx, ny][3] > 0:
                seen[ny * w + nx] = 1
                dq.append((nx, ny))
    for y in range(h):
        row = y * w
        for x in range(w):
            if px[x, y][3] > 0 and not seen[row + x]:
                px[x, y] = (0, 0, 0, 0)
    return img


def find(name):
    for f in os.listdir(VIBE):
        if f.startswith(name):
            return os.path.join(VIBE, f)
    raise SystemExit("missing " + name)


# ---------------------------------------------------------------- key + trim
front = trim(keep_center_blob(key_magenta(Image.open(find("tile_front")))))
back = trim(keep_center_blob(key_magenta(Image.open(find("tile_back")))))
front.save(os.path.join(OUT, "tile_front.png"))
back.save(os.path.join(OUT, "tile_back.png"))

for src_name, dst, maxw in (("bg_table", "bg_table.jpg", 1024), ("bg_room", "bg_room.jpg", 900)):
    im = Image.open(find(src_name)).convert("RGB")
    cw, ch = int(im.width * 0.93), int(im.height * 0.93)
    im = im.crop((0, 0, cw, ch))
    if im.width > maxw:
        im = im.resize((maxw, int(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, dst), quality=82, optimize=True)

# ---------------------------------------------------------------- atlas
TW, TH = 96, 132          # rendered tile size
PAD = 5
CELL_W, CELL_H = TW + PAD * 2, TH + PAD * 2
COLS = 6
ROWS = 5                  # 28 faces (27 suited + 红中) + 1 back = 29 cells
atlas = Image.new("RGBA", (COLS * CELL_W, ROWS * CELL_H), (0, 0, 0, 0))
base = front.resize((TW, TH), Image.LANCZOS)

BLUE, RED, GREEN = (31, 78, 140), (192, 57, 43), (30, 122, 70)
IVORY = (248, 244, 232)

NUM_CN = ["一", "二", "三", "四", "五", "六", "七", "八", "九"]


def face_draw():
    im = base.copy()
    return im, ImageDraw.Draw(im)


FX0, FY0, FW, FH = 14, 12, TW - 28, TH - 24   # drawable face box


def dot(d, fx, fy, color, scale=1.0):
    cx = FX0 + FW * fx
    cy = FY0 + FH * fy
    r = 10.5 * scale
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    d.ellipse([cx - r * 0.62, cy - r * 0.62, cx + r * 0.62, cy + r * 0.62], fill=IVORY)
    d.ellipse([cx - r * 0.30, cy - r * 0.30, cx + r * 0.30, cy + r * 0.30], fill=color)


def stick(d, fx, fy, color, scale=1.0):
    cx = FX0 + FW * fx
    cy = FY0 + FH * fy
    w = 5.5 * scale
    h = 15.0 * scale
    d.rounded_rectangle([cx - w, cy - h, cx + w, cy + h], radius=w, fill=color)
    d.line([cx - w, cy - h * 0.42, cx + w, cy - h * 0.42], fill=IVORY, width=max(1, int(2 * scale)))
    d.line([cx - w, cy + h * 0.42, cx + w, cy + h * 0.42], fill=IVORY, width=max(1, int(2 * scale)))
    d.ellipse([cx - 2.2 * scale, cy - 2.2 * scale, cx + 2.2 * scale, cy + 2.2 * scale], fill=IVORY)


def bird(d):
    """幺鸡 - stylized bird for 1条."""
    cx, cy = FX0 + FW * 0.5, FY0 + FH * 0.52
    # tail feathers
    for ang, col in ((-0.9, GREEN), (-0.45, RED), (0.0, GREEN)):
        tx = cx - 20 * math.cos(ang) - 6
        ty = cy + 26 + 14 * math.sin(ang)
        d.polygon([(cx - 6, cy + 12), (tx - 5, ty), (tx + 5, ty)], fill=col)
    # body
    d.ellipse([cx - 15, cy - 14, cx + 15, cy + 16], fill=GREEN)
    # wing
    d.ellipse([cx - 12, cy - 6, cx + 8, cy + 12], fill=(22, 96, 54))
    # head
    d.ellipse([cx + 2, cy - 30, cx + 26, cy - 6], fill=GREEN)
    # crest
    d.polygon([(cx + 10, cy - 28), (cx + 6, cy - 40), (cx + 16, cy - 30)], fill=RED)
    # beak
    d.polygon([(cx + 24, cy - 22), (cx + 36, cy - 18), (cx + 24, cy - 14)], fill=(230, 160, 40))
    # eye
    d.ellipse([cx + 11, cy - 22, cx + 17, cy - 16], fill=IVORY)
    d.ellipse([cx + 13, cy - 20, cx + 16, cy - 17], fill=(20, 20, 20))


TONG = {
    1: [(0.5, 0.5, RED, 1.75)],
    2: [(0.5, 0.26, BLUE, 1.0), (0.5, 0.74, GREEN, 1.0)],
    3: [(0.26, 0.2, BLUE, 0.95), (0.5, 0.5, RED, 0.95), (0.74, 0.8, GREEN, 0.95)],
    4: [(0.3, 0.26, BLUE, 0.95), (0.7, 0.26, GREEN, 0.95), (0.3, 0.74, GREEN, 0.95), (0.7, 0.74, BLUE, 0.95)],
    5: [(0.26, 0.22, BLUE, 0.9), (0.74, 0.22, GREEN, 0.9), (0.5, 0.5, RED, 0.9),
        (0.26, 0.78, GREEN, 0.9), (0.74, 0.78, BLUE, 0.9)],
    6: [(0.26, 0.26, GREEN, 0.9), (0.5, 0.26, GREEN, 0.9), (0.74, 0.26, GREEN, 0.9),
        (0.26, 0.74, RED, 0.9), (0.5, 0.74, RED, 0.9), (0.74, 0.74, RED, 0.9)],
    7: [(0.24, 0.14, GREEN, 0.82), (0.5, 0.24, GREEN, 0.82), (0.76, 0.34, GREEN, 0.82),
        (0.3, 0.66, RED, 0.82), (0.7, 0.66, RED, 0.82), (0.3, 0.9, RED, 0.82), (0.7, 0.9, RED, 0.82)],
    8: [(0.32, 0.16, BLUE, 0.82), (0.68, 0.16, BLUE, 0.82), (0.32, 0.39, BLUE, 0.82), (0.68, 0.39, BLUE, 0.82),
        (0.32, 0.62, BLUE, 0.82), (0.68, 0.62, BLUE, 0.82), (0.32, 0.85, BLUE, 0.82), (0.68, 0.85, BLUE, 0.82)],
    9: [(0.26, 0.2, RED, 0.82), (0.5, 0.2, RED, 0.82), (0.74, 0.2, RED, 0.82),
        (0.26, 0.5, GREEN, 0.82), (0.5, 0.5, GREEN, 0.82), (0.74, 0.5, GREEN, 0.82),
        (0.26, 0.8, BLUE, 0.82), (0.5, 0.8, BLUE, 0.82), (0.74, 0.8, BLUE, 0.82)],
}

TIAO = {
    2: [(0.5, 0.26, GREEN, 1.0), (0.5, 0.74, GREEN, 1.0)],
    3: [(0.5, 0.22, GREEN, 0.95), (0.3, 0.74, GREEN, 0.95), (0.7, 0.74, GREEN, 0.95)],
    4: [(0.3, 0.26, BLUE, 0.95), (0.7, 0.26, BLUE, 0.95), (0.3, 0.74, GREEN, 0.95), (0.7, 0.74, GREEN, 0.95)],
    5: [(0.28, 0.22, GREEN, 0.88), (0.72, 0.22, GREEN, 0.88), (0.5, 0.5, RED, 0.88),
        (0.28, 0.78, GREEN, 0.88), (0.72, 0.78, GREEN, 0.88)],
    6: [(0.26, 0.26, GREEN, 0.88), (0.5, 0.26, GREEN, 0.88), (0.74, 0.26, GREEN, 0.88),
        (0.26, 0.74, GREEN, 0.88), (0.5, 0.74, GREEN, 0.88), (0.74, 0.74, GREEN, 0.88)],
    7: [(0.5, 0.18, RED, 0.8), (0.26, 0.5, GREEN, 0.8), (0.5, 0.5, GREEN, 0.8), (0.74, 0.5, GREEN, 0.8),
        (0.26, 0.84, GREEN, 0.8), (0.5, 0.84, GREEN, 0.8), (0.74, 0.84, GREEN, 0.8)],
    8: [(0.2, 0.26, GREEN, 0.78), (0.4, 0.26, GREEN, 0.78), (0.6, 0.26, GREEN, 0.78), (0.8, 0.26, GREEN, 0.78),
        (0.2, 0.74, GREEN, 0.78), (0.4, 0.74, GREEN, 0.78), (0.6, 0.74, GREEN, 0.78), (0.8, 0.74, GREEN, 0.78)],
    9: [(0.26, 0.2, RED, 0.78), (0.5, 0.2, RED, 0.78), (0.74, 0.2, RED, 0.78),
        (0.26, 0.5, GREEN, 0.78), (0.5, 0.5, GREEN, 0.78), (0.74, 0.5, GREEN, 0.78),
        (0.26, 0.8, GREEN, 0.78), (0.5, 0.8, GREEN, 0.78), (0.74, 0.8, GREEN, 0.78)],
}


def build_face(idx):
    im, d = face_draw()
    if idx <= 8:  # 万
        f1 = ImageFont.truetype(FONT, 42)
        f2 = ImageFont.truetype(FONT, 46)
        d.text((TW / 2, 42), NUM_CN[idx], font=f1, fill=(43, 58, 85), anchor="mm")
        d.text((TW / 2, 94), "萬", font=f2, fill=RED, anchor="mm")
    elif idx <= 17:  # 筒
        for fx, fy, col, sc in TONG[idx - 8]:
            dot(d, fx, fy, col, sc)
    elif idx <= 26:  # 条
        n = idx - 18 + 1
        if n == 1:
            bird(d)
        else:
            for fx, fy, col, sc in TIAO[n]:
                stick(d, fx, fy, col, sc)
    else:  # 红中
        f = ImageFont.truetype(FONT, 78)
        d.text((TW / 2, TH / 2), "中", font=f, fill=RED, anchor="mm")
    return im


cells = []
for idx in range(28):
    im = build_face(idx)
    c = idx
    cx, cy = (c % COLS) * CELL_W, (c // COLS) * CELL_H
    atlas.paste(im, (cx + PAD, cy + PAD), im)
    cells.append({"id": idx, "x": cx + PAD, "y": cy + PAD, "w": TW, "h": TH})

# back as cell 28
bk = back.resize((TW, TH), Image.LANCZOS)
cx, cy = (28 % COLS) * CELL_W, (28 // COLS) * CELL_H
atlas.paste(bk, (cx + PAD, cy + PAD), bk)
cells.append({"id": 28, "x": cx + PAD, "y": cy + PAD, "w": TW, "h": TH})

atlas.save(os.path.join(OUT, "atlas.png"), optimize=True)
with open(os.path.join(OUT, "atlas.json"), "w") as f:
    json.dump({"cellW": CELL_W, "cellH": CELL_H, "tileW": TW, "tileH": TH, "cells": cells}, f)

print("atlas", atlas.size, "front", front.size, "back", back.size)
print("files:", sorted(os.listdir(OUT)))
