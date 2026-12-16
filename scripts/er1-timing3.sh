#!/bin/bash
# ER1: fig1 final timing only (the first fig1 run in timing2 drew a blank scene: 0 calls)
cd "$(dirname "$0")/.."; E=research/visual/er1; OFF="+-noink,-roomform,-roomwood,-roomsoft"
node scripts/vf-shots.mjs --scenes $E/scenes/fig1.json --fx "off@$OFF;AA@$OFF;all4@default" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir $E/data2/fig1-rerun || exit 1
