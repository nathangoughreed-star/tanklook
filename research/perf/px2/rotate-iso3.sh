#!/bin/bash
# PX2: stones-only and plants-only iwagumi both still add +1 texture per cycle. Iwagumi differs from the other PF2 scenes in render.bg = frosted and substrate.type = white; test each.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/rotate-iso3.sh
cd "$(dirname "$0")/../../.."
python research/perf/px2/make-iwagumi-variants2.py
for S in iwagumi-bgblack iwagumi-subonyx; do
  node scripts/px2-rotate.mjs --dist dist-px2 --cycles 8 --scenes planted,research/perf/px2/$S.json --out research/chatgpt/data/PX2-rotate/rotate-iso-$S.json > "${TEMP:-/tmp}/px2-rotate-iso-$S.log" 2>&1
done
echo done > "${TEMP:-/tmp}/px2-rotate-iso3.done"
