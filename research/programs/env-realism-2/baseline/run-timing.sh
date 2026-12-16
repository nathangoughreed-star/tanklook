#!/bin/bash
# env-realism-2 baseline: GPU frame cost, alternate-block A/B with rebuild per block (build-time fx need it), A/A included.
# run: node scripts/er1-run.mjs --exclusive --lowprio bash research/programs/env-realism-2/baseline/run-timing.sh
cd "$(dirname "$0")/../../../.."; B=research/programs/env-realism-2/baseline
ROOM="-roomlight,-roomcontact,-roomtex,-sheen,-noink,-roomform,-roomwood,-roomsoft"
SETS="default@default;AA@default;roomoff@+$ROOM;fxnone@none"
declare -A SC=( [fig1]=research/visual/er1/scenes/fig1.json [photo-60t]=photo-60t [betta-bowl]=src/examples/betta-bowl.json [bench-stress]=src/examples/bench-stress.json )
for s in fig1 photo-60t betta-bowl bench-stress; do for i in 1 2 3; do
  node scripts/vf-shots.mjs --scenes ${SC[$s]} --fx "$SETS" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir $B/gpu-$s-run$i || echo "FAIL $s $i" >> $B/FAILED.txt
done; done
echo done > $B/DONE.txt
