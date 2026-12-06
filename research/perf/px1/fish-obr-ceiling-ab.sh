#!/bin/bash
# PX1: ceiling of the per-mesh JS in hookCalm's onBeforeRender (mouthDraw + ~25 uniform writes, run once per fish MESH, about 11 times per fish per frame).
# A = every fish mesh's onBeforeRender replaced by a no-op (pixel-wrong, stale uniforms: an UPPER BOUND, never a candidate), B = the real hook restored. Alternating frames in one page.
# Needs dist-px1 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1). Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
OUT=research/chatgpt/data/PX1-fish-cpu
BASE='v.swim=true; v.swimAuto=false; v.sway=true;'
A="$BASE if(!v.__obr){v.__obr=new Map();for(const d of v.drifters)d.traverse(o=>{if(o.isMesh&&o.onBeforeRender&&o.material&&o.material.userData&&o.material.userData.perFish)v.__obr.set(o,o.onBeforeRender)});} for(const [o] of v.__obr) o.onBeforeRender=()=>{};"
B="$BASE if(v.__obr) for(const [o,f] of v.__obr) o.onBeforeRender=f;"
for view in planted ss2-blackwater research/perf/stress-scene.json; do
  n=$(basename $view .json)
  node scripts/perf-harness.mjs --dist dist-px1 --view $view --cond idle-pinned --rounds 3 --pairs 200 --a "$A" --b "$B" --out $OUT/obr-$n > /tmp/px1-obr-$n.log 2>&1
done
