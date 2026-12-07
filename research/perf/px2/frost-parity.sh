#!/bin/bash
# PX2 (R295): matched same-stage pixel parity of the frosted-film transmission fix on iwagumi (frosted background). Two independent runs per build (A/A across page loads) on the fixed build and on the
# unfixed control; each run captures stage A (fresh load) and stage B (after planted <-> iwagumi rebuilds). scripts/px2-frost-diff.py compares every pair at the SAME stage.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/frost-parity.sh
# Needs dist-fix (fixed) and a control dist built from main before the fix (CONTROL=<path>, default dist-control); both with VITE_GB_HANDLE=1.
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-transmission-fix
T="${TEMP:-/tmp}"
mkdir -p $D
for N in 1 2; do
  node scripts/px2-frost-parity.mjs --dist dist-fix --scenes planted,iwagumi --out $D/parity-fixed$N.json --dump "$T/px2-frost-fixed$N" > "$T/px2-parity-fixed$N.log" 2>&1
  node scripts/px2-frost-parity.mjs --dist "${CONTROL:-dist-control}" --scenes planted,iwagumi --out $D/parity-control$N.json --dump "$T/px2-frost-control$N" > "$T/px2-parity-control$N.log" 2>&1
done
python scripts/px2-frost-diff.py f1="$T/px2-frost-fixed1" f2="$T/px2-frost-fixed2" c1="$T/px2-frost-control1" c2="$T/px2-frost-control2" > $D/frost-diff.txt 2>&1
echo done > "$T/px2-parity.done"
