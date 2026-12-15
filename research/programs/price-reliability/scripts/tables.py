#!/usr/bin/env python3
"""PV1: markdown tables from data/baseline.json (+ stability.json). Usage: python scripts/tables.py data > data/baseline-tables.md"""
import json, sys, collections
D = sys.argv[1]
b = json.load(open(D + '/baseline.json'))['sweeps']; st = json.load(open(D + '/stability.json'))
ds = list(b)
print('### Per sweep (report header; tanks only)\n')
print('| sweep | variants | unchanged | changed | dead | held | unreadable | plain read ok | Chrome queue | read by Chrome | Chrome coverage |'); print('|---|---|---|---|---|---|---|---|---|---|---|')
for d in ds:
    x = b[d]; h = x['header']; q = x['n_queue']; cr = x['chrome_read']
    print(f"| {d} | {h['variants']} | {h['unchanged']} | {h['changed']} | {h['dead']} | {h['held']} | {h['unreadable']} | {x['counts'].get('plain_ok',0)} | {q} | {cr} | {round(100*cr/q) if q else 0} % |")
print('\n### Unreadable by reason (tanks + bundles, recomputed from raw results)\n')
rs = sorted({k for d in ds for k in b[d]['unreadable_by_reason']})
print('| sweep | total | ' + ' | '.join(rs) + ' |'); print('|---|---|' + '---|' * len(rs))
for d in ds: print(f"| {d} | {b[d]['unreadable_computed']} | " + ' | '.join(str(b[d]['unreadable_by_reason'].get(k, 0)) for k in rs) + ' |')
print('\n### Unreadable by retailer domain\n')
tops = ['amazon.com', 'petco.com', 'bulkreefsupply.com', 'walmart.com', 'aqueon.com', 'fluvalaquatics.com', 'sc10cdn.spectrumbrands.com', 'marineland.com', 'tetra-fish.com', 'joshsfrogs.com', 'chewy.com']
print('| sweep | ' + ' | '.join(tops) + ' | all other |'); print('|---|' + '---|' * (len(tops) + 1))
for d in ds:
    u = b[d]['unreadable_by_host']; o = sum(v for k, v in u.items() if k not in tops)
    print(f'| {d} | ' + ' | '.join(str(u.get(h, 0)) for h in tops) + f' | {o} |')
print('\n### Where the unreadable ones are read by Chrome (read / queued), by retailer\n')
ch = ['amazon.com', 'petco.com', 'walmart.com', 'joshsfrogs.com']
print('| sweep | ' + ' | '.join(ch) + ' |'); print('|---|' + '---|' * len(ch))
for d in ds: print(f'| {d} | ' + ' | '.join(f"{b[d]['chrome_ok_by_host'].get(h,0)} / {b[d]['queue_by_host'].get(h,0)}" for h in ch) + ' |')
print('\n### Bulk Reef Supply plain reads (the one host that decayed)\n')
print('| sweep | variants | plain read ok | no price in source |'); print('|---|---|---|---|')
for d in ds: print(f"| {d} | {b[d]['plain_total_by_host'].get('bulkreefsupply.com',0)} | {b[d]['plain_ok_by_host'].get('bulkreefsupply.com',0)} | {b[d]['unreadable_by_host'].get('bulkreefsupply.com',0)} |")
print('\n### Dead links by retailer and kind (every sweep; the same list repeats)\n')
print('| sweep | total | ' + ' | '.join(['404/410', 'redirect to home page', "can't find page (h1)", 'other']) + ' |'); print('|---|---|---|---|---|---|')
for d in ds:
    k = b[d]['dead_by_kind']; o = sum(v for kk, v in k.items() if kk.startswith('other'))
    print(f"| {d} | {sum(k.values())} | {k.get('404/410',0)} | {k.get('redirect to home page',0)} | {k.get(chr(99)+'an'+chr(39)+'t find page (h1)',0)} | {o} |")
print('\n12-14 dead links by retailer and kind:\n'); print('| retailer | kind | count |'); print('|---|---|---|')
for k, v in b[ds[-1]]['dead_by_host_kind'].items(): print(f"| {k.split('|')[0]} | {k.split('|')[1]} | {v} |")
print('\n### Held for review: what the next reading said\n')
c = collections.Counter(h['verdict'] for h in st['held']); u = len({h['url'] for h in st['held']})
print(f"{len(st['held'])} hold events over 7 sweeps on {u} distinct URLs.\n"); print('| next reading | events |'); print('|---|---|')
for k, v in c.most_common(): print(f'| {k} | {v} |')
print('\n### Jump-and-revert (moved >= 15 %, then back within 3 % of the old price inside two sweeps)\n')
jr = st['jump_revert']; print(f"{len(jr)} events on {len({j['url'] for j in jr})} URLs (of {st['urls_with_series']} URLs with a price series; {st['urls_any_change']} changed price at least once).\n")
print('| retailer | events | weeks of the jump |'); print('|---|---|---|')
by = collections.defaultdict(list)
for j in jr: by[j['host']].append(j)
for h, js in by.items(): print(f"| {h} | {len(js)} | {dict(collections.Counter(j['jump_week'] for j in js))} |")
