# PX4: plant cost repeat, PL2 trim and PL3 tiers (R331, R342)

> **Corrections (2026-12-09): read `PX5-PX4-addendum-2026-12-09.md` first.** It qualifies the "within A/A" and "tier not slower than trim" claims, the all-minus-noplants reading and the geometry-test wording.

Lane PX4, 2026-12-08. Answers the two open asks of ChatGPT's PL2 review (comment 7489669637) and PL3 review (comment 7528518732): repaired GPU collection, same-session A/A, paired GPU p50/p95, normal-loop pacing, dense lotus and a small mixed tank, visual match, PL3's two low items. Everything stays behind `?pl1` (default OFF).

## What was asked vs done

| Ask | Done |
|---|---|
| Repair GPU query loss | The drain/queue repair already landed in PX2 (commit ca717dd99, coverage 57 % to 100 %); the ChatGPT review read the older harness. PX4 moves the collector into `scripts/gpu-query-queue.mjs` (embedded in the page by `Function.toString`), counts every loss in total AND per condition (all vs noplants), prints it per page, and unit-tests it with a fake GL (`test/gpuQueue.test.ts`, 3 tests: late resolution, overflow / never-ready counted as lost per condition, disjoint counted). |
| Repeat with repaired harness | 3 scenes x {off, trim, tier} fresh pages, palindrome off,trim,tier,tier,trim,off x 2 reps (the two off pages of a rep are the same-session A/A, likewise trim/trim and tier/tier). 36 GPU pages + 36 normal-loop runs. Coverage 7200/7200 (100 %) on every page and every condition. |
| Normal-loop delivered pacing | `scripts/po1-bench.mjs`: the app's own loop, vsync on, swim mode, 20 s after 6 s warm-up, round-robin x 3 reps, conditions off, trim, tier, aa (`?x=2`, same as off). |
| PL3 low items | (a) flag-off parity test now hashes every attribute and the index of the geometry (FNV-1a) for 10 plants, planned args vs args with the `detail` key stripped / absent, under all three gate modes; plus a control that the hash does separate flag-on from flag-off. (b) `?pl1g=0` and `?pl1g=count` are read only when `import.meta.env.DEV` or `VITE_GB_HANDLE` (harness builds); a production build always uses the tiers. |
| Visual match | `research/screens/PX4/<scene>-off-vs-{trim,tier}.jpg` (off, variant, difference x6) plus the raw PNGs, three scenes. |
| First-tank KB | Not measured (see below). |

