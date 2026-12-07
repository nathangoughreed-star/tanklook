#!/bin/bash
# PX2: iwagumi alone adds +1 texture per rotation cycle. Which part? Rotate planted + (iwagumi without stones) and planted + (iwagumi without plants), 8 cycles each, production build.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/rotate-iso2.sh
# Variant scenes are made by research/perf/px2/make-iwagumi-variants.py into research/perf/px2/. Needs dist-px2.
cd "$(dirname "$0")/../../.."
python research/perf/px2/make-iwagumi-variants.py
for S in iwagumi-nostones iwagumi-noplants; do
  node scripts/px2-rotate.mjs --dist dist-px2 --cycles 8 --scenes planted,research/perf/px2/$S.json --out research/chatgpt/data/PX2-rotate/rotate-iso-$S.json > "${TEMP:-/tmp}/px2-rotate-iso-$S.log" 2>&1
done
echo done > "${TEMP:-/tmp}/px2-rotate-iso2.done"
