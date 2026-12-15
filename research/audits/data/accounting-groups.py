# Read-only. Splits the backtest result into the three dashboard groups. Run from the repository root: python -I research/audits/data/accounting-groups.py [revision for "now"]
import re,collections,datetime,sys
src=open('research/audits/data/accounting-backtest.py',encoding='utf-8').read().split("truth={")[0]
CUT='1215'  # the rule starts 12-15: a request logged from then on is never "historical"
SUS=('built work','status entry unreadable','closed without','executing','waiting')
def load(snap,now):
    s=src.replace("SNAP='63fdee957'","SNAP='%s'"%snap); s=re.sub(r"NOW=datetime.datetime\([^\n]*?\)\s*$","NOW=datetime.datetime(%s,tzinfo=datetime.timezone.utc)"%now,s,count=1,flags=re.M).replace('2026-12-15T20:56:00Z','2026-12-15T23:59:00Z'); ns={}; exec(s,ns); return ns
def group(ns,r):
    b=ns['B'](r); e=ns['cur'].get(r) or {}
    owed=e.get('next')=='claude' and e.get('state') in('capacity','ready') and e.get('stage') not in('merged','live') and bool(e.get('evidence')) and r not in ns['INVALID']
    if owed and b!='ok: moving': return '1 confirmed neglected'
    if not b.startswith('unacc'): return 'accounted for'
    if any(k in b for k in SUS): return '2 suspected discrepancy'
    m=re.match(r'\| R\d+\w? \| *(\d\d)-(\d\d)',ns['rows'][r][0][1]); d=(m[1]+m[2]) if m else ''
    return '2 suspected discrepancy' if d>=CUT else '3 not enough evidence'
K='R386 R98 R168 R180 R188 R189 R210 R273 R267 R268 R318 R369 R142 R143 R145 R171 R172 R190 R272 R348 R322 R326 R327 R328 R275'.split()
for name,snap,now in(('before the audit','63fdee957','2026,12,15,20,56'),('now',sys.argv[1] if len(sys.argv)>1 else 'HEAD','2026,12,15,21,20')):
    ns=load(snap,now); g={r:group(ns,r) for r in ns['rows']}
    print('##',name,len(g),'requests'); [print('  ',v,k) for k,v in sorted(collections.Counter(g.values()).items())]
    for q in sorted(set(g.values())): print('   known drops,',q,':',' '.join(r for r in K if g.get(r)==q))
    print('   confirmed:',' '.join(r for r in g if g[r][0]=='1'))
