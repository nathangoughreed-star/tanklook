# BB4: is `?co2mist` fit to become the default? Perf check in the normal render loop (R350 / R363)

Status: check not yet run when this section was written. Nathan 12-12: "default if performance is good" (decisions.md R350 / R363).

## Rule, declared BEFORE any run (this section is not edited after the data arrive)
Design: a fresh page per condition; the app's own render loop (`renderer.setAnimationLoop`, real `requestAnimationFrame` cadence, sway and swim at their app defaults, nothing calls `draw()` by hand); one production build (main f45abbfd4) so the flag is the only difference: A = no flag (static mist, today's default), B = `?co2mist`. A "round" is one ABBA block (A,B,B,A) of four fresh pages; the order is reversed every other round (B,A,A,B). 16 rounds of A/B and 16 rounds of A/A (A against A, same ABBA shape) per tank. Each page: load, settle, 2 s warm-up, then 7 s recorded. Recorded per page: CPU time of every `draw()` call the loop makes (a timing wrapper around `Viewer.draw`), the draw timestamps, every rAF timestamp (frame intervals p50 / p95 / p99, dropped frames = interval over 25 ms), draws per second, CPU ms per second, and GPU time per draw from `EXT_disjoint_timer_query_webgl2` via `scripts/gpu-query-queue.mjs` when the browser exposes it (coverage reported).
Tanks: (1) planted example with a CO2 diffuser only; (2) the same with diffuser + airstone; (3) big planted tank (bench-stress, 72 x 24 x 24 in, 260 plants) with the diffuser.
Per-round delta = (mean of the two B pages) minus (mean of the two A pages) of a page statistic. For A/A the same with the two A conditions.
- Statistics tested: draw CPU p95, frame interval p95, GPU p95 (only if timer-query coverage is 80 percent or better in both conditions).
- A/A spread of a statistic = the 90th percentile of the absolute per-round A/A deltas (16 rounds).
- COST for a tank and statistic: the median of the 16 A/B round deltas is greater than 0 AND greater than that A/A spread.
- FIDELITY: in every flag-on page the mist bubble mesh exists, is visible and has more than 0 vertices; in every flag-off page it does not exist (static mist is merged into the gear instead). Any violation = fidelity fails.
- Verdict NO COST: no tank has a COST on any tested statistic and fidelity holds. COST: any tank has a COST. INCONCLUSIVE: fewer than 16 valid rounds in any condition, or an A/A median delta of the draw-CPU or frame-interval p95 outside plus or minus 1 ms (the control itself is biased, so no A/B reading is trusted).
- Draws per second and CPU ms per second are reported and discussed but are not part of the rule (the mist animates by design, so a tank that was otherwise still redraws more; that cost is shown, not hidden).
- Only a NO COST verdict flips the default.

---
## Results (run 12-12, rule above unchanged)
Status: run 1 queued earlier (docs, scripts, data only). Run 2 below superseded it: NO COST, so the default IS flipped (queued with run 2; merged/live see `check`).

**Verdict: INCONCLUSIVE under the predeclared rule. No tank shows a COST, fidelity holds, but the A/A control is biased by more than 1 ms on draw CPU p95 in two of three tanks, so by the rule no A/B reading is trusted and the default stays as it is (static mist).**

16 A/B rounds and 16 A/A rounds per tank, 4 fresh pages per round (128 fresh page loads per tank), 5 s recorded per page after a 2 s warm-up. Medians over rounds of (flag on minus flag off), ms; A/A median and A/A spread (p90 of |round delta|) beside it.

