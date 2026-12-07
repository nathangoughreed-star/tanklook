"""PX2 R332 cost model analysis (reads px2-cost-model.mjs output).
   python scripts/px2-cost-analyze.py <dir of run-*.json.gz> [--json out.json]
Per scene and DPR (px of every fish scales with DPR):
 1. per-condition medians of draw CPU, hook ms (summed onBeforeRender), roam.update minus sim.step (pose copy + per-fish feeds), GPU ms; conditions are interleaved in
    shuffled blocks inside one page, so each delta is paired inside a run; the table gives the median over runs and the [min..max].
 2. per-axis hook cost per fish (microseconds per fish per frame) by projected-size bucket: fish-frame hook ms minus the same fish's mean hook ms in c0 (same run).
 3. the animation-sampling ceiling: for fish below a size, (pose copy + hook) per fish x count x (1 - 1/k) for k = 4, ms per frame, against the CPU p50.
 4. the detail allocation: cAD - cA (CPU, hook, GPU) and the weight each axis would draw at the measured sizes (detailAlloc CAPS formulas).
 5. lips (fresh page, dpr 1): base vs lips c0 hook and CPU, run against run."""
import glob, gzip, json, re, statistics as S, sys, collections, math

args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
if out and out in args: args.remove(out)
runs = []
for f in sorted(glob.glob(args[0].rstrip('/') + '/run-*.json.gz')):
    r = json.load(gzip.open(f)); runs.append(r)
CAPS = {'gill': (0, 18, 45), 'pec': (25, 14, 40), 'lips': (40, 25, 70), 'jaw': (64, 30, 80)}
def smooth(lo, hi, x):
    t = min(1, max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t)
def tmean(xs, cut=0.95):
    xs = sorted(x for x in xs if x is not None)
    if not xs: return None
    k = max(1, int(len(xs) * cut)); return sum(xs[:k]) / k
