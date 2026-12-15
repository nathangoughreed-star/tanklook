#!/usr/bin/env python3
"""PV1 baseline: tabulate every weekly price sweep from raw results.json / browser-results.json / report.md.
Usage: python scripts/baseline.py <dir holding <date>/ sweep folders> <out.json>
(sweeps 11-02..11-30 are in research/price-sweep/; 12-07 and 12-14 were read from the sweep worktrees because their
branches had not landed on main when this was run: see the baseline doc.)"""
import json, os, re, sys, collections
root, out = sys.argv[1], sys.argv[2]
def host(u): return re.sub(r'^www\.', '', re.sub(r'^https?://', '', u).split('/')[0])
def kind(note):
    n = note or ''
    if 'needs Claude in Chrome' in n: return 'needs Chrome (petco/chewy)'
    if 'no price in the page source' in n: return 'no price in page source'
    if n.startswith('HTTP'): return 'HTTP error ' + n.split()[1]
    if n: return 'other: ' + n[:40]
    return 'other/unknown'
res = {}; series = collections.defaultdict(dict)
for d in sorted(x for x in os.listdir(root) if re.match(r'\d{4}-\d\d-\d\d$', x)):
    p = os.path.join(root, d)
    r = json.load(open(p + '/results.json'))['results']
    bp = p + '/browser-results.json'
    br = {x['key']: x for x in json.load(open(bp))['results']} if os.path.exists(bp) else {}
    rep = open(p + '/report.md', encoding='utf8').read().split('\n')
    m = re.match(r'(\d+) variants read: (\d+) unchanged, (\d+) price changes, (\d+) sales seen, (\d+) sales ended, (\d+) unpriced ones with a price shown, (\d+) dead links, (\d+) held for review, (\d+) unreadable', rep[2])
    hdr = dict(zip(['variants','unchanged','changed','sales_seen','sales_ended','unpriced_shown','dead','held','unreadable'], map(int, m.groups())))
    s = collections.Counter(); unread_reason = collections.Counter(); unread_host = collections.Counter(); unread_hr = collections.Counter()
    dead_host = collections.Counter(); dead_kind = collections.Counter(); dead_hk = collections.Counter()
    plain_ok_host = collections.Counter(); plain_total_host = collections.Counter(); q_host = collections.Counter(); chrome_ok_host = collections.Counter()
    for x in r:
        h = host(x['url']); plain_total_host[h] += 1
        st = x['status']; s['plain_' + st] += 1
        eff = dict(x)
        if st == 'browser':
            q_host[h] += 1
            b = br.get(x['key'])
            if b and b['status'] in ('ok', 'dead'):
                eff = {**x, **b}; s['chrome_' + b['status']] += 1
                if b['status'] == 'ok': chrome_ok_host[h] += 1
            else:
                s['unreadable'] += 1; k = kind(x.get('note')); unread_reason[k] += 1; unread_host[h] += 1; unread_hr[(h, k)] += 1
                continue
        if eff['status'] == 'ok':
            if st == 'ok': plain_ok_host[h] += 1
            if eff.get('price'): series[x['url']][d] = (eff['price'], eff.get('regular'))
        elif eff['status'] == 'dead':
            n = eff.get('note') or ''
            k = '404/410' if 'HTTP 404' in n or 'HTTP 410' in n else 'redirect to home page' if 'home page' in n else "can't find page (h1)" if "find that page" in n or "can't find" in n.lower() else 'other: ' + n[:40]
            dead_host[h] += 1; dead_kind[k] += 1; dead_hk[(h, k)] += 1
    res[d] = dict(header=hdr, counts=dict(s), n_queue=sum(q_host.values()),
        chrome_read=s['chrome_ok'] + s['chrome_dead'],
        unreadable_computed=s['unreadable'], unreadable_by_reason=dict(unread_reason),
        unreadable_by_host=dict(unread_host.most_common()), unreadable_by_host_reason={f'{h}|{k}': v for (h, k), v in unread_hr.most_common()},
        dead_by_host=dict(dead_host.most_common()), dead_by_kind=dict(dead_kind), dead_by_host_kind={f'{h}|{k}': v for (h, k), v in dead_hk.most_common()},
        plain_ok_by_host=dict(plain_ok_host), plain_total_by_host=dict(plain_total_host), queue_by_host=dict(q_host), chrome_ok_by_host=dict(chrome_ok_host))
json.dump(dict(sweeps=res, series={u: v for u, v in series.items()}), open(out, 'w'), indent=1)
for d, v in res.items():
    h = v['header']; print(d, h['variants'], 'unch', h['unchanged'], 'chg', h['changed'], 'dead', h['dead'], 'held', h['held'], 'unread(report)', h['unreadable'], '| computed', v['unreadable_computed'], 'queue', v['n_queue'], 'chrome_read', v['chrome_read'], v['unreadable_by_reason'])
