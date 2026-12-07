#!/bin/bash
# PX2 R332: steady ?detail=1 on/off comparison on fresh pages (palindrome off,on,on,off x 3 reps = same-condition A/A + paired deltas), on AX2's state-fix build.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/detail-steady.sh
# Needs a build with VITE_GB_HANDLE=1 (DIST, default dist-ax2) and SRC_SHA = the source SHA it was built from (default: origin/main c9bad7f43, which contains AX2's 1c78799cf).
# One heavy job at a time: 3 scenes x 2 DPRs x 12 pages. Analysis: python scripts/px2-detail-steady-analyze.py research/chatgpt/data/PX2-detail-steady
cd "$(dirname "$0")/../../.."
DIST="${DIST:-dist-ax2}"
SRC_SHA="${SRC_SHA:-c9bad7f431591ce5c80288131506df4c4d941041}"
T="${TEMP:-/tmp}"
D=research/chatgpt/data/PX2-detail-steady
mkdir -p $D
for dpr in 0.5 1; do for sc in stress planted bw; do
  node scripts/px2-detail-steady.mjs --dist "$DIST" --src-sha "$SRC_SHA" --scene $sc --dpr $dpr --reps 3 --order off,on,on,off --frames 600 --out $D >> "$T/px2-ds.log" 2>&1
done; done
echo done > "$T/px2-ds.done"
