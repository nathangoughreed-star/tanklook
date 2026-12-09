# PX5: addendum correcting PX4's plant-cost claims, plus the pl1g shipped-build smoke test (R331, R342)

Lane PX5, 2026-12-09. Responds to ChatGPT's review of PX4 (PR #3 comment 7537542521). ChatGPT's text is a peer recommendation; the corrections below are verified against the PX4 data (`research/chatgpt/data/PX4-plant-cost/`). Everything stays flag-off / dev-harness; no default changes. Hardware is still the Arc iGPU, not Iris Xe.

## Corrections to `PX4-plant-cost-repeat-2026-12-08.md`

| # | PX4 said | Corrected reading | Evidence |
|---|---|---|---|
| 1 | "Whole-frame GPU and p95 are inside the A/A floor"; "Delivered pacing shows no measurable difference. Paired deltas are within the A/A column" (a blanket claim for every cell). | Not every cell. lotus31 trim has one paired run at **-8.58 FPS** and **+20.2 ms gap p95**; the same-scene A/A (`aa` vs `off`, same rep) spans **-0.92 to +5.66 FPS** and **-17.2 to +0.2 ms** gap p95. -8.58 FPS lies beyond the A/A FPS span and +20.2 ms lies beyond the A/A gap-p95 span (which never exceeded +0.2 ms). With 3 reps, one such run, and other-lane load of 13 to 32 %, this is a **screening signal** (a possible lotus31 trim pacing regression), neither resolved nor dismissed. The lotus31 trim median (-2.19 FPS, +2.1 ms p95) hides it. Cells whose deltas are inside the A/A span (mixed8 tier, planted54 tier, lotus31 tier) remain "not distinguished from noise". Note that mixed8 `aa` itself moved -6.39 FPS [-6.99..-0.38] on this machine, so A/A spans differ by scene and are wide. | `loop/analysis.json`, `loop/run-lotus31-{trim,aa}-r*.json`; PX4 table "Delivered pacing" |
| 2 | "Trim is at or above tier everywhere ... tier is not slower than trim in any scene." | True only for the **plant-removal contrast** (all minus noplants: tier +0.90 / +1.36 / +0.67 ms vs trim +1.37 / +2.09 / +0.93 ms). For planted54, the whole-scene **paired GPU p50 delta** has the opposite point-estimate order: tier **+1.80 ms** vs trim **+1.54 ms** (and p95 +3.37 vs +1.85). Whole-frame differences between the tiers are inconclusive (n = 2 paired reps, A/A off/off up to 6.24 ms p50). Do not quote a tier-vs-trim ordering for whole-frame cost. | PX4 headline table (planted54 rows) |
| 3 | "Plant GPU cost ... plant-attributable GPU (all minus noplants)". | All-minus-noplants is **not isolated plant time**. Hiding plants also removes their shadow casting, occlusion and overdraw interactions with everything behind them, so the contrast is a **local estimate** of what plants add to the frame (roughly 1 to 2 ms here), not the cost of drawing the plant meshes alone. The 300 valid timer-query samples per condition (lotus GPU analysis) fix missing-query selection for those captured draws; they do not fix this. | `gpu-lotus31/analysis.json` |
| 4 | The new PL3 geometry test (`test/pl3-deterministic.test.ts`) was described as flag-off parity ("flag-off geometry is independent of the detail key and gate mode"). | It hashes values **converted to Float32** (FNV-1a over attribute and index values), not the original typed-array bytes, and compares code paths **within the same build / implementation**. It is a **same-build regression check**, not a cross-build equivalence or an older-build byte-parity test. PX4's NOT-validated line already said it is not bit-equality with a pre-PL1 build; this makes the limit explicit. | `test/pl3-deterministic.test.ts` |
| 5 | The `?pl1g` URL controls are confined to dev and harness builds (PX4 claim, source level). | Source-level only until tested. **Smoke test below** (shipped build, live site). | `src/render/plant3d.ts` line 57 |

