#!/usr/bin/env python3
"""PX4: normal-loop delivered pacing (scripts/po1-bench.mjs run files with ids <scene>-<cond>-r<rep>, cond = off | trim | tier | aa) per scene.
Per cond: median over reps of delivered fps, draw-gap p50 / p95 / p99, long frames (> 33.3 ms) per 100 draws, CPU submit p50; paired per-rep delta vs the SAME rep's off run
(variant - off; positive gap / negative fps = worse); the aa column is the same-session A/A (?x=2 vs ?x=1). Other-lane CPU load before each run is listed.
  python scripts/px4-loop-analyze.py <loop dir> [--json out.json]"""
import glob, json, statistics as st, sys, re

d = sys.argv[1]
R = {}
for f in glob.glob(d + '/run-*.json'):
    r = json.load(open(f))
    m = re.match(r'(.+)-(full|trim|tier|full2)-r(\d+)$', r['tag'])
    sc, cond, rep = m.group(1), m.group(2), int(m.group(3))
    s = r['stats']
    R[(sc, cond, rep)] = {'fps': s['deliveredFps'], 'gap50': s['gapP50'], 'gap95': s['gapP95'], 'gap99': s['gapP99'], 'long': 100.0 * s['long33'] / s['draws'], 'cpu50': s['cpuP50'], 'busy': r['cpuBusyBeforePct'], 'ratio': s['ratioMean']}
M = ['fps', 'gap50', 'gap95', 'gap99', 'long', 'cpu50']
out = {}
print('scene       cond   n | ' + ' '.join('%7s' % m for m in M) + ' | busy% | paired delta vs full (median [min..max] over reps)')
for sc in sorted({k[0] for k in R}):
    for cond in ('full', 'trim', 'tier', 'full2'):
        reps = sorted(k[2] for k in R if k[0] == sc and k[1] == cond)
        if not reps:
            continue
        med = {m: st.median(R[(sc, cond, r)][m] for r in reps) for m in M}
        dl = {m: [R[(sc, cond, r)][m] - R[(sc, 'full', r)][m] for r in reps if (sc, 'full', r) in R] for m in M}
        txt = '' if cond == 'full' else '  '.join('%s %+.2f [%+.2f..%+.2f]' % (m, st.median(v), min(v), max(v)) for m, v in dl.items() if m in ('fps', 'gap95', 'gap99', 'long'))
        print('%-11s %-5s %d | ' % (sc, cond, len(reps)) + ' '.join('%7.2f' % med[m] for m in M) + ' | %4.0f  | %s' % (st.median(R[(sc, cond, r)]['busy'] for r in reps), txt))
        out[sc + '/' + cond] = {'median': med, 'delta_vs_full': dl, 'reps': reps}
if '--json' in sys.argv:
    json.dump(out, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
