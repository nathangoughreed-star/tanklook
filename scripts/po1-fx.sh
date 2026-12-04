#!/bin/bash
# PO1 family C: per-pass GPU/CPU cost of the existing fx switches that change live (uniforms), alternating frames, pinned cores.
# A = all defaults, B = one switch off; ms saved = A - B. usage: bash scripts/po1-fx.sh <outdir> [rounds] [pairs]
OUT=${1:-research/perf/po1/fx}; ROUNDS=${2:-3}; PAIRS=${3:-60}
ALL="v.swim=true;v.swimAuto=false;v.sway=true;__fx.set({caustics:true,shadows:true,mirror:true,absorb:true,depth:true,relief:true,sheen:true,roomlight:true});"
for S in planted=src/examples/planted.json blackwater=src/examples/ss2-blackwater.json; do
  N=${S%%=*}; P=${S#*=}
  for K in none caustics shadows mirror absorb depth relief sheen roomlight; do
    if [ $K = none ]; then B="$ALL"; else B="${ALL}__fx.set({$K:false});"; fi
    echo "== $N $K"; node scripts/perf-harness.mjs --dist dist-perf-base --view $P --cond idle-pinned --rounds $ROUNDS --pairs $PAIRS --warm-s 3 --a "$ALL" --b "$B" --out $OUT/$N-$K 2>&1 | grep -E "^round|FAILED"
  done
done
