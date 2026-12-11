#!/usr/bin/env python3
"""PX6 fidelity gate (predeclared in research/chatgpt/data/PX6-perf/PREDECLARED.md). Stills from scripts/px4-stills.mjs: <dir>/<scene>-{full,trim,tier}.png and <scene>-ctl-full.png (second fresh full page).
Per scene: candidate vs full: mean abs luminance difference (0-255), share of pixels > 12, largest 64x64 block mean difference, plus the control. Pass: mean <= 0.6, share <= 2.0 %, block <= 10; control mean <= 0.05.
Writes <dir>/<scene>-full-vs-<mode>.jpg (full | candidate | difference x6) and <dir>/fidelity.json.
Usage: python scripts/px6-fidelity.py research/screens/PX6"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

d = sys.argv[1]
scenes = ['planted54', 'lotus31', 'mixed8']
res = {}


def lum(p):
    return np.asarray(Image.open(p).convert('L'), dtype=np.float32)


def stats(a, b):
    df = np.abs(a - b)
    h, w = df.shape
    bs = 64
    blocks = df[:h // bs * bs, :w // bs * bs].reshape(h // bs, bs, w // bs, bs).mean(axis=(1, 3))
    return {'mean': float(df.mean()), 'share_gt12': float((df > 12).mean() * 100), 'max_block64': float(blocks.max()), 'p99': float(np.percentile(df, 99)), 'max': float(df.max())}


for sc in scenes:
    full = os.path.join(d, f'{sc}-full.png')
    if not os.path.exists(full):
        continue
    A = lum(full)
    r = {}
    ctl = os.path.join(d, f'{sc}-ctl-full.png')
    if os.path.exists(ctl):
        r['control'] = stats(A, lum(ctl))
        r['control']['pass'] = r['control']['mean'] <= 0.05
    for mode in ('trim', 'tier'):
        p = os.path.join(d, f'{sc}-{mode}.png')
        if not os.path.exists(p):
            continue
        s = stats(A, lum(p))
        s['pass'] = s['mean'] <= 0.6 and s['share_gt12'] <= 2.0 and s['max_block64'] <= 10
        s['pass_parts'] = {'mean<=0.6': s['mean'] <= 0.6, 'share<=2%': s['share_gt12'] <= 2.0, 'block<=10': s['max_block64'] <= 10}
        r[mode] = s
        fi, bi = Image.open(full).convert('RGB'), Image.open(p).convert('RGB')
        amp = Image.fromarray(np.clip(np.abs(np.asarray(fi, dtype=np.int16) - np.asarray(bi, dtype=np.int16)) * 6, 0, 255).astype(np.uint8))
        w, h = fi.size
        tw, th = w // 2, h // 2
        sheet = Image.new('RGB', (tw * 3, th + 22), (20, 20, 20))
        for i, (im, lab) in enumerate(((fi, 'full (?pl1=all&pl1g=0&pl1d=1)'), (bi, mode), (amp, 'difference x6'))):
            sheet.paste(im.resize((tw, th), Image.LANCZOS), (i * tw, 22))
            ImageDraw.Draw(sheet).text((i * tw + 6, 5), f'{sc}: {lab}', fill=(235, 235, 235))
        sheet.save(os.path.join(d, f'{sc}-full-vs-{mode}.jpg'), quality=88)
    res[sc] = r
    print(sc, json.dumps({k: {kk: (round(vv, 3) if isinstance(vv, float) else vv) for kk, vv in v.items() if kk != 'pass_parts'} for k, v in r.items()}))
json.dump(res, open(os.path.join(d, 'fidelity.json'), 'w'), indent=1)
