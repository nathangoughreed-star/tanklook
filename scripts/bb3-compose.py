# BB3: compose research/screens/BB3/compare.jpg (old static | new static | dynamic) and wide.jpg (old over new) from the raw crops of scripts/bb3-shots.mjs.
from PIL import Image, ImageDraw, ImageFont
import os
R = 'research/screens/BB3'; raw = R + '/raw'
try: font = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 26); small = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 20)
except Exception: font = small = ImageFont.load_default()
def panel(img, title, sub):
    bar = 74; out = Image.new('RGB', (img.width, img.height + bar), (18, 22, 28)); out.paste(img.convert('RGB'), (0, bar))
    d = ImageDraw.Draw(out); d.text((12, 8), title, fill=(255, 255, 255), font=font); d.text((12, 42), sub, fill=(170, 190, 205), font=small); return out
def row(items, gap=8):
    h = max(i.height for i in items); out = Image.new('RGB', (sum(i.width for i in items) + gap * (len(items) - 1), h), (0, 0, 0)); x = 0
    for i in items: out.paste(i, (x, 0)); x += i.width + gap
    return out
L = lambda n: Image.open(f'{raw}/{n}.png')
cmp = row([panel(L('old-close'), 'OLD static (default before)', '60 still balls, same planted tank and camera'),
           panel(L('new-close'), 'NEW static (BB3 default)', 'frozen snapshot of the dynamic mist'),
           panel(L('dynamic-close'), 'DYNAMIC ?co2mist (accepted, unchanged)', 'one frame of the animation')])
cmp.save(R + '/compare.jpg', quality=92); print('compare', cmp.size)
a = panel(L('old-wide'), 'OLD static, normal viewing distance', 'planted tank, same camera'); b = panel(L('new-wide'), 'NEW static, normal viewing distance', 'same tank, same camera')
w = a.width; wide = Image.new('RGB', (w, a.height + b.height + 8), (0, 0, 0)); wide.paste(a, (0, 0)); wide.paste(b, (0, a.height + 8))
wide.save(R + '/wide.jpg', quality=90); print('wide', wide.size)
