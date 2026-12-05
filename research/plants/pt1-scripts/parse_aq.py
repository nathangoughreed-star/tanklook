import sys,re,json,os,glob; sys.path.insert(0,'.')
from fgtext import text
sys.stdout.reconfigure(encoding='utf-8')
out={}
for p in sorted(glob.glob('aq/*.html')):
    k=os.path.basename(p)[:-5]
    if k=='montecarlo': pass
    L=text(p)
    if any('404' in l and 'not found' in l.lower() for l in L[:80]) : continue
    try: i=L.index('Aquarium Plant Characteristics')
    except ValueError: print(k,'no block'); continue
    blk={}
    j=i+1
    while j<i+20:
        if L[j] in ('Difficulty','Growth','Light','Water hardness max.','Recommended care height','CO2'):
            blk[L[j]]=L[j+1]; j+=2
        elif L[j]=='CO' and L[j+1]=='2': blk['CO2']=L[j+2]; j+=3
        else: j+=1
    t=' '.join(L)
    # description: sentences containing keywords, excluding nav
    sents=re.split(r'(?<=[.!?])\s+',t)
    kw=re.compile(r'(?i)(root|substrate|fertili|tab|excel|liquid carbon|glutaral|°C|temperature|CO2|CO 2|light|warm|soft water|hard water|lumen)')
    keep=[s for s in sents if kw.search(s) and 40<len(s)<500 and '|' not in s and 'Translated' not in s][:40]
    out[k]={'block':blk,'sents':keep}
json.dump(out,open('aq_parsed.json','w',encoding='utf-8'),indent=1,ensure_ascii=False)
for k,v in out.items(): print(k, v['block'])
