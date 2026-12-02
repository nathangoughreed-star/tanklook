# SB2: before/after strip. python scripts/sb2-strip.py before after  -> research/visual/sb2/strip-<a>-<b>.png (cross-section and surface crops, 3 substrates)
import sys; from PIL import Image, ImageDraw
d='research/visual/sb2/'; tags=sys.argv[1:]; subs=['gravel','onyx','clown']
CROP={'cross':(200,1560,1160,1830),'top':(1100,1400,2060,1670)}
rows=[]
for sub in subs:
  for v in ['cross','top']:
    rows.append((sub,v,[Image.open(f'{d}{t}-{sub}-{v}.png').crop(CROP[v]) for t in tags]))
W,H=960,270; out=Image.new('RGB',(W*len(tags)+10*(len(tags)-1),(H+22)*len(rows)),'white'); dr=ImageDraw.Draw(out)
for i,(sub,v,ims) in enumerate(rows):
  for j,im in enumerate(ims): out.paste(im,(j*(W+10),i*(H+22)+20))
  dr.text((4,i*(H+22)+4),f'{sub} {v}: '+' | '.join(tags),fill='black')
out.save(f'{d}strip-{"-".join(tags)}.png')
