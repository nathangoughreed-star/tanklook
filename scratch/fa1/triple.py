# FA1: before / after / card strip for one fish. python triple.py species look
import sys
from PIL import Image, ImageDraw, ImageFont
sp, look = sys.argv[1:3]
src = open('scratch/fa1/compose.py', encoding='utf-8').read()
head = src.split('for sp in sel')[0]
ns = {}
exec(head.replace("shots, tag, out = sys.argv[1:4]", "shots, tag, out = 'x', 'x', 'x'").replace("sel = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] else list(live)", "sel = []").replace("os.makedirs(out, exist_ok=True)", ""), ns)
crop, F, BG = ns['crop_fish'], ns['F'], ns['BG']
b = crop(Image.open(f'scratch/fa1/base/{sp}-base-t3.1.png')); a = crop(Image.open(f'scratch/fa1/after/{sp}-after-t3.1.png'))
c = Image.open(f'public/art/fish/{look}.webp').convert('RGBA'); bg = Image.new('RGBA', c.size, BG + (255,)); bg.alpha_composite(c); c = bg.convert('RGB')
H = 360; ims = [im.resize((int(im.size[0] * H / im.size[1]), H)) for im in (b, a, c)]
W = sum(i.size[0] for i in ims) + 40; s = Image.new('RGB', (W, H + 36), (24, 28, 34)); d = ImageDraw.Draw(s); x = 10
for im, l in zip(ims, ('BEFORE (main 3851)', 'AFTER (FA1)', 'CARD')):
    s.paste(im, (x, 36)); d.text((x, 8), f'{sp}  {l}', fill=(235, 235, 235), font=F); x += im.size[0] + 10
s.save(f'research/visual/fa1/{sp}-before-after-card.jpg', quality=90); print(s.size)
