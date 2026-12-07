#!/bin/bash
# PX2 (R295): run the real-renderer transmission guard on the fixed build (must pass) and on the unfixed control (must FAIL the texture-flatness checks: the guard's own sensitivity test).
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/transmission-guard.sh
# Needs dist-fix and CONTROL=<unfixed dist>, both VITE_GB_HANDLE=1 production builds.
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX2-transmission-fix
T="${TEMP:-/tmp}"
mkdir -p $D
node scripts/transmission-guard.mjs --dist dist-fix --out $D/guard-fixed.json > "$T/px2-guard-fixed.log" 2>&1; echo "fixed exit $?" >> "$T/px2-guard-fixed.log"
node scripts/transmission-guard.mjs --dist "${CONTROL:-dist-control}" --out $D/guard-control.json > "$T/px2-guard-control.log" 2>&1; echo "control exit $?" >> "$T/px2-guard-control.log"
cp "$T/px2-guard-fixed.log" $D/guard-fixed.log; cp "$T/px2-guard-control.log" $D/guard-control.log
echo done > "$T/px2-guard.done"
