"""R279 stage 1 MOVING comparison + twitch metric. python -I scripts/r279-bend-stage1-moving.py <s1.json> <out.gif> [--real]
--real adds the reference giant-danio frames (third-party: write the output OUTSIDE the repo). Without it: our renders only (repo-safe).
Twitch metric (ours, 48 deg turn, 2 BL/s, 62..400 ms): tail angle = tangent of the last 20% of the body WITH the ordinary tail beat (calm fades through the pulse and returns); swings = turning points >3 deg apart; counter-flick = largest tail-angle excursion past straight to the opposite side."""
import json, sys, numpy as np
from PIL import Image, ImageDraw
o = json.load(open(sys.argv[1])); out = sys.argv[2]; REAL = '--real' in sys.argv
R = 'research/behavior/loco/ref/frames/'; DT = 10.8e-3; I0 = 2; N = 10
def ang(m, a=0.8):
    m = np.array(m); s = np.linspace(0, 1, 41); i = int(a * 40); return np.degrees(np.arctan((m[-1] - m[i]) / (s[-1] - s[i])))
def bend(m):
    m = np.array(m); s = np.linspace(0, 1, 41); th = np.arctan(np.gradient(m, s)); return np.degrees(abs(th[-1] - th[0]))
def swings(x, thr=3.0):
    n, lo, hi, d = 0, x[0], x[0], 0
    for v in x[1:]:
        if d >= 0 and v < hi - thr: n += 1; d = -1; lo = v
        elif d <= 0 and v > lo + thr: n += 1; d = 1; hi = v
        elif d == 1: hi = max(hi, v)
        elif d == -1: lo = min(lo, v)
        else: hi = max(hi, v); lo = min(lo, v)
    return n
K = {'before': 'before_48_2', 'after': 'after_48_2'}; ts = np.array([r['t'] for r in o['before_48_2']])
tail = {k: np.array([ang(r['m2']) for r in o[v]]) for k, v in K.items()}
bnd = {k: np.array([bend(r['m']) for r in o[v]]) for k, v in K.items()}
met = {}
for k in K:
    a = tail[k]; i0 = int(np.argmax(bnd[k])); sgn = np.sign(a[i0]) or 1; seg = a[i0:]
    met[k] = dict(swings=swings(a[i0:]), counter=float(max(0, -(sgn * seg).min())), peak=float(bnd[k].max()))
    print(k, met[k])
json.dump(met, open(out.rsplit('.', 1)[0] + '-metrics.json', 'w'), indent=1)
def refline(i):
    from scipy.ndimage import uniform_filter1d
    im = np.asarray(Image.open(f'{R}pulse-{i:02d}.png').convert('RGB')).astype(float) / 255; im = im[:740, :330]
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; mx = im.max(2); d_ = mx - im.min(2) + 1e-9; sat = d_ / (mx + 1e-9)
    H = np.where(mx == r, ((g - b) / d_) % 6, np.where(mx == g, (b - r) / d_ + 2, (r - g) / d_ + 4)) * 60
    ys, xs = np.nonzero((sat > .5) & (mx > .45) & (H > 25) & (H < 285))
    P = np.array([(np.median(xs[ys == y]), y) for y in range(ys.min(), ys.max() + 1) if (ys == y).any()], float)
    sa = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; L = sa[-1]; s = np.linspace(0, L, 41)
    X = uniform_filter1d(np.interp(s, sa, P[:, 0]), 5, mode='nearest'); Y = uniform_filter1d(np.interp(s, sa, P[:, 1]), 5, mode='nearest')
    if Y[0] > Y[-1]: X, Y = X[::-1], Y[::-1]
    th = np.unwrap(np.arctan2(np.diff(Y), np.diff(X)))
    return X / L, Y / L, float(np.degrees(abs(th[-1] - th[0])))
def midalign(X, Y):
    j = 20; a = np.arctan2(Y[j + 2] - Y[j - 2], X[j + 2] - X[j - 2]); c, s_ = np.cos(-a), np.sin(-a); x = X - X[j]; y = Y - Y[j]; return x * c - y * s_, x * s_ + y * c
