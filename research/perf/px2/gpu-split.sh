#!/bin/bash
# PX2 objective 4b: split the "other" GPU bucket (mesh classes hidden one at a time, live fx switches off one at a time), alternating shuffled blocks in one page. Run once through the heavy lock:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/gpu-split.sh
# Needs dist-px1 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1). Analysis: python scripts/px2-gpu-split-analyze.py research/chatgpt/data/PX2-gpu-split
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-gpu-split
mkdir -p $D
node scripts/px2-gpu-split.mjs --reps 3 --scenes planted,bw,stress --samples 60 --out $D > "${TEMP:-/tmp}/px2-gpu-split.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-gpu-split.done"
