"""R279 stage 1 (2026-12-16; adapted from r279-bend-compare.py; input from r279-bend-stage1.mjs): why does our danio quick turn bend less than the real one? Aligns the giant-danio reference video turn
(research/behavior/loco/ref/frames/pulse-00..09.png, 0.18 s of video per frame = 10.8 ms real at 500 fps played at 30)
with the pulse turn (variants A and D of src/behavior/pulseTurn.ts through the bodyFlex.ts mirror of the shader) at EQUAL elapsed time.
python -I scripts/r279-bend-compare.py <ours.json from the node driver> <out.png>   (needs numpy, scipy, PIL)"""
import json, sys, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import uniform_filter1d
R = 'research/behavior/loco/ref/frames/'; DT = 10.8e-3; I0 = 2; N = 10
def refline(i):
    im = np.asarray(Image.open(f'{R}pulse-{i:02d}.png').convert('RGB')).astype(float) / 255; im = im[:740, :330]
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; mx = im.max(2); d_ = mx - im.min(2) + 1e-9; sat = d_ / (mx + 1e-9)
    H = np.where(mx == r, ((g - b) / d_) % 6, np.where(mx == g, (b - r) / d_ + 2, (r - g) / d_ + 4)) * 60
    ys, xs = np.nonzero((sat > .5) & (mx > .45) & (H > 25) & (H < 285))
    P = np.array([(np.median(xs[ys == y]), y) for y in range(ys.min(), ys.max() + 1) if (ys == y).any()], float)
    sa = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; L = sa[-1]; s = np.linspace(0, L, 41)
    X = uniform_filter1d(np.interp(s, sa, P[:, 0]), 5, mode='nearest'); Y = uniform_filter1d(np.interp(s, sa, P[:, 1]), 5, mode='nearest')
    if Y[0] > Y[-1]: X, Y = X[::-1], Y[::-1]
    return X / L, Y / L
def tangent_stats(X, Y):
    th = np.unwrap(np.arctan2(np.diff(Y), np.diff(X))); k = np.gradient(th, np.linspace(0, 1, 40))
    return np.degrees(abs(th[-1] - th[0])), np.abs(k[2:-2]).max()
def ours_line(m):
    s = np.linspace(0, 1, 41); m = np.array(m); th = np.arctan(np.gradient(m, s)); k = np.gradient(th, s)
    ds = np.sqrt(1 + np.gradient(m, s) ** 2) / 40; X = np.cumsum(ds) - ds[0]; X = X / X[-1]
    return s, m, np.degrees(abs(th[-1] - th[0])), np.abs(k[2:-2]).max()
def midalign(X, Y):  # body frame: middle at origin, middle tangent along +x
    j = 20; a = np.arctan2(Y[j + 2] - Y[j - 2], X[j + 2] - X[j - 2]); c, s_ = np.cos(-a), np.sin(-a)
    x = X - X[j]; y = Y - Y[j]; return x * c - y * s_, x * s_ + y * c
ours = json.load(open(sys.argv[1])); out = sys.argv[2]
REF = []
for i in range(N):
    X, Y = refline(i); REF.append((X, Y) + tangent_stats(X, Y))
def at(key, t):
    rows = ours[key]; k = int(round(t / 0.002)) - 1
    if k < 0: return None
    return ours_line(rows[min(k, len(rows) - 1)]['m'])
CW, CH = 240, 250; W = CW * N; PH = 330
img = Image.new('RGB', (W + 20, 22 + 3 * 18 + 280 + CH + 40 + PH), 'white'); d = ImageDraw.Draw(img)
d.text((6, 4), 'R279 stage 1: reference giant danio turn (Howe and Astley 2020 supp. video, frames 10.8 ms real apart) vs our pulse turn BEFORE and AFTER the ?pulsebend flag, at EQUAL elapsed time. t = 0 is bend onset (ref frame 3).', fill='black')
d.text((6, 22), 'Top: reference frames with the authors\' midline. Middle: midlines normalised to body length, middle of the body at the origin, drawn to the same scale.', fill='black')
d.text((6, 40), 'blue = reference (measured from the authors\' overlay)   red = AFTER (?pulse&pulsebend, bend 88 deg)   orange = BEFORE (?pulse, variant D, bend 75 deg). 48 deg heading change = the video turn, speed 2 BL/s.', fill='black')
y0 = 62
for i in range(N):
    im = Image.open(f'{R}pulse-{i:02d}.png').convert('RGB').crop((60, 280, 300, 580)).resize((CW - 6, int((CW - 6) * 300 / 240)))
    img.paste(im, (10 + i * CW, y0)); d.text((14 + i * CW, y0 + 3), f't = {(i - I0) * DT * 1000:+.0f} ms', fill='white')
