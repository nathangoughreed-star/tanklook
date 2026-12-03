"""BH4: synchronized strip: reference video / OLD rigid / PULSE candidate (rendered frames from scripts/bh4-render.mjs).
python -I scripts/bh4-strip3.py <framesDir> <case e.g. d40-v2-h0> <out.png> [firstRefIdx] [step_frames]"""
import json, sys, os
from PIL import Image, ImageDraw
D, case, out = sys.argv[1], sys.argv[2], sys.argv[3]; STEP = int(sys.argv[4]) if len(sys.argv) > 4 else 3
R = 'research/behavior/loco/ref/frames/'; CW, CH = 230, 190; N = 10
def crop(label):
    d = f'{D}/{label}-{case}'; c = json.load(open(d + '/centre.json')); fm = c['frameMs']; ims = []
    im0 = Image.open(f'{d}/000.jpg'); sc = im0.size[0] / c['cen'][0]['rect'][2]
    ks = [min(len(c['cen']) - 1, i * STEP) for i in range(N)]
    mx = sum(c['cen'][k]['cx'] for k in ks) / N * sc; my = sum(c['cen'][k]['cy'] for k in ks) / N * sc
    for k in ks:
        im = Image.open(f'{d}/{k:03d}.jpg'); box = (int(mx - CW / 2), int(my - CH / 2), int(mx + CW / 2), int(my + CH / 2)); ims.append((im.crop(box), k * fm))
    return ims
def ref(i):
    im = Image.open(f'{R}pulse-{i:02d}.png'); w, h = im.size; t = im.crop((0, 0, int(w * 0.5), int(h * 0.9))); return t.resize((CW, int(CW * t.size[1] / t.size[0])))
rows = [('REFERENCE: giant danio, Howe and Astley 2020 supplementary video (curvature colours and red centre path are the authors\' overlay), 0.18 s of video per frame', [(ref(i), None) for i in range(N)])]
import os
ROWS = [x.split('=',1) for x in os.environ.get('ROWS','old=CURRENT: rigid rate-limited turn,pulse=CANDIDATE: pulse turn').split(',')]
for lab, nm in ROWS:
    rows.append((f'{nm}, {case}, rendered in the TankLook rig, one frame per {STEP * 8} ms of simulated time', crop(lab)))
H = sum(max(i.size[1] for i, _ in ims) + 22 for _, ims in rows); W = CW * N + 10
o = Image.new('RGB', (W, H), 'white'); d = ImageDraw.Draw(o); y = 0
for t, ims in rows:
    d.text((4, y + 4), t, fill='black'); y += 20; hh = max(i.size[1] for i, _ in ims)
    for k, (i, ms) in enumerate(ims):
        o.paste(i, (5 + k * CW, y))
        if ms is not None: d.text((9 + k * CW, y + 3), f'{ms:.0f} ms', fill=(255, 255, 255))
    y += hh + 2
o.save(out); print(o.size)
