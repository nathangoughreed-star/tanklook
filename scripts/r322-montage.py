"""R322: montage of matched off/on strips from scripts/r322-strips.mjs. python scripts/r322-montage.py <dir> <t1,t2,...> <out.png> [crop=x0,y0,x1,y1]
Top row = flag off, bottom row = flag on, one column per sim time (same tank, same seed)."""
import sys
from PIL import Image, ImageDraw
d, times, out = sys.argv[1], sys.argv[2].split(','), sys.argv[3]
crop = tuple(int(v) for v in sys.argv[4].split(',')) if len(sys.argv) > 4 else None
rows = []
for lab in ('off', 'on'):
    ims = []
    for t in times:
        im = Image.open(f'{d}/{lab}-{t}.jpg')
        if crop: im = im.crop(crop)
        dr = ImageDraw.Draw(im); dr.rectangle((0, 0, 150, 16), fill=(0, 0, 0)); dr.text((3, 2), f'{lab.upper()}  t={t}s', fill=(255, 255, 255))
        ims.append(im)
    rows.append(ims)
w, h = rows[0][0].size
sheet = Image.new('RGB', (w * len(times), h * 2))
for r, ims in enumerate(rows):
    for c, im in enumerate(ims): sheet.paste(im, (c * w, r * h))
sheet.save(out); print(out, sheet.size)
