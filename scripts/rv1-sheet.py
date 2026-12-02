# RV1: one off/on sheet per flag from research/visual/rv1/render (made by research/visual/rv1/run.sh).  python scripts/rv1-sheet.py
from PIL import Image, ImageDraw, ImageFont
import os
R = 'research/visual/rv1'
def font(n):
    for p in ('C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, n)
    return ImageFont.load_default()
FB, F = font(40), font(26)
PW = 940
def sheet(out, title, rows, flag, offdir, ondir):
    H = 110 + sum(int(PW * (b[3] - b[1]) / (b[2] - b[0])) + 50 for _, _, b, _ in rows) + 20
    S = Image.new('RGB', (2 * PW + 60, H), (24, 24, 28)); d = ImageDraw.Draw(S); d.text((30, 20), title, fill='white', font=FB); y = 90
    for scene, f, box, note in rows:
        for i, (state, dr) in enumerate((('OFF', offdir(scene)), ('ON', ondir(scene)))):
            im = Image.open(f'{R}/render/{dr}/{f}').convert('RGB').crop(box); im = im.resize((PW, int(im.height * PW / im.width)))
            x = 20 + i * (PW + 20); S.paste(im, (x, y + 40)); d.rectangle([x, y, x + PW, y + 40], fill=(180, 30, 30) if state == 'ON' else (60, 60, 66))
            d.text((x + 10, y + 5), f'{flag} {state}   |   scene {scene}   {note}', fill='white', font=F)
        y += 50 + im.height
    S.save(out); print(out, S.size)
sheet(f'{R}/relief-sheet.png', 'fx relief: rock and wood surface relief (default OFF)',
  [('02', '02.png', (1000, 300, 1920, 900), 'iwagumi rock'), ('09', '09.png', (380, 170, 1500, 660), 'Malawi rockwork'), ('04', '04.png', (240, 180, 1660, 700), 'oscar: stone + driftwood')],
  'relief', lambda s: 'relief-off4' if s == '04' else 'relief-off', lambda s: 'relief-on4' if s == '04' else 'relief-on')
sheet(f'{R}/sheen-sheet.png', 'fx sheen: room reflection on glass, hood, plastic gear, stand (default OFF)',
  [('04', '04.png', (200, 60, 1720, 1060), 'oscar 125 room, day'), ('07', '07.png', (200, 40, 1760, 1060), 'fowlr 90 room, night'),
   ('04', '04.png', (220, 60, 1000, 420), 'close: front glass + hood'), ('04', '04.png', (200, 600, 1000, 1060), 'close: stand')],
  'sheen', lambda s: 'sheen-off', lambda s: 'sheen-on')
