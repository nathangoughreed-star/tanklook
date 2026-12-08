#!/bin/bash
# PL3 R331: plant vertex inventory in four orders, ?pl1 PL2 count gate vs PL3 tiers vs full detail vs flag off, lotus-31 and hornwort-22.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/pl3/orders.sh     (env DIST, SRC_SHA, SCENES)
cd "$(dirname "$0")/../../.."
DIST="${DIST:-dist-pl3}"; SRC_SHA="${SRC_SHA:-unknown}"; T="${TEMP:-/tmp}"
for sc in ${SCENES:-lotus-31 hornwort-22}; do
  node scripts/pl3-orders.mjs --dist "$DIST" --src-sha "$SRC_SHA" --scene research/perf/px2/gate-scenes/$sc.json --out research/chatgpt/data/PL3-pl1-deterministic/$sc --shots "$T/pl3-shots/$sc" >> "$T/pl3-orders.log" 2>&1
done
echo done > "$T/pl3-orders.done"
