import json, sys, re

for f in sys.argv[1:]:
    raw = open(f, encoding='utf-8').read().strip()
    raw = re.sub(r'^EVAL\s+', '', raw)
    try:
        d = json.loads(json.loads(raw)) if raw.startswith('"') else json.loads(raw)
    except Exception as e:
        print(f, 'PARSE ERR', e, raw[:120]); continue
    print('==', d['char'], 'ASSIST', d['ASSIST'], 'DEPTH_HIT', d['DEPTH_HIT'])
    for k, v in d['t'].items():
        print('  %-14s hit=%-4s dx=%-4s dzWin=%-4s range=%-4s face=%-2s flips=%s'
              % (k, v['hit'], v['dx'], v['dzWin'], v['range'], v['face'], v['flips']))
