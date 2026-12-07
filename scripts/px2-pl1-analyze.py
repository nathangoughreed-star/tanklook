#!/usr/bin/env python3
"""Analyze px2-pl1.mjs output: ?pl1=all on vs off, ABBA fresh pages, with in-page all / noplants alternation.
Usage: python scripts/px2-pl1-analyze.py research/chatgpt/data/PX2-pl1 [--json out.json]"""
import glob, gzip, json, statistics as st, sys

d = sys.argv[1]
runs = []
for f in sorted(glob.glob(d + '/run-*.json.gz')):
    r = json.load(gzip.open(f))
    L = r['L']
    out = {'file': f.split('/')[-1].split('\\')[-1], 'flag': r['flag'], 'rep': r['rep'], 'pos': r['pos'], 'inv': r['inv'], 'canvas': r['canvas']}
    for ci, name in enumerate(r['conds']):
        idx = [i for i, c in enumerate(L['cond']) if c == ci]
        cpu = [L['cpu'][i] for i in idx]
        gpu = [L['gpu'][i] for i in idx if i < len(L['gpu']) and L['gpu'][i] is not None]
        out[name] = {'cpu': st.median(cpu), 'gpu': st.median(gpu) if gpu else None, 'calls': st.median([L['calls'][i] for i in idx]), 'tris': st.median([L['tris'][i] for i in idx]), 'n': len(idx), 'ngpu': len(gpu)}
    runs.append(out)


def med(xs):
    xs = [x for x in xs if x is not None]
    return st.median(xs) if xs else None


def rng(xs):
    xs = [x for x in xs if x is not None]
    return '[%.2f..%.2f]' % (min(xs), max(xs)) if xs else ''


print('per run (median over the run\'s frames): flag rep pos | all cpu gpu | noplants cpu gpu | plants cpu gpu | tris all | plant meshes / verts / tris')
for r in runs:
    a, n = r['all'], r['noplants']
    pg = None if a['gpu'] is None or n['gpu'] is None else a['gpu'] - n['gpu']
    print('  %-3s r%d p%d | %6.2f %6.2f | %6.2f %6.2f | %5.2f %s | %8.0f | %d / %d / %d' % (r['flag'], r['rep'], r['pos'], a['cpu'], a['gpu'] or float('nan'), n['cpu'], n['gpu'] or float('nan'), a['cpu'] - n['cpu'], '%5.2f' % pg if pg is not None else '  n/a', a['tris'], r['inv']['meshes'], r['inv']['verts'], r['inv']['tris']))
res = {'runs': runs}
print()
print('flag summary (median across runs [min..max]):')
for flag in ('off', 'on'):
    rs = [r for r in runs if r['flag'] == flag]
    row = {}
    for key, fn in (('cpu_all', lambda r: r['all']['cpu']), ('gpu_all', lambda r: r['all']['gpu']), ('cpu_plants', lambda r: r['all']['cpu'] - r['noplants']['cpu']), ('gpu_plants', lambda r: None if r['all']['gpu'] is None or r['noplants']['gpu'] is None else r['all']['gpu'] - r['noplants']['gpu']), ('tris_all', lambda r: r['all']['tris']), ('plant_verts', lambda r: r['inv']['verts']), ('plant_tris', lambda r: r['inv']['tris']), ('calls_all', lambda r: r['all']['calls'])):
        xs = [fn(r) for r in rs]
        row[key] = {'median': med(xs), 'values': xs}
    res[flag] = row
    print('  %-3s n=%d  cpu all %.2f %s  gpu all %.2f %s  plant cpu %.2f %s  plant gpu %.2f %s  tris %.0f  plant verts %.0f tris %.0f calls %.0f' % (flag, len(rs), row['cpu_all']['median'], rng(row['cpu_all']['values']), row['gpu_all']['median'] or float('nan'), rng(row['gpu_all']['values']), row['cpu_plants']['median'], rng(row['cpu_plants']['values']), row['gpu_plants']['median'] or float('nan'), rng(row['gpu_plants']['values']), row['tris_all']['median'], row['plant_verts']['median'], row['plant_tris']['median'], row['calls_all']['median']))
print()
print('ABBA paired delta per rep (on mean minus off mean, ms; positive = on is slower):')
deltas = {'cpu_all': [], 'gpu_all': [], 'cpu_plants': [], 'gpu_plants': []}
for rep in sorted({r['rep'] for r in runs}):
    off = [r for r in runs if r['rep'] == rep and r['flag'] == 'off']
    on = [r for r in runs if r['rep'] == rep and r['flag'] == 'on']
    if not off or not on:
        continue
    def m(rs, fn):
        xs = [fn(r) for r in rs]
        xs = [x for x in xs if x is not None]
        return sum(xs) / len(xs) if xs else None
    for key, fn in (('cpu_all', lambda r: r['all']['cpu']), ('gpu_all', lambda r: r['all']['gpu']), ('cpu_plants', lambda r: r['all']['cpu'] - r['noplants']['cpu']), ('gpu_plants', lambda r: None if r['all']['gpu'] is None or r['noplants']['gpu'] is None else r['all']['gpu'] - r['noplants']['gpu'])):
        a, b = m(on, fn), m(off, fn)
        deltas[key].append(None if a is None or b is None else a - b)
    print('  rep %d: ' % rep + '  '.join('%s %+.2f' % (k, deltas[k][-1]) if deltas[k][-1] is not None else '%s n/a' % k for k in deltas))
print('median over reps [min..max]: ' + '  '.join('%s %+.2f %s' % (k, med(v) if med(v) is not None else float('nan'), rng(v)) for k, v in deltas.items()))
print('off-vs-off spread (the two off runs of a rep, cpu_all / gpu_all, ms): ' + '  '.join('r%d %.2f/%.2f' % (rep, abs(offs[0]['all']['cpu'] - offs[1]['all']['cpu']), abs((offs[0]['all']['gpu'] or 0) - (offs[1]['all']['gpu'] or 0))) for rep in sorted({r['rep'] for r in runs}) for offs in [[r for r in runs if r['rep'] == rep and r['flag'] == 'off']] if len(offs) == 2))
res['deltas'] = deltas
if '--json' in sys.argv:
    json.dump(res, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=1)
