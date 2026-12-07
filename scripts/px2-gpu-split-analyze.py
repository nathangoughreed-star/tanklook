"""PX2 objective 4b analysis (reads px2-gpu-split.mjs output).
   python scripts/px2-gpu-split-analyze.py <dir of run-*.json.gz> [--json out.json]
Per scene: the class inventory (meshes, triangles), then for every condition the saving = median(all) - median(condition) inside each run (paired by the shuffled alternating blocks),
reported as the median over runs [min..max] for GPU ms (timer query), CPU ms, and as a share of the scene's GPU. Hide savings overlap (a hidden pane also removes what is seen through it) and are
NEVER added: the line 'sum of per-class hides' is printed beside 'hide:other' to show the overlap."""
import glob, gzip, json, statistics as S, sys, collections

args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
if out and out in args: args.remove(out)
runs = [json.load(gzip.open(f)) for f in sorted(glob.glob(args[0].rstrip('/') + '/run-*.json.gz'))]
def med(xs): xs = [x for x in xs if x is not None]; return S.median(xs) if xs else None
def trim(xs, lo=0.1, hi=0.9):
    xs = sorted(x for x in xs if x is not None); n = len(xs)
    if not n: return None
    return S.mean(xs[int(n * lo):max(int(n * lo) + 1, int(n * hi))])
def cv(r, c, key): return [r['L'][key][i] for i, x in enumerate(r['L']['cond']) if x == c]
by = collections.defaultdict(list)
for r in runs: by[r['scene']].append(r)
result = {}
for sc, rs in by.items():
    names = rs[0]['conds']; print(f'\n== {sc}: {len(rs)} runs, canvas {rs[0]["canvas"]}')
    print('   classes (meshes, triangles):', '; '.join(f'{k}: {v["meshes"]}, {v["tris"]:.0f}' for k, v in rs[0]['inv'].items()))
    base = [trim(cv(r, 0, 'gpu')) for r in rs]; basec = [trim(cv(r, 0, 'cpu')) for r in rs]
    print(f'   all shown: GPU {med(base):.1f} ms [{min(base):.1f}..{max(base):.1f}], CPU {med(basec):.1f} ms')
    rows = []
    for ci, nm in enumerate(names):
        if ci == 0: continue
        g = [b - trim(cv(r, ci, 'gpu')) for r, b in zip(rs, base) if trim(cv(r, ci, 'gpu')) is not None]
        c = [b - trim(cv(r, ci, 'cpu')) for r, b in zip(rs, basec)]
        calls = med([med(cv(r, 0, 'calls')) - med(cv(r, ci, 'calls')) for r in rs]); tris = med([med(cv(r, 0, 'tris')) - med(cv(r, ci, 'tris')) for r in rs])
        rows.append((nm, med(g), min(g), max(g), med(c), calls, tris))
    rows.sort(key=lambda x: -(x[1] or 0))
    print('   condition                                   GPU saved ms [min..max]   % of GPU   CPU saved   calls   triangles')
    for nm, g, lo, hi, c, calls, tris in rows:
        print(f'   {nm:42s} {g:6.2f} [{lo:6.2f}..{hi:6.2f}]  {100 * g / med(base):6.1f}%  {c:6.2f}   {calls:6.0f}  {tris:10.0f}')
    cls = [x for x in rows if x[0].startswith('hide:') and x[0] not in ('hide:fish', 'hide:plants', 'hide:other')]
    tot = next((x for x in rows if x[0] == 'hide:other'), None)
    if tot: print(f'   sum of per-class hides {sum(x[1] for x in cls):.2f} ms vs hide:other {tot[1]:.2f} ms (overlap, never add)')
    mi = rs[0].get('meshInfo') or {}
    if mi:
        print('   per-mesh (one mesh hidden at a time):')
        sv = {x[0]: x for x in rows}
        for k, info in mi.items():
            x = sv.get(k)
            if x: print(f'     {k:18s} GPU saved {x[1]:6.2f} [{x[2]:6.2f}..{x[3]:6.2f}] ({100 * x[1] / med(base):4.1f}%)  tris {info["tris"]:.0f}  name {info["name"]}  parents {info["parents"]}  mat {info["mat"]}  localSize {info["localSize"]}  scale {info["scale"]}  userKeys {info["userKeys"]}  matKeys {info["matKeys"]}')
    result[sc] = {'baseGpu': med(base), 'baseCpu': med(basec), 'rows': [dict(zip(['cond', 'gpuSaved', 'min', 'max', 'cpuSaved', 'calls', 'tris'], x)) for x in rows], 'inventory': rs[0]['inv']}
if out: json.dump(result, open(out, 'w'), indent=1)