def med(xs): xs = [x for x in xs if x is not None]; return S.median(xs) if xs else None
def rng(xs): xs = [x for x in xs if x is not None]; return f'{med(xs):+.2f} [{min(xs):+.2f}..{max(xs):+.2f}]' if xs else '-'
def cond_vals(r, key, c): return [r['L'][key][i] for i, x in enumerate(r['L']['cond']) if x == c]
BUCKETS = [(0, 20), (20, 30), (30, 45), (45, 60), (60, 90), (90, 1e9)]
result = {}
groups = collections.defaultdict(list)
for r in runs: groups[(r['scene'], r.get('dpr', 1), r['variant'])].append(r)
print(f'== {args[0]}: {len(runs)} runs')
for (sc, dpr, vr), rs in sorted(groups.items()):
    if vr != 'base': continue
    names = rs[0]['conds']; nf = rs[0]['fish']
    print(f'\n-- {sc} dpr {dpr}: {len(rs)} runs, {nf} fish, {rs[0]["wrapped"]} hooked meshes, canvas {rs[0]["canvas"]}, crossOriginIsolated {rs[0]["iso"]}')
    cell = {}
    for key in ['cpu', 'hook', 'gpu']:
        row = {}
        for ci, nm in enumerate(names):
            row[nm] = [tmean(cond_vals(r, key, ci)) for r in rs]
        cell[key] = row
    cell['copy'] = {nm: [tmean([u - s for u, s in zip(cond_vals(r, 'upd', ci), cond_vals(r, 'sim', ci))]) for r in rs] for ci, nm in enumerate(names)}
    print('   absolute c0 (trimmed mean ms/frame):', ' '.join(f'{k} {med(cell[k]["c0"]):.2f}' for k in cell))
    print('   delta vs c0, median over runs [min..max], ms per frame:')
    for nm in names[1:]:
        print(f'     {nm:4s} ' + ' '.join(f'{k} {rng([a - b for a, b in zip(cell[k][nm], cell[k]["c0"])])}' for k in ['hook', 'cpu', 'gpu', 'copy']))
    print('   detail allocation (cAD minus cA): ' + ' '.join(f'{k} {rng([a - b for a, b in zip(cell[k]["cAD"], cell[k]["cA"])])}' for k in ['hook', 'cpu', 'gpu']))
    # per fish, per bucket, per axis
    bk = collections.defaultdict(lambda: collections.defaultdict(list)); cnt = collections.Counter(); copyPerFish = []
    wsum = collections.defaultdict(list)
    for r in runs if False else rs:
        L = r['L']; n = r['fish']; base = [[] for _ in range(n)]
        for f, c in enumerate(L['cond']):
            if c == 0:
                for i in range(n): base[i].append(L['hookFish'][f][i])
        bm = [sum(b) / len(b) if b else 0 for b in base]
        for f, c in enumerate(L['cond']):
            for i in range(n):
                px = L['px'][f][i]
                if px is None: continue
                for lo, hi in BUCKETS:
                    if lo <= px < hi:
                        if c != 0: bk[names[c]][(lo, hi)].append(L['hookFish'][f][i] - bm[i])
                        if c == 0: cnt[(lo, hi)] += 1; bk['c0'][(lo, hi)].append(L['hookFish'][f][i])
                if c == 5:
                    tl = r['meta'][i]['tl'] or 100
                    for cap, (mtl, lo, hi) in CAPS.items(): wsum[cap].append(smooth(lo, hi, px) if tl >= mtl else 0)
        copyPerFish += [tmean([u - s for u, s in zip(cond_vals(r, 'upd', 0), cond_vals(r, 'sim', 0))]) / n]
    print('   hook microseconds per fish per frame by projected body length (px):  bucket: c0 hook | breathe | finart | strike | all3 | all3+detail   [fish-frames in c0]')
    table = {}
    for b in BUCKETS:
        if not cnt[b]: continue
        row = [1000 * (tmean(bk[nm][b]) or 0) for nm in ['c0']] + [1000 * (tmean(bk[nm][b]) or 0) for nm in names[1:]]
        table[str(b)] = row
        print(f'     {b[0]:>3.0f}-{("inf" if b[1] > 1e8 else int(b[1])):>3}: ' + ' | '.join(f'{x:7.2f}' for x in row) + f'   [{cnt[b]}]')
    cpf = med(copyPerFish) or 0
    print(f'   pose copy + per-fish feeds (update - sim.step, c0): {1000 * cpf:.1f} us per fish per frame ({1000 * cpf * nf / 1000:.2f} ms per frame)')
    hk = 1000 * (med(cell['hook']['c0']) or 0) / nf
    print(f'   hook (all axes off): {hk:.1f} us per fish per frame ({med(cell["hook"]["c0"]):.2f} ms per frame, {100 * med(cell["hook"]["c0"]) / med(cell["cpu"]["c0"]):.1f} % of draw CPU)')
    allpx = [p for r in rs for fr in r['L']['px'] for p in fr if p is not None]
    below = {T: sum(1 for p in allpx if p < T) / max(1, len(allpx)) for T in (30, 45, 60)}
    ceil = {T: below[T] * nf * cpf * (1 - 1 / 4) for T in below}  # pose copy only: the hook (uniform push) must still run at every draw, so only the copy can be sampled
    print('   fish share below size (px): ' + ' '.join(f'<{T}: {100 * v:.0f}%' for T, v in below.items()) + ' | pose-copy sampling ceiling at k=4, ms/frame: ' + ' '.join(f'<{T}: {v:.2f}' for T, v in ceil.items()) + f' (of CPU {med(cell["cpu"]["c0"]):.1f})')
    print('   mean detail weight drawn at the measured sizes: ' + ' '.join(f'{c} {S.mean(v):.2f}' for c, v in wsum.items()) + f' ; px median {S.median(allpx):.0f} [p5 {sorted(allpx)[len(allpx)//20]:.0f}, p95 {sorted(allpx)[-len(allpx)//20]:.0f}]')
    result[f'{sc}-dpr{dpr}'] = {'cells': {k: {n: v for n, v in row.items()} for k, row in cell.items()}, 'hookUsPerFishByBucket': table, 'copyUsPerFish': 1000 * cpf, 'hookUsPerFish': hk,
                               'shareBelow': {str(k): v for k, v in below.items()}, 'samplingCeilingMs': {str(k): v for k, v in ceil.items()}, 'meanWeight': {c: S.mean(v) for c, v in wsum.items()}}
# lips
print('\n-- lips (fresh page, dpr 1): c0 hook and CPU, base vs lips, per run')
for sc in ['planted', 'bw', 'stress']:
    b = groups.get((sc, 1, 'base')); l = groups.get((sc, 1, 'lips'))
    if not b or not l: continue
    hb = [tmean(cond_vals(r, 'hook', 0)) for r in b]; hl = [tmean(cond_vals(r, 'hook', 0)) for r in l]; cb = [tmean(cond_vals(r, 'cpu', 0)) for r in b]; cl = [tmean(cond_vals(r, 'cpu', 0)) for r in l]
    print(f'   {sc}: hook base {[round(x, 2) for x in hb]} lips {[round(x, 2) for x in hl]}; cpu base {[round(x, 1) for x in cb]} lips {[round(x, 1) for x in cl]}; median delta hook {med(hl) - med(hb):+.2f} cpu {med(cl) - med(cb):+.2f} ms')
if out: json.dump(result, open(out, 'w'), indent=1)
