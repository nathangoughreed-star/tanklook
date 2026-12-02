#!/usr/bin/env bash
# MG3: run mg3-shots.mjs until the fish is actually in the frame (a run sometimes captures an empty tank on this machine). Usage: mg3-retry.sh <outdir> <one-of-the-output-names> (env as for mg3-shots.mjs)
out=$1; name=$2
for i in 1 2 3 4 5; do
  node scripts/mg3-shots.mjs --stills --out "$out" 2>&1 | grep -v warning | tail -1
  python - "$out/$name" <<'P' && exit 0
import sys
from PIL import Image
import numpy as np
a=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
sys.exit(0 if ((a[...,0]-a[...,2])>25).sum()>2000 else 1)
P
  echo "empty frame, retry $i"
done
exit 1
