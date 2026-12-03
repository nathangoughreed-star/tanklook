# SB4: before/after strip for the sands (white, black, aragonite x cross-section, 3/4, top) from sb2-shots output in research/visual/sb4
from PIL import Image, ImageDraw
d='research/visual/sb4/'; subs=['white','black','aragonite']
CROP={'cross':(100,760,640,905),'tq':(700,700,1240,845),'top':(700,700,1240,845)}
rows=[(s,v) for s in subs for v in ['cross','tq','top']]
W,H=1080,290; out=Image.new('RGB',(W*2+10,(H+18)*len(rows)),'white'); dr=ImageDraw.Draw(out)
for i,(s,v) in enumerate(rows):
  for j,t in enumerate(['before','after']):
    out.paste(Image.open(f'{d}{t}-{s}-{v}.png').crop(CROP[v]).resize((W,H),Image.LANCZOS),(j*(W+10),i*(H+18)+16))
  dr.text((4,i*(H+18)+2),f'{s} {v}: before | after',fill='black')
out.save(d+'strip-before-after.png')