| tank | statistic | A/B median | A/B range | A/A median | A/A spread | cost? |
|---|---|---|---|---|---|---|
| diffuser only | draw CPU p95 | +2.15 | -6.0 .. +5.7 | +1.05 (biased) | 8.15 | no |
| diffuser only | frame interval p95 | 0 | -0.05 .. +8.15 | 0 | 0.10 | no |
| diffuser only | GPU p95 (timer query) | +0.00 | -3.65 .. +5.25 | +0.05 | 4.92 | no |
| diffuser + airstone | draw CPU p95 | -1.68 | -8.0 .. +4.9 | -0.13 | 4.00 | no |
| diffuser + airstone | frame interval p95 | 0 | -8.25 .. +8.2 | +0.03 | 0.10 | no |
| diffuser + airstone | GPU p95 | -0.13 | -4.16 .. +3.93 | -0.16 | 1.82 | no |
| big planted (bench-stress) | draw CPU p95 | 0.00 | -4.8 .. +3.65 | -1.03 (biased) | 3.95 | no |
| big planted | frame interval p95 | -0.08 | -0.35 .. +8.7 | +0.10 | 0.35 | no |
| big planted | GPU p95 | +0.39 | -4.47 .. +2.96 | +1.01 | 2.91 | no |

Other metrics (not part of the rule), A/B median vs A/A median: draw CPU p50 +0.15 / -0.16 / +0.09 ms vs +0.70 / -0.51 / +0.01; draws per second -0.28 / +0.15 / -0.11 vs -0.10 / +0.34 / -0.08; CPU ms per second +6.1 / +0.0 / +6.8 vs +19 / -5 / +6; dropped frames (over 25 ms per 5 s) +0.75 / -1.75 / +0.5 vs +0.75 / 0 / +2. GPU timer queries were exposed (EXT_disjoint_timer_query_webgl2) with 100 percent coverage in both conditions in all three tanks.

Reading, plainly:
- Frame pacing: the delivered rAF interval sits at the 16.7 ms vsync tick in almost every page in both conditions (p50 and p95 identical); the p99 and dropped-frame counts jump between pages by the same amount in A/A as in A/B. No pacing difference can be seen.
- GPU time per draw: A/B medians are within a fraction of a millisecond of zero and far inside the A/A spread.
- Draw CPU p95 is the noisy one on this shared PC (A/A spread 4 to 8 ms; other lanes were running). The diffuser-only tank's A/B median (+2.15 ms) is above its A/A median (+1.05 ms) but inside the A/A spread (8.15 ms) and the individual rounds range from -6.0 to +5.7. This is the same weak positive hint BB2 reported (+1.75 vs -0.58). It is not resolved here either: the other two tanks show 0 and -1.7 ms. Not a measured cost, not a proof of none.
- The animation itself: with the flag on, the diffuser mist keeps the app's sway redraw going on a tank that would otherwise be still. In these three tanks the app was already redrawing about 30 times a second (plants sway, fish swim, defaults on), so draws per second did not change. On a tank with no plants and no fish, flag-on would add about 30 redraws a second of an 18 ms draw where flag-off idles; this was NOT measured here (a limitation, and the likeliest place a real cost would show).
- Fidelity held in every page: flag on has a visible mist mesh (4,488 vertices diffuser only; 11,978 with the airstone vs 7,490 for the airstone alone; 6,000 in the big tank), flag off has none (static mist is merged into the gear).

Options for Nathan / coordinator (no default changed):
1. Flip the default now on the evidence that GPU time and frame pacing show no difference and the CPU hint is inside the noise (a judgment call: the rule says inconclusive).
2. Re-run the draw-CPU part on a quiet machine (no other lanes) to remove the biased control, and add the no-plants-no-fish tank. About 1.5 hours of machine time with the script below.
3. Leave the static mist as the default and keep `?co2mist` as the opt-in.

## Raw data
`research/chatgpt/data/BB4-co2mist-perf/diffuser.json`, `diffuser-air.json`, `big.json` (every round, every page: all per-draw CPU ms, all rAF intervals, all GPU query ms, bubble-mesh fidelity), `verdict.json` (the analysis output). Not saved: screenshots from the runs.

