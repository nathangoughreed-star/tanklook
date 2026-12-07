"""PX2: paired analysis of the fishu normal-loop pacing run (po1-bench output, ids like planted-orbit-off / -fishu / -aa / -ax1-off / -ax1-fishu).
   python scripts/px2-loop-analyze.py <run dir> [--json out.json]
Per scene x mode: median over reps of each variant, and the PAIRED per-rep delta (variant minus its baseline, same rep, round-robin order), with the
A/A floor (?x=2 vs ?x=1 baseline, planted only). Metrics: delivered fps, CPU submit p50, draw-gap p50 / p95 / p99, long frames per 100 draws (> 33.4 and > 50 ms).
Runs whose other-lane CPU load (cpuBusyBeforePct) exceeded 25 % are counted and flagged, never silently dropped."""
import glob, json, re, statistics as S, sys, collections

args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
if out and out in args: args.remove(out)
d = args[0]
runs = collections.defaultdict(dict)  # id -> rep -> record
for f in glob.glob(d.rstrip('/') + '/run-*.json'):
    r = json.load(open(f)); m = re.search(r'-r(\d+)$', r['tag']); runs[r['cfg']['id']][int(m.group(1))] = r

def met(r):
    s = r['stats']; n = max(1, s['draws'])
    return {'fps': s['deliveredFps'], 'cpu': s['cpuP50'], 'gap50': s['gapP50'], 'gap95': s['gapP95'], 'gap99': s['gapP99'],
            'long33p100': 100 * s['long33'] / n, 'long50p100': 100 * s['long50'] / n}
KEYS = ['fps', 'cpu', 'gap50', 'gap95', 'gap99', 'long33p100', 'long50p100']
def med(xs): xs = [x for x in xs if x is not None]; return S.median(xs) if xs else None
def f(x): return '-' if x is None else f'{x:.2f}'

result = {}
print(f'== {d}  (delta = variant - baseline, paired per rep; [min..max] over reps; busy = median other-lane CPU % before the run)')
for scene in ['planted', 'bw', 'stress']:
    for mode in ['orbit', 'swim']:
        base = runs.get(f'{scene}-{mode}-off', {})
        if not base: continue
        groups = {'fishu': f'{scene}-{mode}-fishu'}
        if scene == 'planted': groups.update({'aa(?x=2)': f'{scene}-{mode}-aa', 'ax1-fishu vs ax1-off': f'{scene}-{mode}-ax1-fishu'})
        if f'{scene}-{mode}-aa' in runs and scene != 'planted': groups['aa(?x=2)'] = f'{scene}-{mode}-aa'
        if f'{scene}-{mode}-fixed-off' in runs: groups['fixed-quality fishu vs fixed off'] = f'{scene}-{mode}-fixed-fishu'
        print(f'-- {scene} {mode}: baseline n={len(base)} ' + ' '.join(f'{k} {f(med([met(r)[k] for r in base.values()]))}' for k in KEYS) + f"  busy {med([r['cpuBusyBeforePct'] for r in base.values()])}%")
        for label, vid in groups.items():
            var = runs.get(vid, {}); bb = base
            if label.startswith('ax1'): bb = runs.get(f'{scene}-{mode}-ax1-off', {})
            if label.startswith('fixed'): bb = runs.get(f'{scene}-{mode}-fixed-off', {})
            reps = sorted(set(var) & set(bb))
            if not reps: continue
            dl = {k: [met(var[i])[k] - met(bb[i])[k] for i in reps] for k in KEYS}
            busy = [max(var[i]['cpuBusyBeforePct'] or 0, bb[i]['cpuBusyBeforePct'] or 0) for i in reps]
            hot = sum(1 for b in busy if b > 25)
            row = {k: {'median': med(v), 'min': min(v), 'max': max(v), 'perRep': v} for k, v in dl.items()}
            result[f'{scene}-{mode}-{label}'] = {'reps': reps, 'busyMax': busy, 'pairsOver25pctBusy': hot, 'delta': row,
                                                 'variantMedian': {k: med([met(var[i])[k] for i in reps]) for k in KEYS}, 'baselineMedian': {k: med([met(bb[i])[k] for i in reps]) for k in KEYS}}
            print(f'   {label:32s} n={len(reps)} pairs, {hot} with other load >25%: ' + ' '.join(f"{k} {row[k]['median']:+.2f} [{row[k]['min']:+.1f}..{row[k]['max']:+.1f}]" for k in KEYS))
if out: json.dump(result, open(out, 'w'), indent=1)
