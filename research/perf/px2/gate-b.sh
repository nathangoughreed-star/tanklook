#!/bin/bash
# PX2 R331: ?pl1 plant-count gate (PL2, 4568c8c74) cost: gated (?pl1=all) vs ungated (?pl1=all&pl1g=0) vs flag off, balanced palindrome order per rep (off,gate,nogate,nogate,gate,off), 2 reps = 12 pages per scene,
# same-condition A/A pairs inside every rep, drained GPU timer queries, machine load recorded per page.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<path to bash.exe>' research/perf/px2/gate-b.sh
# Needs DIST (VITE_GB_HANDLE=1 build of the gate commit) and SRC_SHA (default a761d3dc6d22dd09f30d38b545c1ae83413c8b6b = ready/worktree-agent-a4dc6ee14b6ba5ad8-a761d3dc6, main + PL2's 4568c8c74).
# Scenes: research/perf/px2/gate-scenes (python research/perf/px2/make-gate-scenes.py) and the 54-plant planted scene. Analysis: python scripts/px2-pl1-analyze.py <dir>
cd "$(dirname "$0")/../../.."
DIST="${DIST:-dist-gate}"
SRC_SHA="${SRC_SHA:-a761d3dc6d22dd09f30d38b545c1ae83413c8b6b}"
T="${TEMP:-/tmp}"
D=research/chatgpt/data/PX2-pl1-gate
mkdir -p $D
for sc in ${SCENES:-lotus-8 lotus-14 lotus-22 lotus-31 hornwort-8 hornwort-14 hornwort-22 hornwort-31 planted-54}; do
  if [ "$sc" = planted-54 ]; then S=research/perf/px2/planted-pl1-scene.json; else S=research/perf/px2/gate-scenes/$sc.json; fi
  node scripts/px2-pl1.mjs --dist "$DIST" --src-sha "$SRC_SHA" --scene "$S" --reps 2 --order off,gate,nogate,nogate,gate,off --frames 600 --out $D/$sc >> "$T/px2-gate.log" 2>&1
done
echo done > "$T/px2-gate.done"
