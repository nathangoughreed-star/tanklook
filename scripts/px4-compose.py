#!/usr/bin/env python3
"""PX4: side-by-side stills (off | trim, off | tier) per scene from scripts/px4-stills.mjs output, plus an amplified-difference panel and the mean / p99 absolute pixel difference.
Usage: python scripts/px4-compose.py <dir with <scene>-<mode>.png> [scene ...]   writes <dir>/<scene>-off-vs-<mode>.jpg and prints the numbers."""
import sys, os
from PIL import Image, ImageChops, ImageDraw

d = sys.argv[1]
scenes = sys.argv[2:] or sorted({f.rsplit('-', 1)[0] for f in os.listdir(d) if f.endswith('-off.png')})
for sc in scenes:
    off = Image.open(os.path.join(d, f'{sc}-off.png')).convert('RGB')
    for mode in ('trim', 'tier'):
        p = os.path.join(d, f'{sc}-{mode}.png')
        if not os.path.exists(p):
            continue
        b = Image.open(p).convert('RGB')
        diff = ImageChops.difference(off, b)
        px = list(diff.convert('L').getdata())
        mean = sum(px) / len(px)
        p99 = sorted(px)[int(0.99 * len(px))]
        changed = sum(1 for x in px if x > 12) / len(px)
        amp = diff.point(lambda v: min(255, v * 6))
        w, h = off.size
        s = 0.5
        tw, th = int(w * s), int(h * s)
        sheet = Image.new('RGB', (tw * 3, th + 22), (20, 20, 20))
        for i, (im, lab) in enumerate(((off, 'off (no flag)'), (b, mode + (' = ?pl1 PL2 trim (detail 0.4, all species)' if mode == 'trim' else ' = ?pl1 PL3 tiers')), (amp, 'difference x6'))):
            sheet.paste(im.resize((tw, th), Image.LANCZOS), (i * tw, 22))
            ImageDraw.Draw(sheet).text((i * tw + 6, 5), f'{sc}: {lab}', fill=(235, 235, 235))
        out = os.path.join(d, f'{sc}-off-vs-{mode}.jpg')
        sheet.save(out, quality=88)
        print('%-10s off vs %-4s mean abs diff %.3f / 255, p99 %d, pixels changed >12: %.2f%%  -> %s' % (sc, mode, mean, p99, 100 * changed, os.path.basename(out)))
