# BB2 (R350): ?co2mist flag-off parity and fresh-page perf

Follows BB1 (aaf21658b) and ChatGPT's PR #3 review (comment 7571370476). Status: queued.

## Asked vs done
- Restore the pre-BB1 flag-off bubble path: done. `src/render/gear/bubbles.ts` keeps the original shader (`VERT_AIR`/`FRAG_AIR`, byte for byte) and original buffers for any tank with no mist stream. Only a tank with a mist stream (`?co2mist` and a CO2 diffuser) uses the extended shader and the extra `aC` attribute (12 bytes a vertex). Separate material pool keys.
- Parity test, written first: `test/bb2parity.test.ts` (reference = `test/fixtures/bubblesPreBB1.ts`, `bubbles.ts` at aaf21658b^ with its import path changed). Before the fix 5 of 9 failed (air-only attributes, indices, shader, `aC` present, buildGear shader); after, 9 of 9 pass. Also covers: mixed tank (airstone stream seed and vertices identical, mist after it), no-airstone draw count (0 bubble draws flag off, 1 flag on), mixed tank still one draw.
- Matched images, flag off, frozen bubble clock: zero differing pixels inside the bubble box in every case (air-only valve 0, 50 percent, 100 percent; mixed flag off; mixed flag on as a bonus), at two clock phases (7.3 s, 11.9 s). Pictures `research/screens/BB2/<case>-{before,after}.png`, numbers `research/screens/BB2/diff.json`. Whole pages were not repeatable (plants and fish move on wall-clock state; a new-vs-new control differs as much as old-vs-new), so everything except the bubble mesh was hidden for the diff. The leftover few hundred to 3000 differing pixels sit outside the bubble box (a strip near the tank bottom, also present in the new-vs-new control); not bubble output.
- Perf: done, results below. Mist look untouched.

## Perf (fresh-page ABBA, paired within-block differences, ms; positive = B slower)
4 ABBA blocks (A,B,B,A, a fresh page load each) per comparison, 150 frames per page. A = flag off (60 static balls), B = `?co2mist`. A/A = same shape, both flag off. Medians of the 4 block differences of per-page p50 and p95:

| config | metric | A/B p50 | A/B p95 | A/A p50 | A/A p95 |
|---|---|---|---|---|---|
| mist-only | draw() CPU, normal loop | +0.94 | +1.75 | +0.16 | -0.58 |
| mist-only | rAF interval | +0.06 | -0.20 | -0.10 | -1.35 |
| mist-only | batched (10 draws, one finish) | +0.87 | +0.35 | +0.03 | +0.82 |
| mist-only | synchronized (finish per draw) | -0.46 | +0.43 | -0.41 | -0.15 |
| mist + airstone | draw() CPU | -0.61 | -1.73 | -0.49 | -1.10 |
| mist + airstone | rAF interval | -0.24 | -2.98 | -0.14 | -0.83 |
| mist + airstone | batched | +0.01 | +1.16 | -1.40 | -1.47 |
| mist + airstone | synchronized | -0.91 | -0.58 | +0.28 | +0.90 |
| air-only, main vs branch (flag off) | draw() CPU | +0.38 | -1.83 | +0.59 | -1.58 |
| air-only, main vs branch | batched | +0.10 | -1.55 | +0.31 | -1.02 |
| air-only, main vs branch | synchronized | +0.73 | +1.23 | -0.63 | +0.50 |

Reading: draw() is about 23 ms on this machine in this scene (headless Edge, shared PC). Corrected after ChatGPT review 7573159879 (12-10): the earlier sentence "every A/B difference is inside the A/A spread" overstated it. Mist-only CPU p50 block deltas range -1.50 to +4.03 ms vs -3.28 to +2.78 ms for A/A; the CPU p95 median is +1.75 ms vs -0.58 ms for A/A, and two A/B blocks reach +3.40 ms. That is an UNRESOLVED cost signal for the mist (flag on), not evidence of no cost, and no resolution bound is claimed. The pacing loop calls viewer.draw after each rAF, so it measures instrumentation-driven cadence, not the app's delivered frame pacing; the synchronized and batched timings are diagnostic only. Flag-off parity rests on the source/fixture test and the image diff, not on these timings.

## Measurement record
1. Commit benchmarked: the BB2 branch commit (see the queue entry); baseline main 6a7c6aaa2. Builds made with `VITE_GB_HANDLE=1` (exposes `__gb`); the baseline build uses `src/render/gear/bubbles.ts` from 6a7c6aaa2.
2. Scene: examples planted tank, camera az 12 el 6 zoom 1, tech rows per config (mist-only: air none, co2 pressurized; mist+airstone: air airstone, co2 pressurized; air-only: air airstone, co2 none); viewport 1400x900 CSS at 2x; system Edge headless (`--use-angle=d3d11`), shared Windows 11 PC; GPU not recorded separately.
3. Raw per-frame samples: `research/chatgpt/data/BB2/perf.json` (every page's cpu, dt, batch, sync arrays); image numbers `research/screens/BB2/diff.json`.
4. Reproduce: `VITE_GB_HANDLE=1 npx vite build --outDir <dir>` for both trees, then `OLD=<baseline dist> NEW=<branch dist> node scripts/bb2-verify.mjs all` (modes `images`, `perf`; env `BLOCKS`, `FRAMES`). Tests: `npx vitest run test/bb2parity.test.ts test/bb1co2mist.test.ts test/gear3d.test.ts test/gear.test.ts`.
5. Limits: only 4 blocks per comparison; one machine under other lanes' load; headless rAF pacing; GPU time not measured separately; no resolution bound established (see the corrected reading above); the image diff hides all non-bubble meshes, so overlap with fish and plants is not tested.

## Raw data
`research/chatgpt/data/BB2/perf.json`, `research/screens/BB2/diff.json`, 10 crops. Not saved: whole-page screenshots.
