#!/usr/bin/env python3
"""Analyze px2-gate-pop.mjs output: add / remove plants one at a time across PL2's ?pl1 gate steps, pages gate (?pl1=all), nogate (?pl1=all&pl1g=0, control) and off.
Usage: python scripts/px2-gate-pop-analyze.py <data dir with pop-*.json.gz> <raw dir with still-*.png> [--json out.json]
Prints per step: the expected gate detail before and after (formula of src/art/plantPL1.ts pl1Gate), whether it re-keys, and per flag the time until quiet, the longest rAF gap (the hitch), the steady CPU after;
then a summary of re-key steps against steps without a re-key, and the stills comparison (pixels that change OUTSIDE the new plant's footprint, which only a re-key of the existing plants can cause)."""
import glob, gzip, json, math, os, statistics as st, sys
import numpy as np
from PIL import Image

d, raw = sys.argv[1], sys.argv[2]
R = {}
for f in sorted(glob.glob(d + '/pop-*.json.gz')):
    r = json.load(gzip.open(f)); R[r['flag']] = r


def det(n):
    k = max(0.0, min(1.0, (30 - n) / 22.0))
    return math.floor(0.4 * k * 20 + 0.5) / 20.0


print('distId:', json.dumps(next(iter(R.values()))['distId'], sort_keys=True))
for fl, r in R.items():
    print('page %s: %s, start %d plants, %d steps, load during page: non-pinned cores %s %%, machine %s %%' % (fl, r['search'], r['startCount'], len(r['steps']), r['load']['nonPinnedPct'], r['load']['machinePct']))
print()
flags = [f for f in ('gate', 'nogate', 'off') if f in R]
n = len(R[flags[0]]['steps'])
print('step                 expected detail  re-key |' + '|'.join(' %-6s quiet ms / max gap ms / cpu p50 ' % f for f in flags))
rows = []
for i in range(n):
    s0 = R[flags[0]]['steps'][i]
    lo, hi = s0['low'], s0['low'] + 1
    a, b = det(lo), det(hi)
    rekey = a != b
    row = {'kind': s0['kind'], 'from': s0['from'], 'to': s0['count'], 'det': (a, b), 'rekey': rekey}
    cells = []
    for f in flags:
        s = R[f]['steps'][i]
        row[f] = {'quiet': s['toQuietMs'], 'gap': s['maxGapMs'], 'cpu': s['cpuP50'], 'cpuMax': s['cpuMax'], 'built': s['sawBuild'], 'geom': s['geomDelta'], 'sync': s['sync']}
        pgk = s.get('plantGeoms'); row[f]['kept'] = pgk; row[f]['verts'] = s.get('plantVerts')
        cells.append(' %7s / %7s / %6s  kept %s/%s v%+d' % (s['toQuietMs'], s['maxGapMs'], s['cpuP50'], pgk[2] if pgk else '-', pgk[0] if pgk else '-', (s['plantVerts'][1] - s['plantVerts'][0]) if s.get('plantVerts') else 0))
    rows.append(row)
    print('%-6s %2d -> %2d      %.2f -> %.2f     %-5s |%s' % (s0['kind'], s0['from'], s0['count'], a, b, 'YES' if rekey else '', '|'.join(cells)))
print()
mx = lambda xs: max(xs) if xs else float('nan')
md = lambda xs: st.median(xs) if xs else float('nan')
print('summary (ms): re-key steps vs the others, per flag: median / max of quiet time and of the longest rAF gap')
for f in flags:
    for lab, sel in (('re-key', [r for r in rows if r['rekey']]), ('no re-key', [r for r in rows if not r['rekey']])):
        q = [r[f]['quiet'] for r in sel if r[f]['quiet'] is not None]; g = [r[f]['gap'] for r in sel]
        print('  %-7s %-9s n=%2d  quiet median %7.1f max %7.1f   max-gap median %7.1f max %7.1f' % (f, lab, len(sel), md(q), mx(q), md(g), mx(g)))
