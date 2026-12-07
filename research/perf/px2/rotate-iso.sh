#!/bin/bash
# PX2: which scene creates the +1 texture per rotation cycle? Rotate planted + ONE other PF2 scene for 8 cycles each (production build) and read the texture count per cycle.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/rotate-iso.sh
# Needs dist-px2. Output research/chatgpt/data/PX2-rotate/rotate-iso-<scene>.json
cd "$(dirname "$0")/../../.."
for S in iwagumi ss2-blackwater reef ss2-clownnano betta-bowl; do
  node scripts/px2-rotate.mjs --dist dist-px2 --cycles 8 --scenes planted,$S --out research/chatgpt/data/PX2-rotate/rotate-iso-$S.json > "${TEMP:-/tmp}/px2-rotate-iso-$S.log" 2>&1
done
echo done > "${TEMP:-/tmp}/px2-rotate-iso.done"
