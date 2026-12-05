import sys,re,json,os,glob; sys.path.insert(0,'.')
from fgtext import text
sys.stdout.reconfigure(encoding='utf-8')
out={}
F=['Max Height','Growth Rate','Light','CO2','Difficulty','Planting Method','Substrate','Feeding Strategy','Nutrient Demand','Palatability to Fish','Uproot Resistance']
for p in sorted(glob.glob('gd/*.html')):
    k=os.path.basename(p)[:-5]; L=text(p)
    if len(L)<100: continue
    d={'sci':(L[[i for i,l in enumerate(L) if l=='Search'][-1]+2] if L.count('Search')>0 else None)}
    for f in F:
        if f in L: d[f]=L[L.index(f)+1]
    t=' '.join(L)
    m=re.search(r'Aim for [^.]*?(\d+) to (\d+) °C, pH ([\d.]+) to ([\d.]+), and (\d+) to (\d+) dGH',t)
    if m: d['water']=dict(tC=[int(m[1]),int(m[2])],pH=[float(m[3]),float(m[4])],dGH=[int(m[5]),int(m[6])])
    fe=re.search(r'Planting, Feeding & Maintenance (.*?) Supplies for',t)
    d['feeding']=fe[1][:700] if fe else None
    d['url']='https://guidarium.com/plants/'+k
    out[k]=d
json.dump(out,open('gd_parsed.json','w',encoding='utf-8'),indent=1,ensure_ascii=False)
for k,d in out.items(): print(k,'|',d.get('sci'),'|',d.get('Light'),'|',d.get('CO2'),'|',d.get('Growth Rate'),'|',d.get('Difficulty'),'|',d.get('Substrate'),'|',d.get('Feeding Strategy'),'|',d.get('Nutrient Demand'),'|',d.get('water'))
