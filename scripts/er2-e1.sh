#!/bin/bash
# ER2 experiment E1 (research/programs/env-realism-2/E1-design.md): the room-shading arm A/B on the locked scenes.
# DO NOT RUN while another lane holds the GPU (C44 gates it). Usage (one mode per call):
#   bash scripts/er2-e1.sh shots    # pictures: 6 sets x (fig1, photo-60t), front view, caustic clock 7.3 s
#   bash scripts/er2-e1.sh time     # GPU / CPU / calls: rounds of 10-frame blocks per set, A/A control, rebuild between blocks
#   bash scripts/er2-e1.sh cold     # cold first frame (program link) per arm, one `npm run build` dist, fresh profile per load
# Heavy renders go through scripts/lowprio.ps1 (house rule); this wrapper calls it for each node job.
cd "$(dirname "$0")/.." || exit 1
E=research/visual/er2-e1; F=research/visual/er1/scenes/fig1.json; P=research/visual/vf0/scenes/photo-60t.json
# label@spec ; specs are parsed over the shipped defaults (render/fx.ts): A = what ships, B = dedicated room shader, C = room-only MeshStandardMaterial, +bev = small bevels
SETS="A@default;B@+roomshader;C@+roomstd;Abev@+roombevel;Bbev@+roomshader,roombevel;Cbev@+roomstd,roombevel"
TSETS="A@default;AA@default;B@+roomshader;C@+roomstd;Abev@+roombevel;Bbev@+roomshader,roombevel;Cbev@+roomstd,roombevel"
LP="powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1"
case "$1" in
  shots) $LP node scripts/vf-shots.mjs --scenes $F,$P --fx "$SETS" --views front --no-numbers --size 1187x870 --times 7.3 --sheet --dir $E/shots ;;
  time)  for S in $F $P; do $LP node scripts/vf-shots.mjs --scenes $S --fx "$TSETS" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir $E/time-$(basename $S .json) || exit 1; done ;;
  cold)  # (not through lowprio: its param binder reads --out as -OutVariable)
         [ -d dist ] || { echo "run npm run build first (background it)"; exit 1; }
         node scripts/cold-ab.mjs --dirs "A=dist,B=dist?fx=roomshader,C=dist?fx=roomstd,Bbev=dist?fx=roomshader+roombevel" --views $F,$P --rounds 5 --warm 2 --out $E/cold-ab.json ;;
  *) echo "usage: er2-e1.sh shots|time|cold"; exit 2 ;;
esac
