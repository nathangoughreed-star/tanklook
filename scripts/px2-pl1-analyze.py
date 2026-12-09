#!/usr/bin/env python3
"""Analyze px2-pl1.mjs output: flag states vs off, fresh pages in palindrome order (ABBA: off,on,on,off or off,def,full,full,def,off), with in-page all / noplants alternation.
Conditions: off (no flag), on or def (?pl1=all), full (?pl1=all&pl1d=1). Baseline for every delta is the mean of the off runs of the SAME rep.
Usage: python scripts/px2-pl1-analyze.py research/chatgpt/data/PX2-pl1 [--json out.json]"""
import glob, gzip, json, statistics as st, sys

d = sys.argv[1]
runs = []
for f in sorted(glob.glob(d + '/run-*.json.gz')):
    r = json.load(gzip.open(f))
    L = r['L']
    cov = r.get('gpuCoverage') or {'valid': sum(1 for g in L['gpu'] if g is not None), 'total': len(L['cond']), 'disjoint': None, 'lost': None}  # older harness: derived from the stored samples
    out = {'conds': r['conds'], 'renderer': r.get('renderer'), 'gpuCoverage': cov, 'distId': r.get('distId'), 'file': f.replace('\\', '/').split('/')[-1], 'flag': r['flag'], 'rep': r['rep'], 'pos': r['pos'], 'inv': r['inv'], 'canvas': r['canvas']}
    for ci, name in enumerate(r['conds']):
        idx = [i for i, c in enumerate(L['cond']) if c == ci]
        cpu = [L['cpu'][i] for i in idx]
        gpu = [L['gpu'][i] for i in idx if i < len(L['gpu']) and L['gpu'][i] is not None]
        q95 = lambda xs: sorted(xs)[min(len(xs) - 1, int(0.95 * len(xs)))] if xs else None
        out[name] = {'cpu_p95': q95(cpu), 'gpu_p95': q95(gpu), 'cpu': st.median(cpu), 'gpu': st.median(gpu) if gpu else None, 'calls': st.median([L['calls'][i] for i in idx]), 'tris': st.median([L['tris'][i] for i in idx]), 'n': len(idx), 'ngpu': len(gpu)}
    runs.append(out)

flags = [f for f in ('off', 'on', 'def', 'trim', 'tier', 'full') if any(r['flag'] == f for r in runs)]
M = {
    'cpu_all': lambda r: r['all']['cpu'],
    'gpu_all': lambda r: r['all']['gpu'],
    'cpu_plants': lambda r: r['all']['cpu'] - r['noplants']['cpu'],
    'gpu_plants': lambda r: None if r['all']['gpu'] is None or r['noplants']['gpu'] is None else r['all']['gpu'] - r['noplants']['gpu'],
    'cpu_all_p95': lambda r: r['all']['cpu_p95'],
    'gpu_all_p95': lambda r: r['all']['gpu_p95'],
    'tris_all': lambda r: r['all']['tris'],
    'plant_verts': lambda r: r['inv']['verts'],
    'plant_tris': lambda r: r['inv']['tris'],
    'calls_all': lambda r: r['all']['calls'],
}


def med(xs):
    xs = [x for x in xs if x is not None]
    return st.median(xs) if xs else None


def rng(xs):
    xs = [x for x in xs if x is not None]
    return '[%.2f..%.2f]' % (min(xs), max(xs)) if xs else ''


def mean(xs):
    xs = [x for x in xs if x is not None]
    return sum(xs) / len(xs) if xs else None


print("per run (median over the run's frames): flag rep pos | all cpu gpu | noplants cpu gpu | plant cpu gpu | tris all | plant meshes / verts / tris")
for r in runs:
    a, n = r['all'], r['noplants']
    pg = M['gpu_plants'](r)
    print('  %-4s r%d p%d | %6.2f %6.2f | %6.2f %6.2f | %5.2f %s | %8.0f | %d / %d / %d' % (r['flag'], r['rep'], r['pos'], a['cpu'], a['gpu'] or float('nan'), n['cpu'], n['gpu'] or float('nan'), a['cpu'] - n['cpu'], '%5.2f' % pg if pg is not None else '  n/a', a['tris'], r['inv']['meshes'], r['inv']['verts'], r['inv']['tris']))
res = {'runs': runs, 'flags': flags}
print()
print('flag summary (median across runs [min..max]):')
for flag in flags:
    rs = [r for r in runs if r['flag'] == flag]
    row = {k: {'median': med([fn(r) for r in rs]), 'values': [fn(r) for r in rs]} for k, fn in M.items()}
    res[flag] = row
    print('  %-4s n=%d  cpu all %.2f %s  gpu all %.2f %s  plant cpu %.2f %s  plant gpu %.2f %s  tris %.0f  plant verts %.0f tris %.0f calls %.0f' % (flag, len(rs), row['cpu_all']['median'], rng(row['cpu_all']['values']), row['gpu_all']['median'] or float('nan'), rng(row['gpu_all']['values']), row['cpu_plants']['median'], rng(row['cpu_plants']['values']), row['gpu_plants']['median'] or float('nan'), rng(row['gpu_plants']['values']), row['tris_all']['median'], row['plant_verts']['median'], row['plant_tris']['median'], row['calls_all']['median']))
