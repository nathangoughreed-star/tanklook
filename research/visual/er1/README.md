# ER1 room form study (R387; investigation, nothing is a default, nothing queued)
Four fx keys, all default OFF (`noink`, `roomform`, `roomwood`, `roomsoft`; render/fx.ts, labels in fxPrefs.ts). Scenes: `scenes/fig1*.json` (made by `scripts/er1-make-scenes.py`), photo-60t, planted4.
Pictures: `strip-fig1.jpg`, `strip-photo-60t.jpg`, `strip-planted4.jpg`, large pairs `pair-fig1.jpg`, `pair-photo-60t.jpg`. Commands: `. scripts/er1-sets.sh; node scripts/er1-run.mjs scripts/vf-shots.mjs --scenes <scene> --fx "$SETS_ALL" --views front --size 1187x870 --no-numbers --sheet --dir <dir>` (DPR=2 for photo-60t); strips: `scripts/er1-strip.py`.
## Found
- all four together: clearly calmer than shipped on fig1 (no lines, soft floor and wall shadows, quiet wood, gentle window gradient); reads closer to a soft product render.
- noink alone: mushy as expected; black cabinet doors vanish (door seam lines were the only separation). roomform fixes that only partly (doors 1.14x, carcass 0.85x tone).
- roomform: top / left end / front separate, foot and under-top darkening; weaker than a bevel highlight would be.
## Not done / not established
- NO timing (GPU/CPU/A-A): the exclusive browser slot was never free (slot 1 held by C42-r388, slot 2 holds a stale 2026-12-13 GC1 lock I did not own). `abBlocks` mode in vf-shots.mjs (`--blocks`) is written but never run.
- Pixel-identity of flags-off vs main: NOT proven (not run). Single-variant fig1 pictures are from an earlier iteration than shipped / all4.
- camera variants (fig1-low, noperson) scenes exist but were not shot. Draw calls / triangles / build time / bundle bytes not measured.