REF = [refline(i) for i in range(N)] if REAL else []
PW, PH, SC = 330, 300, 230; ncol = 3 if REAL else 2
W = PW * ncol + 20; TOP = 60; PLH = 190
TMIN, TMAX = -0.02, 0.40
def tx(t, x0, w): return x0 + (t - TMIN) / (TMAX - TMIN) * w
frames = []
for t in np.arange(-0.02, 0.401, 0.004):
    img = Image.new('RGB', (W, TOP + PH + 2 * PLH + 50), 'white'); d = ImageDraw.Draw(img)
    d.text((6, 4), f'R279 stage 1: 48 deg turn at 2 BL/s, slow motion. t = {t * 1000:+.0f} ms since bend onset.  Orange = BEFORE (?pulse).  Red = AFTER (?pulse&pulsebend).' + ('  Blue = real giant danio (Howe and Astley 2020, 10.8 ms between frames).' if REAL else ''), fill='black')
    d.text((6, 22), f'tail-beat swings after peak bend: before {met["before"]["swings"]}, after {met["after"]["swings"]};  counter-flick past straight: before {met["before"]["counter"]:.1f} deg, after {met["after"]["counter"]:.1f} deg;  peak bend before {met["before"]["peak"]:.0f}, after {met["after"]["peak"]:.0f} deg', fill='black')
    col0 = 0
    if REAL:
        i = int(np.clip(round(t / DT) + I0, 0, N - 1)); ended = t / DT + I0 > N - 1 + 0.5
        im = Image.open(f'{R}pulse-{i:02d}.png').convert('RGB').crop((60, 280, 300, 580)).resize((PW - 10, int((PW - 10) * 300 / 240)))
        img.paste(im.crop((0, 0, PW - 10, PH)), (5, TOP)); X, Y, bd = REF[i]
        x, y = midalign(X, Y); cx, cy = PW // 2, TOP + PH // 2
        d.text((10, TOP + 4), 'REAL' + (' (clip ends at 76 ms: last frame held)' if ended else f'  frame {i}, bend {bd:.0f} deg'), fill='white'); col0 = 1
    k = int(round(t / 0.002)) - 1
    for j, (name, colr) in enumerate((('before', (245, 150, 20)), ('after', (220, 30, 30)))):
        x0 = (col0 + j) * PW + 5; d.rectangle((x0, TOP, x0 + PW - 10, TOP + PH), outline=(200, 200, 200)); cx, cy = x0 + PW // 2, TOP + PH // 2
        m = np.array(o[K[name]][max(k, 0)]['m2']) if k >= 0 else np.zeros(41); s = np.linspace(0, 1, 41)
        d.line([(cx + (a - .5) * SC, cy + b * SC * 1.0) for a, b in zip(s, -m)], fill=colr, width=4)
        d.text((x0 + 6, TOP + 4), name.upper(), fill=colr)
    for p, (key, ylab, ymax) in enumerate((('bend', 'total bend, deg', 100), ('tail', 'tail angle (last 20% of body), deg; twitch = reversals of this', None))):
        y0 = TOP + PH + 20 + p * (PLH + 10); x0, w = 50, W - 70
        d.rectangle((x0, y0, x0 + w, y0 + PLH), outline='black'); d.text((x0 + 4, y0 + 2), ylab, fill='black')
        data = bnd if key == 'bend' else tail
        lim = ymax or max(np.abs(data['before']).max(), np.abs(data['after']).max()) * 1.05
        lo = 0 if key == 'bend' else -lim; hi = lim
        def py(v): return y0 + PLH - (v - lo) / (hi - lo) * PLH
        if key == 'tail': d.line((x0, py(0), x0 + w, py(0)), fill=(200, 200, 200))
        if key == 'bend' and REAL: d.line([(tx((i - I0) * DT, x0, w), py(REF[i][2])) for i in range(N)], fill=(30, 90, 220), width=3)
        for name, colr in (('before', (245, 150, 20)), ('after', (220, 30, 30))):
            sg = 1 if key == 'bend' else np.sign(data[name][np.argmax(np.abs(data[name]))])
            d.line([(tx(tt, x0, w), py(v * (1 if key == 'bend' else sg))) for tt, v in zip(ts, data[name])], fill=colr, width=2)
        xc = tx(t, x0, w); d.line((xc, y0, xc, y0 + PLH), fill='black')
        for ms in range(0, 401, 100): d.text((tx(ms / 1000, x0, w) - 12, y0 + PLH + 2), f'{ms} ms', fill='black')
        d.text((6, py(hi) - 4), f'{hi:.0f}', fill='black'); d.text((6, py(lo) - 4), f'{lo:.0f}', fill='black')
    frames.append(img.convert('P', palette=Image.ADAPTIVE, colors=128))
frames[0].save(out, save_all=True, append_images=frames[1:], duration=60, loop=0, optimize=False); print(out, len(frames), 'frames', frames[0].size)
