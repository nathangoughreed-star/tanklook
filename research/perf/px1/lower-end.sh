#!/bin/bash
# PX1 objective 4: lower-end hardware PROXY (until Nathan answers R329's tier question): DPR 2 and a 4x CPU throttle (CDP Emulation.setCPUThrottlingRate; the GPU is the same iGPU).
# Per scene: A = ?po1=fishu off, B = on, alternating frames, 2 fresh-browser runs x 100 pairs, 1050x850 at DPR 2. The CPU p50 of A is the lower-end profile; A vs B is option A's value on a weak CPU.
# Also one DPR 2 / no throttle run per scene (--throttle 1) so the DPR effect is separable from the throttle. Needs dist-px1. Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
OUT=research/chatgpt/data/PX1-lower-end
BASE='v.swim=true; v.swimAuto=false; v.sway=true;'
OFF="$BASE window.__fishuSet(false);"; ON="$BASE window.__fishuSet(true);"
for view in planted ss2-blackwater research/perf/stress-scene.json; do n=$(basename $view .json)
  node scripts/perf-harness.mjs --dist dist-px1 --view $view --query '?po1=fishu' --dpr 2 --throttle 4 --cond idle-pinned --rounds 2 --pairs 100 --a "$OFF" --b "$ON" --out $OUT/dpr2-thr4-$n > /tmp/px1-le-$n.log 2>&1
  node scripts/perf-harness.mjs --dist dist-px1 --view $view --query '?po1=fishu' --dpr 2 --throttle 1 --cond idle-pinned --rounds 2 --pairs 100 --a "$OFF" --b "$ON" --out $OUT/dpr2-thr1-$n > /tmp/px1-le1-$n.log 2>&1
done
