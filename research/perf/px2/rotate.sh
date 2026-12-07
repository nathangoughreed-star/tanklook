#!/bin/bash
# PX2 objective 4a (rerun): the matched extended rotation only (PF2's six scenes x 12 cycles, production build). One heavy-lock job:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/rotate.sh
# Needs dist-px1 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1).
cd "$(dirname "$0")/../../.."
node scripts/px2-rotate.mjs --dist dist-px1 --cycles 12 --out research/chatgpt/data/PX2-rotate/rotate-pf2-6scenes.json > "${TEMP:-/tmp}/px2-rotate.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-rotate.done"
