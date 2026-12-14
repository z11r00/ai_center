# -*- coding: utf-8 -*-
"""程序化生成 2D 小机器人散落部件图（透明背景，部件互不重叠）。
用于 spine_cut_parts 连通域切割 -> spine_assemble 自动装配。
"""
import json, os

from PIL import Image, ImageDraw

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
W, H = 1320, 980
img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# 配色：青蓝主体 + 橙色点缀 + 深蓝描边
INK = (19, 46, 61, 255)
BODY = (72, 207, 226, 255)
BODY_D = (36, 161, 184, 255)
BODY_L = (150, 236, 248, 255)
ORANGE = (255, 176, 74, 255)
ORANGE_D = (214, 133, 38, 255)
SCREEN = (13, 40, 55, 255)
EYE = (170, 255, 250, 255)
STEEL = (120, 152, 168, 255)
WHITE = (240, 253, 255, 255)

SW = 5  # 描边宽度

# 每个部件的散落中心点（记录供装配参考）
LAYOUT = {}


def rr(box, r, fill, outline=INK, width=SW):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)


def ell(box, fill, outline=INK, width=SW):
    d.ellipse(box, fill=fill, outline=outline, width=width)


def joint(cx, cy, r=9, color=ORANGE):
    ell((cx - r, cy - r, cx + r, cy + r), color, INK, 4)
    ell((cx - r + 3, cy - r + 3, cx - r + 7, cy - r + 7), WHITE, None, 0)


# ---------------- 头 HEAD ----------------
def draw_head(cx, cy):
    # 天线（与头壳相连，保持连通）
    d.line((cx, cy - 46, cx, cy - 92), fill=INK, width=11)
    d.line((cx, cy - 46, cx, cy - 92), fill=STEEL, width=5)
    ell((cx - 13, cy - 108, cx + 13, cy - 82), ORANGE)
    ell((cx - 6, cy - 101, cx + 1, cy - 94), WHITE, None, 0)
    # 耳侧块
    rr((cx - 74, cy - 26, cx - 58, cy + 18), 6, STEEL)
    rr((cx + 58, cy - 26, cx + 74, cy + 18), 6, STEEL)
    # 头壳
    rr((cx - 62, cy - 50, cx + 62, cy + 52), 22, BODY)
    rr((cx - 50, cy - 40, cx + 50, cy + 40), 18, BODY_L, None, 0)
    # 面罩
    rr((cx - 46, cy - 30, cx + 46, cy + 26), 16, SCREEN)
    # 眼睛（发光）
    rr((cx - 34, cy - 18, cx - 8, cy + 4), 7, EYE, None, 0)
    rr((cx + 8, cy - 18, cx + 34, cy + 4), 7, EYE, None, 0)
    ell((cx - 28, cy - 14, cx - 20, cy - 6), WHITE, None, 0)
    ell((cx + 14, cy - 14, cx + 22, cy - 6), WHITE, None, 0)
    # 嘴：LED 点阵
    for i, mx in enumerate((cx - 16, cx - 5, cx + 6, cx + 17)):
        ell((mx - 3, cy + 12, mx + 3, cy + 18), ORANGE, None, 0)
    # 头顶高光
    rr((cx - 40, cy - 44, cx - 12, cy - 38), 3, WHITE, None, 0)


# ---------------- 躯干 TORSO ----------------
def draw_torso(cx, cy):
    # 肩部连接件
    rr((cx - 82, cy - 62, cx - 58, cy - 30), 8, STEEL)
    rr((cx + 58, cy - 62, cx + 82, cy - 30), 8, STEEL)
    # 主体
    rr((cx - 66, cy - 68, cx + 66, cy + 66), 24, BODY)
    rr((cx - 54, cy - 56, cx + 54, cy + 54), 20, BODY_L, None, 0)
    # 胸口核心
    ell((cx - 34, cy - 34, cx + 34, cy + 34), SCREEN, INK, 5)
    ell((cx - 24, cy - 24, cx + 24, cy + 24), ORANGE, ORANGE_D, 4)
    ell((cx - 12, cy - 12, cx + 8, cy + 8), WHITE, None, 0)
    # 腰部深色带
    rr((cx - 66, cy + 44, cx + 66, cy + 66), 14, BODY_D)
    # 胸口两侧装饰条
    rr((cx - 50, cy - 46, cx - 40, cy + 30), 4, BODY_D, None, 0)
    rr((cx + 40, cy - 46, cx + 50, cy + 30), 4, BODY_D, None, 0)


