#!/bin/bash
# PX2: ?pl1 re-measure with PL2's cost trim (commit adfd5d6a4: ?pl1d detail knob, default 0.4). Three flag states on the same planted scene as the first ?pl1 run (research/perf/px2/planted-pl1-scene.json):
#   off (no flag), def (?pl1=all, the trimmed default), full (?pl1=all&pl1d=1, the first-look detail), fresh pages in palindrome order off,def,full,full,def,off x 3 reps (ABBA extended).
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/pl1-trim.sh
# Needs dist-trim (VITE_GB_HANDLE=1 npx vite build --outDir dist-trim on adfd5d6a4). Analysis: python scripts/px2-pl1-analyze.py research/chatgpt/data/PX2-pl1-trim
cd "$(dirname "$0")/../../.."
node scripts/px2-pl1.mjs --dist dist-trim --reps 3 --order off,def,full,full,def,off --frames 600 --out research/chatgpt/data/PX2-pl1-trim > "${TEMP:-/tmp}/px2-pl1-trim.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-pl1-trim.done"
