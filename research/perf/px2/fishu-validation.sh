#!/bin/bash
# PX2: fishu validation for ChatGPT PR #3 comments 7462876880 / 7456876002. Run ONCE, through the heavy lock:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/fishu-validation.sh
# Needs dist-px1 (origin/main, flag defaults) and dist-pre (the commit BEFORE fishu, f10b3af21^), both built with VITE_GB_HANDLE=1 npx vite build --outDir <dist>.
# 1) flag-off resource parity of current main vs the pre-fishu build (scripts/px2-parity.mjs), counterbalanced per rep and scene.
# 2) the normal-loop pacing run (po1-bench: adaptive on, the app's own loop, vsync on, fresh page per run, round-robin order, 3 reps, 20 s after 6 s warm-up, pinned):
#    off vs ?po1=fishu, AX1 flags off/on, and an A/A.
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX1-fishu-validation
mkdir -p $D
node scripts/px2-parity.mjs --a dist-pre --b dist-px1 --reps 3 --rebuilds 3 --frames 400 --out $D/parity > "${TEMP:-/tmp}/px2-parity.log" 2>&1
node scripts/po1-bench.mjs --plan research/perf/px2/plan-fishu-loop.json --dir $D/loop --reps 3 --order round --pin --vsync --dur 20 --warm 6 > "${TEMP:-/tmp}/px2-fishu-loop.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-fishu-validation.done"
