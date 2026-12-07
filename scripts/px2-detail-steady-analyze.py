#!/usr/bin/env python3
"""Analyze px2-detail-steady.mjs output (fresh pages, palindrome off,on,on,off per rep).
Per (scene, dpr) group: per-page p50 and p95 of draw CPU, roam.update, GPU (drained queue) and draw calls; paired delta per rep (on minus the mean of that rep's two off pages);
same-condition A/A floor (absolute difference between the two off pages and between the two on pages of a rep); the fish size distribution (projected body px) and GPU coverage per page.
Usage: python scripts/px2-detail-steady-analyze.py research/chatgpt/data/PX2-detail-steady [--json out.json]"""
import glob, gzip, json, statistics as st, sys

d = sys.argv[1]
runs = []
for f in sorted(glob.glob(d + '/run-*.json.gz')):
    r = json.load(gzip.open(f))
    L = r['L']
    q = lambda xs, p: (lambda s: s[min(len(s) - 1, int(p * len(s)))] if s else None)(sorted(x for x in xs if x is not None))
    m = {}
    for k in ('cpu', 'upd', 'gpu', 'calls', 'tris'):
        xs = L[k]
        m[k + '50'] = q(xs, 0.5)
        m[k + '95'] = q(xs, 0.95)
    # whole-draw CPU minus roam.update = render-side CPU
    m['rcpu50'] = q([a - b for a, b in zip(L['cpu'], L['upd'])], 0.5)
    m['rcpu95'] = q([a - b for a, b in zip(L['cpu'], L['upd'])], 0.95)
    px = sorted(x for x in (r['px0'] or []) if x is not None)
    runs.append({'file': f.replace('\\', '/').split('/')[-1], 'scene': r['scene'], 'dpr': r['dpr'], 'flag': r['flag'], 'rep': r['rep'], 'pos': r['pos'], 'fish': r['fish'], 'canvas': r['canvas'],
                 'cov': r['gpuCoverage'], 'distId': r.get('distId'), 'm': m, 'px': px, 'search': r['search']})

METRICS = ['cpu50', 'cpu95', 'upd50', 'upd95', 'rcpu50', 'gpu50', 'gpu95', 'calls50']
mean = lambda xs: sum(xs) / len(xs) if xs else None
med = lambda xs: st.median(xs) if xs else None
rng = lambda xs: '[%+.2f..%+.2f]' % (min(xs), max(xs)) if xs else ''
res = {'groups': {}}
for sc, dpr in sorted({(r['scene'], r['dpr']) for r in runs}):
    g = [r for r in runs if r['scene'] == sc and r['dpr'] == dpr]
    reps = sorted({r['rep'] for r in g})
    px = g[0]['px']
    n = len(px)
    share = lambda t: 100.0 * sum(1 for x in px if x < t) / n if n else 0
    print('=== scene %s, DPR %s: canvas %s, %d fish (page 1 start); projected body length px: p10 %.0f p50 %.0f p90 %.0f; share below 18 px %.0f %%, 45 px %.0f %%, 80 px %.0f %%' % (sc, dpr, g[0]['canvas'], g[0]['fish'], px[int(.1 * n)], px[n // 2], px[int(.9 * n)], share(18), share(45), share(80)))
    print('  pages (median over 600 steady frames): flag rep pos | cpu p50/p95 | roam.update p50 | render-cpu p50 | gpu p50/p95 | calls | gpu coverage')
    for r in g:
        m = r['m']
        print('   %-3s r%d p%d | %6.2f %6.2f | %5.2f | %6.2f | %6.2f %6.2f | %5.0f | %d/%d (dis %d, lost %d)' % (r['flag'], r['rep'], r['pos'], m['cpu50'], m['cpu95'], m['upd50'], m['rcpu50'], m['gpu50'] or float('nan'), m['gpu95'] or float('nan'), m['calls50'], r['cov']['valid'], r['cov']['total'], r['cov']['disjoint'], r['cov']['lost']))
    deltas = {k: [] for k in METRICS}
    for rep in reps:
        off = [r for r in g if r['rep'] == rep and r['flag'] == 'off']
        on = [r for r in g if r['rep'] == rep and r['flag'] == 'on']
        if not off or not on:
            continue
        for k in METRICS:
            a = [r['m'][k] for r in on if r['m'][k] is not None]
            b = [r['m'][k] for r in off if r['m'][k] is not None]
            deltas[k].append(mean(a) - mean(b) if a and b else None)
    print('  paired delta per rep (on minus mean of that rep\'s off pages, ms; negative = on faster):')
    for i, rep in enumerate(reps):
        print('    rep %d: ' % rep + '  '.join('%s %+.2f' % (k, deltas[k][i]) for k in METRICS if i < len(deltas[k]) and deltas[k][i] is not None))
    clean = {k: [x for x in v if x is not None] for k, v in deltas.items()}
    print('  median over reps [min..max]: ' + '  '.join('%s %+.2f %s (neg %d/%d)' % (k, med(v), rng(v), sum(1 for x in v if x < 0), len(v)) for k, v in clean.items() if v))
    aa = {k: [] for k in METRICS}
    for flag in ('off', 'on'):
        for rep in reps:
            rs = [r for r in g if r['rep'] == rep and r['flag'] == flag]
            for i in range(len(rs)):
                for j in range(i + 1, len(rs)):
                    for k in METRICS:
                        a, b = rs[i]['m'][k], rs[j]['m'][k]
                        if a is not None and b is not None:
                            aa[k].append(abs(a - b))
    print('  same-condition A/A floor (|page - page|, %d pairs): ' % len(aa['cpu50']) + '  '.join('%s median %.2f max %.2f' % (k, med(v), max(v)) for k, v in aa.items() if v))
    ver = []
    for k in METRICS:
        v = clean.get(k)
        if v and aa[k]:
            flo = max(aa[k])
            ver.append('%s: %s' % (k, 'ABOVE floor' if abs(med(v)) > flo else ('within floor (median |delta| %.2f vs A/A max %.2f)' % (abs(med(v)), flo))))
    print('  verdict vs A/A max: ' + '; '.join(ver))
    res['groups']['%s_d%s' % (sc, dpr)] = {'deltas': deltas, 'aa': aa, 'runs': [{k: v for k, v in r.items() if k != 'px'} for r in g]}
    print()
cv = [r['cov'] for r in runs]
print('GPU coverage overall: %d/%d valid (%.1f %%), worst page %.1f %%' % (sum(c['valid'] for c in cv), sum(c['total'] for c in cv), 100.0 * sum(c['valid'] for c in cv) / max(1, sum(c['total'] for c in cv)), 100.0 * min(c['valid'] / max(1, c['total']) for c in cv)))
for i in sorted({json.dumps(r['distId'], sort_keys=True) for r in runs if r['distId']}):
    print('dist id:', i)
if '--json' in sys.argv:
    json.dump(res, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
