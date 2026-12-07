#!/usr/bin/env python3
"""PX2: build the planted scene for the ?pl1 on/off measurement: src/examples/planted.json with plant variants reassigned so hornwort,
anacharis, stem, ludwigia, lotus and lettuce are all present (fish, hardscape and layout untouched).
Mapping (54 plants in the source: stem 15, stemred 14, carpet 12, fern 7, anubias 6):
  stem x15 kept; stemred x14 -> ludwigia; carpet x12 kept; fern x7 -> hornwort x4 + anacharis x3; anubias x6 -> lotus x3 + lettuce x3.
Usage: python research/perf/px2/make-pl1-scene.py"""
import json

d = json.load(open('src/examples/planted.json', encoding='utf-8'))
cnt = {'fern': 0, 'anubias': 0}


def walk(o):
    if isinstance(o, dict):
        if o.get('kind') == 'plant':
            v = o['variant']
            if v == 'stemred':
                o['variant'] = 'ludwigia'
            elif v == 'fern':
                o['variant'] = 'hornwort' if cnt['fern'] < 4 else 'anacharis'
                cnt['fern'] += 1
            elif v == 'anubias':
                o['variant'] = 'lotus' if cnt['anubias'] < 3 else 'lettuce'
                cnt['anubias'] += 1
        for x in o.values():
            walk(x)
    elif isinstance(o, list):
        for x in o:
            walk(x)


walk(d)
d['name'] = 'planted (PX2 pl1 mix)'
json.dump(d, open('research/perf/px2/planted-pl1-scene.json', 'w', encoding='utf-8'))
import collections
c = collections.Counter()


def count(o):
    if isinstance(o, dict):
        if o.get('kind') == 'plant':
            c[o['variant']] += 1
        for x in o.values():
            count(x)
    elif isinstance(o, list):
        for x in o:
            count(x)


count(d)
print(dict(c))
