#!/bin/bash
cd "$(dirname "$0")/.."; . scripts/er1-sets.sh; E=research/visual/er1
node scripts/er1-run.mjs scripts/vf-shots.mjs --scenes $E/scenes/fig1-low.json --fx "shipped@$D;all4@$D,noink,roomform,roomwood,roomsoft" --views front --size 1187x870 --no-numbers --dir $E/shots || exit 1
npm run build > $E/work/build-mine.log 2>&1; du -sb dist | cut -f1 > $E/data/bytes-mine.txt; find dist -name "*.js" -o -name "*.css" | xargs cat | wc -c >> $E/data/bytes-mine.txt
( cd "$ER1_MAIN" && npm run build > "$OLDPWD/$E/work/build-main.log" 2>&1; du -sb dist | cut -f1; find dist -name "*.js" -o -name "*.css" | xargs cat | wc -c ) > $E/data/bytes-main.txt
echo REST DONE