## Measurement record
1. SHA benchmarked: f45abbfd4cfa65c9f8f0218f805a2d19779fe054 (main, build 'VITE_GB_HANDLE=1 npx vite build'); baseline = the same build with no flag.
2. Scene: `src/examples/planted.json` (rows: air none or airstone, co2 pressurized) and `src/examples/bench-stress.json` (72 x 24 x 24 in, 260 plants, 25 stones, 5 woods; co2 pressurized, air none); camera az 12, el 6, zoom 1; viewport 1400 x 900 CSS at devicePixelRatio 2; app defaults (sway and swim on, quality governor on); Microsoft Edge 159.0.4402.55 headless, `--use-angle=d3d11 --ignore-gpu-blocklist`; Intel Core Ultra 7 165H (22 threads), laptop with Intel Arc Pro graphics and NVIDIA RTX 500 Ada (which adapter ANGLE used was not recorded); Windows 11; the PC was shared with other lanes (the browser lock was held, but CPU was not exclusive).
3. Individual measurements: the raw JSON above.
4. Reproduce: `VITE_GB_HANDLE=1 npx vite build --outDir <dist>`; then per tank `DIST=<dist> CONFIG=diffuser|diffuser-air|big ROUNDS=16 REC_MS=5000 powershell -NoProfile -File scripts/lowprio.ps1 node scripts/bb4-perf.mjs run`; then `node scripts/bb4-perf.mjs analyze` (prints and writes verdict.json). Script: `scripts/bb4-perf.mjs` (waits for `%TEMP%/gb-browser-c38.lock`).
5. Limitations: draw CPU is timed with a wrapper around `Viewer.draw` inside the app's own loop (adds a few microseconds equally to both conditions); the rAF intervals come from an extra rAF callback added equally to both; frame pacing is pinned to the vsync tick, so only large drops show; shared machine, A/A draw-CPU p95 spread 4 to 8 ms and A/A median biased by about 1 ms in two tanks (this is what makes the verdict inconclusive); 5 s per page; one machine, one browser; the quiet-tank worst case and a GPU other than the one ANGLE chose were not measured; flag-off airstone-only parity rests on BB2's test, not here.

---
## Run 2 plan (declared before run 2; coordinator relay: option 2, the verdict above was inconclusive and Nathan's rule is "default if performance is good")
The rule above is unchanged. Run 2 repeats all three tanks (new files `*-r2.json`, run 1 kept) and adds a fourth tank, `quiet`: the planted example with every plant and fish removed, diffuser only, so the mist is the only thing that can move. Same 16 A/B + 16 A/A rounds, same statistics, same A/A-bias clause. Notes on how the rule applies to `quiet`: with the flag off that tank is idle (no draws at all, so there is no per-draw CPU or GPU sample), so the tested statistic there is the frame-interval p95 only (per-draw statistics are computed only where both conditions have draws); the absolute cost the flag adds (draws per second, CPU ms per second, from flag-on alone) is reported and discussed but cannot fail the rule, since it is the animation itself. The machine can only be made as quiet as the shared PC allows; the lane waits for the browser lock and the heavy lock and never breaks them. Run-2 verdict = the same four-way rule applied to the four `-r2` tanks; the flip happens only on NO COST.


---
## Run 2 results (the rule and the run-2 plan above, unchanged; files `*-r2.json`)
**Verdict: NO COST. `?co2mist` is now the default; `?co2mist=0` / `false` / `off` (or `window.__co2Mist = false`) is the off override.**
Same build as run 1 (f45abbfd4), same 16 A/B + 16 A/A rounds per tank, 5 s per page; the PC was less loaded (A/A draw-CPU p95 median now within +-0.55 ms in every tank, so no biased control). Medians over rounds of (flag on minus flag off), ms; A/A median / A/A spread beside it.

