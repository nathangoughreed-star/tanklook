#!/usr/bin/env python3
"""Compare the ?detail=1 off and on pages of px2-detail-visual.mjs (virtual clock, identical simulation).
Usage: python scripts/px2-detail-visual-analyze.py <raw dir with visual-<scene>-off|on.json.gz> <out dir> [scene]
Prints: state exactness (fbB, fbP, pump phase on == off per frame), the on-page uniform values against the expected off-value x weight, frame-to-frame jumps (max |delta| of on versus off),
the rendered-pixel difference of the matched crops per sampled frame; writes <out>/visual-<scene>-series.json (no images) and <out>/visual-<scene>-stills.png (montage: off, on, 8x diff)."""
import base64, glob, gzip, io, json, sys
import numpy as np
from PIL import Image, ImageDraw

raw, out = sys.argv[1], sys.argv[2]
scene = sys.argv[3] if len(sys.argv) > 3 else 'bw'
off = json.load(gzip.open('%s/visual-%s-off.json.gz' % (raw, scene)))
on = json.load(gzip.open('%s/visual-%s-on.json.gz' % (raw, scene)))
So, Sn = off['S'], on['S']
import os
f2 = '%s/visual-%s-off2.json.gz' % (raw, scene)
if os.path.exists(f2):
    o2 = json.load(gzip.open(f2))['S']
    dpos = max(abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) for a, b in zip(So['pos'], o2['pos']))
    print('0. determinism baseline (two OFF pages, off vs off2): focus position max diff %.3e, fbB %.3e, brPh %.3e, clock %.3e' % (dpos, max(abs(a - b) for a, b in zip(So['fbB'], o2['fbB'])), max(abs(a - b) for a, b in zip(So['brPh'], o2['brPh'])), max(abs(a - b) for a, b in zip(So['clock'], o2['clock']))))
    o2crops = {c['f']: c for c in json.load(gzip.open(f2))['crops']}
else:
    o2crops = {}
n = len(So['f'])
print('focus fish (off page):', off['focus'], ' (on page):', on['focus'], ' fish %d / %d, canvas %s' % (off['fishCount'], on['fishCount'], off['canvas']))
print('uniforms readable: off %s, on %s; dist id: %s' % (off['uniformsReadable'], on['uniformsReadable'], json.dumps(on['distId'], sort_keys=True)))
print('frames %d; px range %.1f..%.1f' % (n, min(So['px']), max(So['px'])))
mx = lambda a, b: max((abs(x - y) for x, y in zip(a, b) if x is not None and y is not None), default=float('nan'))
print()
print('1. state exactness (same virtual clock, same scripted drive): max |on - off| over all frames')
for k in ('fbB', 'fbP', 'brPh', 'brT', 'clock'):
    print('   %-5s %.3e' % (k, mx(So[k], Sn[k])))
