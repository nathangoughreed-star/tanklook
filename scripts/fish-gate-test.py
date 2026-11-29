"""Test for fish-gate.py on five stored builds (needs C:/Users/nreed/fish-sheets; skips if absent).
Known-good (unchanged since approval, no hard flag): dwarf gourami, guppy-class fish are not used; chosen: first two stored fish that pass.
Later corrected by Nathan: cherrybarbb (mass 0.55), neonb (mass 0.65), clownloachb (head/mid width); now a soft mass-outlier / a drawn-width fact (see below).
Usage: python -I scripts/fish-gate-test.py"""
import sys, os, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('fishgate', os.path.join(HERE, 'fish-gate.py')); g = importlib.util.module_from_spec(sp); sp.loader.exec_module(g)
rc1 = 0
if not os.path.isdir(g.SHEETS): print('skip: no stored sheets')
else:
    rows = {fid: gt for _, fid, gt in g.scan(['b5', 'b6', 'b7', 'b8'])}
    bad = []
    # 2026-11-26: a lone FishBase max-weight outlier is soft (median rule) and head/mid is judged after the load-time widthScale (row 65), so these three no longer hard-flag; they keep a soft flag / fact
    for fid in ('cherrybarbb', 'neonb'):
        if not any(f.startswith('mass-outlier') for f in rows[fid]['soft']): bad.append(f'{fid}: expected a mass-outlier soft flag, got {rows[fid]["soft"]}')
    if (rows['clownloachb']['facts'].get('headMidDrawn') or 1) >= g.HEAD_MID_MIN: bad.append('clownloachb: sheet head/mid should be under the threshold')
    good = [f for f, gt in rows.items() if gt['pass']][:2]
    if len(good) < 2: bad.append('fewer than 2 fish pass')
    n = sum(not gt['pass'] for gt in rows.values())
    if n / len(rows) > 0.30: bad.append(f'{n} of {len(rows)} hard-flagged: more than 30 %')
    print(f'{len(rows)} builds, {n} hard-flagged; known-good: {good}')
    print('FAIL\n' + '\n'.join(bad) if bad else 'ok'); rc1 = 1 if bad else 0

# --- lesson ratchet (--live): needs no stored sheets; runs on a scratch tree so it does not depend on the live fish
import tempfile, shutil, json
def _w(p, o): os.makedirs(os.path.dirname(p), exist_ok=True); json.dump(o, open(p, 'w'))
def test_live():
    t = tempfile.mkdtemp(); bad2 = []
    try:
        _w(t + '/research/fish-sheets/lessons.json', {'rev': 1, 'lessons': [
            {'id': 'L-stamp', 'kind': 'build', 'check': 'stamp_or_rebuild', 'commit_time': '2099-01-01T00:00:00+00:00'},
            {'id': 'L-spec', 'kind': 'build', 'check': 'spec_any', 'fields': ['sat', 'sat_auto']},
            {'id': 'L-opq', 'kind': 'build', 'check': 'spec_any', 'fields': ['fin_opacity_source'], 'or_false': 'fin_opacity'},
            {'id': 'L-path', 'kind': 'build', 'check': 'anatomy_path', 'path': 'anatomy.fins.caudal.notchFrac'},
            {'id': 'L-proxy', 'kind': 'build', 'check': 'spec_any', 'fields': ['never'], 'applies_if': 'proxy'},
            {'id': 'L-render', 'kind': 'render'}]})
        _w(t + '/src/data/fishLive.json', {'live': {'a': {'look': 'ab'}, 'b': {'look': 'bb'}}})
        _w(t + '/research/fish-specs/ab.json', {'sat': 0.5, 'fin_opacity': False})
        _w(t + '/research/fish-specs/bb.json', {'width_range': [1, 2]})
        _w(t + '/src/data/fishart/ab.anatomy.json', {'anatomy': {'fins': {'caudal': {'notchFrac': 0.1}}, 'render': {'pipeline': {'lessons': ['L-stamp']}}}})
        _w(t + '/src/data/fishart/bb.anatomy.json', {'anatomy': {}})
        r = g.live(t)
        if r['a'][1]: bad2.append('fish a (stamped, sat, opaque, notch) should be complete: %s' % r['a'][1])
        ids = sorted(x.split(' ')[0] for x in r['b'][1])
        if ids != ['L-opq', 'L-path', 'L-proxy', 'L-spec', 'L-stamp']: bad2.append('fish b wrong missing set: %s' % ids)
    finally: shutil.rmtree(t, ignore_errors=True)
    reg = json.load(open(os.path.join(g.ROOT, 'research', 'fish-sheets', 'lessons.json')))   # the real registry: seeded, ids unique, every build lesson checkable
    ids = [l['id'] for l in reg['lessons']]
    if len(ids) != len(set(ids)): bad2.append('duplicate lesson ids')
    for l in reg['lessons']:
        if l['kind'] == 'build' and l.get('check') not in ('stamp_or_rebuild', 'spec_any', 'anatomy_path'): bad2.append(l['id'] + ': build lesson has no check')
    if sum(l['kind'] == 'render' for l in reg['lessons']) < 4: bad2.append('render lessons missing')
    return bad2
b2 = test_live()
print('live test:', 'FAIL\n' + '\n'.join(b2) if b2 else 'ok'); sys.exit(1 if (b2 or rc1) else 0)
