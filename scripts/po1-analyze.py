# PO1: per-config summary of po1-bench runs, effect vs same-build control (A1) and the A/A pair (A2). usage: python scripts/po1-analyze.py <dir>
import json,glob,sys,statistics as S,collections,re
d=collections.defaultdict(lambda:collections.defaultdict(list))
for f in sorted(glob.glob(sys.argv[1]+'/run-*.json')):
    r=json.load(open(f));cid=r['cfg']['id'];m=re.match(r'(.+)-(A1|A2|uni\+g8|uni|g8|nosh|gov20|gov16|cad)$',cid);g,v=m.group(1),m.group(2)
    st=r['stats'];d[g][v].append(st)
def med(L,k):
    x=[s[k] for s in L if s[k] is not None];return S.median(x) if x else float('nan')
print(f"{'group':26s}{'var':7s}{'n':>2s} {'fps(runs)':>26s} {'fpsMed':>7s} {'vsA1%':>7s} {'p95':>6s} {'p99':>6s} {'long33':>6s} {'cpu50':>6s} {'ratio':>5s}")
for g in sorted(d):
    base=med(d[g]['A1'],'deliveredFps') if 'A1' in d[g] else float('nan')
    for v in ['A1','A2','uni','g8','uni+g8','nosh','gov20','gov16','cad']:
        L=d[g].get(v)
        if not L: continue
        fr=[round(s['deliveredFps'],1) for s in L];fm=S.median(fr)
        print(f"{g:26s}{v:7s}{len(L):2d} {str(fr):>26s} {fm:7.1f} {100*(fm/base-1):7.1f} {med(L,'gapP95'):6.1f} {med(L,'gapP99'):6.1f} {med(L,'long33'):6.0f} {med(L,'cpuP50'):6.1f} {med(L,'ratioMean'):5.2f}")