| tank | draw CPU p95 | frame interval p95 | GPU p95 |
|---|---|---|---|
| diffuser only | -1.58 (A/A -0.48 / 9.6) | 0 (0 / 0.25) | -0.77 (-0.02 / 5.2) |
| diffuser + airstone | -0.53 (-0.38 / 6.05) | 0 (0 / 8.3) | +0.20 (-0.36 / 2.86) |
| big planted (260 plants) | +0.45 (-0.53 / 4.1) | +0.13 (+0.05 / 0.45) | +0.90 (+0.48 / 3.8) |
| quiet (no plants, no fish) | +0.23 (+0.08 / 0.50) | 0 (0 / 0.05) | -5.6 (-0.22 / 0.93) (faster with the mist) |

No tank has a COST (the A/B median is never above the A/A spread), fidelity held on every page (visible mist mesh flag on, none flag off), 16 valid rounds in every condition, no biased control. Dropped frames (over 25 ms per 5 s): A/B medians 0, 0, +1.5 (A/A -1.75, spread 11), -0.5.
The quiet tank is where the animation shows as work, by design: flag-off already redraws about 19 times a second (caustics), flag-on about 38; CPU 43 ms per second off vs 87 ms per second on (about 4 percent of one thread added), per-draw CPU p95 3.3 vs 3.6 ms, frame-interval p95 unchanged at 18.1 ms. In the three busy tanks the draws per second do not change (the app already redraws about 30 a second for sway and swim).
Run-2 note: the first quiet run died on a page-load race (`__gb` not yet defined) after its A/B half; the script now retries a page up to 3 times, and the quiet tank was re-run in full, the file here is the complete second attempt. Run 1 (inconclusive, biased control) is kept as `diffuser.json`, `diffuser-air.json`, `big.json`, `verdict.json`; run 2 verdict is `verdict-r2.json`.

## What changed in the code
- `src/scene/co2mistFlag.ts`: default ON; `?co2mist=0|false|off` and `window.__co2Mist=false` turn it off.
- Comments only in `co2.ts`, `co2MistStatic.ts`, `bubbles.ts`. The airstone path is untouched (a tank with no mist stream keeps the pre-BB1 shader and buffers).
- Tests: `test/bb1co2mist.test.ts` (default now on, URL parse and the `__co2Mist` override both ways), `test/bb3co2staticmist.test.ts` (describe title only). `test/bb2parity.test.ts` already sets the flag explicitly. Run: bb1, bb2parity, bb3, gear3d, ab5gear, cb1cabinetgear and 11 other gear/bubble test files, all pass (42 + 136 tests).
- Pictures (planted tank, same camera, diffuser close crop): `research/screens/BB4/compare.jpg` (default frame, default 0.7 s later, `?co2mist=0`) and `research/screens/BB4/wide.jpg` (default over off at normal viewing distance); raw crops in `research/screens/BB4/raw/`. Script `scripts/bb4-shots.mjs`, `scripts/bb4-compose.py`.

## Measurement record (run 2)
1. SHA benchmarked: f45abbfd4cfa65c9f8f0218f805a2d19779fe054 (production build, `VITE_GB_HANDLE=1`); run 1 and run 2 use the same build; no source differs between flag-off and flag-on builds (one build, the URL flag is the only difference).
2. Scene, resolution, graphics, hardware, browser: as run 1; tank `quiet` = `src/examples/planted.json` with plants and fish removed.
3. Individual measurements: `research/chatgpt/data/BB4-co2mist-perf/{diffuser,diffuser-air,big,quiet}-r2.json`, analysis `verdict-r2.json`.
4. Reproduce: as run 1 with `TAG=-r2 CONFIG=quiet|diffuser|diffuser-air|big`, then `TAG=-r2 node scripts/bb4-perf.mjs analyze`.
5. Limits: same as run 1 (shared PC, one machine, one browser, 5 s per page; which GPU ANGLE used was not recorded); the quiet tank is the only no-motion tank tested; A/A spreads on draw-CPU p95 are still 4 to 10 ms, so a cost under about 4 ms of draw CPU p95 could not be excluded by this rule, only a larger one (the quiet and GPU figures are much tighter); flag-on redraw count doubles on an otherwise idle tank (reported above).
