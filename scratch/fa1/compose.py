# FA1: side-by-side tank shot | card per fish. python compose.py SHOTDIR TAG OUTDIR [species,...]
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
shots, tag, out = sys.argv[1:4]
live = json.load(open('src/data/fishLive.json'))['live']
sel = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] else list(live)
os.makedirs(out, exist_ok=True)
try: F = ImageFont.truetype('arial.ttf', 22)
except Exception: F = ImageFont.load_default()
BG = (150, 152, 148)
def crop_fish(im):
    # crop the shot to the non-background box (fish), keep margin
    px = im.convert('RGB'); w, h = px.size
    a = px.resize((w // 4, h // 4)); bx = [w, h, 0, 0]
    bgc = a.getpixel((2, 2))
    for y in range(a.size[1]):
        for x in range(a.size[0]):
            p = a.getpixel((x, y))
            if sum(abs(p[i] - bgc[i]) for i in range(3)) > 45:
                bx = [min(bx[0], x * 4), min(bx[1], y * 4), max(bx[2], x * 4 + 4), max(bx[3], y * 4 + 4)]
    if bx[2] <= bx[0]: return im
    m = 14
    return im.crop((max(0, bx[0] - m), max(0, bx[1] - m), min(w, bx[2] + m), min(h, bx[3] + m)))
for sp in sel:
    look = live[sp]['look']
    f = os.path.join(shots, f'{sp}-{tag}-t3.1.png')
    c = f'public/art/fish/{look}.webp'
    if not (os.path.exists(f) and os.path.exists(c)): print('skip', sp); continue
    tank = crop_fish(Image.open(f))
    card = Image.open(c).convert('RGBA'); bg = Image.new('RGBA', card.size, BG + (255,)); bg.alpha_composite(card); card = bg.convert('RGB')
    # scale both to the same body length: the tank shot is cropped on the fish box, the card on its image; match heights to 360
    H = 360
    tank = tank.resize((int(tank.size[0] * H / tank.size[1]), H)); card = card.resize((int(card.size[0] * H / card.size[1]), H))
    W = tank.size[0] + card.size[0] + 30
    sheet = Image.new('RGB', (W, H + 34), (24, 28, 34)); d = ImageDraw.Draw(sheet)
    sheet.paste(tank, (10, 34)); sheet.paste(card, (20 + tank.size[0], 34))
    d.text((10, 6), f'{sp}  ({look})   TANK  |  CARD', fill=(235, 235, 235), font=F)
    sheet.save(os.path.join(out, f'{sp}.jpg'), quality=88)
print('done')
