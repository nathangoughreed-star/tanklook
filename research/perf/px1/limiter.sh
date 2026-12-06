#!/bin/bash
# PX1 objective 3: per-scene CPU/GPU limiter table. Alternating frames in one page (scripts/perf-harness.mjs): A = everything shown, B = one bucket hidden.
# Buckets (the same material flags as scripts/perf-baseline.mjs): fish (material flag fish / fishCard / perFish), plants (plantClip), other (everything else drawn: glass, substrate, rocks, water, room, post meshes), all = the three hidden.
# The saving of hiding a bucket = A - B, CPU (submit) and GPU (timer). Needs dist-px1 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1). Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
OUT=research/chatgpt/data/PX1-limiter
BASE='v.swim=true; v.swimAuto=false; v.sway=true;'
H="const L=v.__lim??=(()=>{const FL=['plantClip','fish','fishCard','solid','frost','sub','room','card','post','plain','glow'],ms=[];for(const vp of v.active)vp.scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&o.material&&o.visible)ms.push(o)});const g={fish:[],plants:[],other:[]};for(const o of ms){const m=[].concat(o.material)[0],u=m.userData??{},k=FL.filter(x=>u[x]).join('+');(/fish/.test(k)||u.perFish?g.fish:/plantClip/.test(k)?g.plants:g.other).push(o)}g.all=[...g.fish,...g.plants,...g.other];return g})();"
SHOW="$BASE $H for(const o of L.all)o.visible=true;"
for view in planted ss2-blackwater research/perf/stress-scene.json; do n=$(basename $view .json)
  for b in fish plants other all; do
    node scripts/perf-harness.mjs --dist dist-px1 --view $view --cond idle-pinned --rounds 2 --pairs 120 --a "$SHOW" --b "$BASE $H for(const o of L.all)o.visible=true; for(const o of L.$b)o.visible=false;" --out $OUT/$n-hide-$b > /tmp/px1-lim-$n-$b.log 2>&1
  done
done
