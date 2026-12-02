# Contact sheet of the stock photos: python scripts/sp1-sheet.py [out=research/stock-photos/contact-sheet.png]
import glob, sys, os
from PIL import Image, ImageDraw
d = 'research/stock-photos'
fs = sorted(glob.glob(d + '/[0-9][0-9]-*.png'))
w, h = 640, 360
cols = 2
rows = (len(fs) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * (h + 22)), 'white')
dr = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS)
    x, y = (i % cols) * w, (i // cols) * (h + 22)
    sheet.paste(im, (x, y + 22)); dr.text((x + 6, y + 5), os.path.basename(f)[:-4], fill='black')
out = sys.argv[1] if len(sys.argv) > 1 else d + '/contact-sheet.png'
sheet.save(out); print(out, len(fs))