print()
res['deltas'] = {}
reps = sorted({r['rep'] for r in runs})
for flag in [f for f in flags if f != 'off']:
    deltas = {k: [] for k in ('cpu_all', 'gpu_all', 'cpu_plants', 'gpu_plants', 'cpu_all_p95', 'gpu_all_p95')}
    print('paired delta per rep, %s minus off (mean of the rep\'s runs; ms; positive = slower):' % flag)
    for rep in reps:
        off = [r for r in runs if r['rep'] == rep and r['flag'] == 'off']
        on = [r for r in runs if r['rep'] == rep and r['flag'] == flag]
        if not off or not on:
            continue
        for k in deltas:
            a, b = mean([M[k](r) for r in on]), mean([M[k](r) for r in off])
            deltas[k].append(None if a is None or b is None else a - b)
        print('  rep %d: ' % rep + '  '.join('%s %+.2f' % (k, deltas[k][-1]) if deltas[k][-1] is not None else '%s n/a' % k for k in deltas))
    print('  median over reps [min..max]: ' + '  '.join('%s %+.2f %s' % (k, med(v) if med(v) is not None else float('nan'), rng(v)) for k, v in deltas.items()))
    res['deltas'][flag] = deltas
    print()
print('off-vs-off spread (the two off runs of a rep, cpu_all / gpu_all, ms): ' + '  '.join('r%d %.2f/%.2f' % (rep, abs(offs[0]['all']['cpu'] - offs[1]['all']['cpu']), abs((offs[0]['all']['gpu'] or 0) - (offs[1]['all']['gpu'] or 0))) for rep in reps for offs in [[r for r in runs if r['rep'] == rep and r['flag'] == 'off']] if len(offs) == 2))

print()
print('GPU query coverage per page (valid / issued; disjoint, lost):')
for r in runs:
    c = r.get('gpuCoverage')
    bc = c.get('byCond') or {}
    print('  %-4s r%d p%d: %s%s' % (r['flag'], r['rep'], r['pos'], ('%d/%d (disjoint %s, lost %s)' % (c['valid'], c['total'], c['disjoint'] if c['disjoint'] is not None else 'n/a', c['lost'] if c['lost'] is not None else 'n/a')), ''.join('  [%s %d/%d]' % (r['conds'][int(k)] if 'conds' in r else k, v['valid'], v['total']) for k, v in sorted(bc.items()))))
cv = [r['gpuCoverage'] for r in runs if r.get('gpuCoverage')]
if cv:
    print('  overall: %d/%d valid (%.1f%%), min page %.1f%%' % (sum(c['valid'] for c in cv), sum(c['total'] for c in cv), 100.0 * sum(c['valid'] for c in cv) / max(1, sum(c['total'] for c in cv)), 100.0 * min(c['valid'] / max(1, c['total']) for c in cv)))
print()
print('same-condition page-to-page spread (A/A floor): abs difference between two pages of the SAME flag in the same rep, ms')
res['aa'] = {}
for flag in flags:
    pairs = []
    for rep in reps:
        rs = [r for r in runs if r['rep'] == rep and r['flag'] == flag]
        for i in range(len(rs)):
            for j in range(i + 1, len(rs)):
                pairs.append({k: (None if M[k](rs[i]) is None or M[k](rs[j]) is None else abs(M[k](rs[i]) - M[k](rs[j]))) for k in ('cpu_all', 'gpu_all', 'cpu_plants', 'gpu_plants', 'cpu_all_p95', 'gpu_all_p95')})
    if pairs:
        res['aa'][flag] = pairs
        print('  %-4s %d pairs: ' % (flag, len(pairs)) + '  '.join('%s median %.2f max %.2f' % (k, med([x[k] for x in pairs]) or 0, max([x[k] for x in pairs if x[k] is not None] or [0])) for k in ('cpu_all', 'gpu_all', 'cpu_plants', 'gpu_plants', 'cpu_all_p95', 'gpu_all_p95')))
ids = {json.dumps(r['distId'], sort_keys=True) for r in runs if r.get('distId')}
for i in ids:
    print('dist id:', i)
if '--json' in sys.argv:
    json.dump(res, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
print()
print('GPU coverage by flag and condition (valid / issued, summed over pages):')
for flag in flags:
    for ci, name in enumerate(('all', 'noplants')):
        v = t = 0
        for r in runs:
            if r['flag'] == flag and r.get('gpuCoverage') and r['gpuCoverage'].get('byCond'):
                b = r['gpuCoverage']['byCond'].get(str(ci)) or {}
                v += b.get('valid', 0); t += b.get('total', 0)
        if t:
            print('  %-4s %-8s %d/%d (%.1f%%)' % (flag, name, v, t, 100.0 * v / t))
