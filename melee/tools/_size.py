import json, re, glob

def load(p):
    s = open(p, encoding='utf-8').read().split('\n')[0]
    return json.loads(json.loads('"' + re.search(r'EVAL "(.*)"', s).group(1) + '"'))

for f in sorted(glob.glob('tools/_size_*.txt')):
    d = load(f)
    name = f.split('_')[-1][:-4]
    print('==', name, d['spine'])
    print('   anims :', ' '.join(d['anims']))
    print('   fxanims:', ' '.join(d.get('fxAnims') or []))
    g = {}
    for n, x0, x1, y0, y1 in d['att']:
        r = g.setdefault(n, [1e9, -1e9, 1e9, -1e9, 0])
        r[0] = min(r[0], x0); r[1] = max(r[1], x1)
        r[2] = min(r[2], y0); r[3] = max(r[3], y1); r[4] += 1
    for n, r in sorted(g.items(), key=lambda kv: kv[1][0]):
        print('   %-16s x[%4d,%4d] y[%4d,%4d] h%-4d n%d' % (n, r[0], r[1], r[2], r[3], r[3] - r[2], r[4]))
    xs = [r[0] for r in g.values()]; xe = [r[1] for r in g.values()]
    ys = [r[2] for r in g.values()]; ye = [r[3] for r in g.values()]
    print('   ALL x[%d,%d] y[%d,%d] span_h %d' % (min(xs), max(xe), min(ys), max(ye), max(ye) - min(ys)))
