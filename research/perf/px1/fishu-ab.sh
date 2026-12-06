#!/bin/bash
# PX1 option A (?po1=fishu): alternating-frame A/B in one page, A = flag off, B = flag on (window.__fishuSet), 3 fresh-browser runs x 200 pairs per scene,
# plus an A/A (both off) noise run on planted and a run with all four AX1 flags loaded. Needs dist-px1 built from this branch
# (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1). Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
OUT=research/chatgpt/data/PX1-fishu
BASE='v.swim=true; v.swimAuto=false; v.sway=true;'
OFF="$BASE window.__fishuSet(false);"; ON="$BASE window.__fishuSet(true);"
for view in planted ss2-blackwater research/perf/stress-scene.json; do n=$(basename $view .json)
  node scripts/perf-harness.mjs --dist dist-px1 --view $view --query '?po1=fishu' --cond idle-pinned --rounds 3 --pairs 200 --a "$OFF" --b "$ON" --out $OUT/ab-$n > /tmp/px1-fishu-ab-$n.log 2>&1
done
node scripts/perf-harness.mjs --dist dist-px1 --view planted --query '?po1=fishu' --cond idle-pinned --rounds 3 --pairs 200 --a "$OFF" --b "$OFF" --out $OUT/aa-planted > /tmp/px1-fishu-aa.log 2>&1
node scripts/perf-harness.mjs --dist dist-px1 --view planted --query '?po1=fishu&breathe=1&finart=1&lips=1&strike=1' --cond idle-pinned --rounds 3 --pairs 200 --a "$OFF" --b "$ON" --out $OUT/ab-planted-ax1flags > /tmp/px1-fishu-ab-flags.log 2>&1
