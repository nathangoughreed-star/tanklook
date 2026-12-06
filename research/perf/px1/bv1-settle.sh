#!/bin/bash
# PX1: settle the pandacory cost on a production build, bh1 review tank (?scene=bh1), block-alternating A/B (per-frame alternation is invalid for a sim switch).
# A = ?bhsp=none, B = ?bhsp=pandacory; 3 fresh pinned browsers x 20 ABBA/BAAB cycles x 60 measured frames per block (settle 20 dropped); A/A = both none. Needs dist-px1 (VITE_GB_HANDLE=1 npx vite build --outDir dist-px1). Run through scripts/lowprio.ps1.
cd "$(dirname "$0")/../../.."
OUT=research/chatgpt/data/PX1-bv1-settle
node scripts/px1-block-ab.mjs --dist dist-px1 --base '?scene=bh1' --a '&bhsp=none' --b '&bhsp=none' --cycles 20 --block 60 --settle 20 --runs 3 --out $OUT/aa-bh1 > /tmp/px1-bv1-aa.log 2>&1
node scripts/px1-block-ab.mjs --dist dist-px1 --base '?scene=bh1' --a '&bhsp=none' --b '&bhsp=pandacory' --cycles 20 --block 60 --settle 20 --runs 3 --out $OUT/ab-bh1 > /tmp/px1-bv1-ab.log 2>&1
node scripts/px1-block-ab.mjs --dist dist-px1 --base '?scene=bh1' --a '&bhsp=none' --b '&bhsp=pandacory' --cycles 20 --block 60 --settle 20 --runs 3 --out $OUT/ab-bh1-repeat > /tmp/px1-bv1-ab2.log 2>&1
