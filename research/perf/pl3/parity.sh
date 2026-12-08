#!/bin/bash
# PL3 flag-off parity: the same scene, flag off, fresh load, in the base build (origin/main) and the PL3 build, plus a second PL3 run (A/A). Compare: python research/perf/pl3/strip.py parity
cd "$(dirname "$0")/../../.."
T="${TEMP:-/tmp}"; SC=research/perf/px2/gate-scenes/lotus-31.json
for run in "dist-pl3-base base" "dist-pl3 new1" "dist-pl3 new2"; do set -- $run
  node scripts/pl3-orders.mjs --dist $1 --src-sha "${SRC_SHA:-unknown}" --scene $SC --modes off --orders fresh --out research/chatgpt/data/PL3-pl1-deterministic/parity-$2 --shots "$T/pl3-shots/parity-$2" >> "$T/pl3-parity.log" 2>&1
done
echo done > "$T/pl3-parity.done"
