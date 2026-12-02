#!/usr/bin/env bash
# MG3/MG5: run mg3-shots.mjs --stills until EVERY still has the fish in the frame (a run sometimes captured an empty tank on this machine; mg3-shots.mjs now draws a warm-up view first,
# which removed the side-view flake in testing, and this check is the safety net). Usage: mg3-retry.sh <outdir> [ignored] (env as for mg3-shots.mjs)
out=$1
for i in 1 2 3 4 5; do
  node scripts/mg3-shots.mjs --stills --out "$out" 2>&1 | grep -v warning | tail -1
  python scripts/mg3-checkframes.py "$out" && exit 0
  echo "empty frame, retry $i"
done
exit 1
