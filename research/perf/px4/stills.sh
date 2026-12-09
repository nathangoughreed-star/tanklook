#!/bin/bash
# PX4: same-scene stills off / trim / tier, then python scripts/px4-compose.py research/screens/PX4
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px4/stills.sh <src-sha>
cd "$(dirname "$0")/../../.."
SHA=${1:-unknown}
for S in planted54:research/perf/px2/planted-pl1-scene.json lotus31:research/perf/px2/gate-scenes/lotus-31.json mixed8:research/perf/px2/gate-scenes/hornwort-8.json; do
  node scripts/px4-stills.mjs --dist dist-px4 --src-sha $SHA --scene ${S#*:} --name ${S%%:*} --out research/screens/PX4
done
