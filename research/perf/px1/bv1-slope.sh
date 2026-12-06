#!/bin/bash
# PX1: pandacory fixed overhead and per-cory slope on a production build: planted + 0 / 4 / 8 added panda corys (research/perf/px1/scenes/planted-c{0,4,8}.json), block-alternating A/B (scripts/px1-block-ab.mjs),
# A = ?bhsp=none, B = ?bhsp=pandacory, 3 fresh pinned browsers x 12 cycles x 60 frames. Needs dist-px1. Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
OUT=research/chatgpt/data/PX1-bv1-settle
for c in 0 4 8; do
  node scripts/px1-block-ab.mjs --dist dist-px1 --scene research/perf/px1/scenes/planted-c$c.json --base '?x=1' --a '&bhsp=none' --b '&bhsp=pandacory' --cycles 12 --block 60 --settle 20 --runs 3 --out $OUT/planted-c$c > /tmp/px1-bv1-slope-c$c.log 2>&1
done
