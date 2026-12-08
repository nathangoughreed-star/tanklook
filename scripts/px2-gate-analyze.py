#!/usr/bin/env python3
"""Analyze the ?pl1 plant-count gate grid (research/perf/px2/gate-b.sh): per scene directory, pages in the balanced palindrome order off,gate,nogate,nogate,gate,off per rep, in-page all / noplants alternation.
Metrics per page: plant-class GPU p50 and p95 (all minus noplants, same frames), plant-class CPU p50, whole-frame GPU p50 / p95 and CPU p50 / p95, plant vertices and triangles.
Paired deltas per rep against the mean of that rep's two off pages (gate, nogate) and gate minus nogate (the gate's own effect); the same-condition A/A floor (|page - page| of two pages with the same flag in a rep);
machine load per page (CPU busy % of the cores NOT pinned to the benchmark, i.e. other lanes' jobs) with pages above the scene's median + 15 points flagged.
Usage: python scripts/px2-gate-analyze.py research/chatgpt/data/PX2-pl1-gate [--json out.json]"""
import glob, gzip, json, os, statistics as st, sys

base = sys.argv[1]
q = lambda xs, p: (lambda s: s[min(len(s) - 1, int(p * len(s)))] if s else None)(sorted(x for x in xs if x is not None))
sub = lambda a, b: None if a is None or b is None else a - b
ORDER = ['planted-54'] + ['%s-%d' % (t, n) for t in ('lotus', 'hornwort') for n in (8, 14, 22, 31)]
scenes = sorted([x for x in os.listdir(base) if os.path.isdir(os.path.join(base, x))], key=lambda s: ORDER.index(s) if s in ORDER else 99)
M = ['gpu_plant50', 'gpu_plant95', 'cpu_plant50', 'gpu50', 'gpu95', 'cpu50', 'cpu95']
res = {}
mean = lambda xs: sum(xs) / len(xs) if xs else None
med = lambda xs: st.median(xs) if xs else None
print('metrics in ms. delta = flag minus the mean of that rep\'s two off pages; G-N = gate minus nogate in the same rep. Medians over reps [min..max]. A/A = |page - page| of two same-flag pages in a rep (median / max).')
cov = []
for sc in scenes:
    pages = []
    for f in sorted(glob.glob('%s/%s/run-*.json.gz' % (base, sc))):
        r = json.load(gzip.open(f)); L = r['L']; c = L['cond']
        idx = lambda k: [i for i, x in enumerate(c) if x == k]
        a, n = idx(0), idx(1)
        g = lambda ix: [L['gpu'][i] for i in ix if i < len(L['gpu']) and L['gpu'][i] is not None]
        cp = lambda ix: [L['cpu'][i] for i in ix]
        m = {'gpu_plant50': sub(med(g(a)), med(g(n))), 'gpu_plant95': sub(q(g(a), .95), q(g(n), .95)), 'cpu_plant50': sub(med(cp(a)), med(cp(n))), 'gpu50': med(g(a)), 'gpu95': q(g(a), .95), 'cpu50': med(cp(a)), 'cpu95': q(cp(a), .95)}
        cv = r['gpuCoverage']; cov.append(cv['valid'] / max(1, cv['total']))
        pages.append({'flag': r['flag'], 'rep': r['rep'], 'pos': r['pos'], 'm': m, 'verts': r['inv']['verts'], 'tris': r['inv']['tris'], 'meshes': r['inv']['meshes'], 'load': r.get('load'), 'distId': r.get('distId'), 'search': r['search']})
    if not pages:
        continue
    loads = [p['load']['nonPinnedPct'] for p in pages if p.get('load')]
    lm = med(loads) if loads else None
    for p in pages:
        p['flagged'] = bool(p.get('load') and lm is not None and p['load']['nonPinnedPct'] > lm + 15)
    reps = sorted({p['rep'] for p in pages})
    out = {'pages': pages}
    vs = {f: next(p for p in pages if p['flag'] == f) for f in ('off', 'gate', 'nogate') if any(p['flag'] == f for p in pages)}
    print('=== %s: plant meshes %s; plant vertices off %d, gate %d (%+.1f %%), nogate %d (%+.1f %%); %d pages, non-pinned load median %.0f %% (flagged: %s)' % (sc, vs['gate']['meshes'], vs['off']['verts'], vs['gate']['verts'], 100.0 * (vs['gate']['verts'] / vs['off']['verts'] - 1), vs['nogate']['verts'], 100.0 * (vs['nogate']['verts'] / vs['off']['verts'] - 1), len(pages), lm or 0, ', '.join('r%dp%d %s' % (p['rep'], p['pos'], p['flag']) for p in pages if p['flagged']) or 'none'))
    for k_label, getdelta in (('gate - off', lambda rep, k: sub(mean([p['m'][k] for p in pages if p['rep'] == rep and p['flag'] == 'gate']), mean([p['m'][k] for p in pages if p['rep'] == rep and p['flag'] == 'off']))),
                              ('nogate - off', lambda rep, k: sub(mean([p['m'][k] for p in pages if p['rep'] == rep and p['flag'] == 'nogate']), mean([p['m'][k] for p in pages if p['rep'] == rep and p['flag'] == 'off']))),
                              ('G-N', lambda rep, k: sub(mean([p['m'][k] for p in pages if p['rep'] == rep and p['flag'] == 'gate']), mean([p['m'][k] for p in pages if p['rep'] == rep and p['flag'] == 'nogate'])))):
        row = {}
        for k in M:
            v = [getdelta(rep, k) for rep in reps]; v = [x for x in v if x is not None]
            row[k] = v
        out[k_label] = row
        print('  %-12s ' % k_label + '  '.join('%s %+.2f [%+.2f..%+.2f]' % (k, med(v), min(v), max(v)) for k, v in row.items() if v))
    aa = {k: [] for k in M}
    for fl in ('off', 'gate', 'nogate'):
        for rep in reps:
            rs = [p for p in pages if p['rep'] == rep and p['flag'] == fl]
            for i in range(len(rs)):
                for j in range(i + 1, len(rs)):
                    for k in M:
                        x = sub(rs[i]['m'][k], rs[j]['m'][k])
                        if x is not None:
                            aa[k].append(abs(x))
    out['aa'] = aa
    print('  A/A floor (%d pairs): ' % len(aa['gpu50']) + '  '.join('%s %.2f/%.2f' % (k, med(v), max(v)) for k, v in aa.items() if v))
    res[sc] = out
print()
print('GPU timer coverage over every page: %.1f %% valid (worst page %.1f %%)' % (100 * sum(cov) / len(cov), 100 * min(cov)))
ids = {json.dumps(p['distId'], sort_keys=True) for sc in res.values() for p in sc['pages'] if p['distId']}
for i in sorted(ids):
    print('dist id:', i)
if '--json' in sys.argv:
    json.dump(res, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
