# ER1 room form: four look changes, now default on the branch (writeup for result review, 2026-12-15)

Lane ER1, branch `er1-room-form` (local; NOT pushed, NOT queued). Review comes before this lands as the default (Nathan, 2026-12-15).

## What was asked
R387 / objective "visual realism": how much of the "fish tank in SketchUp" look of the room, stand and tank goes away with changes that cost about nothing per frame. Four flagged variants, then (after Nathan saw the pictures) make them the default. Nathan's "yes all four" (12-15, on `research/visual/er1/strip-fig1.jpg`, `pair-fig1.jpg`, `pair-photo-60t.jpg`) is approval of the LOOK only. It says nothing about performance or correctness; that is what this review is for. Nothing inside the water changed.

## What changed (src/render)
| fx key | what it does | turn off |
|---|---|---|
| `noink` | no crease lines / silhouette hull on room furniture, skirting, lid; no wall-corner seam; no door seam lines; glass edge lines use an invisible material (`glassLine`). Selection outlines are untouched. | `?fx=-noink` |
| `roomform` | soft daylight form baked into vertex colours at build time (window key from front-left, ceiling fill, warm floor bounce, foot / under-top darkening) in `roomLight.ts roomForm / formColors`; boxes get ONE material instead of six; the wall and floor are coarse grids with vertex colours (floor keeps `parameters.width` 8000 for AR); black-cabinet doors 1.04x, carcass 0.7x so doors read without seam lines. No shader change. | `?fx=-roomform` |
| `roomwood` | lower grain contrast, finer straighter oak grain (rings x2.6), calmer plank seams / gaps on the floor (`woodGrain.ts`, `roomTex.ts`); stand colours unchanged | `?fx=-roomwood` |
| `roomsoft` | wall and floor contact shadows fall off with a six-ring smooth ease, wider feathers (`roomLight.ts`, `RR_SOFT`) | `?fx=-roomsoft` |
All four: `FX_DEFAULT` true (`fx.ts`), labels in `fxPrefs.ts`, rebuild on change (`viewer.ts`, one line). A person's saved graphics preferences still win (existing `applySavedFx`; keys not saved follow the new default). Combined off: `?fx=-noink,-roomform,-roomwood,-roomsoft` gives the old look (checked, picture below). Also fixed: the V18 `absorb` comment (Nathan approved it 12-03); absorb stays OFF.
Scripts added: `scripts/er1-run.mjs` (browser-lock wrapper, `--exclusive --lowprio`), `er1-sets.sh`, `er1-strip.py`, `er1-make-scenes.py`, `er1-all.sh`, `er1-timing.sh`, `er1-rest.sh`; `scripts/vf-shots.mjs` gained `label@spec` sets, `default` and `+<list>` specs, `--blocks` (build-time A/B).

## Measurement record
1. **SHAs.** Baseline (main when the lane branched): `0af21d38e`. Timing and identity code: `dbad83513` (= branch before the later merge; the four features as they are now). Default flip: implementation commit `d809bb938`; merge of newer origin/main: `bf8056d07`. Writeup commit: see the git log (the commit that adds this file).
2. **Configuration.** Intel Arc Pro iGPU (ANGLE D3D11), headless Edge, 1187x870, DPR 1, caustic clock frozen at 7.3 s, scenes `research/visual/er1/scenes/fig1.json` (empty 40 gal breeder on an oak table, no fixture) and `research/visual/vf0/scenes/photo-60t.json`. Exclusive browser slot plus the heavy lock (`scripts/lowprio.ps1`), 2026-12-15 15:12-15:15 ET; two other lanes' headless browsers ran 15:09-15:10, before this run. "shipped" = default list with the four OFF.
3. **Method.** `abBlocks`: 24 rounds; each round = a block of 10 frames of A then of B (order alternated by round), each block preceded by a scene rebuild and 3 untimed frames; GPU by timer query, CPU = `viewer.draw()` time; paired delta = median of B minus A per round. A/A = shipped against shipped.
4. **Individual measurements** (raw JSON with every figure the script keeps; per-frame samples are NOT saved, only medians and p95): `research/chatgpt/data/ER1-room-form/timing-fig1.json`, `timing-photo-60t.json` (copies of `research/visual/er1/data/*/vf-shots.json`); bundle bytes `bytes-main.txt` / `bytes-mine.txt`; focused tests `focused-tests.log`.
5. **Command.** `. scripts/er1-sets.sh; node scripts/er1-run.mjs --exclusive --lowprio bash scripts/er1-timing.sh` (runs `scripts/vf-shots.mjs --scenes <scene> --fx "shipped@$D;AA@$D;ink0+form@$D,noink,roomform;all4@$D,noink,roomform,roomwood,roomsoft" --no-shots --blocks --pairs 24 --block 10 --size 1187x870`).

