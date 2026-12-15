#!/usr/bin/env python3
"""PV1: price stability. (1) held-for-review items: did the NEXT readings agree with the held page value or the stored value?
(2) jump-and-revert: a reading that moved >=15% then returned within 3% of the old price within two sweeps.
Usage: python scripts/stability.py <sweeps dir> <baseline.json> <out.json>"""
import json, os, re, sys, collections
root, base, out = sys.argv[1:4]
series = json.load(open(base))['series']
ds = sorted(x for x in os.listdir(root) if re.match(r'\d{4}-\d\d-\d\d$', x))
def host(u): return re.sub(r'^www\.', '', re.sub(r'^https?://', '', u).split('/')[0])
# (1) held
held = []
for i, d in enumerate(ds):
    for line in open(f'{root}/{d}/report.md', encoding='utf8'):
        m = re.match(r'- (.*): stored \$([\d,.]+), page \$([\d,.]+) \(x([\d.]+)\) - (https?://\S+)', line)
        if not m: continue
        name, st, pg, ratio, url = m.group(1), *(float(m.group(k).replace(',', '')) for k in (2, 3)), float(m.group(4)), m.group(5)
        later = [(dd, series.get(url, {}).get(dd)) for dd in ds[i+1:]]
        later = [(dd, v[0]) for dd, v in later if v]
        nxt = later[0][1] if later else None
        verdict = 'no later reading' if nxt is None else 'page value persists' if abs(nxt-pg)/pg < .03 else 'back to stored' if abs(nxt-st)/st < .03 else 'other'
        held.append(dict(week=d, name=name, host=host(url), stored=st, page=pg, ratio=ratio, next_reading=nxt, verdict=verdict, url=url))
# (2) jump-revert
jr = []
for url, s in series.items():
    pts = [(d, s[d][0]) for d in ds if d in s]
    for i in range(1, len(pts)-1):
        a, b = pts[i-1][1], pts[i][1]
        if abs(b-a)/a < .15: continue
        for j in (i+1, i+2):
            if j < len(pts) and abs(pts[j][1]-a)/a < .03:
                jr.append(dict(url=url, host=host(url), from_=a, jump=b, jump_week=pts[i][0], back_week=pts[j][0], jump_pct=round((b-a)/a*100))); break
# per-URL volatility: how many URLs changed at all
chg = sum(1 for s in series.values() if len({round(v[0],2) for v in s.values()}) > 1)
json.dump(dict(held=held, jump_revert=jr, urls_with_series=len(series), urls_any_change=chg), open(out, 'w'), indent=1)
c = collections.Counter(h['verdict'] for h in held); print('held', len(held), dict(c))
c2 = collections.Counter((h['host'], h['verdict']) for h in held); print(dict(c2))
print('jump-revert', len(jr), collections.Counter(j['host'] for j in jr)); print('urls', len(series), 'with any change', chg)
for j in jr[:12]: print(j)
