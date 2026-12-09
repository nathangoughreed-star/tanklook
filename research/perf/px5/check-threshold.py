#!/usr/bin/env python3
"""PX5 stub: applies the predefined regression rule of protocol.md to the raw loop run files (no dependency on analysis.json's layout).
  python research/perf/px5/check-threshold.py <loop dir>
Per scene and variant (trim, tier): paired per-rep delta of gap p95 and delivered fps vs that rep's off run.
  REGRESSION : median dgap95 >= +5.0 ms AND >= 3 of 4 reps individually >= +5.0 ms AND median > (max of the scene's aa-off deltas) + 2 ms
  SCREENING  : any rep with fps worse than the A/A span AND gap p95 worse than the A/A span, but not REGRESSION
  else       : not detected at this sample size
A/A gate: scene A/A gap p95 span (max - min of aa-off) > 10 ms or fps span > 3 is flagged NOISY."""
import glob, json, re, statistics as st, sys

R = {}
for f in glob.glob(sys.argv[1] + '/run-*.json'):
    r = json.load(open(f)); m = re.match(r'(.+)-(off|trim|tier|aa)-r(\d+)$', r['tag'])
    if m:
        s = r['stats']; R[(m.group(1), m.group(2), int(m.group(3)))] = (s['deliveredFps'], s['gapP95'])
for sc in sorted({k[0] for k in R}):
    reps = sorted(k[2] for k in R if k[0] == sc and k[1] == 'off')
    d = lambda c: [(R[(sc, c, r)][0] - R[(sc, 'off', r)][0], R[(sc, c, r)][1] - R[(sc, 'off', r)][1]) for r in reps if (sc, c, r) in R]
    aa = d('aa')
    if not aa:
        print(sc, 'no aa runs'); continue
    aa_f = [x[0] for x in aa]; aa_g = [x[1] for x in aa]
    noisy = (max(aa_g) - min(aa_g) > 10) or (max(aa_f) - min(aa_f) > 3)
    print('%-10s A/A fps [%.2f..%.2f] gap95 [%.1f..%.1f] %s' % (sc, min(aa_f), max(aa_f), min(aa_g), max(aa_g), 'NOISY (repeat)' if noisy else 'ok'))
    for v in ('trim', 'tier'):
        x = d(v)
        if not x:
            continue
        g = [p[1] for p in x]; f = [p[0] for p in x]
        reg = st.median(g) >= 5.0 and sum(1 for q in g if q >= 5.0) >= 3 and st.median(g) > max(aa_g) + 2
        scr = any(fp < min(aa_f) and gp > max(aa_g) for fp, gp in x)
        print('  %-5s median dgap95 %+.1f ms, dfps %+.2f, n=%d -> %s' % (v, st.median(g), st.median(f), len(x), 'REGRESSION' if reg else 'SCREENING' if scr else 'not detected'))
