# R409: telemetry from scripts/rg1-strip.mjs (on.json, off.json, places.json) -> per-fish distance-to-home metrics (body lengths) and side-by-side strips. usage: python scripts/rg1-analyze.py <dir>
import json, sys, math, statistics as st
from PIL import Image, ImageDraw
d = sys.argv[1]; on = json.load(open(f'{d}/on.json')); off = json.load(open(f'{d}/off.json')); pl = json.load(open(f'{d}/places.json'))
def ref(f):  # the home-kind place nearest the fish's start (the same point for both runs)
    s = f['start']; return min(pl, key=lambda p: math.dist(p['p'], s))
out = {}
for lab, r in (('legacy', off), ('gated', on)):
    rows = []
    for j, f in enumerate(r['fish']):
        L = f['lenMm']; P = r['pos'][j]; rp = ref(f); own = next((o for o in r.get('owners', []) if o[3] == f['id']), None)
        hp = next((q for q in pl if own and q['id'] == own[0]), rp)  # gated: its own claimed home; legacy: the home-kind place nearest its start
        dist = [math.dist(p, hp['p']) / L for p in P]
        sp = [math.dist(P[i], P[i - 1]) / 0.5 / L for i in range(1, len(P))]
        # excursions: out beyond 3 BL after having been within 1.5 BL of the home point; counted again after the next return within 1.5 BL
        ex, inside, out6 = 0, False, False
        for x in dist:
            if x <= 1.5: inside = True; out6 = False
            elif x > 3 and inside and not out6: ex += 1; out6 = True
        rows.append(dict(fish=f['id'], refPlace=f"{rp['tag']} item {rp['item']}", claimedHome=(own and f"{own[1]} item {own[2]}"), distMedianBL=round(st.median(dist), 1), distP95BL=round(sorted(dist)[int(.95 * (len(dist) - 1))], 1), distMaxBL=round(max(dist), 1),
            timeWithin1_5BL=round(sum(x <= 1.5 for x in dist) / len(dist), 3), timeWithin3BL=round(sum(x <= 3 for x in dist) / len(dist), 3), timeWithin6BL=round(sum(x <= 6 for x in dist) / len(dist), 3), excursions=ex, speedMedianBLs=round(st.median(sp), 2), speedP95BLs=round(sorted(sp)[int(.95 * (len(sp) - 1))], 2), restShare=round(sum(v < 0.1 for v in sp) / len(sp), 3),
            maxSampleStepBL=round(max(math.dist(P[i], P[i - 1]) / L for i in range(1, len(P))), 2)))
    out[lab] = dict(cpuStepMsMean=round(r['stepMsMean'], 3), cpuStepMsP95=round(r['stepMsP95'], 3), behaviors={b: sum(1 for bb in r['beh'] for x in bb if x == b) for b in sorted({x for bb in r['beh'] for x in bb})} if r['beh'][0][0] else None, fish=rows)
json.dump(out, open(f'{d}/rg1-metrics.json', 'w'), indent=1)
for lab in out:
    print(lab, 'cpu mean', out[lab]['cpuStepMsMean'], 'p95', out[lab]['cpuStepMsP95'], out[lab]['behaviors'])
    for r in out[lab]['fish']: print('  ', r)
# side-by-side: legacy | gated at each time, labelled
T = [5, 30, 90, 180, 300]; ims = [(Image.open(f'{d}/off-{t}s.jpg'), Image.open(f'{d}/on-{t}s.jpg')) for t in T]
w, h = ims[0][0].size; s = 0.5; W, H = int(w * s), int(h * s)
sheet = Image.new('RGB', (2 * W, len(T) * (H + 18) + 22), 'white'); dr = ImageDraw.Draw(sheet)
dr.text((6, 4), 'R409 royal gramma, rg1 tank (cave at left, rock pile at right): LEGACY (?scene=rg1)   |   GATED (?scene=rg1&bhsp=royalgramma)', fill='black')
for i, (a, b) in enumerate(ims):
    y = 22 + i * (H + 18); dr.text((6, y + 2), f'{T[i]} s sim', fill='black')
    sheet.paste(a.resize((W, H)), (0, y + 16)); sheet.paste(b.resize((W, H)), (W, y + 16))
sheet.save(f'{d}/rg1-legacy-vs-gated.jpg', quality=88); print(sheet.size)