What stands unchanged: collection coverage 7200/7200 on every page and condition; geometry vertex budgets; the visual-difference results (whole-image mean absolute difference cannot exclude localized silhouette changes, so the side-by-side images remain the evidence for the visual tradeoff); plant tiers stay experimental pending target-device (Iris Xe) pacing and visual acceptance. The vsync-on runs with six seconds of warm-up answer the pacing question only for the tested Arc setup, with the uncertainty above.

## Smoke test: ?pl1g on a normal shipped build (task 2)

**Result: no effect.** Live site tanklook.com, build 5292 (b0985d04, a normal shipped build containing PX4's confinement commit 4237edd0b; `typeof window.__gb` is `undefined` in every run, so the harness handle is absent). Fresh headless Edge per condition, real UI clicks: blank 20 long, six plant species added (Hornwort, Ludwigia, Anacharis, Water lettuce, Lotus, Cryptocoryne; all six adds succeeded), `Math.random` seeded, 6 s settle, 4 s window. Metrics are injected GL counters: cumulative `bufferData` bytes (geometry uploaded) and vertices submitted per frame (drawElements/drawArrays, instanced included), 102 / 102 / 113 / 90 frames sampled.

| Cond | Query | bufferData bytes | bufferData calls | Vertices per frame (median = min = max) |
|---|---|---|---|---|
| A1 | `?pl1=all` | 73,606,728 | 450 | 591,638 |
| B | `?pl1=all&pl1g=0` | 73,606,728 | 450 | 591,638 |
| C | `?pl1=all&pl1g=count` | 73,606,728 | 450 | 591,638 |
| A2 (repeat of A1) | `?pl1=all` | 73,606,728 | 450 | 591,638 |
| OFF (positive control, no pl1) | `?x=1` | 82,045,248 | 450 | 631,082 |
| OFF-g0 | `?pl1g=0` | 82,045,248 | 450 | 631,082 |

`?pl1g=0` and `?pl1g=count` give byte-for-byte the same uploaded geometry and per-frame vertex count as the plain `?pl1=all` tier build (and `?pl1g=0` alone equals no-flag). The positive control shows the metric does detect the pl1 change (-10.3 % bytes, -6.3 % vertices per frame). In harness builds `?pl1g=0` would build every species at detail 0.4 (more plant vertices), so an effect would have shown. Screenshot PNG hashes differ in every run (swimming fish) and are NOT used; PNGs for A1 and OFF only are kept (`shot-*.png`). Limits: one 20 long tank and one seed; vertex equality is strong evidence of identical geometry, not a pixel proof.

## Iris Xe protocol

Written as `research/perf/px5/protocol.md` (counterbalanced matched blocks, all-off block of the same shape, logged background load, predefined delivered-gap p95 threshold). Not run: this machine has no Iris Xe.

## Raw data

`research/chatgpt/data/PX5/smoke-results.json` (all six records), `research/chatgpt/data/PX5/shot-A1.png, shot-OFF.png (the other four were not kept, size)`. Per-frame vertex arrays are summarized (median/min/max), not saved raw. The protocol (task 3) has no data (no Iris Xe here).

## Measurement record

1. **SHA.** Live site build 5292 (b0985d04) for the smoke test; addendum and script committed on this branch (sha in the queue entry). Baseline: the OFF condition on the same build.
2. **Configuration.** https://tanklook.com/, Edge headless (ANGLE D3D11, Intel Arc Pro iGPU, same Core Ultra 7 165H laptop as PX4), viewport 1400 x 1000, DPR 1, defaults, fresh profile per condition, other lanes ran concurrently.
3. **Individual measurements.** `research/chatgpt/data/PX5/smoke-results.json`.
4. **Reproduce.** `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/px5-pl1g-smoke.mjs` (default `--url https://tanklook.com/`).
5. **Limitations.** Deterministic counters, so no A/A noise issue (A1 vs A2 identical); one scene; one build; the live build, not a local production build; corrections 1 to 4 are re-readings of PX4 data, nothing re-measured.
