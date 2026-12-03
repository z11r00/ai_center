import sys
from PIL import Image
im = Image.open(sys.argv[1] if len(sys.argv) > 1 else 'tools/o_film_atk.png')
# 6 帧，间隔 130px，起点 70
for i in range(6):
    x0 = max(0, 70 + i * 130 - 95)
    im.crop((x0, 60, x0 + 190, 330)).resize((380, 540), Image.LANCZOS).save('tools/of2_%d.png' % (i + 1))
print('ok')
