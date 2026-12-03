from PIL import Image
im = Image.open('tools/o_idle_r.png')
im.crop((330, 100, 450, 230)).resize((720, 780), Image.LANCZOS).save('tools/o_head_r.png')
im2 = Image.open('tools/o_idle_l.png')
im2.crop((380, 100, 500, 230)).resize((720, 780), Image.LANCZOS).save('tools/o_head_l.png')
print('ok')
