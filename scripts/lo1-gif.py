"""LO1: turn the frame sequences of scripts/lo1-clip.mjs into an animated GIF (off left / on right; follow mode: fast row over slow row)
and a still montage (every Kth frame). python scripts/lo1-gif.py <dir> <fps> [label-off] [label-on] [scale=1] [still-every=4]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, fps = sys.argv[1], float(sys.argv[2])
lo = sys.argv[3] if len(sys.argv) > 3 else 'OFF'
ln = sys.argv[4] if len(sys.argv) > 4 else 'ON'
sc = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
every = int(sys.argv[6]) if len(sys.argv) > 6 else 4
rows = ['fast', 'slow'] if glob.glob(f'{d}/off-fast-*.jpg') else ['']
def frames(side, row):
    pat = f'{d}/{side}-{row}-*.jpg' if row else f'{d}/{side}-[0-9]*.jpg'
    return sorted(glob.glob(pat))
def lab(im, t):
    im = im.copy(); dr = ImDraw = ImageDraw.Draw(im); dr.rectangle([0, 0, 8 + 7 * len(t), 16], fill=(0, 0, 0)); dr.text((4, 2), t, fill=(255, 255, 255)); return im
n = min(len(frames('off', r)) for r in rows)
out = []
for i in range(n):
    cols = []
    for r in rows:
        a = Image.open(frames('off', r)[i]).convert('RGB'); b = Image.open(frames('on', r)[i]).convert('RGB')
        sfx = f' {r}' if r else ''
        a = lab(a, f'{lo}{sfx}  f{i}'); b = lab(b, f'{ln}{sfx}  f{i}')
        w, h = a.size; row = Image.new('RGB', (w * 2 + 4, h), (255, 255, 255)); row.paste(a, (0, 0)); row.paste(b, (w + 4, 0)); cols.append(row)
    W = cols[0].size[0]; H = sum(c.size[1] for c in cols) + 4 * (len(cols) - 1)
    fr = Image.new('RGB', (W, H), (255, 255, 255)); y = 0
    for c in cols: fr.paste(c, (0, y)); y += c.size[1] + 4
    if sc != 1: fr = fr.resize((int(W * sc), int(H * sc)), Image.LANCZOS)
    out.append(fr)
gif = os.path.join(d, 'clip.gif'); out[0].save(gif, save_all=True, append_images=out[1:], duration=int(1000 / fps), loop=0, optimize=True)
sel = out[::every][:8]
cw, ch = sel[0].size; cols_n = 2 if len(sel) > 1 else 1; rows_n = (len(sel) + 1) // 2
mont = Image.new('RGB', (cw * cols_n, ch * rows_n), (255, 255, 255))
for k, im in enumerate(sel): mont.paste(im, ((k % 2) * cw, (k // 2) * ch))
mont.save(os.path.join(d, 'montage.jpg'), quality=82); print(gif, os.path.getsize(gif) // 1024, 'KB', n, 'frames')
