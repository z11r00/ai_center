from PIL import Image
im = Image.open('tools/o_film_atk.png')
# 6 帧 actor：node.x = 70 + i*130，fit(150) 后视觉中心大致在 node.x 附近
crops = [(0, 40, 175, 330), (120, 40, 300, 330), (230, 60, 420, 340),
         (360, 60, 560, 340), (490, 40, 690, 330), (620, 40, 830, 330)]
for i, box in enumerate(crops):
    im.crop(box).resize(((box[2]-box[0])*3, (box[3]-box[1])*3), Image.LANCZOS).save('tools/of_%d.png' % (i+1))
print('ok')
