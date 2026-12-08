#!/usr/bin/env python3
"""PL3: summarise research/chatgpt/data/PL3-pl1-deterministic/<scene>/<mode>-<order>.json.gz (scripts/pl3-orders.mjs).
Prints the vertex table (modes x orders) and whether the per-geometry vertex lists are identical across orders; writes summary.json next to the scenes.
Usage: python scripts/pl3-analyze.py research/chatgpt/data/PL3-pl1-deterministic"""
import gzip, json, os, sys

root = sys.argv[1]
out = {}
for sc in sorted(d for d in os.listdir(root) if os.path.isdir(os.path.join(root, d))):
    rows = {}
    for f in sorted(os.listdir(os.path.join(root, sc))):
        if not f.endswith('.json.gz'):
            continue
        r = json.load(gzip.open(os.path.join(root, sc, f)))
        mode, order = r['mode'], r['order']
        inv = r['inv']
        cell = {'final': inv['final']['verts'], 'plants': inv['final']['plants'], 'geoms': inv['final']['geoms'], 'sorted': inv['final']['sorted']}
        if 'built' in inv:
            cell['built'] = inv['built']['verts']
        if 'afterCompare' in inv:
            cell['afterCompare'] = inv['afterCompare']['verts']
            cell['compareMs'] = round(r.get('compareMs', 0))
        if 'afterReload' in inv:
            cell['afterReload'] = inv['afterReload']['verts']
        rows.setdefault(mode, {})[order] = cell
    out[sc] = rows
    print('\n== %s ==' % sc)
    print('%-6s %10s %12s %20s %18s' % ('mode', 'fresh', 'incremental', 'edit->Compare->back', 'save->reload'))
    for mode in ('count', 'tier', 'full', 'off'):
        if mode not in rows:
            continue
        m = rows[mode]
        g = lambda o, k='final': ('%d' % m[o][k]) if o in m and k in m[o] else '-'
        print('%-6s %10s %12s %20s %18s' % (mode, g('fresh'), g('incremental'), g('compare'), g('reload')))
        same = {o: m[o]['sorted'] for o in m}
        base = same.get('fresh')
        if base is not None:
            print('       identical per-geometry vertex lists vs fresh: ' + ', '.join('%s=%s' % (o, v == base) for o, v in same.items() if o != 'fresh'))
        if 'compare' in m:
            c = m['compare']
            print('       compare run: built %s, after Compare and back %s (compare round trip %s ms)' % (c.get('built'), c.get('afterCompare'), c.get('compareMs')))
        if 'reload' in m:
            c = m['reload']
            print('       reload run: built %s, after reload %s' % (c.get('built'), c.get('afterReload')))
    for mode in rows:
        for o in rows[mode]:
            rows[mode][o].pop('sorted', None)
json.dump(out, open(os.path.join(root, 'summary.json'), 'w'), indent=1)
