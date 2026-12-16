#!/bin/bash
# ER1 (R387 A): vf-shots scene readiness, N separate runs (fresh process, fresh browser profile each), fig1. Exit code 5 = a readiness failure was counted. Usage: er1-ready10.sh [outdir] [extra vf-shots args]
cd "$(dirname "$0")/.."; O=${1:-research/visual/er1/ready}; shift; mkdir -p $O; : > $O/ready10.log
for i in 1 2 3 4 5 6 7 8 9 10; do
  node scripts/er1-run.mjs scripts/vf-shots.mjs --scenes research/visual/er1/scenes/fig1.json --fx default --views front --no-numbers --dir $O/run$i "$@" >> $O/ready10.log 2>&1; echo "run $i exit $?" >> $O/ready10.log
done
