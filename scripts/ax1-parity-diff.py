# AX1 run 4: pixel diff of the parity stills. python scripts/ax1-parity-diff.py [dir]
import json, sys
from PIL import Image, ImageChops
D = sys.argv[1] if len(sys.argv) > 1 else 'research/screens/AX1/parity'
def cmp(a, b):
    A = Image.open(f'{D}/{a}.png').convert('RGB'); B = Image.open(f'{D}/{b}.png').convert('RGB')
    if A.size != B.size: return dict(size_mismatch=[A.size, B.size])
    px = list(ImageChops.difference(A, B).getdata())
    return dict(differing=sum(1 for p in px if max(p)), over8=sum(1 for p in px if max(p) > 8), maxDelta=max(max(p) for p in px), total=len(px))
out = {}
for n in ['planted', 'blackwater']:
    out[n] = {'AA_branch': cmp(f'{n}-branch-1', f'{n}-branch-2'), 'AA_base': cmp(f'{n}-base-1', f'{n}-base-2'),
              'AB_1': cmp(f'{n}-base-1', f'{n}-branch-1'), 'AB_2': cmp(f'{n}-base-2', f'{n}-branch-2')}
json.dump(out, open(f'{D}/parity.json', 'w'), indent=1); print(json.dumps(out, indent=1))
