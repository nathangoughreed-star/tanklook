# R258: draws research/behavior/s2/k-snake-lines.json (top-view body centrelines over a 0.7 s window, 8 frames, head at the right) as k-snake-<species>.png:
# rows = cruise / turn / burst, left column before (R256), right column after (R258).
import json
from PIL import Image, ImageDraw
d = json.load(open('research/behavior/s2/k-snake-lines.json'))
cw, ch, S = 420, 150, 330
for sp, g in d.items():
    M = Image.new('RGB', (cw * 2, ch * 3 + 24), (250, 250, 250)); dr = ImageDraw.Draw(M)
    dr.text((6, 6), f'{sp}: top-view centrelines, 8 frames over 0.7 s (light = early, dark = late); left before, right after', fill=(0, 0, 0))
    for r, kind in enumerate(['cruise', 'turn', 'burst']):
        for c, v in enumerate(['old', 'new']):
            ox, oy = c * cw + cw // 2, 24 + r * ch + ch // 2
            dr.rectangle([c * cw, 24 + r * ch, (c + 1) * cw - 1, 24 + (r + 1) * ch - 1], outline=(200, 200, 200))
            fr = g.get(f'{v}-{kind}')
            if not fr: dr.text((c * cw + 8, 24 + r * ch + 8), f'{v} {kind}: no window found', fill=(150, 0, 0)); continue
            for i, pts in enumerate(fr):
                k = 215 - int(190 * i / max(1, len(fr) - 1))
                dr.line([(ox + x * S, oy - z * S) for x, z in pts], fill=(k, k // 2 + 40, 255 - k // 2), width=3)
            dr.text((c * cw + 8, 24 + r * ch + 6), f'{v} {kind}', fill=(0, 0, 0))
    M.save(f'research/behavior/s2/k-snake-{sp}.png')
