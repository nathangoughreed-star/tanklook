#!/bin/bash
# PX2 (R295): pixel parity of the frosted-film transmission fix on iwagumi (frosted background): fresh load vs after planted <-> iwagumi rebuilds, on the fixed build and on the unfixed control build.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/frost-parity.sh
# Needs dist-fix (fixed) and a control dist built from main before the fix (CONTROL=<path>, default dist-control); both with VITE_GB_HANDLE=1.
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-transmission-fix
mkdir -p $D
node scripts/px2-frost-parity.mjs --dist dist-fix --scenes planted,iwagumi --out $D/parity-fixed.json --dump "${TEMP:-/tmp}/px2-frost-fixed" > "${TEMP:-/tmp}/px2-parity-fixed.log" 2>&1
node scripts/px2-frost-parity.mjs --dist "${CONTROL:-dist-control}" --scenes planted,iwagumi --out $D/parity-control.json --dump "${TEMP:-/tmp}/px2-frost-control" > "${TEMP:-/tmp}/px2-parity-control.log" 2>&1
python scripts/px2-frost-diff.py "${TEMP:-/tmp}/px2-frost-fixed" "${TEMP:-/tmp}/px2-frost-control" > $D/frost-diff.txt 2>&1
echo done > "${TEMP:-/tmp}/px2-parity.done"
