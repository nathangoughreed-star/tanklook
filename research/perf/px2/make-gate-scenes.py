#!/usr/bin/env python3
"""PX2: scenes for the PL2 ?pl1 plant-count gate measurement. From research/perf/px2/planted-pl1-scene.json (54 plant items: stem 15, ludwigia 14,
carpet 12, hornwort 4, anacharis 3, lotus 3, lettuce 3; fish and hardscape untouched) build, for N in 8, 14, 22, 31 plants:
  lotus-N     60 % lotus, the rest cycling stem, ludwigia, lettuce, hornwort
  hornwort-N  60 % hornwort, the rest cycling stem, ludwigia, anacharis, lettuce
The N plants are the first N non-carpet plant items of the source (their positions, seeds and sizes kept); every other plant item is removed; only the variant is
reassigned. The plant count the PL2 gate reads is the number of plant items. The full planted scene (54 plants) is used as is.
Usage: python research/perf/px2/make-gate-scenes.py  (writes research/perf/px2/gate-scenes/<type>-<N>.json)"""
import json, os

SRC = 'research/perf/px2/planted-pl1-scene.json'
OUT = 'research/perf/px2/gate-scenes'
os.makedirs(OUT, exist_ok=True)
REST = {'lotus': ['stem', 'ludwigia', 'lettuce', 'hornwort'], 'hornwort': ['stem', 'ludwigia', 'anacharis', 'lettuce']}
for typ in ('lotus', 'hornwort'):
    for n in (8, 14, 22, 31):
        d = json.load(open(SRC, encoding='utf-8'))
        items = d['tanks'][0]['items']
        plants = [o for o in items if o.get('kind') == 'plant' and o.get('variant') != 'carpet'][:n]
        keep = {id(o) for o in plants}
        d['tanks'][0]['items'] = [o for o in items if o.get('kind') != 'plant' or id(o) in keep]
        nh = round(0.6 * n)
        rest = REST[typ]
        for i, o in enumerate(plants):
            o['variant'] = typ if i < nh else rest[(i - nh) % len(rest)]
        d['name'] = '%s-heavy %d plants (PX2 gate)' % (typ, n)
        json.dump(d, open('%s/%s-%d.json' % (OUT, typ, n), 'w', encoding='utf-8'))
        cnt = {}
        for o in d['tanks'][0]['items']:
            if o.get('kind') == 'plant':
                cnt[o['variant']] = cnt.get(o['variant'], 0) + 1
        print(typ, n, cnt)
