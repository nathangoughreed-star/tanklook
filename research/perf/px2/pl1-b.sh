#!/bin/bash
# PX2 item B (ChatGPT comments 7488310408): ?pl1 comparison with a drained GPU-query queue and coverage per page, preceded by an identical-page A/A.
#   1. A/A: 2 reps x off,off,off,off (8 identical pages): the page-to-page floor of every metric, with coverage.
#   2. Comparison: 3 reps x off,def,full,full,def,off (18 pages), same scene and method as the earlier ?pl1 runs.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/pl1-b.sh
# Needs dist-trim (VITE_GB_HANDLE=1 npx vite build --outDir dist-trim at the SHA given below). SRC_SHA = the source SHA that dist was built from.
cd "$(dirname "$0")/../../.."
SRC_SHA="${SRC_SHA:-adfd5d6a44ca69bc363998d32b6cd4e6cbe9de20}"
T="${TEMP:-/tmp}"
node scripts/px2-pl1.mjs --dist dist-trim --src-sha "$SRC_SHA" --reps 2 --order off,off,off,off --frames 600 --out research/chatgpt/data/PX2-pl1-aa > "$T/px2-pl1-aa.log" 2>&1
node scripts/px2-pl1.mjs --dist dist-trim --src-sha "$SRC_SHA" --reps 3 --order off,def,full,full,def,off --frames 600 --out research/chatgpt/data/PX2-pl1-trim2 > "$T/px2-pl1-trim2.log" 2>&1
echo done > "$T/px2-pl1-b.done"
