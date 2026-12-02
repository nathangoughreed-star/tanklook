#!/bin/bash
# RV1: render each flag off/on from the VR0 saved scenes (dev server at $1, default 5213).
P=${1:-5213}; O=research/visual/rv1/render
node scripts/vr0-shots.mjs url=http://localhost:$P/ ids=02,09 probe=0 views="09:side" out=$O/relief-off
node scripts/vr0-shots.mjs "url=http://localhost:$P/?fx=relief" ids=02,09 probe=0 views="09:side" out=$O/relief-on
node scripts/vr0-shots.mjs url=http://localhost:$P/ ids=04,07 probe=0 out=$O/sheen-off
node scripts/vr0-shots.mjs "url=http://localhost:$P/?fx=sheen" ids=04,07 probe=0 out=$O/sheen-on
echo ALLDONE
