# Read-only backtest on the records as they stood at 63fdee957 (before the audit corrections).
import subprocess,re,json,datetime,collections,sys
SNAP='63fdee957'; NOW=datetime.datetime(2026,12,15,20,56,tzinfo=datetime.timezone.utc)
g=lambda *a: subprocess.run(['git',*a],capture_output=True,text=True,encoding='utf-8',errors='replace').stdout
req=g('show',SNAP+':research/requests.md'); cur=json.loads(g('show',SNAP+':research/chatgpt/current.json'))['entries']; dec=g('show',SNAP+':research/decisions.md')
rows={};sec=''
for l in req.splitlines():
    if l.startswith('## '): sec=l[3:]
    m=re.match(r'\| (R\d+\w?) \|',l)
    if m: rows.setdefault(m[1],[]).append((sec,l))
main_sub=set(g('log',SNAP,'--format=%s','--since=2026-11-01').splitlines())
# commits naming an R id: code commits (touch something outside research/, prompts/, *.md) vs records-only
act=collections.defaultdict(list)
log=g('log','--all','--since=2026-12-11','--until=2026-12-15T20:56:00Z','--format=@@%H|%aI|%s','--name-only')
for c in log.split('@@')[1:]:
    h,*fs=c.strip().splitlines(); sha,d,s=h.split('|',2); fs=[f for f in fs if f]
    work=any(not(f.startswith(('research/','prompts/')) or f.endswith('.md')) for f in fs)
    for r in set(re.findall(r'\bR\d{1,3}\b',s)): act[r].append((d,sha[:9],work))
stranded=collections.defaultdict(list)
for ref in g('for-each-ref','--format=%(refname:short)','refs/remotes/origin/failed').split():
    for l in g('cherry','-v',SNAP,ref).splitlines():
        s,sha,sub=l.split(' ',2)
        if s=='+' and sub not in main_sub and not sub.startswith(('queue failed','Merge ')):
            for r in set(re.findall(r'\bR\d{1,3}\b',sub)): stranded[r].append(ref.split('failed/')[1])
age=lambda t:(NOW-datetime.datetime.fromisoformat(t.replace('Z','+00:00'))).total_seconds()/3600
LIVE=re.compile(r'\blive\b[^|]{0,25}\b\d{4}\b|\bbuild \d{4}[^|]{0,40}\blive\b|closed live|live check[^|]{0,20}(ok|pass|done)|screens/[^|]*live',re.I)
def A(r): # the two warnings as first proposed
    e=cur.get(r,{}); out=[]
    if stranded.get(r): out.append('stranded')
    if e.get('state')=='executing' and age(e.get('verified','2000-01-01T00:00:00Z'))>48 and not any(a[2] for a in act.get(r,[])): out.append('stale-executing')
    return out
_bad=subprocess.run(['node','--input-type=module','-e',"import {validateEntry as v} from './scripts/ledger-lib.mjs';let t='';process.stdin.on('data',d=>t+=d).on('end',()=>console.log(Object.entries(JSON.parse(t).entries).filter(([k,e])=>v(e).length).map(x=>x[0]).join(' ')))"],input=g('show',SNAP+':research/chatgpt/current.json'),capture_output=True,text=True,encoding='utf-8'); assert _bad.returncode==0,_bad.stderr
INVALID=set(_bad.stdout.split())  # entries the dashboard reader rejects
def B(r): # general rule: accounted for only by evidence
    e=cur.get(r); txt=' '.join(l for _,l in rows[r])
    if stranded.get(r): return 'unaccounted: built work not on main'
    if r in INVALID: return 'unaccounted: status entry unreadable'
    if any(a[2] and age(a[0])<48 for a in act.get(r,[])): return 'ok: moving'
    if not e:
        return 'ok: closed, live evidence' if LIVE.search(txt) else 'unaccounted: no status, no evidence'
    s=e.get('state')
    if s in('finished','superseded','abandoned'):
        return 'ok: closed, live evidence' if (e.get('evidence') or LIVE.search(txt) or s!='finished') else 'unaccounted: closed without evidence'
    if s in('nathan-decision',): return 'ok: waiting on Nathan' if e.get('question') else 'unaccounted: waits on Nathan, no question'
    if s in('capacity','dependency','backlog','chatgpt-review','background'):
        return 'ok: waiting, reason' if (e.get('blocker') or e.get('note') or s=='background') and age(e['verified'])<14*24 else 'unaccounted: waiting, no reason or stale'
    return 'unaccounted: '+str(s)+', no work seen'
truth={'never started':['R386','R98','R168','R180','R188','R189','R210','R273'],'built, never merged':['R268','R318','R369','R267'],'partly done, rest dropped':['R142','R143','R145','R171','R172','R190','R272','R348']}
print('rows',len(rows),'entries',len(cur))
for k,v in truth.items():
    for r in v: print(f'{k:26}{r:6} sec={rows[r][0][0][:8] if r in rows else "-":9} entry={cur.get(r,{}).get("state","none"):12} A={",".join(A(r)) or "MISS":28} B={B(r) if r in rows else "no row"}')
n=lambda f:sum(1 for v in truth.values() for r in v if f(r))
print('caught A',n(lambda r:bool(A(r))),'B',n(lambda r:B(r).startswith('unacc')),'of',sum(map(len,truth.values())))
c=collections.Counter(B(r) for r in rows); print('B over all rows:'); [print(' ',v,k) for k,v in c.most_common()]
print('A flags overall',[r for r in rows if A(r)])
ids=set(re.findall(r'\bR\d{1,3}\b',dec)); print('ids in decisions.md without a row:',sorted(ids-set(rows)))
norid=[l for l in dec.splitlines() if re.match(r'\| 1[0-2]-\d\d \|',l) and not re.search(r'\bR\d{1,3}\b',l)]; print('decision lines with no request id:',len(norid),'of',len([l for l in dec.splitlines() if re.match(r'\| 1[0-2]-\d\d \|',l)]))
print('invalid entries',sorted(INVALID)); print('found later:',{r:(A(r),B(r)) for r in ('R275','R322','R326','R327','R328')})
json.dump({r:{'A':A(r),'B':B(r)} for r in rows},open(sys.argv[1],'w'))
