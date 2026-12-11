#!/bin/bash
# PX6: equal-fidelity perf. Needs dist-px6 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px6). Predeclared plan: research/chatgpt/data/PX6-perf/PREDECLARED.md
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<bash.exe>' research/perf/px6/run-all.sh <src-sha>
cd "$(dirname "$0")/../../.."
SHA=${1:-unknown}; D=research/chatgpt/data/PX6-perf; L="${TEMP:-/tmp}/px6.log"
for S in planted54:research/perf/px2/planted-pl1-scene.json lotus31:research/perf/px2/gate-scenes/lotus-31.json mixed8:research/perf/px2/gate-scenes/hornwort-8.json; do
  N=${S%%:*}; F=${S#*:}
  node scripts/px4-stills.mjs --dist dist-px6 --src-sha $SHA --scene $F --name $N --out research/screens/PX6 --modes full,trim,tier >> $L 2>&1
  node scripts/px4-stills.mjs --dist dist-px6 --src-sha $SHA --scene $F --name $N-ctl --out research/screens/PX6 --modes full >> $L 2>&1
done
for S in planted54:research/perf/px2/planted-pl1-scene.json lotus31:research/perf/px2/gate-scenes/lotus-31.json mixed8:research/perf/px2/gate-scenes/hornwort-8.json; do
  N=${S%%:*}; F=${S#*:}
  node scripts/px2-pl1.mjs --dist dist-px6 --src-sha $SHA --scene $F --reps 3 --order full,trim,tier,tier,trim,full --frames 600 --out $D/gpu-$N >> $L 2>&1
done
node scripts/po1-bench.mjs --plan research/perf/px6/plan-loop.json --dir $D/loop --reps 3 --order ABBA --pin --vsync --dur 20 --warm 6 >> $L 2>&1
echo done > "${TEMP:-/tmp}/px6.done"
