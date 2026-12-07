#!/bin/bash
# PX2 R332 re-measure of ?detail=1 after AX2's fix (a3eaf2796). Same scenes, blocks, DPRs and reps as cost-model.sh (base variant only), on dist-px2 (origin/main 5099 commits).
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/cost-model-detail2.sh
# Needs dist-px2 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px2). Analysis: python scripts/px2-cost-analyze.py research/chatgpt/data/PX2-cost-model-detail2
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-cost-model-detail2
mkdir -p $D
node scripts/px2-cost-model.mjs --dist dist-px2 --dpr 1 --reps 3 --scenes planted,bw,stress --variants base --frames 600 --out $D > "${TEMP:-/tmp}/px2-cd2-d1.log" 2>&1
node scripts/px2-cost-model.mjs --dist dist-px2 --dpr 0.5 --reps 3 --scenes planted,bw,stress --variants base --frames 600 --out $D > "${TEMP:-/tmp}/px2-cd2-d05.log" 2>&1
node scripts/px2-cost-model.mjs --dist dist-px2 --dpr 2 --reps 2 --scenes planted,bw --variants base --frames 600 --out $D > "${TEMP:-/tmp}/px2-cd2-d2.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-cd2.done"
