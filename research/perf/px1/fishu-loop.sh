#!/bin/bash
# PX1: option A (?po1=fishu) in the NORMAL loop (adaptive resolution on, the app's own redraw loop, vsync on = presented pacing): fresh page per run, order counterbalanced round-robin,
# 3 reps, 20 s measured after 6 s warm-up, pinned cores, orbit (camera moving) and swim (settled-but-alive), off vs on, AX1 flags loaded off vs on, and an A/A (?x=2) on planted. Needs dist-px1. Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
node scripts/po1-bench.mjs --plan research/perf/px1/plan-fishu-loop.json --dir research/chatgpt/data/PX1-fishu/loop --reps 3 --order round --pin --vsync --dur 20 --warm 6 > /tmp/px1-fishu-loop.log 2>&1
