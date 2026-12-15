#!/usr/bin/env python3
"""PV1: stratified sample (<=60) of the 2026-12-14 unreadable and dead variants, seeded so it is reproducible.
Usage: python scripts/sample.py <2026-12-14 sweep folder> <src/data/tanks.json> <out sample.json>"""
import json, re, random, sys, collections
sw, tanks, out = sys.argv[1:4]
random.seed(1214)
host = lambda u: re.sub(r'^www\.', '', re.sub(r'^https?://', '', u).split('/')[0])
res = json.load(open(sw + '/results.json'))['results']
br = {x['key']: x for x in json.load(open(sw + '/browser-results.json'))['results']}
lib = json.load(open(tanks)); byurl = {}
for m in lib['tanks']:
    for v in m.get('variants', []):
        if v.get('url'): byurl[v['url']] = dict(model=m['id'], rated_gal=m.get('ratedGal'), brand=v.get('brand'), line=v.get('line'), L_in=v.get('L_in'), D_in=v.get('D_in'), H_in=v.get('H_in'), stored_usd=v.get('price_usd'), retailer=v.get('retailer'))
def kind(x):
    n = x.get('note') or ''
    if x['status'] == 'dead': return 'dead:' + ('404' if 'HTTP 404' in n else 'redirect-home' if 'home page' in n else 'cant-find' if 'find that page' in n else 'other')
    return 'unreadable:' + ('chrome-only' if 'Chrome' in n else 'no-price-in-source' if 'no price' in n else n[:8].replace(' ', '') or 'other')
pool = collections.defaultdict(list)
for x in res:
    if x['key'].startswith('deal|'): continue
    b = br.get(x['key'])
    if x['status'] == 'browser' and b and b['status'] == 'ok': continue
    if x['status'] == 'browser' and b and b['status'] == 'dead': x = {**x, **b}  # dead by the Chrome pass
    if x['status'] not in ('browser', 'dead'): continue
    pool[(host(x['url']), kind(x))].append(x)
# quotas by stratum: hosts with many unreadable get more; every dead stratum gets >=1
quota = {'amazon.com': 9, 'petco.com': 9, 'bulkreefsupply.com': 8, 'walmart.com': 3, 'aqueon.com': 2, 'fluvalaquatics.com': 2, 'sc10cdn.spectrumbrands.com': 2, 'marineland.com': 2, 'tetra-fish.com': 1, 'joshsfrogs.com': 2, 'chewy.com': 2, 'thatpetplace.com': 1, 'reptiledeli.com': 1}
dead_quota = {'fishtanksdirect.com': 3, 'petsmart.com': 3, 'petco.com': 2, 'shop.reptifiles.com': 1, 'bulkreefsupply.com': 1, 'amazon.com': 1, 'zenhabitats.com': 1}
pick = []
for (h, k), xs in sorted(pool.items()):
    q = dead_quota.get(h, 0) if k.startswith('dead') else quota.get(h, 0)
    if k.startswith('unreadable') and h not in quota and q == 0 and h in ('vasemarket.com', 'glassvasesdepot.com', 'petsupermarket.com', 'eventswholesale.com'): q = 1  # the HTTP 403 shops
    for x in random.sample(xs, min(q, len(xs))): pick.append((k, x))
sample = []
for k, x in pick:
    info = byurl.get(x['url'], {})
    sample.append(dict(id=len(sample) + 1, key=x['key'], url=x['url'], host=host(x['url']), stratum=k, plain_note=x.get('note'), **{'stored_' + a if a == 'usd' else a: b for a, b in info.items()}))
json.dump(sample, open(out, 'w'), indent=1)
print(len(sample), 'urls;', 'pool', {f'{h}|{k}': len(v) for (h, k), v in pool.items()} if False else len(pool), 'strata')
print(collections.Counter(s['stratum'] for s in sample)); print(collections.Counter(s['host'] for s in sample))
