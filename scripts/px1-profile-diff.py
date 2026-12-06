"""PX1: compare perf-profile.mjs --incl 1 outputs of an A config and a B config over reps.
   python scripts/px1-profile-diff.py <dir> <prefixA> <prefixB> [reps=3] [rows=14]
   Files are <dir>/<prefix>-r<N>.txt. Prints total sampled ms per draw (includes idle, so only a ranking aid) and the INCLUSIVE ms per draw
   per function name (median over reps), largest B-A first."""
import re, sys, statistics as S

d, pa, pb = sys.argv[1:4]
reps = int(sys.argv[4]) if len(sys.argv) > 4 else 3
rows = int(sys.argv[5]) if len(sys.argv) > 5 else 14

def inc(f):
    out = {}
    for l in open(f, encoding='utf-8'):
        m = re.match(r'INC\s+([\d.]+) ms (.+)', l)
        if m: out[m.group(2).strip()] = float(m.group(1))
    return out

def tot(f):
    m = re.search(r'= ([\d.]+) ms/draw', open(f, encoding='utf-8').readline())
    return float(m.group(1)) if m else None

A = [inc(f'{d}/{pa}-r{r}.txt') for r in range(1, reps + 1)]
B = [inc(f'{d}/{pb}-r{r}.txt') for r in range(1, reps + 1)]
print('total sampled ms/draw per rep (A / B):', [(tot(f'{d}/{pa}-r{r}.txt'), tot(f'{d}/{pb}-r{r}.txt')) for r in range(1, reps + 1)])
names = set().union(*A, *B)
res = sorted(((S.median([x.get(k, 0) for x in B]) - S.median([x.get(k, 0) for x in A]), k, S.median([x.get(k, 0) for x in A]), S.median([x.get(k, 0) for x in B])) for k in names), reverse=True)
for dd, k, a, b in res[:rows]:
    print(f'  {dd:+6.2f}  A {a:6.2f}  B {b:6.2f}  {k}')
