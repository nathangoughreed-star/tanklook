# ER1 (R387 C): the labelled sheet. rows = (title, [(column label, png)...]); written as one jpg
import sys
from PIL import Image, ImageDraw
A='research/visual/er1/c/after/'; B='research/visual/er1/c/before/'
CL=('at-560--330-0-1.1--28-6-2500','at-610--330-0-1.2--24-6-2700','at-610--330-0-1.6--22-6-2800','at-225--330-0-1.7--22-6-2800','at-610--330-0-1.4--28-6-2800')
rows=[
 ('A. Catalogue stand, open bay + side panel + back panel (Seapora Roman 36x18), CLOSE UP', [('old look (four off)',A+'c-roman-'+CL[0]+'-old.png'),('four on, OLD rule (any thin panel)',B+'c-roman-'+CL[0]+'-default.png'),('four on, FIXED rule (door fronts only)',A+'c-roman-'+CL[0]+'-four.png')]),
 ('B. Catalogue stand, open centre + 2 doors (Seapora Empress 48x18), CLOSE UP', [('old look',A+'c-empress-'+CL[1]+'-old.png'),('four on, OLD rule',B+'c-empress-'+CL[1]+'-default.png'),('four on, FIXED rule',A+'c-empress-'+CL[1]+'-four.png')]),
 ('C. Dark generic double door (planted4, dark room), CLOSE UP', [('old look',A+'planted4-dark-'+CL[2]+'-old.png'),('four on (fixed rule)',A+'planted4-dark-'+CL[2]+'-four.png')]),
 ('D. Narrow cabinet (nano 450 mm tank), CLOSE UP', [('old look',A+'nano-'+CL[3]+'-old.png'),('four on (fixed rule)',A+'nano-'+CL[3]+'-four.png')]),
 ('E. Curved (bow-front) cabinet (reef), CLOSE UP', [('old look',A+'reef-'+CL[4]+'-old.png'),('four on (fixed rule)',A+'reef-'+CL[4]+'-four.png')]),
 ('A. Roman, NORMAL ZOOM', [('old look',A+'c-roman-front-old.png'),('four on, OLD rule',B+'c-roman-front-default.png'),('four on, FIXED rule',A+'c-roman-front-four.png')]),
 ('B. Empress, NORMAL ZOOM', [('old look',A+'c-empress-front-old.png'),('four on, OLD rule',B+'c-empress-front-default.png'),('four on, FIXED rule',A+'c-empress-front-four.png')]),
 ('C. Dark generic double door, NORMAL ZOOM', [('old look',A+'planted4-dark-front-old.png'),('four on',A+'planted4-dark-front-four.png')]),
 ('D. Nano narrow cabinet, NORMAL ZOOM', [('old look',A+'nano-front-old.png'),('four on',A+'nano-front-four.png')]),
 ('E. Reef bow-front cabinet, NORMAL ZOOM', [('old look',A+'reef-front-old.png'),('four on',A+'reef-front-four.png')]),
 ('F. Tank in a CORNER (two walls), generic dark doors', [('old look',A+'c-corner-front-old.png'),('four on',A+'c-corner-front-four.png')]),
 ('G. Tank against a SIDE wall (left), generic dark doors', [('old look',A+'c-leftwall-front-old.png'),('four on',A+'c-leftwall-front-four.png')]),
]
CW=int(sys.argv[2]) if len(sys.argv)>2 else 400; HDR=26; LAB=22; out=[]
W=CW*3+8*4
y=HDR; ims=[]
for t,cells in rows:
    ims.append((t,[(l,Image.open(p).convert('RGB')) for l,p in cells]))
H=HDR+sum(LAB+int(CW*0.82)+LAB+6 for _ in rows)
sh=Image.new('RGB',(W,H),(24,26,30)); d=ImageDraw.Draw(sh)
d.text((8,6),'ER1  Correction after R387-result-1, set C: door gap, product stands, corner and side wall  |  branch er1-room-form',fill=(235,235,235))
y=HDR
for t,cells in ims:
    d.text((8,y+4),t,fill=(255,214,120)); y+=LAB
    ch=int(CW*0.82)
    for i,(l,im) in enumerate(cells):
        c=im.copy(); c.thumbnail((CW,ch)); x=8+i*(CW+8); sh.paste(c,(x,y)); d.text((x+4,y+ch+3),l,fill=(190,200,210))
    y+=ch+LAB+6
sh.save(sys.argv[1],quality=78)
print(sh.size)
