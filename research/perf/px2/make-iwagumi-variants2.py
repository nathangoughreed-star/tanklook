#!/usr/bin/env python3
"""PX2: iwagumi variants 2 for the texture-per-cycle isolation: background changed from 'frosted' to 'black' (keeps stones, plants, substrate), and substrate type changed from 'white' to 'onyx' (keeps stones, plants, frosted background).
Iwagumi alone differs from the other PF2 scenes in render.bg = 'frosted' and substrate.type = 'white'; removing stones or plants did not stop the leak (rotate-iso-iwagumi-nostones / -noplants)."""
import json

base = json.load(open('src/examples/iwagumi.json', encoding='utf-8'))
for name, edit in (('iwagumi-bgblack', lambda t: t['render'].__setitem__('bg', 'black')), ('iwagumi-subonyx', lambda t: t['substrate'].__setitem__('type', 'onyx'))):
    d = json.loads(json.dumps(base))
    edit(d['tanks'][0])
    json.dump(d, open('research/perf/px2/%s.json' % name, 'w', encoding='utf-8'))
    print(name, d['tanks'][0]['render']['bg'], d['tanks'][0]['substrate']['type'])
