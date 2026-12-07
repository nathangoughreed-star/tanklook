#!/bin/bash
# PX2 R332 cost model (item 3). Run once through the heavy lock:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/cost-model.sh
# Needs dist-px1 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1 on origin/main). Analysis: python scripts/px2-cost-analyze.py research/chatgpt/data/PX2-cost-model
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-cost-model
mkdir -p $D
node scripts/px2-cost-model.mjs --dpr 1 --reps 3 --scenes planted,bw,stress --variants base,lips --frames 600 --out $D > "${TEMP:-/tmp}/px2-cost-d1.log" 2>&1
node scripts/px2-cost-model.mjs --dpr 0.5 --reps 3 --scenes planted,bw,stress --variants base --frames 600 --out $D > "${TEMP:-/tmp}/px2-cost-d05.log" 2>&1
node scripts/px2-cost-model.mjs --dpr 2 --reps 2 --scenes planted,bw --variants base --frames 600 --out $D > "${TEMP:-/tmp}/px2-cost-d2.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-cost-model.done"
