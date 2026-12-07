#!/usr/bin/env python3
"""PX2 soak analysis: post-GC heap / backing / resource-count series, per-minute frame pacing, slopes.
Usage: python scripts/px2-soak-analyze.py research/chatgpt/data/PX2-soak/soak-planted.json"""
import json, sys

r = json.load(open(sys.argv[1]))


def slope(pts):
    n = len(pts)
    if n < 3:
        return None
    mx = sum(p[0] for p in pts) / n
    my = sum(p[1] for p in pts) / n
    sxx = sum((p[0] - mx) ** 2 for p in pts)
    return sum((p[0] - mx) * (p[1] - my) for p in pts) / sxx if sxx else None


print('tank', r['tank'], 'secs', r['secs'], 'gcEvery', r['gcEvery'], 'dist', r['dist'])
print('post-GC checkpoints: tMin heapMiB backingMiB dom geo tex prog edits')
gc = [s for s in r['samples'] if s['gc']]
for s in gc:
    print('  %6.2f %7.2f %7.2f %5d %4d %3d %3d %4d' % (s['tMin'], s['heapUsedMiB'], s['backingMiB'], s['domNodes'], s['geometries'], s['textures'], s['programs'], s['edits']))
for k in ('heapUsedMiB', 'backingMiB', 'geometries', 'textures', 'domNodes'):
    all_s = slope([(s['tMin'], s[k]) for s in gc])
    late = slope([(s['tMin'], s[k]) for s in gc if s['tMin'] >= 10])
    print('slope %-12s per 10 min: all %s  last half %s' % (k, None if all_s is None else round(all_s * 10, 2), None if late is None else round(late * 10, 2)))
print('per-minute frame intervals (ms): t n p50 p95 p99 max long33 long50')
for m in r['perMinute']:
    print('  %5d %5d %5.1f %6.1f %7.1f %8.1f %4d %4d' % (m['t'], m['n'], m['p50'], m['p95'], m['p99'], m['max'], m['long33'], m['long50']))
pm = r['perMinute']
if len(pm) > 6:
    q = len(pm) // 4
    for name, sl in (('first quarter', pm[1:q + 1]), ('last quarter', pm[-q:])):
        print(name, 'mean p50 %.2f p95 %.1f p99 %.1f long50/min %.1f' % tuple(sum(x[k] for x in sl) / len(sl) for k in ('p50', 'p95', 'p99', 'long50')))
b = r['bench']
print('bench keys:', [k for k in b.keys() if k != 'device'])
for k, v in b.items():
    if k != 'device' and not isinstance(v, (list, dict)):
        print('  ', k, v)
    elif k != 'device':
        print('  ', k, json.dumps(v)[:300])