| scene | B | GPU ms A -> B (median) | GPU delta median / p95 | CPU p95 A -> B | draw calls | triangles | build ms A -> B |
|---|---|---|---|---|---|---|---|
| fig1 | A/A | 4.08 -> 4.29 | 0.35 / 2.16 | 3.6 -> 3.7 | 154 -> 154 | 1,177,928 | 80.6 -> 80.4 |
| fig1 | noink+roomform | 3.73 -> 4.14 | -0.01 / 1.46 | 3.4 -> 2.4 | 154 -> 85 | +432 | 76.7 -> 77.6 |
| fig1 | all four | 4.68 -> 4.35 | 0.21 / 1.51 | 3.3 -> 2.3 | 154 -> 85 | +2,736 | 81.9 -> 82.0 |
| photo-60t | A/A | 18.60 -> 18.61 | -0.25 / **6.32** | 3.8 -> 3.8 | 285 -> 285 | 4,611,021 | 169.6 -> 170.9 |
| photo-60t | noink+roomform | 16.91 -> 16.74 | -0.24 / 6.27 | 3.7 -> 3.0 | 285 -> 188 | +420 | 170.9 -> 170.3 |
| photo-60t | all four | 19.29 -> 20.10 | 0.09 / **23.83** | 3.9 -> 3.1 | 285 -> 188 | +2,724 | 170.2 -> 171.9 |
Reading, plainly: on this iGPU the photo-60t frame is 17-20 ms and **its paired-delta p95 is noisy even A/A (6.3 ms); the all-four p95 of 23.8 ms is one or a few outlier blocks and was not repeated**. Every GPU median delta is inside the A/A noise (within +-0.35 ms), so the GPU cost is "not distinguishable from zero here", not "measured zero"; an effect under about 1-2 ms on photo-60t cannot be seen. The draw-call drop (about a third) and the lower CPU time (0.4-0.9 ms) are consistent across both scenes. Triangles +0.2 % (fig1) and +0.06 % (photo-60t). Bundle (`npm run build`, .js + .css): 7,294,731 -> 7,299,524 B (+4,793); "before the first tank" 1323 KB of the 1350 KB budget. Cold shader link: not measured, no shader change was made.
**Does the default flip change the measured code path?** No for the four features: the timing run used the same code with the keys switched on through the fx set; `d809bb938` only changes the default values, comments, labels and one test. The merge `bf8056d07` brought newer main code (`src/render/build.ts` +7 lines, `viewer.ts` +8 lines, plus unrelated shell code) AFTER the timing run. **No new timing run was made on the merged, default-on code.**

## Flags-off identity (against main `0af21d38e`)
fig1: byte-identical PNG. photo-60t: identical outside the tank interior (rows 345-702 of 904 differ: fish and plants animate); room, stand and cabinet pixels are identical. A main-vs-main repeat to put a number on the interior noise was not run. This was with the four keys off, before the default flip; with the flip, the identical-look path is `?fx=-noink,-roomform,-roomwood,-roomsoft` (the "before" panels below were shot that way and look like the old look; byte identity with main was not re-checked after the merge).

## Regressions looked for, and how
Pictures with no flags at the default URL state ("after") against the four-off state ("before"), same scene, same camera, frozen caustic clock, current code: fig1; fig1 white-wall variant (a black cabinet product stand on a pale wall); fig1 on a dark wall; fig1 with no stand (tank on the floor); planted4; planted4 with the room light at 0 (dark room); `reef` (saltwater bowfront, navy cabinet); photo-60t; phone size 390x844 at DPR 2 (fig1, one look only). Sheets: `research/visual/er1/default-rooms.jpg`, `default-tanks.jpg`, `default-phone.jpg` (full-size PNGs are local under `research/visual/er1/final/`, not committed). Earlier: `strip-fig1.jpg`, `pair-fig1.jpg`, `pair-fig1-low.jpg`, `pair-photo-60t.jpg`, `strip-photo-60t.jpg`, `strip-planted4.jpg`.
What looks WORSE or weaker with the four on:
- Black cabinets lose their outlines: doors are separated by tone only (planted4, photo-60t); in the dark-room planted4 shot the doors are barely readable. The filter-bay edge is weaker.
- White skirting on a pale wall is a little less defined without its line (fig1 white wall).
- Oak reads paler and flatter, the floor lighter and more uniform ("restrained", but it may not be what Nathan wants everywhere); glass keeps its green edge lines on a pale wall, so those are fine.
- Reef navy cabinet: door seams gone, doors still readable through handles and tone.
Nothing looked broken (no missing parts, no shadow artefacts) in the shots above. Wall and floor corner cases (left / right / corner walls, round tables, bowl stands, product stands other than those shown, AR, XR, saved-view PDFs) were not looked at.
Automated: `npx tsc --noEmit` clean; 31 focused test files, one at a time with `--no-file-parallelism`, all passed with the default flipped (`focused-tests.log`: er1-roomform, fm1-fx, gfx-prefs, woodGrain, rr-roomcontact, rr-sheen, contact, bd2, s8-viewsettingsprint, table, tankdock, pm1, cb1lidclips and the other files that build scenes or read the fx defaults). No expected value changed; the only test edited is the new `er1-roomform` (defaults now true, off by `-key`). No full vitest run (house rule). `npm run build` passed on the branch before the default flip (bundle bytes above); it was not re-run after the flip.

## Not proven
- Timing on the merged default-on code; the photo-60t p95 above; per-frame samples are not saved; GPU effect smaller than 1-2 ms on photo-60t.
- Phone: one static shot only, no touch or performance test; no other devices or browsers; Edge on one iGPU only.
- Pixel identity after the merge; other scenes, wall layouts and stand styles; AR / XR; print / saved views.
- The `fig1-noperson` and `fig1-low-noperson` scenes were not shot; `fig1-low` was (pair above, from before the flip).
- Whether people like the paler wood and flatter floor: Nathan approved the pictures, a wider audience has not seen it.
- The page occasionally rendered a blank first scene in the shot script (flaky screenshot harness on newer main; reshot with a different order, not seen in earlier runs). Cause not investigated; if the app itself can show a blank view on first load this would be a regression outside this lane's changes (the blank also appeared with the four keys off).
