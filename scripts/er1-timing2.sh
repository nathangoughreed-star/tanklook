#!/bin/bash
# ER1 final timing (run: node scripts/er1-run.mjs --exclusive --lowprio bash scripts/er1-timing2.sh): defaults-on build; A = four off, AA = four off again, all4 = defaults
cd "$(dirname "$0")/.."; E=research/visual/er1; OFF="+-noink,-roomform,-roomwood,-roomsoft"; mkdir -p $E/data2
SETS="off@$OFF;AA@$OFF;all4@default"
node scripts/vf-shots.mjs --scenes $E/scenes/fig1.json --fx "$SETS" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir $E/data2/fig1 || exit 1
for i in 1 2 3; do node scripts/vf-shots.mjs --scenes photo-60t --fx "$SETS" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir $E/data2/photo-60t-run$i || exit 1; done
