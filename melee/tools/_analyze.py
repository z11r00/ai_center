import json, re, glob, sys

def load(p):
    s = open(p, encoding='utf-8').read().split('\n')[0]
    return json.loads(json.loads('"' + re.search(r'EVAL "(.*)"', s).group(1) + '"'))

def rows_of(v):
    out = []
    for r in v['rows']:
        pct, rest = r.split(':')
        a, b, c = rest.split('/')
        out.append((int(pct), -int(a), int(b), int(c.lstrip('b'))))
    return out

for f in (sys.argv[1:] or sorted(glob.glob('tools/_scan_*.txt'))):
    d = load(f)
    name = f.split('_')[-1][:-4]
    print('==', name, 'stance', d['stance'], 'idle body', d['idle']['body'])
    for mv, v in d['moves'].items():
        rs = rows_of(v)
        base = rs[0][3]                      # 起手身体位置，根骨位移按它折算
        # 渲染层丢掉根骨位移动画，所以量到的负向距离要加回身体的偏移
        rr = [(p, max(neg + (bdy - base), 0), bdy) for p, neg, pos, bdy in rs]
        reach = [x[1] for x in rr]
        drift = [x[2] - base for x in rr]
        hot = [x[0] for x in rr if x[1] >= 150]
        segs = []
        for p in hot:
            if segs and p - segs[-1][1] <= 3:
                segs[-1][1] = p
            else:
                segs.append([p, p])
        print('  %-7s dur %.2f  peak %d  >=150段 %s' % (mv, v['dur'], max(reach),
              ' '.join('%d-%d%%' % (a, b + 2.5) for a, b in segs)))
        print('     reach:', [int(x) for x in reach])
        print('     drift:', [int(x) for x in drift])
