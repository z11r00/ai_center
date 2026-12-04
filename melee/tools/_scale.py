import json, re

s = open('tools/_scale_all.txt', encoding='utf-8', errors='replace').read().split('\n')[0]
m = re.search(r'EVAL "(.*)"', s)
d = json.loads(json.loads('"' + m.group(1) + '"'))
for r in d:
    if 'err' in r:
        print(r['id'], 'ERR', str(r['err'])[:60])
        continue
    a, b = r['all'], r['body']
    print('%-7s cfgH=%3d stanceH=%3d  全身 y%d..%d h=%d  身体 y%d..%d h=%d' % (
        r['id'], r['cfgH'], r['stanceH'], a[2], a[3], a[3] - a[2],
        b[2], b[3], b[3] - b[2]))
