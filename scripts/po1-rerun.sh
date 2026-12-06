#!/bin/bash
# PO1 refinement after ChatGPT review 2: (1) flag-off parity of the experiment build against the pinned main build (paired stills),
# (2) rerun of the grain8 / unicache comparison with the grain attribute bug fixed and the run order ROTATED through all positions.
mkdir -p research/perf/po1/parity
for S in planted ss2-blackwater; do for V in normal close; do
  export PO1_SET=""; [ $V = close ] && export PO1_SET="__gb.store.cam(c=>{c.zoom=3;c.el=30;}); 1"
  node scripts/po1-pixels.mjs --dist dist-perf-base --scene src/examples/$S.json --queries "?x=1" --name base-$S-$V --dir research/perf/po1/parity 2>&1 | cut -c1-200
  node scripts/po1-pixels.mjs --dist dist-po1 --scene src/examples/$S.json --queries "?x=1" --name po1-$S-$V --dir research/perf/po1/parity 2>&1 | cut -c1-200
done; done
python - <<'PY'
from PIL import Image,ImageChops
import json
out={}
for S in ['planted','ss2-blackwater']:
    for V in ['normal','close']:
        a=Image.open(f'research/perf/po1/parity/base-{S}-{V}-A1.png').convert('RGB');b=Image.open(f'research/perf/po1/parity/po1-{S}-{V}-A1.png').convert('RGB')
        d=ImageChops.difference(a,b);px=list(d.getdata());diff=sum(1 for p in px if max(p));big=sum(1 for p in px if max(p)>8)
        out[f'{S}-{V}']=dict(differing=diff,over8=big,maxDelta=max(max(p) for p in px),total=len(px))
json.dump(out,open('research/perf/po1/parity/parity.json','w'),indent=1);print(out)
PY
node scripts/po1-bench.mjs --plan research/perf/po1/plan-rerun.json --dir research/perf/po1/rerun --reps 3 --order rotate --pin
