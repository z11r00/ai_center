import json, re, sys

path = sys.argv[1]
s = open(path, encoding='utf-8', errors='replace').read()
m = re.search(r'EVAL "(.*)"', s, re.S)
raw = json.loads('"' + m.group(1) + '"')
j = json.loads(raw)

print('spine  ', j.get('spine'))
print('effect ', j.get('effect'))
print('stance ', j.get('stance'))
print('idle   ', j.get('idle'))
print('idleAtts', j.get('idleAtts'))
for k, v in j.get('moves', {}).items():
    print(k, 'dur', v.get('dur') if isinstance(v, dict) else v)
if j.get('peaks'):
    print('peaks  ', j['peaks'])
if j.get('anims'):
    print('anims  ', j['anims'])
if j.get('fxAnims'):
    print('fxAnims', j['fxAnims'])
if j.get('att'):
    for r in sorted(j['att'], key=lambda x: x[1]):
        print('  %-14s x %5d..%-5d y %5d..%d' % tuple(r))
