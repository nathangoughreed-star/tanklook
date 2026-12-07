#!/usr/bin/env python3
"""PX2 helper: print each PF2 scene's tank-level (non-item) settings, to see what iwagumi has that the others do not."""
import json

for n in ['iwagumi', 'planted', 'betta-bowl', 'ss2-blackwater', 'reef', 'ss2-clownnano']:
    d = json.load(open('src/examples/%s.json' % n, encoding='utf-8'))
    t = d['tanks'][0]
    print('==', n)
    for k, v in t.items():
        if k == 'items':
            continue
        print('  ', k, json.dumps(v)[:160])
    print('   top-level', {k: (v if not isinstance(v, (list, dict)) else '...') for k, v in d.items()})
