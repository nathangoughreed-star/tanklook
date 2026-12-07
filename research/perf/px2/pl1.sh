#!/bin/bash
# PX2: ?pl1 on vs off cost on a planted scene with hornwort, anacharis, stem, ludwigia, lotus and lettuce (research/perf/px2/planted-pl1-scene.json, made by make-pl1-scene.py).
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/pl1.sh
# Needs dist-px2 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px2 on a main that has PL2's ?pl1 batches). Analysis: python scripts/px2-pl1-analyze.py research/chatgpt/data/PX2-pl1
cd "$(dirname "$0")/../../.."
node scripts/px2-pl1.mjs --dist dist-px2 --reps 3 --order off,on,on,off --frames 600 --out research/chatgpt/data/PX2-pl1 > "${TEMP:-/tmp}/px2-pl1.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-pl1.done"
