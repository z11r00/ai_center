from PIL import Image
im = Image.open('tools/v_vs_mask.png')
w, h = im.size
crop = im.crop((10, 40, 210, 340)).resize((400, 600), Image.LANCZOS)
crop.save('tools/kate_zoom.png')
print(im.size, crop.size)
