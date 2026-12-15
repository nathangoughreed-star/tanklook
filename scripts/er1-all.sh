#!/bin/bash
# ER1 evidence run (one browser slot + heavy lock held by scripts/er1-run.mjs --lowprio). Output under research/visual/er1/.
cd "$(dirname "$0")/.."; . scripts/er1-sets.sh
E=research/visual/er1; MAIN="${ER1_MAIN:?main worktree}"; mkdir -p $E/shots $E/data $E/idmain
V="--views front --size 1187x870 --no-numbers"
# 1. current-code pictures: fig1 (all sets), fig1-low (shipped, all4)
node scripts/vf-shots.mjs --scenes $E/scenes/fig1.json --fx "$SETS_ALL" $V --dir $E/shots || exit 1
node scripts/vf-shots.mjs --scenes $E/scenes/fig1-low.json --fx "shipped@$D;all4@$D,noink,roomform,roomwood,roomsoft" $V --dir $E/shots || exit 1
DPR=2 node scripts/vf-shots.mjs --scenes photo-60t --fx "shipped@$D;ink0+form@$D,noink,roomform;all4@$D,noink,roomform,roomwood,roomsoft" $V --dir $E/shots || exit 1
# 2. flags-off identity: main's own renderer, same scenes (absolute scene paths), default set
ROOT="$(pwd)"
( cd "$MAIN" && node "$ROOT/scripts/vf-shots.mjs" --scenes "$ROOT/$E/scenes/fig1.json" --fx "$D" $V --dir "$ROOT/$E/idmain" ) || exit 1
( cd "$MAIN" && DPR=2 node "$ROOT/scripts/vf-shots.mjs" --scenes "$ROOT/research/visual/vf0/scenes/photo-60t.json" --fx "$D" $V --dir "$ROOT/$E/idmain" ) || exit 1
# 3. timing, build-time A/B in blocks (A = shipped; AA = shipped again; the A/A noise)
for s in fig1; do node scripts/vf-shots.mjs --scenes $E/scenes/$s.json --fx "shipped@$D;AA@$D;ink0+form@$D,noink,roomform;all4@$D,noink,roomform,roomwood,roomsoft" --no-shots --blocks --pairs 20 --block 10 --size 1187x870 --dir $E/data/$s || exit 1; done
node scripts/vf-shots.mjs --scenes photo-60t --fx "shipped@$D;AA@$D;ink0+form@$D,noink,roomform;all4@$D,noink,roomform,roomwood,roomsoft" --no-shots --blocks --pairs 20 --block 10 --size 1187x870 --dir $E/data/photo-60t || exit 1
