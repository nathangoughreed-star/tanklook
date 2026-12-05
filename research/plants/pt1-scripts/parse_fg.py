import re,json,glob,os,sys
sys.path.insert(0,'.')
from fgtext import text
out={}
for p in sorted(glob.glob('fg/*.html')):
    slug=os.path.basename(p)[:-5]
    L=text(p)
    def after(label,n=1):
        for i,l in enumerate(L):
            if l==label: return ' '.join(L[i+1:i+1+n])
        return None
    d={}
    d['title']=next((l for l in L if 'Flowgrow' not in l and False),None)
    for k,lab in [('suitability','Aquarium suitability:'),('usage','Usage:'),('difficulty','Difficulty:'),('growth','Growth:'),('light','Light'),('temp_tol','Temperature tolerance'),('temp_opt','Optimum temperature'),('kh','Carbonate hardness'),('ph','pH value'),('height','Height:'),('width','Width:'),('emersed','Can grow emersed?:')]:
        d[k]=after(lab)
    # co2
    for i,l in enumerate(L):
        if l.startswith('Carbon dioxide'):
            d['co2']=' '.join(L[i+1:i+8]).split(' Nitrate')[0]; break
    di=[i for i,l in enumerate(L) if l=='Description:']
    desc=' '.join(L[di[0]+1:di[0]+25]) if di else ''
    # description paragraphs up to 'Light'
    li=[i for i,l in enumerate(L) if l=='Light']
    if di and li: desc=' '.join(L[di[0]+1:li[0]])
    d['desc']=desc
    d['url']='https://www.flowgrow.de/db/aquaticplants/'+slug
    out[slug]=d
json.dump(out,open('fg_parsed.json','w',encoding='utf-8'),indent=1,ensure_ascii=False)
sys.stdout.reconfigure(encoding='utf-8')
for s,d in out.items():
    print(f"{s[:34]:34} L={d['light']} | T={d['temp_tol']} opt={d['temp_opt']} | KH={d['kh']} pH={d['ph']} | g={d['growth']} dif={d['difficulty']} | co2={d.get('co2')}")
