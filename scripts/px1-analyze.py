"""PX1: per-config medians and ranges over the reps of a po1-bench run directory.
   python scripts/px1-analyze.py <dir> [<dir> ...]
Prints, per config id: n, delivered fps, CPU submit ms p50, draw-gap p50 / p95 / p99, long frames (>33, >50 ms), rAF p95, GPU p50,
and the other-lane CPU load before the runs (median busy %). Value = median over reps, [min-max] in brackets."""
import glob, json, statistics as S, sys, collections

def fmt(xs):
    xs = [x for x in xs if x is not None]
    if not xs: return '-'
    return f"{S.median(xs):.1f} [{min(xs):.1f}-{max(xs):.1f}]"

for d in sys.argv[1:]:
    g = collections.defaultdict(list)
    for f in sorted(glob.glob(d.rstrip('/') + '/run-*.json')):
        r = json.load(open(f)); g[r['cfg']['id']].append(r)
    print(f"== {d}")
    for k, rs in g.items():
        st = [r['stats'] for r in rs]
        col = lambda n: [s.get(n) for s in st]
        busy = [r.get('cpuBusyBeforePct') for r in rs if r.get('cpuBusyBeforePct') is not None]
        print(f"{k:22s} n={len(rs)} fps {fmt(col('deliveredFps'))} cpu {fmt(col('cpuP50'))} gap50 {fmt(col('gapP50'))} gap95 {fmt(col('gapP95'))} "
              f"gap99 {fmt(col('gapP99'))} long33 {fmt(col('long33'))} long50 {fmt(col('long50'))} raf95 {fmt(col('rafP95'))} gpu {fmt(col('gpuP50'))} busy {S.median(busy) if busy else '-'}%")
