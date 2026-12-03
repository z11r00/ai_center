from PIL import Image
for name, box in [('tools/o_side_l.png', (380, 130, 660, 390)), ('tools/o_side_r.png', (200, 130, 480, 390))]:
    im = Image.open(name).crop(box).resize((560, 520), Image.LANCZOS)
    im.save(name.replace('.png', '_z.png'))
print('ok')