# ---------------- 手臂 UPPER / LOWER ----------------
def draw_arm_upper(cx, cy, mirror=False):
    rr((cx - 19, cy - 42, cx + 19, cy + 42), 14, BODY)
    rr((cx - 12, cy - 34, cx + 12, cy + 34), 10, BODY_L, None, 0)
    rr((cx - 14, cy + 22, cx + 14, cy + 38), 5, BODY_D, None, 0)
    if mirror:
        rr((cx - 15, cy - 30, cx - 7, cy - 12), 3, WHITE, None, 0)
    else:
        rr((cx + 7, cy - 30, cx + 15, cy - 12), 3, WHITE, None, 0)


def draw_arm_lower(cx, cy, mirror=False):
    rr((cx - 17, cy - 38, cx + 17, cy + 38), 13, BODY)
    rr((cx - 10, cy - 30, cx + 10, cy + 30), 9, BODY_L, None, 0)
    # 手掌
    rr((cx - 20, cy + 30, cx + 20, cy + 56), 10, STEEL)
    rr((cx - 12, cy + 38, cx + 12, cy + 50), 5, BODY_D, None, 0)


# ---------------- 腿 UPPER / LOWER / 脚 ----------------
def draw_leg_upper(cx, cy, mirror=False):
    rr((cx - 24, cy - 46, cx + 24, cy + 46), 15, BODY)
    rr((cx - 15, cy - 36, cx + 15, cy + 36), 10, BODY_L, None, 0)
    rr((cx - 20, cy + 28, cx + 20, cy + 44), 6, BODY_D, None, 0)


def draw_leg_lower(cx, cy, mirror=False):
    rr((cx - 21, cy - 44, cx + 21, cy + 44), 13, BODY)
    rr((cx - 13, cy - 34, cx + 13, cy + 34), 9, BODY_L, None, 0)
    rr((cx - 16, cy + 22, cx + 16, cy + 38), 6, STEEL, None, 0)


def draw_foot(cx, cy, mirror=False):
    rr((cx - 34, cy - 20, cx + 34, cy + 22), 12, BODY)
    rr((cx - 38, cy + 10, cx + 38, cy + 28), 10, BODY_D)
    d.line((cx - 20, cy + 19, cx + 20, cy + 19), fill=ORANGE, width=4)
    # 脚背高光
    rr((cx - 22, cy - 12, cx + 2, cy - 6), 3, WHITE, None, 0)


# ---------------- 摆放（散落、互不重叠）----------------
cols = [190, 500, 810, 1120]
rows = [190, 490, 780]

placements = [
    ("head",         cols[0], rows[0], lambda x, y: draw_head(x, y)),
    ("torso",        cols[1], rows[0], lambda x, y: draw_torso(x, y)),
    ("armL_upper",   cols[2], rows[0] - 40, lambda x, y: draw_arm_upper(x, y, False)),
    ("armL_lower",   cols[2], rows[0] + 100, lambda x, y: draw_arm_lower(x, y, False)),
    ("armR_upper",   cols[3], rows[0] - 40, lambda x, y: draw_arm_upper(x, y, True)),
    ("armR_lower",   cols[3], rows[0] + 100, lambda x, y: draw_arm_lower(x, y, True)),
    ("legL_upper",   cols[0], rows[1], lambda x, y: draw_leg_upper(x, y, False)),
    ("legL_lower",   cols[1], rows[1], lambda x, y: draw_leg_lower(x, y, False)),
    ("footL",        cols[2], rows[1], lambda x, y: draw_foot(x, y, False)),
    ("legR_upper",   cols[3], rows[1], lambda x, y: draw_leg_upper(x, y, True)),
    ("legR_lower",   cols[0], rows[2], lambda x, y: draw_leg_lower(x, y, True)),
    ("footR",        cols[1], rows[2], lambda x, y: draw_foot(x, y, True)),
]

for name, cx, cy, fn in placements:
    fn(cx, cy)
    LAYOUT[name] = {"x": cx, "y": cy}

# 单独保存每个部件（裁剪到包围盒 + 4px padding），便于直接导入
parts_dir = os.path.join(OUT_DIR, "parts")
os.makedirs(parts_dir, exist_ok=True)
# 先保存散落总图
scatter_path = os.path.join(OUT_DIR, "robot_parts_scatter.png")
img.save(scatter_path)
print("scatter:", scatter_path, img.size)

with open(os.path.join(OUT_DIR, "layout_scatter.json"), "w", encoding="utf-8") as f:
    json.dump(LAYOUT, f, ensure_ascii=False, indent=2)
print("parts centers:", json.dumps(LAYOUT, ensure_ascii=False))
