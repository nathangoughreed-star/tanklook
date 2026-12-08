#!/usr/bin/env python3
"""PL3: matched-camera strips and flag-off pixel parity from the fresh-load JPEGs scripts/pl3-orders.mjs --shots wrote (in %TEMP%/pl3-shots).
  python research/perf/pl3/strip.py strips   -> research/screens/PL3/strip-<scene>.jpg (full detail | PL3 tiers | PL2 count gate), same seed, same camera, plus changed-pixel counts
  python research/perf/pl3/strip.py parity   -> pixels differing by more than 8/255: base build vs PL3 build, flag off; and PL3 vs PL3 (A/A)"""
import os, sys
from PIL import Image, ImageChops, ImageDraw

T = os.environ.get('TEMP', '/tmp') + '/pl3-shots/'
def diff(a, b, thr=8):
    d = ImageChops.difference(Image.open(a).convert('RGB'), Image.open(b).convert('RGB')).convert('L')
    return sum(1 for p in d.getdata() if p > thr)
if sys.argv[1] == 'parity':
    print('base vs new1', diff(T + 'parity-base/off.jpg', T + 'parity-new1/off.jpg'))
    print('new1 vs new2 (A/A)', diff(T + 'parity-new1/off.jpg', T + 'parity-new2/off.jpg'))
else:
    os.makedirs('research/screens/PL3', exist_ok=True)
    for sc in ('lotus-31', 'hornwort-22'):
        ims = [(n, Image.open(T + sc + '/' + m + '.jpg').convert('RGB').crop((20, 110, 970, 640))) for n, m in (('full detail (?pl1g=0)', 'full'), ('PL3 tiers (new)', 'tier'), ('PL2 count gate (?pl1g=count)', 'count'))]
        w = 480; h = round(ims[0][1].height * w / ims[0][1].width)
        S = Image.new('RGB', (w * 3, h + 22), 'white'); dr = ImageDraw.Draw(S)
        for i, (n, im) in enumerate(ims):
            S.paste(im.resize((w, h)), (i * w, 22)); dr.text((i * w + 6, 5), sc + ': ' + n, fill='black')
        S.save('research/screens/PL3/strip-%s.jpg' % sc, quality=80)
        print(sc, 'changed px (>8/255): tier vs full %d, tier vs count %d, count vs full %d' % (diff(T + sc + '/tier.jpg', T + sc + '/full.jpg'), diff(T + sc + '/tier.jpg', T + sc + '/count.jpg'), diff(T + sc + '/count.jpg', T + sc + '/full.jpg')))
