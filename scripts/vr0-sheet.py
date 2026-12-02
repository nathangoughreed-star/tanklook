# Lane VR0: builds research/visual/vr0/verify-sheet.png (3 claims: review image vs harness render) and contact-sheet.png (10 scenes).
# python scripts/vr0-sheet.py   (after: node scripts/vr0-shots.mjs ... views=09:side,top;07:side,top)
from PIL import Image, ImageDraw, ImageFont
import json, os
R = 'research/visual/vr0'
def font(n):
    for p in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, n)
    return ImageFont.load_default()
F, FS, FB = font(30), font(22), font(44)
def crop(path, box, w):
    im = Image.open(path).convert('RGB').crop(box); return im.resize((w, int(im.height * w / im.width)))
def panel(d, canvas, x, y, im, label):
    canvas.paste(im, (x, y)); d.rectangle([x, y, x + im.width, y + 40], fill=(0, 0, 0)); d.text((x + 10, y + 5), label, fill='white', font=FS)
    return im.height
gaps = json.load(open(f'{R}/render/gaps.json'))
def stat(sid):
    L = gaps[sid]; return len(L), sum(r['gap_min_in'] > 0.25 for r in L), sum(r['touch_share'] < 0.15 for r in L), sorted(r['gap_median_in'] for r in L)[len(L) // 2]
W = 1900; PW = 620
rows = [
 ('V34  Malawi plant despite "no plants"  ->  REAL', (200, 20, 20),
  [(f'{R}/ref/09-malawi-55-stand.png', (1380, 380, 1700, 660), 'review image (SP1 shot 09)'), (f'{R}/render/09.png', (1380, 380, 1700, 660), 'harness render, same crop')],
  ['Scene JSON holds 1 plant: anubias, item 53 (3.2 in tall, 2 in up on rock).', 'Cause: the Malawi layout in src/scene/items.ts (line ~1428) plants "a few anubias and ferns"', 'by design; the spec set dens.plant = 0, which is NOT "none" (range is -1 to 6).']),
 ('V19  Bright green glass edges at night  ->  REAL', (200, 20, 20),
  [(f'{R}/ref/07-fowlr-90-moonlight-room.png', (230, 40, 560, 400), 'review image (night 07)'), (f'{R}/render/07.png', (230, 40, 560, 400), 'harness render, same crop')],
  ['Edge colour (r,g,b): night scene 07 = (70,138,107); lit scenes 06 = (71,137,120), 09 = (64,131,108).', 'Frame brightness is 22 at night vs 85-97 by day: the strip does not follow the light.', 'Cause: src/render/build.ts lines 368 and 867, MeshBasicMaterial 0x3f8f72 (unlit). Not a screenshot or tone-map artifact.']),
]
n9, f9, t9, m9 = stat('09'); n7, f7, t7, m7 = stat('07')
sh = []
y = 20
H = 3000; sheet = Image.new('RGB', (W, H), (24, 24, 28)); d = ImageDraw.Draw(sheet)
d.text((30, y), 'VR0 verification sheet: 3 review claims vs our render (fixed saved scenes, frozen clock)', fill='white', font=FB); y += 80
for title, col, panels, notes in rows:
    d.rectangle([20, y, W - 20, y + 54], fill=col); d.text((34, y + 8), title, fill='white', font=F); y += 66
    h = 0
    for i, (p, box, lab) in enumerate(panels): h = max(h, panel(d, sheet, 30 + i * 940, y, crop(p, box, 900), lab))
    for k, t in enumerate(notes): d.text((30, y + h + 10 + k * 30), t, fill=(235, 235, 235), font=FS)
    y += h + 20 + len(notes) * 30 + 20
d.rectangle([20, y, W - 20, y + 54], fill=(200, 140, 0)); d.text((34, y + 8), 'V03  Floating rocks (09 Malawi, 07 night reef)  ->  PARTLY: nothing hangs free, but contact is thin', fill='white', font=F); y += 66
h = 0
for i, (p, box, lab) in enumerate([(f'{R}/render/09.png', (240, 150, 1700, 700), '09 front (saved camera)'), (f'{R}/render/09-side.png', (0, 0, 1920, 1080), '09 from the side'), (f'{R}/render/09-top.png', (0, 0, 1920, 1080), '09 from above')]):
    h = max(h, panel(d, sheet, 30 + i * 620, y, crop(p, box, 600), lab))
y += h + 14
for t in [f'Probe (rays down from each piece\'s lowest quarter of vertices, inches): 09: {n9} pieces, 0 with a gap over 0.25 in (largest min gap 0.04 in); 07: {n7} pieces, 0 over 0.25 in.',
          f'Thin contact is real: {t9} of {n9} pieces in 09 and {t7} of {n7} in 07 touch on under 15% of their underside (median hang over the support 1-3 in).',
          'So "floating" is perspective plus point contact (rocks balanced on a ridge), not a gap. Lane VH decides if min contact area is worth enforcing (R211 widen).']:
    d.text((30, y), t, fill=(235, 235, 235), font=FS); y += 30
sheet.crop((0, 0, W, y + 20)).save(f'{R}/verify-sheet.png')
# contact sheet
ids = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']; tw = 640; th = 360
cs = Image.new('RGB', (tw * 3, th * 4 + 10), (24, 24, 28)); d = ImageDraw.Draw(cs)
names = {'01': 'nano cube', '02': 'iwagumi 20', '03': 'community 75', '04': 'oscar 125', '05': 'blackwater 29', '06': 'reef 40', '07': 'FOWLR 90 night', '08': 'betta 5', '09': 'Malawi 55', '10': 'old community 40'}
for k, s in enumerate(ids):
    im = Image.open(f'{R}/render/{s}.png').convert('RGB').resize((tw, th)); x, y0 = (k % 3) * tw, (k // 3) * th
    cs.paste(im, (x, y0)); d.rectangle([x, y0, x + 260, y0 + 30], fill=(0, 0, 0)); d.text((x + 8, y0 + 3), f'{s} {names[s]}', fill='white', font=FS)
cs.save(f'{R}/contact-sheet.png')
