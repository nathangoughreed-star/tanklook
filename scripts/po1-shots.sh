#!/bin/bash
# PO1: paired stills (normal and close-up camera) of control vs unicache / grain8 / shadows-off, planted and blackwater.
for S in planted ss2-blackwater; do for V in normal close; do
  export PO1_SET=""; [ $V = close ] && export PO1_SET="__gb.store.cam(c=>{c.zoom=3;c.el=30;}); 1"
  node scripts/po1-pixels.mjs --dist dist-po1 --scene src/examples/$S.json --queries "?x=1,?po1=unicache,?po1=grain8,?fx=-shadows" --name $S-$V --dir research/perf/po1/pixels 2>&1 | cut -c1-700
done; done
