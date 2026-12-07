#!/bin/bash
# PX2 R332: live zoom-out / zoom-in visual check of ?detail=1 off vs on (virtual clock, scripted brakes and rest). Raw pages (with crops) go to RAW (scratch); the committed outputs come from the analysis script.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/detail-visual.sh
# Needs DIST (default dist-ax2) and SRC_SHA (default origin/main c9bad7f43). Analysis: python scripts/px2-detail-visual-analyze.py "$RAW" research/chatgpt/data/PX2-detail-visual bw
cd "$(dirname "$0")/../../.."
DIST="${DIST:-dist-ax2}"
SRC_SHA="${SRC_SHA:-c9bad7f431591ce5c80288131506df4c4d941041}"
RAW="${RAW:-${TEMP:-/tmp}/px2-vis-raw}"
mkdir -p "$RAW"
node scripts/px2-detail-visual.mjs --dist "$DIST" --src-sha "$SRC_SHA" --scene "${SCENE:-bw}" --out "$RAW" > "${TEMP:-/tmp}/px2-vis.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-vis.done"
