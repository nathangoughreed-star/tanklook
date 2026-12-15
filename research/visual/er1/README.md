# ER1 room form study (R387; investigation, nothing is a default, nothing queued)
Four fx keys, all default OFF (`noink`, `roomform`, `roomwood`, `roomsoft`; render/fx.ts, labels in fxPrefs.ts). Scenes: `scenes/fig1*.json` (made by `scripts/er1-make-scenes.py`), photo-60t, planted4.
Pictures: `strip-fig1.jpg`, `strip-photo-60t.jpg`, `strip-planted4.jpg`, large pairs `pair-fig1.jpg`, `pair-photo-60t.jpg`. Commands: `. scripts/er1-sets.sh; node scripts/er1-run.mjs scripts/vf-shots.mjs --scenes <scene> --fx "$SETS_ALL" --views front --size 1187x870 --no-numbers --sheet --dir <dir>` (DPR=2 for photo-60t); strips: `scripts/er1-strip.py`.
## Found
- all four together: clearly calmer than shipped on fig1 (no lines, soft floor and wall shadows, quiet wood, gentle window gradient); reads closer to a soft product render.
- noink alone: mushy as expected; black cabinet doors vanish (door seam lines were the only separation). roomform fixes that only partly (doors 1.14x, carcass 0.85x tone).
- roomform: top / left end / front separate, foot and under-top darkening; weaker than a bevel highlight would be.
## Cost (exclusive browser slot + heavy lock, 2026-12-15 15:12-15:15 ET; commit dbad83513 on main 0af21d38e; Intel Arc Pro iGPU, headless Edge d3d11, 1187x870 DPR 1; 24 rounds x 10-frame blocks per set, order alternated, rebuild before each block)
Median GPU ms of A (shipped) and B, paired round delta (B-A) median and p95; "A/A" = shipped against shipped. No other headless browser overlapped (two others ran 15:09-15:10, before this run).
| scene | B | GPU ms A -> B | GPU delta med / p95 | CPU p95 A -> B | CPU delta | draw calls | triangles | build ms |
|---|---|---|---|---|---|---|---|---|
| fig1 | A/A | 4.08 -> 4.29 | 0.35 / 2.16 | 3.6 -> 3.7 | 0.1 | 154 -> 154 | 1177928 | 80.6 -> 80.4 |
| fig1 | noink+roomform | 3.73 -> 4.14 | -0.01 / 1.46 | 3.4 -> 2.4 | -0.9 | 154 -> 85 | +432 | 76.7 -> 77.6 |
| fig1 | all four | 4.68 -> 4.35 | 0.21 / 1.51 | 3.3 -> 2.3 | -0.8 | 154 -> 85 | +2736 (0.2 %) | 81.9 -> 82.0 |
| photo-60t | A/A | 18.6 -> 18.61 | -0.25 / 6.32 | 3.8 -> 3.8 | 0 | 285 -> 285 | 4611021 | 169.6 -> 170.9 |
| photo-60t | noink+roomform | 16.91 -> 16.74 | -0.24 / 6.27 | 3.7 -> 3.0 | -0.5 | 285 -> 188 | +420 | 170.9 -> 170.3 |
| photo-60t | all four | 19.29 -> 20.1 | 0.09 / 23.83 | 3.9 -> 3.1 | -0.4 | 285 -> 188 | +2724 (0.06 %) | 170.2 -> 171.9 |
Reading: every GPU delta is inside the A/A noise (median within +-0.35 ms, p95 spread 2 ms on fig1 and 6+ ms on photo-60t, where this iGPU runs at 17-20 ms). So GPU cost is "not distinguishable from zero", not "measured zero". CPU per frame is lower (about 0.5-0.9 ms, fewer draw objects). Draw calls drop by a third. Build time unchanged. Cold shader link time not measured (no shader change was made).
Bundle (npm run build, dist .js + .css bytes): main 7,294,731 -> branch 7,299,524 (+4,793 B); total dist +4,793 B; "before the first tank" budget 1323 KB of 1350 KB. Raw JSON: data/fig1, data/photo-60t (vf-shots.json), data/bytes-*.txt.
## Flags-off identity vs main (0af21d38e)
fig1: byte-identical PNG (main renderer vs this branch, default fx set). photo-60t: identical in every row outside the tank interior (y 345-702 of 904 differ: fish / plant animation, which also moves between two runs); the room, stand and cabinet pixels are identical. A main-vs-main repeat was not run to put a number on the interior noise.
## Fixes and panels
Reshot on the current code: shots (local, not committed: 14 MB) -> strip-fig1.jpg (all variants), pair-fig1.jpg, pair-photo-60t.jpg (shipped | noink+roomform | all four), pair-fig1-low.jpg (lower angle, longer lens), strip-photo-60t / strip-planted4 (from the earlier run, all four only). Cabinet: doors 1.04x and carcass 0.7x under roomform; door-area brightness is within 3 % of shipped (measured), the carcass frame and the filter bay read darker so the doors show; they still read less crisply than with lines.
## Not done / not proven
- fig1-noperson and fig1-low-noperson scenes were made but not shot. Single-variant strips for photo-60t and planted4 do not exist (only noink+roomform and all four).
- GPU noise on photo-60t is large; a smaller effect than about 1-2 ms cannot be seen. Draw call and CPU drop are solid.
- Some shader error lines (VALIDATE_STATUS false, 1282) appear in timing.log at browser teardown at 15:14:12; the pictures and numbers are unaffected, cause not investigated.