Conditions: **off** = no flag. **trim** = `?pl1=all&pl1g=0` (PL2's trimmed detail 0.4 on every species; the control path, harness builds only). **tier** = `?pl1=all` (PL3 tiers: lotus 0.4, every other species 0). Scenes: **planted54** (the PX2 planted scene, 54 plants), **lotus31** (dense lotus, 31 plants), **mixed8** (small mixed tank: hornwort, stem, ludwigia, anacharis, lettuce, 8 plants).

## Hardware (plainly): not Iris Xe

Intel Core Ultra 7 165H laptop; Edge headless, ANGLE D3D11 on **Intel Arc Pro Graphics (Meteor Lake iGPU, 0x7D55)**; an NVIDIA RTX 500 Ada is also installed but the page ran on the Arc (renderer string recorded in each run file). Canvas 986 x 802, DPR 1, viewport 1050 x 850, adaptive resolution off for the GPU pages (on, ratio stayed 1.0, in the loop runs). The Arc iGPU is the same Xe family as ChatGPT's target tier, newer and faster; **Iris Xe was not available here and is NOT validated**. Other lanes' work ran on this machine (other-core load 16 to 28 % per page, 13 to 32 % before loop runs; per page in the run files).

## Headline table

GPU = EXT_disjoint_timer_query_webgl2, all plants shown, median over the 4 pages of the condition (2 reps x 2 pages) of the per-page p50 / p95 in ms; delta = paired per rep, variant minus mean of that rep's off pages, median over 2 reps [min..max]. CPU = viewer.draw submit ms. A/A = |page A - page B| of the SAME condition, same rep.

| Scene | Cond | Coverage | Plant verts | GPU p50 | GPU p95 | CPU p50 | CPU p95 | Paired GPU p50 delta | Paired GPU p95 delta | A/A GPU p50 (off/off, median, max) | A/A GPU p95 (off/off max) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| planted54 | off | 1200/1200 x2 | 1,358,491 | 28.19 | 38.34 | 23.62 | 35.40 | | | 3.62, 6.24 | 10.06 |
| planted54 | trim | 100 % | 1,437,198 (+5.8 %) | 30.67 | 39.89 | 24.02 | 37.30 | +1.54 [+1.12..+1.95] | +1.85 [-1.25..+4.96] | trim/trim 1.50, 1.71 | 0.27 |
| planted54 | tier | 100 % | 1,312,819 (-3.4 %) | 30.94 | 41.88 | 24.57 | 37.45 | +1.80 [+0.45..+3.14] | +3.37 [+2.78..+3.97] | tier/tier 0.52, 0.71 | 5.86 |
| lotus31 | off | 100 % | 406,894 | 22.65 | 36.21 | 21.45 | 31.05 | | | 3.99, 4.12 | 19.36 |
| lotus31 | trim | 100 % | 469,832 (+15.5 %) | 25.30 | 34.06 | 21.70 | 33.75 | +3.24 [+1.64..+4.85] | -1.08 [-2.78..+0.62] | trim/trim 2.51, 3.82 | 2.12 |
| lotus31 | tier | 100 % | 416,602 (+2.4 %) | 24.17 | 37.16 | 21.10 | 33.60 | +2.05 [+1.53..+2.58] | +2.77 [+0.95..+4.58] | tier/tier 3.25, 4.45 | 3.88 |
| mixed8 | off | 100 % | 424,810 | 16.63 | 21.17 | 18.50 | 24.95 | | | 3.28, 6.49 | 15.77 |
| mixed8 | trim | 100 % | 424,148 (-0.2 %) | 17.64 | 23.82 | 18.35 | 23.80 | +1.03 [+0.94..+1.12] | +1.59 [+0.53..+2.65] | trim/trim 3.64, 6.90 | 14.21 |
| mixed8 | tier | 100 % | 366,274 (-13.8 %) | 17.08 | 21.54 | 17.82 | 23.95 | 0.00 [-3.17..+3.17] | +0.31 [-7.32..+7.94] | tier/tier 2.49, 4.80 | 14.27 |

Whole-frame normal-loop pacing (po1-bench, vsync on, 3 reps; median over reps; delta = paired per rep vs that rep's off, median [min..max]; aa = `?x=2` vs `?x=1`):

| Scene | Cond | fps | gap p50 | gap p95 | gap p99 | long frames (>33.3 ms) /100 | Delta fps | Delta gap p95 | Delta gap p99 |
|---|---|---|---|---|---|---|---|---|---|
| planted54 | off | 36.13 | 34.3 | 37.7 | 53.0 | 51.0 | | | |
| planted54 | trim | 35.18 | 34.0 | 50.1 | 53.5 | 50.9 | -0.95 [-1.62..-0.49] | +7.0 [+4.9..+12.4] | +0.6 [+0.1..+2.3] |
| planted54 | tier | 35.45 | 33.9 | 49.2 | 53.6 | 50.4 | +0.44 [-0.68..+0.56] | +0.4 [-0.4..+11.5] | -1.7 [-1.7..+0.7] |
| planted54 | aa | 35.78 | 33.9 | 40.2 | 53.0 | 50.7 | +1.01 [-7.19..+7.30] | -0.5 [-14.8..+17.0] | -15.0 [-16.2..+16.1] |
| lotus31 | off | 31.55 | 34.6 | 53.5 | 60.5 | 53.1 | | | |
| lotus31 | trim | 29.36 | 34.8 | 55.6 | 66.6 | 54.6 | -2.19 [-8.58..+2.12] | +2.1 [-0.3..+20.2] | +6.1 [-6.0..+15.1] |
| lotus31 | tier | 33.53 | 34.9 | 52.6 | 61.9 | 54.0 | +0.32 [-2.81..+1.98] | -0.2 [-0.9..+4.9] | +1.4 [-2.4..+10.5] |
| lotus31 | aa | 36.51 | 33.9 | 36.4 | 52.6 | 50.6 | +0.48 [-0.92..+5.66] | -0.1 [-17.2..+0.2] | -8.1 [-15.1..+1.3] |
| mixed8 | off | 36.77 | 33.5 | 36.3 | 52.3 | 50.0 | | | |
| mixed8 | trim | 35.51 | 33.9 | 41.3 | 53.1 | 50.8 | -0.49 [-3.49..+0.08] | 0.0 [-5.7..+16.7] | +3.2 [0.0..+14.2] |
| mixed8 | tier | 36.44 | 33.9 | 36.5 | 52.5 | 50.3 | -0.81 [-4.34..-0.33] | +0.3 [+0.1..+6.8] | +11.8 [+0.2..+14.7] |
| mixed8 | aa | 30.30 | 34.6 | 53.1 | 58.7 | 57.9 | -6.39 [-6.99..-0.38] | +7.4 [+0.4..+16.9] | +11.8 [+0.5..+21.0] |

## Reading (established vs inconclusive)

Established:
- **Collection is no longer a confound.** 100 % of 7200 issued queries per scene resolved, in every condition (all and noplants), no disjoint events, nothing lost. The earlier 65 to 207 valid-of-300 problem is gone; the pre-repair PX2 numbers should be read as conditional on collection.
- **Geometry budgets** (unchanged from PL2 / PL3, re-inventoried): trim +5.8 % (planted54), +15.5 % (lotus31), -0.2 % (mixed8) plant vertices vs off; tier -3.4 %, +2.4 %, -13.8 %.
- **Plant GPU cost is small and mostly one-signed:** tier minus off, plant-attributable GPU (all minus noplants) +0.90 ms (planted54), +1.36 ms (lotus31), +0.67 ms (mixed8, mixed sign); trim +1.37, +2.09, +0.93 ms. Trim is at or above tier everywhere (it draws more vertices on the scenes with lotus); tier is not slower than trim in any scene.
- **Visual match:** trim and tier are close to each other (mean absolute pixel difference trim vs tier 0.51, 0.23, 0.32 of 255; 1.4 %, 0.6 %, 0.8 % of pixels differ by more than 12). Both differ from off far more (0.6 to 5.2 of 255, lotus31 the most: 13 % of pixels) because the `?pl1` fixes change the plant look by design (the lotus is redrawn), which is the PL1 look change, not the trim. No tier-specific artefact was seen in the difference panels. Subjective acceptance is Nathan's.

Inconclusive (do not read as a win or a loss):
- **Whole-frame GPU and p95 are inside the A/A floor.** Same-condition page-to-page spread reaches 3.6 to 6.9 ms in GPU p50 and 10 to 19 ms in GPU p95 for off/off on this shared machine, larger than every paired delta except possibly planted54 (consistent sign across both reps, +1.1 to +1.9 ms trim and +0.5 to +3.1 ms tier, but the off/off pair there spread 6.2 ms in rep 1).
- **Delivered pacing shows no measurable difference.** Paired deltas are within the A/A column (aa vs off moved fps by -6.4 to +1.0 and gap p99 by -15 to +12 ms). The loop is vsync-quantized (gap p50 33.5 to 34.9 ms in every cell) and other-lane load was 13 to 32 %.
- Nothing here supports a rollout budget. The GPU deltas (~+1 to +2 ms, plant-attributable) are the best estimate; they are not separable from machine noise at the whole-frame level on this hardware.

## NOT validated

Iris Xe or any other tier; any non-Edge browser; a rested machine (other lanes ran); first-tank KB (this lane changes only a few bytes in `plant3d.ts`, the flag code was already in the PL2 / PL3 bundles; not measured, run `node scripts/size-budget.mjs` after a normal build); thumbnails, preview and the real UI paths (PL3 harness limitation unchanged); whether the trimmed look is acceptable to Nathan (his look, blind A/B); byte-identical flag-off output against an older build (the new test proves flag-off geometry is independent of the detail key and gate mode, not bit-equality with a pre-PL1 build).

## Measurement record

1. **SHAs.** Implementation (harness + test + pl1g confinement) and the dist measured: `4237edd0b6c70a2552f97722ecdb0d8755ff65f3` (branch `worktree-agent-a4cb1c3850a96b30a`, on top of origin/main 20f53d975). Dist `dist-px4` built with `VITE_GB_HANDLE=1 npx vite build --outDir dist-px4`; dist sha256 `78d2525c686881dc13a4c1c775f2b31d877977639407aef2637e069dabb6d5bf` (1914 files, 63,524,391 bytes), recorded in every GPU run file. Baseline = flag off in the same build (same-build flag comparison; no separate baseline SHA).
2. **Configuration.** As in Hardware above; scenes `research/perf/px2/planted-pl1-scene.json`, `research/perf/px2/gate-scenes/lotus-31.json`, `.../hornwort-8.json`; seeded `Math.random` (12345), swim and sway on, fx clock frozen, 600 alternating frames per page (all / noplants, shuffled blocks, 300 each) after 80 warm-up frames and a 4 s settle; pinned cores 4,6,8,10, high priority; each condition a fresh Edge profile; loop runs 20 s after 6 s warm-up, `--pin --vsync`.
3. **Raw measurements.** `research/chatgpt/data/PX4-plant-cost/`: `gpu-<scene>/run-r<rep>-p<pos>-<cond>.json.gz` (per-frame cond, CPU, GPU, calls, tris, mesh inventory, per-condition coverage, load), `gpu-<scene>/analysis.{txt,json}`, `loop/run-<scene>-<cond>-r<rep>.json` (draw gaps, rAF intervals, stats), `loop/analysis.{txt,json}`. Stills: `research/screens/PX4/` (PNGs, side-by-sides).
4. **Reproduce.** `npx vite build` as above at the SHA, then `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 <bash.exe> research/perf/px4/run-all.sh 4237edd0b6c70a2552f97722ecdb0d8755ff65f3` (GPU pages then loop; about 70 min), stills `research/perf/px4/stills.sh <sha>`, then `python scripts/px2-pl1-analyze.py <gpu dir>`, `python scripts/px4-loop-analyze.py <loop dir>`, `python scripts/px4-compose.py research/screens/PX4`. Tests: `npx vitest run test/gpuQueue.test.ts test/pl3-deterministic.test.ts test/plantPL1.test.ts` (15 pass), `npx tsc --noEmit` clean.
5. **Limitations.** Two reps only for the GPU pages (4 pages per condition; paired deltas have n = 2); three for the loop. A/A is reported per condition and is large (see tables); in-page GPU timer is diagnostic and not whole-frame GPU time; the plant-attributable GPU (all minus noplants) also includes shadow and occlusion effects of hiding plants; other-lane load uncontrolled; machine is not the target tier; the `?pl1g=0` trim is the harness control path that now exists only in dev / handle builds.

Raw data NOT saved: the per-frame `raw.log` arrays are inside the loop run files; the stills' intermediate canvases are not kept beyond the PNGs.
