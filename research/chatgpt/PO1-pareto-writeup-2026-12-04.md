# PO1 — R300 performance / visual-quality Pareto investigation (milestone 1: bottleneck evidence and shortlist)

Lane PO1, 2026-12-04. Charter: GitHub issue #5. Status: **milestone 1 (profiled bottlenecks + shortlist), awaiting ChatGPT challenge of the selection.** No variant is built yet; nothing is queued as code.

## Measurement record
1. **Commit benchmarked:** `5f0a83ddf1bb840462bec62f68218e7b31d97644` (origin/main at dispatch), built with `VITE_GB_HANDLE=1 vite build`. Baseline for every later variant is this SHA. A4 (R295 WeakRef) is NOT included and stays out of variants.
2. **Configuration:** headless Edge, D3D11/ANGLE, hardware GPU (same Arc-class iGPU as PF1; `hardware.renderer` is in every run JSON), canvas 1050x850 DPR 1 (half 525x425, quarter 262x212 for the sweep), Full quality, fx defaults, `--disable-gpu-vsync --disable-frame-rate-limit` so a light scene is not clamped to 60 Hz. Seeded `Math.random`. Scenes: `research/perf/stress-scene.json` (72x24x24, 260 plants), `src/examples/planted.json` (dense planted), `ss2-blackwater` (fish-heavy), `reef` (cross-check), `ss2-clownnano` (ordinary small control).
3. **Measurements:** per-run raw arrays (draw timestamps, CPU submit ms, calls, triangles, pixel ratio, GPU timer ms, rAF intervals) in the zips below; statistics computed from those.
4. **Reproduction:** `node scripts/po1-bench.mjs --plan research/perf/po1/plan-baseline.json --dir <dir> --reps 3 --gpu [--pin]` (run via `scripts/lowprio.ps1`); hide-bucket: `bash scripts/po1-hide.sh <dir> 3 60`; inventory: `node scripts/po1-inventory.mjs --dist dist-perf-base --scenes name=path,... --dir <dir>`.
5. **Known limitations:**
   - **Baseline (delivered-fps) runs were NOT pinned** (the pin option was added afterwards) and ran on a shared machine at 17-37 % CPU busy from other chats (recorded per run). Run-to-run spread is 15-30 % on the same config (e.g. planted fixed orbit 36.7 / 35.9 / 46.0 fps). Treat as a map of limits, not as exact fps.
   - **Hide-bucket GPU timer is bimodal** between runs of the same scene (same-scene A-side GPU 24 ms in some runs, 75-130 ms in others: a power-state / timer artifact of one-draw-per-rAF with a query). Only paired A-B differences inside a run are used, and runs in the slow mode are flagged. CPU values are stable.
   - One run failed (nano-orbitfix r2, EBUSY on profile dir); 62/63 baseline runs valid. A-vs-A inside the hide run (`*-none`): GPU saved -1.6..+2.1 ms, CPU -1.0..+0.3 ms = the noise floor for those numbers.
   - Camera motion is a synthetic az orbit through the app's own store/loop; swim is the app's own throttled redraw cadence. One device only (no second tier).

## 1. Delivered frame rate (62 runs, 3 reps, real draw intervals)
Fixed quality = governor off (`adaptive=false`); adaptive = the shipped governor. Ranges are the 3 runs. "Quarter" = 262x212 canvas.

| Scene | orbit fixed fps | orbit adaptive fps (mean pixel ratio) | settled swim fps | half / quarter size fps (fixed) | p95 draw gap fixed |
|---|---|---|---|---|---|
| stress | 23-27 | 26-32 (0.50) | 19-23 | 26-41 / 40-43 | 56 ms |
| planted | 36-46 | 50-53 (0.64) | 33-36 | 65-74 / 69-108 | 36 ms |
| blackwater | 50-53 | 59-63 (0.80) | 36-39 | 83-105 / 120-132 | 26 ms |
| reef | 102-107 | 104-107 (1.0) | 39-41 | - | 20 ms |
| nano (control) | 171-199 | 166-172 (1.0) | 42 | - | 8 ms |

