#!/usr/bin/env python3
"""PV1: how stale are the prices the app shows today? From src/data/tanks.json (main) and the 12-14 unreadable list.
Usage: python scripts/exposure.py <tanks.json> <2026-12-14 sweep folder> <today YYYY-MM-DD> <out.json>"""
import json, re, sys, datetime, collections
tj, sw, today, out = sys.argv[1:5]
T = datetime.date.fromisoformat(today)
host = lambda u: re.sub(r'^www\.', '', re.sub(r'^https?://', '', u).split('/')[0])
lib = json.load(open(tj)); res = json.load(open(sw + '/results.json'))['results']
br = {x['key']: x for x in json.load(open(sw + '/browser-results.json'))['results']}
unread = {x['url'] for x in res if x['status'] == 'browser' and br.get(x['key'], {}).get('status') not in ('ok', 'dead') and not x['key'].startswith('deal|')}
rows = []
for m in lib['tanks']:
    for v in m.get('variants', []):
        if v.get('url') and not v.get('discontinued'):
            age = (T - datetime.date.fromisoformat(v['checked'])).days if v.get('checked') else None
            rows.append(dict(host=host(v['url']), priced=v.get('price_usd') is not None, age=age, unread=v['url'] in unread))
def bucket(a): return 'never' if a is None else '<=14 d' if a <= 14 else '15-30 d' if a <= 30 else '31-60 d' if a <= 60 else '>60 d'
priced = [r for r in rows if r['priced']]
o = dict(variants_with_url=len(rows), priced=len(priced), unpriced=len(rows) - len(priced),
    unreadable_variants=sum(r['unread'] for r in rows), unreadable_and_unpriced=sum(r['unread'] and not r['priced'] for r in rows), unreadable_and_priced=sum(r['unread'] and r['priced'] for r in rows),
    age_all_priced=dict(collections.Counter(bucket(r['age']) for r in priced)), age_priced_unreadable=dict(collections.Counter(bucket(r['age']) for r in priced if r['unread'])),
    age_priced_by_host={h: dict(collections.Counter(bucket(r['age']) for r in priced if r['host'] == h)) for h in ['amazon.com', 'petco.com', 'bulkreefsupply.com', 'petsmart.com']})
json.dump(o, open(out, 'w'), indent=1); print(json.dumps(o, indent=1))
