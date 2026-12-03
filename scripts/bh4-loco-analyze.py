"""BH4 locomotion telemetry analysis. python scripts/bh4-loco-analyze.py research/behavior/loco/<label>-<species>.json
Prints a markdown report (also saved next to the json) and draws top / side midline strips of the sharpest turn."""
import json, sys, math
import numpy as np
from PIL import Image, ImageDraw

p = sys.argv[1]
D = json.load(open(p))
L = D['len']
rows = D['rows']
dt = 0.02
t = np.array([r[0] for r in rows])
X = np.array([[r[1], r[2], r[3]] for r in rows])
yaw = np.degrees(np.unwrap(np.radians([r[4] for r in rows])))
pitch = np.array([r[5] for r in rows])
roll = np.array([r[6] for r in rows])
lat = np.array([r[9] for r in rows])  # BL, s = 0 nose .. 1 tail by 0.05


def sm(a, w=5):
    return np.convolve(np.pad(a, (w // 2, w // 2), mode='edge'), np.ones(w) / w, mode='valid')


V = np.gradient(X, dt, axis=0) / L
V = np.stack([sm(V[:, i], 5) for i in range(3)], 1)
hsp = np.hypot(V[:, 0], V[:, 2])


def wrap(a):
    return (a + 180) % 360 - 180


vh = np.degrees(np.arctan2(-V[:, 2], V[:, 0]))
slip = wrap(yaw - vh)
mov = hsp > 0.3
yr = sm(np.gradient(yaw, dt), 5)
ya = sm(np.gradient(yr, dt), 5)
out = []
P = out.append


def pc(a, q):
    return float(np.percentile(a, q))


P(f"# Locomotion telemetry: {p}\nfish length {L:.0f} mm, {len(t)} rows over {t[-1]:.0f} s at 0.02 s, ONE fish in the bare tank.\n")
P("## Speed\n" + f"horizontal speed BL/s: median {pc(hsp,50):.2f}, p95 {pc(hsp,95):.2f}, max {hsp.max():.2f}; share of time under 0.3 BL/s {np.mean(hsp<0.3):.1%}, under 1 BL/s {np.mean(hsp<1):.1%}\n")
P("## Heading vs velocity (slip), frames moving > 0.3 BL/s\n" + f"|slip| deg: median {pc(abs(slip[mov]),50):.1f}, p95 {pc(abs(slip[mov]),95):.1f}, max {abs(slip[mov]).max():.0f}; share > 10 deg {np.mean(abs(slip[mov])>10):.1%}, > 20 deg {np.mean(abs(slip[mov])>20):.1%}; sideways speed |v sin(slip)| p95 {pc(abs(hsp[mov]*np.sin(np.radians(slip[mov]))),95):.2f} BL/s")
for lo, hi in [(0.3, 1), (1, 2), (2, 4), (4, 99)]:
    m = (hsp > lo) & (hsp <= hi)
    if m.sum() > 20:
        P(f"- speed {lo}-{hi} BL/s: {m.sum()} frames, |slip| median {pc(abs(slip[m]),50):.1f}, p95 {pc(abs(slip[m]),95):.1f} deg")
P("\n## Yaw rate and angular acceleration (root)\n" + f"|yaw rate| deg/s: median {pc(abs(yr),50):.0f}, p95 {pc(abs(yr),95):.0f}, max {abs(yr).max():.0f}; |angular accel| deg/s^2: p95 {pc(abs(ya),95):.0f}, max {abs(ya).max():.0f}")
for lo, hi in [(0, 0.3), (0.3, 1), (1, 2), (2, 4), (4, 99)]:
    m = (hsp > lo) & (hsp <= hi)
    if m.sum() > 20:
        P(f"- speed {lo}-{hi} BL/s ({m.mean():.1%} of time): |yaw rate| median {pc(abs(yr[m]),50):.0f}, p95 {pc(abs(yr[m]),95):.0f}, max {abs(yr[m]).max():.0f} deg/s; turn radius at p95 rate = {hsp[m].mean()*57.3/max(pc(abs(yr[m]),95),1):.2f} BL")
piv = (hsp < 1) & (abs(yr) > 50)
P(f"\nPivot-like frames (speed < 1 BL/s and |yaw rate| > 50 deg/s): {piv.sum()} ({piv.mean():.2%} of time)")
ds = 0.05
kap = np.gradient(np.gradient(lat, ds, axis=1), ds, axis=1)  # 1/BL, small-angle
slope = (lat[:, 2] - lat[:, 0]) / 0.1
headTan = np.degrees(np.arctan(slope))
headYaw = yaw + headTan
P("\n## Rendered head vs root yaw (bodyFlex mirror of the shader; head yaw = root yaw + atan(dz/ds at the head); sign fixed 2026-12-03)\n" + f"head tangent angle vs body axis: RMS {np.sqrt(np.mean(headTan**2)):.2f} deg, p95 {pc(abs(headTan),95):.2f}, max {abs(headTan).max():.1f}; head-yaw RATE RMS {np.sqrt(np.mean(sm(np.gradient(headYaw,dt))**2)):.0f} deg/s vs root {np.sqrt(np.mean(yr**2)):.0f} deg/s")
seg = {'head (s .10-.30)': slice(2, 7), 'mid (.40-.60)': slice(8, 13), 'tail (.70-.90)': slice(14, 19)}
P("\n## Curvature of the rendered midline (1/BL, mean over the segment)")
K = {}
for n, sl in seg.items():
    k = kap[:, sl].mean(1)
    K[n] = k
    P(f"- {n}: RMS {np.sqrt(np.mean(k**2)):.2f}, p95 |k| {pc(abs(k),95):.2f}, max {abs(k).max():.2f}; mean (static bend) {k.mean():+.3f}")
for n, k in K.items():
    P(f"  - {n}: corr with yaw rate {np.corrcoef(k, yr)[0,1]:+.2f}")


def lag(a, b, mx=60):
    a = a - a.mean()
    b = b - b.mean()
    best = (0, -9)
    for l in range(-mx, mx + 1):
        aa = a[max(0, l):len(a) + min(0, l)]
        bb = b[max(0, -l):len(b) + min(0, -l)]
        if len(aa) < 5 or aa.std() == 0 or bb.std() == 0:
            continue
        c = np.corrcoef(aa, bb)[0, 1]
        if c > best[1]:
            best = (l, c)
    return best


for a, b, dsx in [('head (s .10-.30)', 'mid (.40-.60)', 0.3), ('mid (.40-.60)', 'tail (.70-.90)', 0.3)]:
    l, c = lag(K[a], K[b])
    P(f"- curvature lag {a} -> {b}: {l*dt*1000:+.0f} ms (corr {c:.2f}); implied propagation {('%.1f BL/s' % (dsx/(l*dt))) if l != 0 else 'in phase / no travel'}")
tl = lat[:, 20]
f = np.fft.rfftfreq(len(tl), dt)
spc = abs(np.fft.rfft(tl - tl.mean()))
i0 = int(np.argmax(f > 0.5))
fi = int(np.argmax(spc[i0:])) + i0
P(f"\n## Tail beat\ndominant tail frequency {f[fi]:.2f} Hz; tail tip excursion peak {abs(tl).max():.3f} BL, p95 {pc(abs(tl-tl.mean()),95):.3f} BL; corr(|tail amplitude| in 1 s windows, speed) {np.corrcoef(sm(abs(tl-tl.mean()),50), sm(hsp,50))[0,1]:+.2f}")
x0, x1 = 0, 914.4
z0, z1 = -457.2, 0
near = (X[:, 0] < x0 + 0.5 * L) | (X[:, 0] > x1 - 0.5 * L) | (X[:, 2] > z1 - 0.5 * L) | (X[:, 2] < z0 + 0.5 * L)
acc = np.linalg.norm(np.gradient(V, dt, axis=0), axis=1)
step = np.linalg.norm(np.diff(X, axis=0), axis=1) / L
P(f"\n## Walls / displacement\nframes within 0.5 BL of a side glass: {near.mean():.1%}; linear accel BL/s^2 p95 {pc(acc,95):.1f} (near wall {pc(acc[near],95) if near.any() else 0:.1f}, elsewhere {pc(acc[~near],95):.1f}), max {acc.max():.0f}; largest single-step jump {step.max():.3f} BL (0.02 s), steps over 0.25 BL: {(step>0.25).sum()}")
w = int(0.6 / dt)
d30 = np.array([abs(wrap(yaw[k + w] - yaw[k])) for k in range(0, len(t) - w)])
ev = []
k = 0
while k < len(d30):
    if d30[k] > 30:
        e = k
        while e < len(d30) and d30[e] > 30:
            e += 1
        ev.append((k, min(len(t) - 1, e + w)))
        k = e + w
    else:
        k += 1
P(f"\n## Turn events (heading change > 30 deg inside 0.6 s): {len(ev)} in {t[-1]:.0f} s\n\n| t s | dyaw deg | dur s | speed in -> min BL/s | peak yaw rate deg/s | max abs slip | tail excursion BL (peak curvature head/mid/tail 1/BL) | head yaw rate leads root by ms |\n|---|---|---|---|---|---|---|---|")
rowsT = []
for a, b in ev:
    dy = yaw[b] - yaw[a]
    pk = abs(yr[a:b]).max()
    sl_ = abs(slip[a:b][mov[a:b]]).max() if mov[a:b].any() else 0
    kk = [abs(K[n][a:b]).max() for n in K]
    l, c = lag(sm(np.gradient(headYaw[a:b], dt)), sm(np.gradient(yaw[a:b], dt)), 15) if b - a > 40 else (0, 0)
    rowsT.append((a, b, dy, pk))
    P(f"| {t[a]:.1f} | {dy:+.0f} | {(b-a)*dt:.1f} | {hsp[a]:.2f} -> {hsp[a:b].min():.2f} | {pk:.0f} | {sl_:.0f} | {abs(lat[a:b,20]).max():.2f} ({kk[0]:.1f}/{kk[1]:.1f}/{kk[2]:.1f}) | {l*dt*1000:+.0f} |")
rep = '\n'.join(out)
open(p.replace('.json', '-report.md'), 'w', encoding='utf-8').write(rep)
print(rep)
if rowsT:
    a, b, dy, pk = max(rowsT, key=lambda r: r[3])
    idx = list(range(a, b, 5))[:24]
    S = 4.0
    pad = 40

    def world(k, s_i):
        s = s_i / 20
        lx = (0.5 - s) * L
        lz = lat[k, s_i] * L
        y = math.radians(yaw[k])
        return X[k, 0] + math.cos(y) * lx + math.sin(y) * lz, X[k, 2] - math.sin(y) * lx + math.cos(y) * lz

    xs = [world(k, i)[0] for k in idx for i in (0, 20)]
    zs = [world(k, i)[1] for k in idx for i in (0, 20)]
    x0_, x1_, z0_, z1_ = min(xs) - 20, max(xs) + 20, min(zs) - 20, max(zs) + 20
    W = int((x1_ - x0_) * S) + 2 * pad
    H = int((z1_ - z0_) * S) + 2 * pad + 40
    im = Image.new('RGB', (W, H), 'white')
    dr = ImageDraw.Draw(im)
    dr.text((8, 6), f"TOP view, {p.split('/')[-1]}: sharpest turn t={t[a]:.1f}s, {dy:+.0f} deg, peak {pk:.0f} deg/s; midline every 0.1 s (nose = red dot), fish {L:.0f} mm", fill='black')
    for n, k in enumerate(idx):
        px = [((x - x0_) * S + pad, (z - z0_) * S + pad + 30) for x, z in (world(k, i) for i in range(21))]
        c = int(200 * (1 - n / max(1, len(idx) - 1)))
        dr.line(px, fill=(c, c, 255 - c // 2), width=2)
        dr.ellipse([px[0][0] - 4, px[0][1] - 4, px[0][0] + 4, px[0][1] + 4], fill='red')
    im.save(p.replace('.json', '-top-turn.png'))
    ys = X[idx, 1]
    y0_, y1_ = ys.min() - 25, ys.max() + 25
    H2 = int((y1_ - y0_) * S) + 2 * pad + 40
    im2 = Image.new('RGB', (W, H2), 'white')
    d2 = ImageDraw.Draw(im2)
    d2.text((8, 6), f"SIDE view (axis from pitch) of the same turn; pitch {pitch[idx].min():.1f}..{pitch[idx].max():.1f} deg, roll {roll[idx].min():.1f}..{roll[idx].max():.1f} deg", fill='black')
    for n, k in enumerate(idx):
        th = math.radians(pitch[k])
        hx = math.cos(th) * 0.5 * L * math.cos(math.radians(yaw[k]))
        xn, yn = X[k, 0] + hx, X[k, 1] + math.sin(th) * 0.5 * L
        xt, yt = X[k, 0] - hx, X[k, 1] - math.sin(th) * 0.5 * L
        c = int(200 * (1 - n / max(1, len(idx) - 1)))

        def f_(x, y):
            return ((x - x0_) * S + pad, (y1_ - y) * S + pad + 30)

        d2.line([f_(xn, yn), f_(xt, yt)], fill=(c, c, 255 - c // 2), width=3)
        q = f_(xn, yn)
        d2.ellipse([q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4], fill='red')
    im2.save(p.replace('.json', '-side-turn.png'))