dp = [abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) for a, b in zip(So['pos'], Sn['pos'])]
print('   focus fish position max |on - off| (sum of axes, world units): %.3e (0 = identical trajectories)' % max(dp))
print()
W = Sn['w']
print('2. weights in the on page (gill, pec, lips, jaw): at frame 0 %s, at the minimum (frame %d) %s' % ([round(x, 3) for x in W[0]] if W[0] else None, n // 2, [round(x, 3) for x in W[n // 2]] if W[n // 2] else None))
zero = [i for i in range(n) if W[i] and W[i][1] == 0]
print('   pec weight exactly 0 over frames %s..%s (%d frames)' % (zero[0] if zero else None, zero[-1] if zero else None, len(zero)))
print()
print('3. rendered uniform values (read from the program uniforms), on vs expected = off value x on weight')
pe = [(a, b, w[1]) for a, b, w in zip(So['pec'], Sn['pec'], W) if a is not None and b is not None and w]
if pe:
    res = max(abs(b - a * w) for a, b, w in pe)
    print('   uPecBrk: max |on - off x w_pec| = %.3e ; max off %.3f, max on %.3f; frames with off > 0.05: %d' % (res, max(a for a, _, _ in pe), max(b for _, b, _ in pe), sum(1 for a, _, _ in pe if a > 0.05)))
    # loss check: any frame where on < off x w - tol (flare lost) or on > off x w + tol (flare invented)
    bad = [i for i, (a, b, w) in enumerate(pe) if abs(b - a * w) > 1e-4]
    print('   frames outside tolerance 1e-4: %d' % len(bad))
    # largest per-frame step of the on series versus the off series (a pop would show as a step much larger than the off series ever makes)
    sa = max(abs(pe[i + 1][0] - pe[i][0]) for i in range(len(pe) - 1)); sb = max(abs(pe[i + 1][1] - pe[i][1]) for i in range(len(pe) - 1))
    print('   largest frame-to-frame step of uPecBrk: off %.4f, on %.4f (both include the scripted pecBrake 1 -> 0 at frame 520, drawn at full weight)' % (sa, sb))
    ex = max(abs(pe[i + 1][1] - pe[i][1]) - abs(pe[i + 1][0] - pe[i][0]) for i in range(len(pe) - 1))
    print('   largest amount by which an on step exceeds the off step of the same frame: %.4f (a pop on zoom would make this positive)' % ex)
ka = [(a, b, w) for a, b, w in zip(So['K'], Sn['K'], W) if a is not None and b is not None and w]
if ka:
    for ci, name, wi in ((0, 'gape', 0), (1, 'oper', 0), (3, 'throat', 0)):
        dd = max(abs(b[ci] - a[ci]) for a, b, w in ka)
        sa = max(abs(ka[i + 1][0][ci] - ka[i][0][ci]) for i in range(len(ka) - 1)); sb = max(abs(ka[i + 1][1][ci] - ka[i][1][ci]) for i in range(len(ka) - 1))
        wg = max(abs(b[ci] - a[ci] * w[0]) for a, b, w in ka)
        print('   uMoK.%s: max |on - off x w_gill| %.3e' % (name, wg))
        print('   uMoK.%s: max |on - off| %.3f (expected up to off x (1 - w_gill) while ramping); largest step off %.4f, on %.4f' % (name, dd, sa, sb))
print()
print('4. pump phase continuity (hz = delta phase / delta clock), rest 150..450')
def hz(S):
    ph, ck = S['brPh'], S['clock']; return [(ph[i + 1] - ph[i]) / ((ck[i + 1] - ck[i]) / 1000.0) / 6.2832 if ph[i] is not None and ph[i + 1] is not None and ck[i + 1] > ck[i] else None for i in range(len(ph) - 1)]
ho, hn = hz(So), hz(Sn)
v = [(a, b) for a, b in zip(ho, hn) if a is not None and b is not None]
if v:
    print('   hz off: %.3f..%.3f, on: %.3f..%.3f; max |hz_on - hz_off| %.3e' % (min(a for a, _ in v), max(a for a, _ in v), min(b for _, b in v), max(b for _, b in v), max(abs(a - b) for a, b in v)))
print()
print('5. matched stills (crops 140 x 140 around the fish, every 10th frame): pixels differing between off and on (any channel differs by > 2)')
co, cn = {c['f']: c for c in off['crops']}, {c['f']: c for c in on['crops']}
img = lambda u: np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')).astype(int)
rows = []
for f in sorted(co):
    if f not in cn:
        continue
    a, b = img(co[f]['url']), img(cn[f]['url'])
    d = np.abs(a - b).max(axis=2)
    ex = None
    if f in o2crops:
        bd = np.abs(a - img(o2crops[f]['url'])).max(axis=2)
        # fish band = rows above the ground shadow (the fish is centered at row 70; the shadow streaks lie below it and differ between two identical off pages)
        ex = '%d / %d' % (int((d[:80] > 2).sum()), int((bd[:80] > 2).sum()))
    rows.append((f, So['px'][f], int((d > 2).sum()), int(d.max()), a, b, d, ex))
if o2crops:
    img0 = lambda u: np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')).astype(int)
    bl = [int((np.abs(img0(co[f]['url']) - img0(o2crops[f]['url'])).max(axis=2) > 2).sum()) for f in sorted(co) if f in o2crops]
    print('   baseline (off vs off2) differing px per sampled frame: median %d, max %d (the floor for the off-vs-on numbers)' % (sorted(bl)[len(bl) // 2], max(bl)))
print('   frame  px     differing px  max channel diff  fish band (rows 0..79) differing px: on-vs-off / off-vs-off2 baseline')
for f, px, c, m, *_r in rows:
    print('   %4d  %6.1f  %6d  %3d  %s' % (f, px, c, m, _r[-1]))
# montage of 8 key frames
keys = [r for r in rows if r[0] in (40, 100, 140, 170, 300, 400, 440, 470, 500, 530)] or rows[::6][:10]
Wc = 140
M = Image.new('RGB', (Wc * len(keys), Wc * 3 + 36), (20, 20, 20)); dr = ImageDraw.Draw(M)
for i, (f, px, c, m, a, b, d, ex) in enumerate(keys):
    M.paste(Image.fromarray(a.astype('uint8')), (i * Wc, 12)); M.paste(Image.fromarray(b.astype('uint8')), (i * Wc, Wc + 24)); M.paste(Image.fromarray(np.clip(d * 8, 0, 255).astype('uint8')), (i * Wc, 2 * Wc + 36))
    dr.text((i * Wc + 2, 0), 'f%d %.0fpx off' % (f, px), fill=(255, 255, 255)); dr.text((i * Wc + 2, Wc + 12), 'on (%d px differ)' % c, fill=(255, 255, 255))
import os
os.makedirs(out, exist_ok=True)
M.save('%s/visual-%s-stills.png' % (out, scene))
slim = {'focus': on['focus'], 'distId': on['distId'], 'off': {k: So[k] for k in So}, 'on': {k: Sn[k] for k in Sn}, 'stills': [{'f': f, 'px': px, 'differing_px': c, 'max_diff': m, 'excess_over_baseline': _[-1]} for f, px, c, m, *_ in rows]}
json.dump(slim, open('%s/visual-%s-series.json' % (out, scene), 'w'))
print()
print('wrote %s/visual-%s-stills.png (rows: off, on, 8x abs diff) and visual-%s-series.json' % (out, scene, scene))
