#!/bin/bash
# PO1 (R300): where does the GPU/CPU time go? Alternating-frame hide-bucket test (perf-harness.mjs, pinned cores, clock frozen) on
# pinned main. Per scene, per category: A = everything visible, B = category hidden; ms saved = A - B (paired, same frame order).
# Also an A/A control per scene. Categories are the inventory's: plants, fish, grains (instanced gravel/sand scatter), cached (cached shader meshes).
# usage: bash scripts/po1-hide.sh <outdir> [rounds] [pairs]
OUT=${1:-research/perf/po1/hide}; ROUNDS=${2:-3}; PAIRS=${3:-60}
J="const C=window.__C??=(()=>{const c={plants:[],fish:[],grains:[],cached:[]};v.vps[0].scene.traverse(o=>{if(!o.isMesh)return;const m=Array.isArray(o.material)?o.material[0]:o.material,u=(m&&m.userData)||{},ou=o.userData;if(u.plantClip||o.geometry.attributes.aGrow)c.plants.push(o);else if(u.fish||u.fishCard||ou.swimmer||ou.roam)c.fish.push(o);else if(ou.grains&&o.isInstancedMesh)c.grains.push(o);else if(u.cached)c.cached.push(o);});return c;})();"
ALL="v.swim=true;v.swimAuto=false;v.sway=true;${J}Object.values(C).flat().forEach(m=>m.visible=true);"
for S in stress=research/perf/stress-scene.json planted=src/examples/planted.json blackwater=src/examples/ss2-blackwater.json; do
  N=${S%%=*}; P=${S#*=}
  for K in none plants fish grains cached; do
    if [ $K = none ]; then B="$ALL"; else B="${ALL}C.$K.forEach(m=>m.visible=false);"; fi
    echo "== $N $K"; node scripts/perf-harness.mjs --dist dist-perf-base --view $P --cond idle-pinned --rounds $ROUNDS --pairs $PAIRS --warm-s 3 --a "$ALL" --b "$B" --out $OUT/$N-$K 2>&1 | grep -E "^round|FAILED"
  done
done
