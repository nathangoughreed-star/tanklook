#!/bin/bash
# PX1 cost asks (BV1 ?bhsp=pandacory, AX1 flags). Run through scripts/lowprio.ps1; needs dist-px1 = VITE_GB_HANDLE=1 npx vite build --outDir dist-px1.
# In-page alternating A/B (perf-harness.mjs, one draw per rAF, A and B alternate every frame so other lanes' load cancels):
#   BV1: history.replaceState switches ?bhsp (bhSpecies() reads location.search on every call), 0 / 4 / 8 panda corys added to planted.
#   AX1: the runtime toggles __breatheSet, __finSet, __strikeSet (page loaded with the flag so the shader program matches).
cd "$(dirname "$0")/../../.."
OUT=research/chatgpt/data/PX1-cost-asks
BASE='v.swim=true; v.swimAuto=false; v.sway=true;'
H="node scripts/perf-harness.mjs --dist dist-px1 --cond idle-pinned --rounds 4 --pairs 250"
for n in 0 4 8; do
  $H --view research/perf/px1/scenes/planted-c$n.json --a "$BASE history.replaceState(null,'','?bhsp=none')" --b "$BASE history.replaceState(null,'','?bhsp=pandacory')" --out $OUT/bv1-c$n > /tmp/px1-bv1-c$n.log 2>&1
done
$H --view research/perf/px1/scenes/planted-c8.json --a "$BASE history.replaceState(null,'','?bhsp=none')" --b "$BASE history.replaceState(null,'','?bhsp=none')" --out $OUT/bv1-aa-c8 > /tmp/px1-bv1-aa.log 2>&1
for view in planted ss2-blackwater research/perf/stress-scene.json; do
  n=$(basename $view .json)
  $H --view $view --query '?breathe=1&finart=1&strike=1' --a "$BASE __breatheSet(false);__finSet(false);__strikeSet(false)" --b "$BASE __breatheSet(true);__finSet(false);__strikeSet(false)" --out $OUT/ax1-breathe-$n > /tmp/px1-ax-br-$n.log 2>&1
  $H --view $view --query '?breathe=1&finart=1&strike=1' --a "$BASE __breatheSet(false);__finSet(false);__strikeSet(false)" --b "$BASE __breatheSet(false);__finSet(true);__strikeSet(false)" --out $OUT/ax1-finart-$n > /tmp/px1-ax-fa-$n.log 2>&1
  $H --view $view --query '?breathe=1&finart=1&strike=1' --a "$BASE __breatheSet(false);__finSet(false);__strikeSet(false)" --b "$BASE __breatheSet(false);__finSet(false);__strikeSet(true);if(!(v.__sf>performance.now())){v.__sf=performance.now()+400;__strikeFire()}" --out $OUT/ax1-strikefire-$n > /tmp/px1-ax-sf-$n.log 2>&1
done
