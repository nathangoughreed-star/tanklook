# PX1 (R329) memory retention across tank switches on current main (2026-12-06)

Lane PX1. Measure only; no app code changed. Question: after the R295 gear3d WeakRef fix (`c983faf81`), does the page still retain memory when the user switches tanks?

## Verdict
**Fixed and verified.** Post-GC JS heap grows 0.27-0.36 MiB per six-scene cycle (was 15.6 MiB per cycle before the fix, same harness). Backing storage, GPU geometries (639 / 664 / 1080 per scene), textures (109), programs, DOM nodes and documents are flat from round 2. The earlier "+1 gpuTexture per cycle" residual (R295) did not reappear. The remaining heap drift decelerates (blackwater per cycle: +0.7, +0.5, +0.1, +0.2 MiB) and is not shown to be zero beyond 6 cycles.

| Scene (steady, round 6) | heap after GC | heap slope rounds 2-6 | backing storage | GPU geometries / textures / programs | draw calls | triangles | settled-swim CPU ms p50 / p95 |
|---|---|---|---|---|---|---|---|
| planted | 40.2 MiB | +0.29 MiB / cycle | 578 MiB (flat) | 664 / 109 / 61 | 807 | 3.47 M | 20.9 / 38.9 |
| blackwater | 40.4 MiB | +0.36 | 578 (flat) | 639 / 109 / 60 | 713 | 2.25 M | 18.0 / 23.3 |
| stress | 52.2 MiB | +0.27 | 588 (flat) | 1080 / 109 / 62 | 2280 | 7.19 M | 43.7 / 57.3 |

The CPU column is a single-draw timing taken in round 1 on a machine at 45 % CPU busy from other lanes; it is NOT a budget baseline (the budget uses the PO1 baseline runs, see `research/programs/performance.md`).

## Measurement record
1. **Commit:** `e9c5ba0c69754fbf380c0a67bffd504862ba0db8` (origin/main at start of PX1), working tree clean for `src` and `test`.
2. **Configuration:** `scripts/perf-retention.mjs --scenes planted,ss2-blackwater,research/perf/stress-scene.json --rounds 6 --frames 90`, Vite dev server (`VITE_GB_HANDLE=1`, port 5199), headless Edge, ANGLE D3D11, Intel Arc Pro iGPU (`gpu` field in the JSON), canvas 1280x800 DPR 1, `HeapProfiler.collectGarbage` before every sample, undo history cleared by the script (benchmark-only, as in R294), run through `scripts/lowprio.ps1` (below-normal priority, heavy lock). Order each round: planted (reference), blackwater, stress, planted.
3. **Individual runs:** `research/chatgpt/data/PX1-retention/retention-main-gearfix.json` (every checkpoint and timing, raw per-frame ms).
4. **Reproduce:** `node scripts/perf-retention.mjs ... --out report.json`, then `node scripts/px1-retention-summary.mjs report.json` (new; prints per-scene steady numbers, slopes, RETENTION OK or FAIL; exit 1 on FAIL). Sanity check: the same summary on the pre-fix report `research/perf/pf2/a4-a.json` prints FAIL (15.63 MiB per cycle, geometries and textures growing), so the check discriminates.
5. **Limitations:** one machine; 6 cycles only (a slow leak under 0.3 MiB per cycle would not show); tank switching through the store (`st.replace`), not through the UI picker, so UI churn (menus, pickers, panels) is not covered; no long session without switching; no saved user tank; DPR 1 only; other lanes ran during the run (CPU busy 45 % before it); heap numbers come from the dev server (unminified, so absolute heap is larger than production; slopes are what matter).
6. **Not saved:** browser console, the Vite log.

## Raw data
`research/chatgpt/data/PX1-retention/retention-main-gearfix.json`, `summary.txt`.

## Queue / status
Docs, data and tooling script queued with the program file (R329). Nothing in the app changed; no flag; no visual change; no decision needed from Nathan.
