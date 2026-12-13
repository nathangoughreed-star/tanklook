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
Status: queued (docs, scripts and raw data only; NO source change, the default is NOT flipped).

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
