#!/usr/bin/env python3
"""Analyze px2-gate-pop.mjs --mode probe: plants added one at a time (8 -> 31) and, at selected counts, a FULL rebuild (store.replace of the same scene, as a load or a tank-level change does).
Per probe and flag: the detail the gate gives at that count, plant vertices before -> after the rebuild, geometries kept, quiet time, longest rAF gap, and the stills difference (pixels changing by more than 6 in any channel, whole 700 px frame).
Usage: python scripts/px2-gate-probe-analyze.py <data dir with probe-*.json.gz> <raw dir with still-*.png> [--json out.json]"""
import glob, gzip, json, math, os, sys
import numpy as np
from PIL import Image

d, raw = sys.argv[1], sys.argv[2]
R = {}
for f in sorted(glob.glob(d + '/probe-*.json.gz')):
    r = json.load(gzip.open(f)); R[r['flag']] = r
flags = [f for f in ('gate', 'nogate', 'off') if f in R]
det = lambda n: math.floor(0.4 * max(0.0, min(1.0, (30 - n) / 22.0)) * 20 + 0.5) / 20.0
img = lambda p: np.array(Image.open(p).convert('RGB')).astype(int)
print('distId:', json.dumps(R[flags[0]]['distId'], sort_keys=True))
for f in flags:
    print('page %s: %s, load non-pinned %s %%' % (f, R[f]['search'], R[f]['load']['nonPinnedPct']))
print()
print('full rebuild probes: count | gate detail at that count | per flag: plant verts before -> after (geoms kept/before) | quiet ms | max rAF gap ms | px changed in the still')
out = []
probes = [i for i, s in enumerate(R[flags[0]]['steps']) if s['kind'] == 'rebuild']
for i in probes:
    s0 = R[flags[0]]['steps'][i]; n = s0['count']
    cells = []; row = {'count': n, 'detail': det(n)}
    for f in flags:
        s = R[f]['steps'][i]
        b, a = '%s/still-%s-rebuild-%d-before.png' % (raw, f, s['from']), '%s/still-%s-rebuild-%d-after.png' % (raw, f, s['from'])
        px = mx = None
        if os.path.exists(b) and os.path.exists(a):
            dd = np.abs(img(b) - img(a)).max(axis=2); px = int((dd > 6).sum()); mx = int(dd.max())
        row[f] = {'verts': s['plantVerts'], 'kept': s['plantGeoms'], 'quiet': s['toQuietMs'], 'gap': s['maxGapMs'], 'px': px, 'maxdiff': mx}
        cells.append('%s %d->%d (%d/%d) %s ms %s ms px %s' % (f, s['plantVerts'][0], s['plantVerts'][1], s['plantGeoms'][2], s['plantGeoms'][0], s['toQuietMs'], s['maxGapMs'], px))
    out.append(row)
    print('  %2d plants  detail %.2f | %s' % (n, det(n), ' | '.join(cells)))
if '--json' in sys.argv:
    json.dump(out, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
