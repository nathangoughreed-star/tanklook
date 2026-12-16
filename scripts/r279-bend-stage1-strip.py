"""R279 stage 1: our own before/after midline strip (no third-party images). python -I scripts/r279-bend-stage1-strip.py <s1.json> <out.png>"""
import json, sys, numpy as np
from PIL import Image, ImageDraw
o = json.load(open(sys.argv[1])); T = [10, 20, 30, 40, 50, 62, 80, 120, 200, 300]
CW, SC = 200, 170; img = Image.new('RGB', (CW * len(T), 2 * 150 + 40), 'white'); d = ImageDraw.Draw(img)
d.text((6, 4), 'R279 stage 1, 48 deg turn at 2 BL/s: BEFORE (orange, ?pulse) vs AFTER (red, ?pulse&pulsebend). Body midline, head left, same scale, time since onset above each frame.', fill='black')
for j, (k, col) in enumerate((('before_48_2', (245, 150, 20)), ('after_48_2', (220, 30, 30)))):
    for i, t in enumerate(T):
        m = np.array(o[k][t // 2 - 1]['m']); s = np.linspace(0, 1, 41); cx = i * CW + CW // 2; cy = 40 + j * 150 + 40
        d.line([(cx + (a - .5) * SC, cy + b * SC * 1.6) for a, b in zip(s, m)], fill=col, width=3)
        if j == 0: d.text((i * CW + 6, 22), f'{t} ms', fill='black')
img.save(sys.argv[2])
