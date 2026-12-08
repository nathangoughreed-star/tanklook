#!/bin/bash
# PX2 R331: pop / hitch check of PL2's ?pl1 plant-count gate: plants added one at a time from 8 to 31 and removed back, gate vs nogate (control) vs off, stills at the steps around the gate thresholds.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/gate-pop.sh
# Needs DIST and SRC_SHA as in gate-b.sh. Raw stills go to RAW (scratch); analysis: python scripts/px2-gate-pop-analyze.py research/chatgpt/data/PX2-pl1-gate-pop/<scene> "$RAW/<scene>"
cd "$(dirname "$0")/../../.."
DIST="${DIST:-dist-gate}"
SRC_SHA="${SRC_SHA:-a761d3dc6d22dd09f30d38b545c1ae83413c8b6b}"
T="${TEMP:-/tmp}"
SUF="${SUF:-}"
RAW="${RAW:-$T/px2-gate-pop-raw$SUF}"
for sc in ${SCENES:-lotus-31 hornwort-31}; do
  mkdir -p "$RAW/$sc" research/chatgpt/data/PX2-pl1-gate-pop$SUF/$sc
  node scripts/px2-gate-pop.mjs --dist "$DIST" --src-sha "$SRC_SHA" --scene research/perf/px2/gate-scenes/$sc.json --base 8 --tiny "${TINY:-0}" --mode "${MODE:-steps}" --out research/chatgpt/data/PX2-pl1-gate-pop$SUF/$sc --raw "$RAW/$sc" >> "$T/px2-gate-pop.log" 2>&1
done
echo done > "$T/px2-gate-pop.done"
