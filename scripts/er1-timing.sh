#!/bin/bash
# ER1 timing only (run: node scripts/er1-run.mjs --exclusive --lowprio bash scripts/er1-timing.sh). Rounds of 10-frame blocks, A/A included.
cd "$(dirname "$0")/.."; . scripts/er1-sets.sh; E=research/visual/er1
SETS="shipped@$D;AA@$D;ink0+form@$D,noink,roomform;all4@$D,noink,roomform,roomwood,roomsoft"
node scripts/vf-shots.mjs --scenes $E/scenes/fig1.json --fx "$SETS" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir $E/data/fig1 || exit 1
node scripts/vf-shots.mjs --scenes photo-60t --fx "$SETS" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir $E/data/photo-60t || exit 1
