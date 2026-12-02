"""R251: cuts the raw frames of scripts/i-jitter-shots.mjs into close-up strips around the fish.
Usage: python scripts/i-jitter-strip.py <TAG> [n]  ->  research/behavior/s2/i-jitter-<TAG>-<n>.jpg (frames left to right, ~0.4 s apart)"""
import json, sys
from PIL import Image, ImageDraw
tag = sys.argv[1]; k = int(sys.argv[2]) if len(sys.argv) > 2 else 0
d = 'research/behavior/s2/'
meta = json.load(open(f'{d}raw-jitter-{tag}-{k}.json')); fr = meta['frames']
W, H, Z = 220, 170, 2
tiles = []
for n, f in enumerate(fr):
    im = Image.open(f'{d}raw-jitter-{tag}-{k}-{n}.jpg').convert('RGB')
    cx, cy = f['sc']; box = (int(cx - W / 2), int(cy - H / 2), int(cx + W / 2), int(cy + H / 2))
    t = im.crop(box).resize((W * Z // 2 * 1, H * Z // 2 * 1)) if False else im.crop(box).resize((W * Z, H * Z), Image.LANCZOS)
    dr = ImageDraw.Draw(t); dr.text((6, 4), f"{n} hd {f['hd']:.0f} mm", fill=(255, 255, 0))
    tiles.append(t)
cols = 4; rows = (len(tiles) + cols - 1) // cols
out = Image.new('RGB', (cols * W * Z, rows * H * Z + 22), (20, 20, 20))
ImageDraw.Draw(out).text((6, 5), f"R251 {tag}: fish {meta['fish']} moving within reach of rock / wood (bh1 review tank), frames about 0.4 s apart", fill=(255, 255, 255))
for i, t in enumerate(tiles): out.paste(t, ((i % cols) * W * Z, 22 + (i // cols) * H * Z))
out.save(f'{d}i-jitter-{tag}-{k}.jpg', quality=88)
print('wrote', f'{d}i-jitter-{tag}-{k}.jpg')