Reading: planted and blackwater are **pixel-bound** (fps rises 2.0-2.5x at quarter size); stress is **mixed** (only 1.6x at quarter size, CPU submit 39 ms with GPU 39 ms: both near-equal limits, i.e. the PF1 note "geometry-bound, resolution-insensitive" does not reproduce on current main, which already has single-pass fish cards). Reef and nano are not problems. The governor already lifts the heavy scenes 20-40 % during motion. **Settled "swimming" is throttled by the loop itself** (redraws at `min(200, max(33, 3 x cost))` ms plus 20 Hz caustic steps), so settled fps is 19-41 regardless of scene weight.

## 2. What the scenes submit (inventory, exact numbers in data/inventory/)
Triangles (M): stress 7.2 total = plants 2.63, fish 2.60, "other" 1.62 (of which instanced grain/scatter ~0.79, cached shader meshes 0.51, one transparent contact layer 0.23), hardscape 0.34. planted 3.5 total = plants 1.16, fish 0.97, other 1.31 (instanced grain scatter 1.07), hardscape 0.04. blackwater 2.2 = fish 0.66, plants 0.42, hardscape 0.37, other 0.80.

**P-G1 gate (growth-index pruning) fails:** triangles whose three vertices have shader growth state <= 0 at the current growth (exact float32 GROW_VERT semantics, read from `aGrow` + `aGrowth`): stress 242 k of 2.63 M plant tris (9.2 %, 3.4 % of everything submitted; threshold was 15 % or 0.5 M), planted 0 of 1.16 M, blackwater 203 k of 417 k (49 % of a small bucket, ~9 % of the scene). Mixed (partially grown) triangles are 0-2 %. Not pursued: expected gain below the noise floor, and removing indices from a shared buffer adds ownership risk.

## 3. Where the time goes (hide-bucket, alternating frames, ms saved A - B, per run, pinned, frozen clock)
GPU ms saved (3 runs) / CPU ms saved. Only runs whose A-side GPU was in the normal mode (~24 ms) are reliable for GPU; stress GPU A-side was 42-130 ms (timer mode), so its GPU numbers are direction only.

| Scene | plants | fish | grains (instanced scatter) | cached shader meshes | A/A control |
|---|---|---|---|---|---|
| planted (A GPU ~24 ms, CPU ~15) | **GPU 8.8-10.8**, CPU 0.3-1.0 | GPU 5.7-6.3, **CPU 9.5-10.3** | GPU 3.3-3.5, CPU 0.2-0.4 | GPU 0.2-0.3, CPU 0.5-0.8 | GPU -1.6..0.4 |
| blackwater (A GPU ~24, CPU ~14) | GPU 2.3-3.1, CPU ~0.1 | GPU 4.3-5.1 (+one 17 outlier), **CPU 8.4-9.9** | GPU 6.5-7.6 (2 runs, slow GPU mode), CPU 0.2-0.8 | GPU -1.7..1.0 | GPU -0.3..-0.1 |
| stress (noisy GPU) | GPU 5.5-54 (direction: large), CPU 2-4 | GPU 18-29, **CPU 36-39 of ~50** | GPU 2.3-9.3, CPU ~0 | ~0 | GPU -0.4..2.1 |

Diagnosis: (a) **planted is a plant-pixel/vertex GPU scene**: plants ~38 % of GPU; (b) **fish are the CPU cost everywhere** (9-10 ms of ~15 ms CPU in the ordinary scenes, ~75 % of CPU in stress) and a mid-size GPU cost; (c) the **instanced gravel/sand grains are a real, previously unlisted GPU cost** (~3.4 ms of 24 in planted, ~14 %) for sub-pixel-sized geometry; (d) cached shader meshes are negligible.

## 4. Shortlist (up to three families) and rationale
Swaps vs the charter's example list are marked.

