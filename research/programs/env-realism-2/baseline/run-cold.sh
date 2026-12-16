#!/bin/bash
# cold link / first frame of the production build in dist/ (npm run build first). run: node scripts/er1-run.mjs --exclusive --lowprio bash research/programs/env-realism-2/baseline/run-cold.sh
cd "$(dirname "$0")/../../../.."; B=research/programs/env-realism-2/baseline
node scripts/cold-ab.mjs --dirs build=dist --views betta-bowl,research/visual/er1/scenes/fig1.json,research/visual/vf0/scenes/photo-60t.json,src/examples/bench-stress.json --rounds 5 --warm 2 --size 1187x870 --out $B/cold-build.json
echo done > $B/DONE-cold.txt
