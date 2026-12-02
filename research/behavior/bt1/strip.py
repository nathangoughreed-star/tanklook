"""BT1: before / after strip from the sim traces (BT1_TRACE=before.json / after.json via test/bt1Measure.test.ts): speed and bend of one panda cory over 90 s, and its floor path."""
import json
from PIL import Image, ImageDraw
d = 'research/behavior/bt1/'; W, H = 700, 170
out = Image.new('RGB', (2 * W, 3 * H + 70), (255, 255, 255)); D = ImageDraw.Draw(out)
def plot(ox, oy, xs, ys, lo, hi, col, hline=None):
    D.rectangle([ox, oy, ox + W - 10, oy + H - 20], outline=(180, 180, 180))
    px = lambda x: ox + (x - xs[0]) / (xs[-1] - xs[0]) * (W - 10); py = lambda y: oy + (H - 20) - (min(max(y, lo), hi) - lo) / (hi - lo) * (H - 20)
    if hline is not None: D.line([ox, py(hline), ox + W - 10, py(hline)], fill=(220, 60, 60))
    D.line([(px(x), py(y)) for x, y in zip(xs, ys)], fill=col, width=1)
for c, tag in enumerate(['before', 'after']):
    r = json.load(open(f'{d}{tag}.json')); t = [x[0] for x in r]; v = [x[1] for x in r]; b = [x[2] for x in r]
    slow = [i for i in range(len(r)) if v[i] < 1.2]; sb = sum(1 for i in slow if abs(b[i]) > .05); ox = c * W
    D.text((ox + 6, 6), f'{tag.upper()}: panda cory #1, bh1 tank, seed 11, 90 s', fill=(0, 0, 0))
    D.text((ox + 6, 20), f'speed BL/s (red: 1.2 glide limit)', fill=(60, 60, 60)); plot(ox, 34, t, v, 0, 5, (40, 80, 140), 1.2)
    D.text((ox + 6, 34 + H), f'pose.bend (+-0.4; red 0.05): {100*sb/max(1,len(slow)):.1f}% of slow frames bent', fill=(60, 60, 60)); plot(ox, 48 + H, t, b, -0.4, 0.4, (170, 80, 30), 0.05)
    xs = [x[3] for x in r]; zs = [x[4] for x in r]; D.text((ox + 6, 48 + 2 * H), 'floor path, top view', fill=(60, 60, 60))
    x0, x1, z0, z1 = min(xs), max(xs), min(zs), max(zs); s = min((W - 20) / max(1, x1 - x0), (H - 40) / max(1, z1 - z0))
    D.line([(ox + 5 + (x - x0) * s, 62 + 2 * H + (z - z0) * s) for x, z in zip(xs, zs)], fill=(50, 120, 50), width=1)
out.save(d + 'bt1-strip.png'); print('wrote', d + 'bt1-strip.png')
