# ER1: labelled side-by-side strip (or a 2-up pair) from picture files.
# python scripts/er1-strip.py OUT.png "Title" PANEL_W label=path [label=path ...] [--crop x0,y0,x1,y1] [--cols N] [--jpg Q]
import sys
from PIL import Image, ImageDraw, ImageFont
a = sys.argv[1:]
out, title, pw = a[0], a[1], int(a[2]); rest = a[3:]
crop = None; cols = None; jq = None; items = []
i = 0
while i < len(rest):
    if rest[i] == '--crop': crop = tuple(int(x) for x in rest[i + 1].split(',')); i += 2
    elif rest[i] == '--cols': cols = int(rest[i + 1]); i += 2
    elif rest[i] == '--jpg': jq = int(rest[i + 1]); i += 2
    else: l, p = rest[i].split('=', 1); items.append((l, p)); i += 1
ims = []
for l, p in items:
    im = Image.open(p).convert('RGB')
    if crop: im = im.crop(crop)
    h = round(im.height * pw / im.width); ims.append((l, im.resize((pw, h), Image.LANCZOS)))
cols = cols or len(ims); rows = (len(ims) + cols - 1) // cols; ph = max(im.height for _, im in ims); pad = 30; top = 36
W = pw * cols; H = top + rows * (ph + pad)
S = Image.new('RGB', (W, H), (17, 17, 17)); d = ImageDraw.Draw(S)
try: f = ImageFont.truetype('arial.ttf', 18); f2 = ImageFont.truetype('arial.ttf', 16)
except Exception: f = f2 = ImageFont.load_default()
d.text((8, 8), title, fill=(235, 235, 235), font=f)
for k, (l, im) in enumerate(ims):
    x, y = (k % cols) * pw, top + (k // cols) * (ph + pad); S.paste(im, (x, y)); d.text((x + 8, y + ph + 5), l, fill=(235, 235, 235), font=f2)
if jq: S.save(out, quality=jq, optimize=True)
else: S.save(out, optimize=True)
print(out, S.size)
