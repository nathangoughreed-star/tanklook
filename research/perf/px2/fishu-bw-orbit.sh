#!/bin/bash
# PX2: follow-up to fishu-validation.sh. Blackwater orbit showed a same-sign fishu cost (CPU +0.3..+3.1 ms, 3/3 reps) that the adaptive-resolution governor confounds (pixel ratio differed between pairs)
# and that had no A/A. This adds an A/A and a FIXED-quality pair (adaptive off), 5 reps, round-robin, same settings as the main loop run. Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
D=research/chatgpt/data/PX1-fishu-validation
node scripts/po1-bench.mjs --plan research/perf/px2/plan-fishu-bw-orbit.json --dir $D/loop-bw-orbit --reps 5 --order round --pin --vsync --dur 20 --warm 6 > "${TEMP:-/tmp}/px2-fishu-bw.log" 2>&1
echo done > "${TEMP:-/tmp}/px2-fishu-bw.done"
