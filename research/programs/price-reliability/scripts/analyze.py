#!/usr/bin/env python3
"""PV1: results tables from data/probe-raw.json + data/sample.json. Usage: python scripts/analyze.py data > data/probe-tables.md"""
import json, sys, statistics, collections
D = sys.argv[1]
S = {s['id']: s for s in json.load(open(D + '/sample.json', encoding='utf-8'))}; R = json.load(open(D + '/probe-raw.json', encoding='utf-8'))
A, B, Dd, C = R['a'], R['b'], R['d'], R['c']
def med(xs): xs = [x for x in xs if x is not None]; return round(statistics.median(xs)) if xs else None
def visible_match(i, price):
    b = B.get(str(i)) or {}
    figs = b.get('visibleFigs'); 
    if price is None or not figs or b.get('result') in ('blocked', 'skipped-host-blocked', 'error', None): return None
    prim = b.get('primaryVisible') or []
    return 'primary' if prim and abs(prim[0] - price) < 0.011 else 'any' if any(abs(f - price) < 0.011 for f in figs) else 'no'
unread = [i for i, s in S.items() if s['stratum'].startswith('unreadable')]; dead = [i for i, s in S.items() if s['stratum'].startswith('dead')]
def block(name, recs, ids, pricekey='price'):
    c = collections.Counter((recs.get(str(i)) or {}).get('result', 'not-run') for i in ids)
    t = [(recs.get(str(i)) or {}).get('ms') for i in ids if (recs.get(str(i)) or {}).get('result') in ('price', 'no-price', 'dead', 'dead-redirect-home')]
    return c, med(t)
print('## Outcome by approach (59 URLs: %d unreadable, %d dead on 12-14)\n' % (len(unread), len(dead)))
print('| approach | set | price found | dead confirmed | no price | blocked | robots-disallowed / host skipped | error | median ms (page read, excl. blocks) |'); print('|---|---|---|---|---|---|---|---|---|')
for nm, recs in (('a: HTML extraction (plain fetch)', A), ('b: headless Chrome render', B)):
    for setname, ids in (('unreadable', unread), ('dead', dead)):
        c, m = block(nm, recs, ids)
        print(f"| {nm} | {setname} ({len(ids)}) | {c['price']} | {c['dead'] + c['dead-redirect-home']} | {c['no-price']} | {c['blocked']} | {c['robots-disallowed'] + c['skipped-host-blocked']} | {c['error']} | {m} |")
print('\n## Extraction layer that produced the price (unreadable set)\n'); print('| approach | layer | URLs |'); print('|---|---|---|')
for nm, recs in (('a', A), ('b', B)):
    c = collections.Counter(((recs.get(str(i)) or {}).get('layer') or (recs.get(str(i)) or {}).get('priceFrom')) for i in unread if (recs.get(str(i)) or {}).get('result') == 'price')
    for k, v in c.most_common(): print(f'| {nm} | {k} | {v} |')
print('\n## Does the extracted price match the page\'s visible price? (needs Chrome to have read the page: unverified otherwise)\n'); print('| approach | price found | verified primary visible | verified among visible `$` figures only | contradicts visible | unverified (Chrome blocked or no figures) |'); print('|---|---|---|---|---|---|')
for nm, recs, key in (('a', A, 'price'), ('b', B, 'price')):
    c = collections.Counter(); n = 0
    for i in S:
        r = recs.get(str(i)) or {}
        if r.get('result') == 'price':
            n += 1; m = visible_match(i, r['price']); c[m or 'unverified'] += 1
    print(f"| {nm} | {n} | {c['primary']} | {c['any']} | {c['no']} | {c['unverified']} |")
print('\n## Per retailer (unreadable set): price found by approach\n'); print('| retailer | URLs | a price | a blocked | b price | b blocked | b no price |'); print('|---|---|---|---|---|---|---|')
by = collections.defaultdict(list)
for i in unread: by[S[i]['host']].append(i)
for h, ids in sorted(by.items(), key=lambda x: -len(x[1])):
    ca = collections.Counter((A.get(str(i)) or {}).get('result') for i in ids); cb = collections.Counter((B.get(str(i)) or {}).get('result') for i in ids)
    print(f"| {h} | {len(ids)} | {ca['price']} | {ca['blocked']} | {cb['price']} | {cb['blocked']} | {cb['no-price']} |")
print('\n## (d) search recovery on the dead set\n'); print('| id | retailer | catalogue query | result | top candidate (score) | candidate price |'); print('|---|---|---|---|---|---|')
for i in dead:
    d = Dd.get(str(i)) or {}; t = (d.get('candidates') or [{}])[0]
    print(f"| {i} | {S[i]['host']} | {d.get('query')} | {d.get('result')} | {t.get('text','')[:60]} ({t.get('score','')}) | {d.get('candidatePrice','')} |")
print('\n## (c) feeds, sitemaps, public JSON per retailer\n'); print('| host | robots | sitemap | URLs in first sitemap | lastmod | Shopify .js |'); print('|---|---|---|---|---|---|')
for h, c in C.items(): print(f"| {h} | {c.get('robotsStatus')} | {c.get('sitemapStatus')} | {c.get('sitemapLocs','')}{' (index)' if c.get('sitemapIsIndex') else ''} | {c.get('sitemapHasLastmod','')} | {(c.get('shopify') or {}).get('status','')} |")
print('\n## (d) second pass: catalogue brand + line as the query, Shopify suggest.json where applicable\n'); print('| id | retailer | query | result | top candidates |'); print('|---|---|---|---|---|')
for i in dead:
    d = (R.get('d2') or {}).get(str(i)) or {}
    print(f"| {i} | {S[i]['host']} | {d.get('query')} | {d.get('result')} | " + '; '.join(c['text'][:50] for c in (d.get('candidates') or [])[:3]) + ' |')
print('\n## Price found vs the stored price (b, where a price was read)\n'); print('| id | retailer | stored | b price | change |'); print('|---|---|---|---|---|')
for i in unread:
    b = B.get(str(i)) or {}
    if b.get('result') == 'price' and S[i].get('stored_usd'): print(f"| {i} | {S[i]['host']} | {S[i]['stored_usd']} | {b['price']} | {round((b['price']/S[i]['stored_usd']-1)*100,1)} % |")
b2 = R.get('b2') or {}
if b2:
    print('\n## B2 (exploratory, 2 Bulk Reef Supply pages, up to 25 s wait for the price)\n'); print('| id | result | price | visible figures |'); print('|---|---|---|---|')
    for i, v in b2.items(): print(f"| {i} | {v.get('result')} | {v.get('price')} | {v.get('visibleFigs')} |")