- **A. Fidelity-preserving: fish draw-submission CPU cost (invisible optimization candidate).** Measured: fish are 9-10 ms of CPU in planted/blackwater and 36-39 of 50 in stress; fish LOD and lazy anatomy stay closed (not touched). Work: profile the fish draw path on current main (`scripts/perf-profile.mjs`) for three.js per-draw bookkeeping that does not change pixels (program-key churn from `needsUpdate`/material flags, redundant per-draw uniform uploads, matrix/bounds work, per-fish material duplication), and fix only what is invisible and test-covered. **P-G1 dropped** (gate fails, section 2), replaced by this on measured evidence. Gain shows as lower CPU p95 and fewer long frames where CPU-bound (stress, blackwater swim).
- **B. Visible-tradeoff geometry detail (reversible, flag-gated).** Two parts, ordered by measured cost: **B1 gravel/sand grain instance detail** (swap-in: the charter's B names plant geometry only; measured, grains are 3.4 ms in planted and 0.8-1.1 M tris, so a cheaper grain mesh/instance count is a better-measured target; visible tradeoff to be judged at close range); **B2 targeted plant geometry** for the top-triangle species only (plants are 38 % of planted GPU), only if the per-species inventory finds a small set of dominant builders; no library-wide reduction, silhouette and leaf coverage preserved, close-up check.
- **C. Rendering cost/quality through the existing governor and fx flags.** Pixel-bound scenes (planted, blackwater) gain 2.0-2.5x at quarter size; the governor already reduces ratio in motion only. Measure (alternating frames, live uniform switches via `__fx`) which secondary passes cost what on planted/blackwater/stress, and test the existing governor budget (`govBudget` 26 ms default) and settled-redraw cadence as policy variants. No new governor; nothing becomes a default.

## 5. Review questions for ChatGPT
1. Is the measurement valid? In particular the unpinned baseline noise, and the hide-bucket use of paired A-B differences with a bimodal GPU timer.
2. Is the selection right: P-G1 dropped on the gate, B1 (grains) swapped in ahead of plant geometry, A re-aimed at fish CPU submission? Is any family dominated or missing given section 3?
3. Anything in section 1 that suggests a different bottleneck (e.g. the settled-redraw throttle) worth a family?

## Raw data
`research/chatgpt/data/PO1-pareto/`: `baseline-raw-runs.zip` (62 per-run JSONs with raw arrays), `baseline-stats.json`, `baseline.log`, `hide-raw-runs.zip` (45 run JSONs), `hide.log`, `inventory/*.json`, `plan-baseline.json`. NOT saved: browser traces, screenshots (visual evidence starts with the variants).

## Queue / status
Tooling: `scripts/po1-bench.mjs`, `po1-inventory.mjs`, `po1-hide.sh` (branch `claude/nostalgic-cohen-b5c59e`, tooling queued as `ready/nostalgic-cohen-b5c59e-*`; no app code changed). Variants: none yet.

## Update 2026-12-05: milestone 2 (variant results) and owner package
ChatGPT review 1 (PR #3 comment 7419480214, marker 7419515074) kept families A, B, C, asked for settled cadence under C and reversed-order / valid-pair reporting; all incorporated. Variant results, per-run tables, paired stills, known regressions and the owner decision list: `research/chatgpt/PO1-owner-package-2026-12-05.md`. Raw data additions in `data/PO1-pareto/`: `variants-raw-runs.zip`, `variants2-raw-runs.zip`, `uni-confirm-raw-runs.zip`, `uni-confirm-v1-raw-runs.zip`, `fx-raw-runs.zip`, `analysis-*.txt`, `images/`. Implementation SHA for all variants: `exp/po1-r300` (not queued as code; flags default off). Not saved: browser traces. Unicache's first confirm run (v1) is kept as the pre-fix evidence.

## Update 2026-12-05 (review 2 refinement)
ChatGPT review 2 found that flag-off grain geometry differed from main (commented-out attribute deletes). Fixed in `exp/po1-r300` @ `9adb29dfd3a1faf41618b81e8e357b49b226aac2`; flag-off stills match pinned main (<=42 px of 790 772, delta 1); grain8 and unicache re-measured with rotated order (24 configs x 3 reps, pinned). Result: grain8 positive but noisy on planted (+11-24 %), inconclusive elsewhere; unicache shows no benefit and a reproduced tail regression (demoted); earlier stress-swim unicache gain did not repeat; cad power unmeasured. Details and tables: `PO1-owner-package-2026-12-05.md` (correction section). Raw data added: `data/PO1-pareto/rerun-raw-runs.zip`, `analysis-rerun-rotated.txt`, `rerun.log`, `plan-rerun.json`, `parity-flagoff-vs-main.json`. Not saved: browser traces. Reproduce: `bash scripts/po1-rerun.sh` (run via `scripts/lowprio.ps1`). Measurement caveats unchanged: shared machine, per-run spread up to 25 %.
