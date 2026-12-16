#!/bin/bash
# ER1 (R387 C): the look checks. Usage: er1-c.sh <outdir> [extra vf-shots args]   (run through scripts/er1-run.mjs --exclusive? no: one browser slot)
# old = the four off; four = the defaults. Close-ups are 'at:x/y/d/zoom/az/el/dist' (mm).
cd "$(dirname "$0")/.."; O=$1; shift; S=research/visual/er1/scenes; V=research/visual/vf0/scenes; OLD="+-noink,-roomform,-roomwood,-roomsoft"
run() { node scripts/er1-run.mjs scripts/vf-shots.mjs --scenes "$1" --fx "old@$OLD;four@default" --views "$2" --no-numbers --ready-retries 3 --dir $O "${@:3}"; }
run $S/c-roman.json   "front,at:560/-330/0/1.1/-28/6/2500" "$@"
run $S/c-empress.json "front,at:610/-330/0/1.2/-24/6/2700" "$@"
run $S/planted4-dark.json "front,at:610/-330/0/1.6/-22/6/2800" "$@"
run $V/nano.json      "front,at:225/-330/0/1.7/-22/6/2800" "$@"
run $V/reef.json      "front,at:610/-330/0/1.4/-28/6/2800" "$@"
run $S/c-corner.json  "front" "$@"
run $S/c-leftwall.json "front" "$@"
