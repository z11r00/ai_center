import json, re, sys

def load(f):
    raw = open(f, encoding='utf-8').read().splitlines()[0].strip()
    raw = re.sub(r'^EVAL\s+', '', raw)
    d = json.loads(json.loads(raw)) if raw.startswith('"') else json.loads(raw)
    return d

for name in sys.argv[1:]:
    try:
        old = load('tools/_cb_%s.txt' % name)
    except FileNotFoundError:
        old = None
    new = load('tools/_cb2_%s_new.txt' % name)
    print('==', name, 'dist', new['dist'])
    for k, v in new['moves'].items():
        o = old['moves'][k] if old else None
        print('  %-4s dmg %4s -> %4s   fwd %4s -> %4s' % (k, o and o['dmg'], v['dmg'], o and o['fwd'], v['fwd']))
