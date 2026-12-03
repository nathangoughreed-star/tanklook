"""BH4 lab analysis: old rigid turn vs pulse turn on prescribed maneuvers (research/behavior/loco/lab/{old,pulse}-d<dphi>-v<speed>-h<yaw>.json from bh4-lab.mjs).
python -I scripts/bh4-lab-analyze.py  -> research/behavior/loco/lab/lab-report.md and lab-strip-<case>.png (top views: old above, pulse below, same elapsed time, constant scale)."""
import json, glob, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding='utf-8')
LAB = 'research/behavior/loco/lab'
L = 50.0


def load(p):
    D = json.load(open(p)); r = D['rows']; dt = D['dt']
    a = {k: np.array([x[i] for x in r]) for k, i in dict(t=0, x=1, y=2, z=3, yaw=4, pitch=5, roll=6, curl=7, bend=8, calm=9).items()}
    a['lat'] = np.array([x[10] for x in r]); a['dt'] = dt; a['dphi'] = D['dphi']; a['v'] = D['v']; a['h'] = D['yaw']
    return a


def sm(x, w):
    return np.convolve(np.pad(x, (w // 2, w // 2), mode='edge'), np.ones(w) / w, mode='valid')


def metrics(a):
    t, dt = a['t'], a['dt']; yaw = np.unwrap(np.radians(a['yaw'])); yaw = np.degrees(yaw)
    lat = a['lat']; slope = (lat[:, 2] - lat[:, 0]) / 0.1; headTan = np.degrees(np.arctan(slope)); head = yaw + headTan
    w = max(3, int(0.012 / dt)) | 1; X = np.stack([a['x'], a['z']], 1); V = np.gradient(X, dt, axis=0) / L; V = np.stack([sm(V[:, 0], w), sm(V[:, 1], w)], 1)
    sp = np.hypot(V[:, 0], V[:, 1]); path = np.degrees(np.arctan2(-V[:, 1], V[:, 0])); path = np.degrees(np.unwrap(np.radians(path)))
    hr = sm(np.gradient(head, dt), w); rr = sm(np.gradient(yaw, dt), w); pr = sm(np.gradient(path, dt), w)
    dh = head[-1] - head[0]; tot = abs(dh)
    # turn window: 10 % -> 90 % of the head heading change
    a10 = np.argmax(np.abs(head - head[0]) > 0.1 * tot) if tot > 1 else 0; a90 = np.argmax(np.abs(head - head[0]) > 0.9 * tot) if tot > 1 else 0
    ds = 0.05; kap = np.gradient(np.gradient(lat, ds, axis=1), ds, axis=1); kk = {n: kap[:, s].mean(1) for n, s in dict(head=slice(2, 7), mid=slice(8, 13), tail=slice(14, 19)).items()}
    acc = np.gradient(V, dt, axis=0); am = np.hypot(acc[:, 0], acc[:, 1]); jerk = np.abs(np.diff(am)) / dt
    slip = np.abs(((head - path) + 180) % 360 - 180)
    return dict(dhead=dh, dur=(a90 - a10) * dt * 1000 if tot > 1 else 0, hpeak=np.abs(hr).max(), rpeak=np.abs(rr).max(), ppeak=np.abs(pr).max(), slip=slip[sp > 0.3].max() if (sp > 0.3).any() else 0,
                kpeak={n: np.abs(k).max() for n, k in kk.items()}, tail=np.abs(lat[:, 20]).max(), vmin=sp.min(), vmax=sp.max(), amax=am.max(), jmax=jerk.max(), headTanMax=np.abs(headTan).max(),
                psi_total=path[-1] - path[0], head=head, yaw=yaw, X=X)


cases = sorted({os.path.basename(p).split('-', 1)[1][:-5] for p in glob.glob(f'{LAB}/pulse-*.json')})
out = ["# Lab report: old rigid turn vs pulse turn (BH4, prescribed maneuvers, sim sampled at 2 ms)\n", "Real giant danio (CSV, 96 voluntary routine turns): turn 10-90 % duration is inside a pulse of 113 / 150 / 218 ms; peak head rate 292 / 598 / 1080 deg/s; heading change 15 / 39 / 80 deg; peak centroid direction rate about 0.61 x the head rate; max local curvature 2.0 / 2.9 / 4.6 per BL.\n",
       "Case = heading change (deg, + = yaw increasing) : approach speed (BL/s) : initial heading (deg). `dhead` is the RENDERED head heading change (root yaw minus the head tangent of the drawn midline). Slip = head heading minus the centre's path direction, only while moving over 0.3 BL/s.\n",
       "| case | variant | head change deg | 10-90 % ms | peak head rate deg/s | peak root rate | peak path-direction rate | max slip deg | peak curvature head / mid / tail (1/BL) | tail excursion BL | speed min..max BL/s | max accel BL/s^2 | max jerk step |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
M = {}
for c in cases:
    for lab in ('old', 'pulse'):
        p = f'{LAB}/{lab}-{c}.json'
        if not os.path.exists(p): continue
        a = load(p); m = metrics(a); M[(c, lab)] = (a, m)
        out.append(f"| {c} | {lab} | {m['dhead']:+.0f} | {m['dur']:.0f} | {m['hpeak']:.0f} | {m['rpeak']:.0f} | {m['ppeak']:.0f} | {m['slip']:.0f} | {m['kpeak']['head']:.1f} / {m['kpeak']['mid']:.1f} / {m['kpeak']['tail']:.1f} | {m['tail']:.2f} | {m['vmin']:.2f}..{m['vmax']:.2f} | {m['amax']:.0f} | {m['jmax']:.0f} |")
open(f'{LAB}/lab-report.md', 'w', encoding='utf-8').write('\n'.join(out)); print('\n'.join(out))


def strip(c, frames_ms, S=3.2):
    rows = []
    for lab in ('old', 'pulse'):
        if (c, lab) not in M: continue
        a, m = M[(c, lab)]; t = a['t']; yaw = m['yaw']
        i0 = max(0, int(np.argmax(np.abs(m['head'] - m['head'][0]) > 1.5)) - int(0.016 / a['dt'])) if abs(m['dhead']) > 1 else 0   # one frame before the turn starts
        rows.append((lab, a, m, i0))
    if not rows: return
    # common frame: bounding box over every frame of both rows
    def midline(a, k):
        s = np.linspace(0, 1, 21); y = math.radians(a['yaw'][k]); lx = (0.5 - s) * L; lz = a['lat'][k] * L
        return np.stack([a['x'][k] + np.cos(y) * lx + np.sin(y) * lz, a['z'][k] - np.sin(y) * lx + np.cos(y) * lz], 1)
    allp = []
    for lab, a, m, i0 in rows:
        for ms in frames_ms: k = min(len(a['t']) - 1, i0 + int(ms / 1000 / a['dt'])); allp.append(midline(a, k))
        allp.append(m['X'][i0:i0 + int(0.4 / a['dt'])])
    P = np.vstack(allp); lo, hi = P.min(0) - 12, P.max(0) + 12
    cw = int((hi[0] - lo[0]) * S); ch = int((hi[1] - lo[1]) * S); n = len(frames_ms); W = cw * n + 10; H = (ch + 22) * len(rows) + 6
    # frames are laid side by side at the SAME world frame, shifted so each panel shows its own body relative to the start position: use the start-centred window
    im = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(im)
    for r, (lab, a, m, i0) in enumerate(rows):
        for j, ms in enumerate(frames_ms):
            ox = 5 + j * cw; oy = 3 + r * (ch + 22) + 18
            d.rectangle([ox, oy, ox + cw - 2, oy + ch - 2], outline=(200, 200, 200))
            d.text((ox + 4, oy - 15), f"{'OLD rigid' if lab == 'old' else 'PULSE'}  {ms} ms", fill='black')
            tr = lambda p: (ox + (p[0] - lo[0]) * S, oy + (hi[1] - p[1]) * S)
            seg = m['X'][i0:i0 + int(ms / 1000 / a['dt']) + 1]
            if len(seg) > 1: d.line([tr(p) for p in seg], fill=(220, 60, 50), width=1)
            k = min(len(a['t']) - 1, i0 + int(ms / 1000 / a['dt'])); pts = midline(a, k)
            d.line([tr(p) for p in pts], fill=(20, 40, 160), width=3); q = tr(pts[0]); d.ellipse([q[0] - 3, q[1] - 3, q[0] + 3, q[1] + 3], fill=(255, 190, 0)); q2 = tr(a['x'][k:k + 1][0:1].tolist() + [0]) if False else None
            cx = tr((a['x'][k], a['z'][k])); d.ellipse([cx[0] - 2, cx[1] - 2, cx[0] + 2, cx[1] + 2], fill=(0, 0, 0))
    im.save(f'{LAB}/lab-strip-{c}.png'); return im.size


for c in cases: print(c, strip(c, [0, 32, 64, 96, 128, 160, 224]))
