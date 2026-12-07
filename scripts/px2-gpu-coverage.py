#!/usr/bin/env python3
"""Valid GPU-query coverage of stored PX2 run files (gpu-split, pl1, cost-model): per file valid / total frames, and per condition. Usage: python scripts/px2-gpu-coverage.py <dir> [<dir> ...]"""
import glob, gzip, json, sys

for d in sys.argv[1:]:
    tot = val = 0
    rows = []
    for f in sorted(glob.glob(d + '/run-*.json.gz')):
        r = json.load(gzip.open(f))
        L = r.get('L') or {}
        gpu = L.get('gpu')
        if gpu is None:
            if 'frames' in r:
                fr = r['frames']
                gpu = fr.get('gpu') if isinstance(fr, dict) else None
            if gpu is None:
                continue
        conds = L.get('cond') or (r.get('frames') or {}).get('cond') or []
        n = len(conds) or len(gpu)
        v = sum(1 for g in gpu if g is not None)
        tot += n; val += v
        rows.append((f.replace('\\', '/').split('/')[-1], v, n))
    if not rows:
        print(d, 'no gpu arrays recognised'); continue
    print('%s: %d/%d valid (%.1f%%); per file min %.1f%% max %.1f%%' % (d, val, tot, 100.0 * val / tot, 100.0 * min(v / n for _, v, n in rows), 100.0 * max(v / n for _, v, n in rows)))
    for name, v, n in rows[:40]:
        print('   %-40s %4d/%d' % (name, v, n))
