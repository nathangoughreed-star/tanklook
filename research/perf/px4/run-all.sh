#!/bin/bash
# PX4: plant-cost repeat (PL2 trim + PL3 tiers) with the repaired GPU harness. Needs dist-px4 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px4 at the commit named in --src-sha).
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px4/run-all.sh <src-sha>
# Part 1: paired in-page GPU (px2-pl1.mjs): per scene, fresh pages in palindrome order off,trim,tier,tier,trim,off x 2 reps (the two off pages of a rep are the same-session A/A).
# Part 2: normal-loop delivered pacing (po1-bench.mjs, the app's own loop, swim mode): per scene off, trim, tier, aa (?x=2) round-robin x 3 reps.
# Analysis: python scripts/px2-pl1-analyze.py <dir>; python scripts/px2-loop-analyze.py <dir>
cd "$(dirname "$0")/../../.."
SHA=${1:-unknown}; D=research/chatgpt/data/PX4-plant-cost
for S in planted54:research/perf/px2/planted-pl1-scene.json lotus31:research/perf/px2/gate-scenes/lotus-31.json mixed8:research/perf/px2/gate-scenes/hornwort-8.json; do
  N=${S%%:*}; F=${S#*:}
  node scripts/px2-pl1.mjs --dist dist-px4 --src-sha $SHA --scene $F --reps 2 --order off,trim,tier,tier,trim,off --frames 600 --out $D/gpu-$N >> "${TEMP:-/tmp}/px4-gpu.log" 2>&1
done
node scripts/po1-bench.mjs --plan research/perf/px4/plan-loop.json --dir $D/loop --reps 3 --order round --pin --vsync --dur 20 --warm 6 >> "${TEMP:-/tmp}/px4-loop.log" 2>&1
echo done > "${TEMP:-/tmp}/px4.done"