if 'gate' in flags and 'nogate' in flags:
    dg = [(r['gate']['gap'] - r['nogate']['gap'], r['rekey'], r) for r in rows]
    dq = [(r['gate']['quiet'] - r['nogate']['quiet'], r['rekey']) for r in rows if r['gate']['quiet'] is not None and r['nogate']['quiet'] is not None]
    print('  gate minus nogate (same step), max rAF gap ms: re-key steps median %.1f max %.1f; other steps median %.1f max %.1f' % (md([x for x, k, _ in dg if k]), mx([x for x, k, _ in dg if k]), md([x for x, k, _ in dg if not k]), mx([x for x, k, _ in dg if not k])))
    print('  gate minus nogate (same step), time to quiet ms: re-key steps median %.1f max %.1f; other steps median %.1f max %.1f' % (md([x for x, k in dq if k]), mx([x for x, k in dq if k]), md([x for x, k in dq if not k]), mx([x for x, k in dq if not k])))
print()
print('rebuild check: plant geometries of the scene before the edit that are still the same objects after it (kept / before); a re-key replaces every plant geometry, an ordinary add keeps them all')
for f in flags:
    for lab, sel in (('re-key', [r for r in rows if r['rekey']]), ('no re-key', [r for r in rows if not r['rekey']])):
        k = [r[f]['kept'] for r in sel if r[f].get('kept')]
        if k:
            fr = [x[2] / max(1, x[0]) for x in k]
            print('  %-7s %-9s steps %2d: fraction of old plant geometries kept median %.2f min %.2f max %.2f; net plant-vertex change median %+d' % (f, lab, len(k), md(fr), min(fr), max(fr), md([r[f]['verts'][1] - r[f]['verts'][0] for r in sel if r[f].get('verts')])))
print()
print('stills: pixels (700 px wide stills, any channel differing by more than 6) that change between BEFORE and AFTER OUTSIDE the new plant\'s footprint (footprint = nogate before/after difference, dilated 8 px)')
img = lambda p: np.array(Image.open(p).convert('RGB')).astype(int)


def dilate(m, k=8):
    out = m.copy()
    for _ in range(k):
        o = out.copy(); o[1:] |= out[:-1]; o[:-1] |= out[1:]; o[:, 1:] |= out[:, :-1]; o[:, :-1] |= out[:, 1:]; out = o
    return out


res = []
for f in sorted(glob.glob(raw + '/still-nogate-*-before.png')):
    kind, frm = os.path.basename(f).split('-')[2], os.path.basename(f).split('-')[3]
    pair = {}
    for fl in flags:
        b, a = '%s/still-%s-%s-%s-before.png' % (raw, fl, kind, frm), '%s/still-%s-%s-%s-after.png' % (raw, fl, kind, frm)
        if os.path.exists(b) and os.path.exists(a):
            pair[fl] = (img(b), img(a))
    if 'nogate' not in pair:
        continue
    foot = dilate(np.abs(pair['nogate'][0] - pair['nogate'][1]).max(axis=2) > 6)
    cells = []
    row = {'kind': kind, 'from': int(frm)}
    for fl in flags:
        if fl in pair:
            dd = np.abs(pair[fl][0] - pair[fl][1]).max(axis=2)
            outside = (dd > 6) & ~foot
            row[fl] = {'outside_px': int(outside.sum()), 'max_diff_outside': int(dd[~foot].max()) if (~foot).any() else 0, 'footprint_px': int(foot.sum())}
            cells.append('%s %d px (max %d)' % (fl, row[fl]['outside_px'], row[fl]['max_diff_outside']))
    cnt = int(frm) if kind == 'add' else int(frm) - 1
    row['expected_rekey'] = det(cnt) != det(cnt + 1)
    res.append(row)
    print('  %-6s %2d -> %2d  re-key expected %-5s  outside footprint: %s' % (kind, int(frm), int(frm) + (1 if kind == 'add' else -1), row['expected_rekey'], '; '.join(cells)))
if '--json' in sys.argv:
    json.dump({'rows': rows, 'stills': res}, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
