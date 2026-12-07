#!/usr/bin/env python3
"""PX2: two variants of src/examples/iwagumi.json for the texture-per-cycle isolation: without stones, and without plants (everything else untouched)."""
import json


def strip(d, kind):
    def walk(o):
        if isinstance(o, dict):
            for k, v in list(o.items()):
                if isinstance(v, list):
                    o[k] = [x for x in v if not (isinstance(x, dict) and x.get('kind') == kind)]
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk(d)
    return d


for name, kind in (('iwagumi-nostones', 'stone'), ('iwagumi-noplants', 'plant')):
    d = strip(json.load(open('src/examples/iwagumi.json', encoding='utf-8')), kind)
    left = []

    def count(o):
        if isinstance(o, dict):
            if 'kind' in o:
                left.append(o['kind'])
            for v in o.values():
                count(v)
        elif isinstance(o, list):
            for v in o:
                count(v)
    count(d)
    json.dump(d, open('research/perf/px2/%s.json' % name, 'w', encoding='utf-8'))
    print(name, {k: left.count(k) for k in set(left)})