y1 = y0 + int((CW - 6) * 300 / 240) + 6
SC = 190  # px per BL
for i in range(N):
    t = (i - I0) * DT; cx = 10 + i * CW + CW // 2; cy = y1 + 120
    d.rectangle((10 + i * CW, y1, 10 + (i + 1) * CW - 6, y1 + 260), outline=(200, 200, 200))
    X, Y, bd, kmx = REF[i]; x, y = midalign(X, Y); d.line([(cx + a * SC, cy + b * SC) for a, b in zip(x, y)], fill=(30, 90, 220), width=3)
    for key, col, off in (('after_48_2', (220, 30, 30), 1), ('before_48_2', (245, 150, 20), 2)):
        r = at(key, t)
        if r is None:
            s = np.linspace(0, 1, 41); xx = s - 0.5; yy = np.zeros(41); bb, kk = 0, 0
        else:
            s, m, bb, kk = r; xx, yy = midalign(s, m)
            sg = np.sign(np.sum(np.diff(np.arctan2(np.diff(y), np.diff(x))))) * np.sign(np.sum(np.diff(np.arctan2(np.diff(yy), np.diff(xx)))) or 1)
            yy = yy * (sg if sg else 1)
        d.line([(cx + a * SC, cy + b * SC) for a, b in zip(xx, yy)], fill=col, width=2)
        d.text((14 + i * CW, y1 + 4 + 12 * off + 12), f'{"after" if off == 1 else "before"}: bend {bb:.0f} deg, max k {kk:.1f}', fill=col)
    d.text((14 + i * CW, y1 + 4), f'ref: bend {bd:.0f} deg, max k {kmx:.1f}', fill=(30, 90, 220))
# time series
y2 = y1 + 270; d.text((6, y2), 'Peak total body bend (head tangent to tail tangent, deg) and peak local curvature (1/BL) vs elapsed time since onset', fill='black')
def plot(x0, ytop, w, h, series, ymax, ylab):
    d.rectangle((x0, ytop, x0 + w, ytop + h), outline='black'); d.text((x0 + 4, ytop + 3), ylab, fill='black')
    for v in range(0, int(ymax) + 1, 20 if ymax > 10 else 1):
        yy = ytop + h - v / ymax * h; d.line((x0, yy, x0 + w, yy), fill=(225, 225, 225)); d.text((x0 - 24, yy - 5), str(v), fill='black')
    for col, pts in series:
        P = [(x0 + (t + 0.02) / 0.1 * w, ytop + h - min(v, ymax) / ymax * h) for t, v in pts if -0.02 <= t <= 0.08]
        d.line(P, fill=col, width=2)
        for p in P: d.ellipse((p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3), fill=col)
    for ms in range(-20, 81, 20):
        xx = x0 + (ms / 1000 + 0.02) / 0.1 * w; d.text((xx - 10, ytop + h + 3), f'{ms} ms', fill='black')
ts = np.arange(0, 0.081, 0.002)
def ser(key, idx): return [(float(t), at(key, t)[2 + idx]) for t in ts if t > 0]
refB = [((i - I0) * DT, REF[i][2]) for i in range(N)]; refK = [((i - I0) * DT, REF[i][3]) for i in range(N)]
plot(60, y2 + 28, 900, 240, [((30, 90, 220), refB), ((220, 30, 30), ser('after_48_2', 0)), ((245, 150, 20), ser('before_48_2', 0))], 100, 'total bend, deg')
plot(1100, y2 + 28, 900, 240, [((30, 90, 220), refK), ((220, 30, 30), ser('after_48_2', 1)), ((245, 150, 20), ser('before_48_2', 1))], 5, 'max local curvature, 1/BL')
img = img.crop((0, 0, W + 20, y2 + 28 + 240 + 30)); img.save(out); print(img.size)
for k, v in [('ref', max(r[2] for r in REF)), ]: print(k, 'peak bend', v, 'peak k', max(r[3] for r in REF))
for key in ('before_48_2', 'after_48_2', 'before_48_0.5', 'after_48_0.5'):
    b = [at(key, t) for t in ts if t > 0]; print(key, 'peak bend %.1f at %.0f ms, peak k %.2f' % (max(x[2] for x in b), 2 * (1 + int(np.argmax([x[2] for x in b]))), max(x[3] for x in b)))
