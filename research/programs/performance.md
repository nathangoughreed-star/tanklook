# Program 4: performance and frame rate (R329, lane PX1)

Charter: `PROGRAMS.md`. Owner of this file: PX1. Created 2026-12-06 (milestone 1). Machine for every number: Intel Core Ultra 7 165H, Intel Arc Pro iGPU (shared with every other lane), Windows 11, headless Edge D3D11/ANGLE, 1050x850 canvas at DPR 1, Full quality, fx defaults, vsync off.

## 1. State of play (reconciled from PO1, PF1-PF3, R292-R295, B-33)

### DONE (on main)
| What | Evidence / sha | Result |
|---|---|---|
| R292 PF2-A1: viewer.draw skipped redundant work (unconditional `setSize`, style writes, colour read, per-mesh `concat`) | queue `ready/pf2-perf-221ecb9a`; `PF2-A1-A2-A4-writeup-2026-12-03.md` | setSize 30 to 0 per 30 frames; pixel parity within 2/255; speed-up NOT claimed |
| R295 PF2-A4: `gear3d` live-mesh list holds WeakRefs, so replaced tank scenes can be collected | `c983faf81`, queue `ca15d026f` | Heap climb 15.4 MiB per scene cycle fixed; **re-verified on current main by PX1 2026-12-06: 0.3 MiB per cycle** (section 4) |
| R294 retention harness (`scripts/perf-retention.mjs`, `compare-retention.mjs`, `perf-ab.mjs`) | `research/perf/pf2/` | Tooling; PX1 adds `scripts/px1-retention-summary.mjs` (pass/fail verdict) |
| PF1 perf harness (`scripts/perf-harness.mjs`): alternating A/B in one page, pinned cores | `research/perf-harness.md` | A/A ratio repeatable to +-1-3.6 %; absolute ms are not (+-15 to +-75 %) |
| R300 PO1: delivered-frame bench `scripts/po1-bench.mjs`, scene inventory, hide-bucket attribution | `PO1-pareto-writeup-2026-12-04.md`, `data/PO1-pareto/` | Planted and blackwater are pixel-bound; fish are the CPU cost (9-10 ms of ~15 ms; ~75 % of stress); grains ~14 % of planted GPU; plants ~38 % of planted GPU |
| R300 `?po1=gov20` (motion governor budget 20 ms, default 26) as an opt-in address flag | `eff752564`, queue `991b7bb0b` | +19-23 % fps in motion on pixel-bound scenes; softer only while the camera moves; OFF unless in the address; first dogfood point (R296 row) |
| B-33 / R325 cadence benchmark, pose logging and `--vsync` in po1-bench | `3d4dc7d1c`, `ea1267022`, `PO1-B33-cadence-2026-12-06.md` | L6-R1 "one clock" not triggered: light scenes step evenly (CV 0.01-0.2), heavy scenes are cost-throttled |

### FAILED / CLOSED (do not reopen without new evidence)
| Approach | Why closed |
|---|---|
| unicache (skip redundant uniform uploads, `?po1=unicache`) | Closed twice. PO1: no fps gain, p95/p99 tail worse. **PX1 2026-12-06 (new evidence, `PX1-unicache-tail-2026-12-06.md`):** forcing a GPU sync every draw did not remove the tail, so it is not back-pressure; and per-frame alternating A/B shows the CPU saving on current main is about 0 % on planted and blackwater (A/A floor +-1.6 %) and 2-3 % (about 1-1.5 ms of 51) on stress. Not worth any tail risk; no flag on main; diagnostic patch in `research/perf/px1/` |
| P-G1 growth-index pruning | Gate failed: 3.4 % of submitted triangles on stress, 0 on planted |
| PF2-A2 lighting once per draw (R293) | 0.06 ms per frame, below the 0.5 ms target; patch held in `research/perf/pf2/a2-lighting-HELD.patch` |
| LZ1 A3 lazy fish anatomy | cold-load A/B: 0 of 3 scenes reached the 10 % rule, throttled planted was 11 % slower; reverted |
| Pinning to get absolute-ms repeatability | Does not work on this shared PC (`perf-harness.md`); only alternating A/B ratios are trusted |
| Plant geometry B2 | Deferred: no small dominant species set (stress plants average 10 k triangles over 260 meshes) |

### HELD for Nathan (visible compromises; nothing is default)
- **grain8** (`?po1=grain8`): roughly +11-24 % on gravel-heavy planted tanks, close-up gravel turns faceted.
- **shadows off** (`?fx=-shadows`, existing switch): +13-25 % on pixel-bound scenes; loses contact and cast shading.
- **gov16** (`?po1=gov16`): +38-59 % in motion, softer while moving.
- **cad** (`?po1=cad`): settled redraw cadence 25 ms at 2x cost: +39-46 % settled draws on light scenes; power cost unmeasured.
- gov20 is the suggested first dogfood point and sits in the R296 dogfood row. Decisions: `PO1-owner-package-2026-12-05.md`.

### UNFINISHED
- ~~PF3-A6a and WK1-A5~~ RESOLVED 2026-12-06: both queue failures were only merge conflicts; the commits (`b120a7965`, `1d611d972`) are already on main with their tests passing. The two `failed/` branches are stale and can be deleted.
- Fish CPU submission (PO1 family A, 9-10 ms of ~15 ms): profiled but no invisible fix has landed.
- cad power cost, DPR 2 and mobile profile, the owner's own laggy tank, scene-build latency, second GPU tier: untested.
- Long-session (10+ minutes of swim and sway) heap growth: not measured. The retention harness covers tank switches only.

## 2. Budgets (set 2026-12-06)

**How these were set.** Baselines are medians of the PO1 baseline runs (`research/perf/po1/baseline/`, fixed-quality camera orbit, governor off, 9 runs per scene, unpinned, other lanes' load 17-37 %), cross-checked by the PX1 retention run (`data/PX1-retention/`, settled-swim single draws, medians 20.9 / 18.0 / 43.7 ms CPU, higher because the machine was busier: 45 % CPU busy before the run). Draw calls and triangles are deterministic and exact; heap and GPU object counts are exact after GC. **CPU and GPU ms are not repeatable to better than +-15-75 % across sessions on this PC**, so the ms ceilings below are indicative levels; the enforceable contract is the **delta against the same build with the flag off, measured by alternating frames** (section 3). The GPU timer is bimodal (about 24 ms or 75-130 ms for the same planted scene), so GPU ms is a diagnostic, not a gate.

| Metric (per frame, p50 / p95) | planted | blackwater | stress (72x24x24, 260 plants) |
|---|---|---|---|
| Baseline CPU submit ms (p50 / p95) | 14.5 / 19.2 | 10.2 / 14.3 | 27.8 / 43.0 |
| **CPU ceiling** (baseline + reserve) | **16 / 22** | **12 / 16** | **32 / 48** |
| Baseline GPU ms (p50, diagnostic) | 13.9 (24 in the normal-mode hide runs) | 10.4 (about 24) | 27.6 (timer noisy) |
| **GPU ceiling** (indicative) | **16 / 24 hide-run mode** | **12 / 25** | **31** |
| Baseline draw gap p95 (fixed orbit) | 20 ms | 15 ms | 44 ms |
| **Draw-gap p95 ceiling** | **23 ms** | **18 ms** | **50 ms** |
| Baseline draw calls | 826 | 705 | 2316 |
| **Draw-call ceiling** | **900** | **780** | **2500** |
| Baseline triangles | 3.48 M | 2.25 M | 7.21 M |
| **Triangle ceiling** | **3.7 M** | **2.4 M** | **7.6 M** |
| Baseline JS heap after GC (steady) | 40 MiB | 40 MiB | 52 MiB |
| **JS heap ceiling** | **48 MiB** | **48 MiB** | **60 MiB** |
| GPU/engine objects (steady, current) | 664 geometries, 109 textures, 61 programs | 639, 109, 60 | 1080, 109, 62 |
| **Object ceilings** | geometries 750, textures 120, programs 70 | 720 / 120 / 70 | 1150 / 120 / 70 |
| Active geometry bytes (current) | 87 MiB | 45 MiB | 218 MiB |
| **Geometry bytes ceiling** | 95 MiB | 50 MiB | 235 MiB |
| Backing storage (ArrayBuffer, whole page after the three-scene cycle) | 578 MiB | 578 MiB | 588 MiB |
| **Backing-storage ceiling** | 640 MiB | 640 MiB | 650 MiB |
| Retention slope (heap per scene-switch cycle) | **<= 1 MiB** (measured 0.3) | | |

**Baseline workload split (correction 2026-12-06, PR #3 review comment 7456876002; `node scripts/px1-baseline-split.py`).** The CPU, GPU and draw-gap rows above were set from PO1 rows that mix canvas sizes: their CPU p50 / p95 match the HALF-size fixed-orbit configuration (525 px canvas), not the full-size one. Medians over the three runs of each configuration (`data/PO1-pareto/baseline-stats.json`, camera orbit, governor off, unpinned, other-lane load 17-37 %):
| Configuration | planted CPU p50 / p95, GPU p50, draw-gap p95 / p99, fps | blackwater | stress |
|---|---|---|---|
| full size (986 px canvas), fixed quality | 25.2 / 34.6, 25.1, 36.0 / 42.4, 36.7 | 17.6 / 24.7, 18.6, 25.8 / 29.1, 50.8 | 39.2 / 55.1, 38.6, 56.5 / 68.5, 24.8 |
| half (525 px) | 14.5 / 18.8, 13.9, 20.1 / 23.0, 66.9 | 10.2 / 14.3, 10.4, 15.2 / 18.5, 89.6 | 27.8 / 43.0, 27.6, 43.7 / 52.5, 33.1 |
| quarter (262 px) | 11.3 / 17.3, 10.8, 18.2 / 20.1, 80.6 | 6.8 / 10.9, 7.5, 11.7 / 13.8, 123.4 | 21.9 / 29.1, 21.4, 29.8 / 35.3, 42.9 |
Provisional planning rule until the target tier is measured on real hardware: the reserve split below is ADDITIVE and workload-independent (it is a ms allowance), so the ceiling for a configuration is that configuration's baseline plus the reserve. Full-size orbit ceilings: CPU p50 / p95 planted 26.7 / 37.4, blackwater 19.4 / 26.4, stress 43.4 / 60.1; draw-gap p95 planted 39, blackwater 29, stress 62. The table above is the half-size configuration and stays valid as that. Absolute milliseconds are diagnostic on this shared machine (the PX1 idle harness reads planted 14.5, blackwater 13.4, stress 44 ms CPU on a different workload: no camera motion, pinned cores, 1050x850); the systems' own deltas (alternating A/B) are the evidence. Still to do: test the combined flags together, including their effect on resolution and cadence.

GPU memory in bytes is not exposed by WebGL; geometry bytes plus texture and program counts stand in for it (the harness reads them).

### Reserve for new behavior and articulation systems (inside the ceilings above)
The reserve is the whole gap between baseline and ceiling; it is the only headroom new systems may use, **combined**. **Allocation: Coordinator 35, 2026-12-06 (the split below stands; reallocation only through the coordinator).** Each system states its actual use in its own evidence file:

| Resource (planted / blackwater / stress) | Total reserve | BV1 behavior | LO1 locomotion | AX1 articulation |
|---|---|---|---|---|
| CPU p50 ms | 1.5 / 1.8 / 4.2 | 0.6 / 0.7 / 1.7 | 0.5 / 0.6 / 1.3 | 0.4 / 0.5 / 1.2 |
| CPU p95 ms | 2.8 / 1.7 / 5 | 1.1 / 0.7 / 2.0 | 0.9 / 0.5 / 1.5 | 0.8 / 0.5 / 1.5 |
| Draw calls | 74 / 75 / 184 | 5 % | 5 % | 90 % |
| Triangles | 0.22 M / 0.15 M / 0.4 M | 0 | 0 | 100 % |
| JS heap MiB | 8 / 8 / 8 | 3 | 2 | 3 |
| GPU ms (indicative) | 2 / 1.5 / 3 | 0 | 0 | 100 % |

Behavior and locomotion draw nothing, so their GPU, call and triangle shares are zero; articulation geometry takes those. Per-fish CPU cost times the scene's fish count (planted 31) must fit the CPU row: for example 0.6 ms for BV1 on planted is 19 microseconds per fish per frame.

## 3. How a new system proves it fits (before its default flips)
1. **Flag off = no change.** With the flag off, calls and triangles are identical to main and frozen-clock stills differ only at the A/A floor (a few dozen pixels, max channel delta 1).
2. **Alternating A/B in one page**, flag on vs flag off, same build, through `scripts/lowprio.ps1` (`scripts/perf-harness.mjs --a/--b`, or `scripts/po1-bench.mjs` with a plan whose two configs differ only in the flag). At least 300 alternating pairs per run, at least 5 fresh-browser runs, an A/A run in the same session. Report the median over runs of the per-run delta in ms (ratio times baseline p50) and p95.
3. **Detectability.** The A/A floor is about +-1-3.6 %, which is 0.2-0.5 ms of planted CPU. A share smaller than that (LO1's 0.5 ms) cannot be proven on one fish set: run the system on an amplified scene (the stress scene, or 3-4x the fish) and divide by the amplification, and state the factor.
4. **Pass rules** (all five, per scene, planted + blackwater + stress): (a) CPU delta p50 and p95 within the system's share; (b) draw calls and triangles delta exact and within the share; (c) draw-gap p95/p99 and long-frame counts (over 33 and 50 ms) not worse than the A/A spread (the unicache lesson: a CPU saving or cost is not the whole story); (d) memory: `node scripts/perf-retention.mjs --scenes planted,ss2-blackwater,research/perf/stress-scene.json --rounds 6` with the flag on, then `node scripts/px1-retention-summary.mjs <report.json>` prints RETENTION OK (heap slope <= 1 MiB per cycle, geometries and textures flat) and steady heap within the share; (e) a settled-view still pair if anything is drawn.
5. **Record**: evidence file `research/chatgpt/<LANE>-<topic>-<date>.md` with the raw runs, the load of other lanes during each run (the bench records CPU busy before and after), and a line "uses X of Y reserve". If the use exceeds the share, the lane asks the coordinator to reallocate, or optimizes first.
6. Flipping a default, or anything visible, is Nathan's decision (`node scripts/state-set.mjs ...`).

## 4. Milestone 2 result: memory retention verified (2026-12-06)
Question: after the R295 fix (`c983faf81`) does heap, GPU geometry or texture count still grow across tank switches on current main (`e9c5ba0c6`)?
Method: `perf-retention.mjs`, dev server, planted then blackwater then stress then back to planted, 6 rounds, GC before every sample, undo history cleared by the script, via `lowprio.ps1`.
Result (`research/chatgpt/data/PX1-retention/summary.txt`): heap slope (rounds 2-6) planted 0.29, blackwater 0.36, stress 0.27 MiB per cycle (the earlier unfixed figure was 15.6 MiB, same script: `node scripts/px1-retention-summary.mjs research/perf/pf2/a4-a.json` reports FAIL). Backing storage flat (0.00 per cycle), GPU geometries, textures (109), programs and DOM nodes flat from round 2. The earlier "+1 gpuTexture per cycle" residual is gone. The tiny remaining heap growth decelerates (blackwater +0.7, +0.5, +0.1, +0.2 MiB per cycle) and is not proven zero past 6 cycles. Closed as fixed; not covered: long sessions without tank switches, DPR 2, a user's saved tank, picker-open and UI churn.
Scope caveats (ChatGPT review of PR #3, comment 7456876002; stated by PX2 2026-12-07): (1) The per-cycle figures are NOT matched to PF2: this run loads three scenes per cycle (planted, blackwater, stress), the PF2 rotation loaded six, so 0.29 / 0.36 / 0.27 MiB per cycle against 15.6 MiB is an order-of-magnitude statement about the original defect, not a matched percentage improvement. (2) The earlier transmission-texture finding is NOT closed by this run: route, scene set and build mode differ (this run is a dev server, `perf-retention.mjs`, three scenes), so it says the large scene-graph retention is gone, nothing about transmission textures. (3) Six cycles is a smoke test; the 0.1 to 0.7 MiB per cycle residual is not proven zero. (4) Still owed before any broader memory claim: a long no-switch animation and UI soak (the 20-minute `?bench=<tank>&soak=1` run with a heap trend, PX2 objective 5) and a matched extended rotation (the PF2 six-scene route, more than six cycles, production build). Until both exist, the accurate wording is "the original R295 scene-graph retention is fixed on this route; broader long-session memory is not yet measured".
Owed items now measured (PX2 2026-12-07, `research/chatgpt/PX2-item4-soak-rotation-gpu-split-2026-12-07.md`): matched extended rotation (PF2 six scenes, 12 cycles, production build): heap +0.06 MiB per cycle (PF2 before the fix: 15.6), geometries and backing flat; the texture count still rises by 1 per cycle (175 to 185), so the transmission-texture finding stays open (isolated afterwards, `PX2-pl1-cost-2026-12-07.md` section 3: the leak is the iwagumi scene's `render.bg = frosted` film; black background is flat; mechanism not yet confirmed in code). 20-minute planted soak (`?bench=planted&soak=1`): post-GC heap climbs about 0.9 MiB per minute with the scene-edit count until the 200-entry undo cap (18.6 min), geometries and textures flat after the 2-minute warm-up, no pacing trend, no context loss; behaviour well past the cap is not measured.

## 5. Next objectives (priority order)
1. **Equivalent-fidelity fish CPU submission.** Fish are 9-10 ms of ~15 ms CPU on planted and blackwater and ~75 % of stress. PX1 12-06 (`PX1-fish-cpu-2026-12-06.md`): not the uniform upload transport (unicache), but per-fish material copies (R208 `hookCalm`) that force a full program refresh and upload for every fish mesh (planted 283 materials for 344 fish meshes behind 7 programs). Ceiling of any fix from the alternating-frame test: about 1 ms planted, 1.5 ms blackwater, 5-6 ms stress (12 %). Next: design a partial per-fish uniform push that keeps R208's per-fish pose correctness (coordinate with AX1 for `swim.ts`), behind a flag, with A/B and a stills strip; any pose difference goes to Nathan.
2. **CPU/GPU bottleneck isolation on stress.** Stress is CPU and GPU limited together (39 ms each at quarter size); per-pass GPU attribution is unreliable there because of the timer. Use alternating-frame deltas and a CPU-only draw (skip submit) test to produce a per-scene limiter table that BV1/LO1/AX1 budget against.
3. **Frame pacing of the settled loop.** B-33 showed pose steps are even in light scenes and cost-throttled in heavy ones (planted 11-12 poses a second, stress 3.5-5.9). Candidate: cheaper sway draws (cull and skip static meshes) so the throttle wait shrinks. Flag, default off.
4. **Large-tank scalability.** Scaling curve (plants and fish count versus CPU and GPU ms) on a generated family around the stress scene to find where it stops being usable, and which term grows superlinearly.
5. **Minimum-tier delivery (Nathan's hardware targets, section 10).** Order from his priorities: (a) equivalent-fidelity CPU/GPU work first (objective 1 fish CPU: option A is built behind `?po1=fishu`; next the GPU side of the non-fish buckets from the limiter table); (b) then adaptive resolution, screen-space geometry detail, shadow quality, texture budgets and animation sampling, each behind a default-off flag with a matched strip, turned on only by Nathan; (c) the per-platform measurement plan and reference tanks (section 10); (d) long-session stability (20-minute animation and editing: heap trace and context stability, not yet measured beyond the 6-cycle scene-switch retention in section 4).

## 6. Open decisions for Nathan
- gov20 as the first dogfood point (already in R296), then whether gov16, grain8, shadows off or cad are ever acceptable (four questions in `PO1-owner-package-2026-12-05.md`).
- ~~Target hardware tier~~ DECIDED by Nathan 2026-12-06 (`research/programs/hardware-targets.md`, `research/decisions.md`): see section 10. Targets stay provisional until real-device testing.
- Whether the reserve split in section 2 stands, or BV1/LO1/AX1 should share it differently (coordinator).

## 7. Cost asks answered (2026-12-06, `research/chatgpt/PX1-cost-asks-2026-12-06.md`)
| System | Flag | Measured cost on planted / blackwater / stress | Reserve share | Verdict |
|---|---|---|---|---|
| AX1 breathe | `?breathe=1` | CPU ratio off/on 0.95-1.00 per run, no effect above the +-1-3 % floor (0.4 ms resolution planted); GPU 0.98-1.03 | 0.4 / 0.5 / 1.2 ms | fits, cost not detectable |
| AX1 finart | `?finart=1` | same; fresh-page GPU p50 planted 22.4 vs 22.4-23.1 ms, blackwater 18.6 vs 18.3-18.4 ms | same | fits, cost not detectable |
| AX1 strike | `?strike=1`, strike firing every 0.4 s | CPU ratio 0.975-1.007 | same | fits, cost not detectable |
| AX1 lips | `?lips=1` | not on main yet | | not measured |
| BV1 pandacory | `?bhsp=pandacory` | profile: `mixSim.step` about 1.2-1.3 ms per draw (inflated), fixed once any cory is present (4 corys 1.24, 8 corys 1.31, 0 corys absent); whole-frame delta unresolved on the shared PC; heap +0.95 to +1.26 MiB | BV1 0.6 ms CPU p50 planted, 3 MiB heap | heap fits; CPU at or above the share (probably 0.6-0.9 ms real); fixed overhead is the target before go-live |

## 8. Fish CPU: next-step design
`research/programs/px1-fish-uniform-design.md` (per-fish uniform inventory, four options with measured ceilings: option A hook dedupe about 0.7 / 0.3 / 2 ms, full material sharing about 1 / 1.5 / 5-6 ms). Review by AX1 and LO1 first; no code until then.

## 9. Option A built; limiter table; lower-end proxy (2026-12-06)
- **Option A, `?po1=fishu` (default off, queued `ready/px1-fishu-8c7747009`, `PX1-fishu-2026-12-06.md`).** Per-fish uniform record: the unchanged hook runs once per fish per render call and later meshes copy it. Flag off = main (the old body is moved verbatim into `hookDraw`). Uniform trace bit-exact on 3 scenes x natural / perturbed / no-anatomy fish x AX1 flags off and on (0 differences in 18 runs, negative control caught); stills at the A/A floor (at most 35 of 790,772 pixels, 1/255). Alternating A/B CPU p50: planted -0.4 ms (3 %), blackwater about 0, stress -1.2 ms (2 %), planted with all four AX1 flags loaded -1.5 ms (8-9 %); GPU unchanged. The default flip waits for LO1 (assumptions in the notes folder) and Nathan.
- **Limiter table (`PX1-limiter-lower-end-2026-12-06.md`).** planted and blackwater are GPU-limited (GPU about 1.6-1.8x CPU), stress is co-limited (CPU 44, GPU 46-51 ms). Fish are 65-74 % of CPU in every scene and 18-24 % of GPU; plants are 39 % of planted GPU and 4 % of its CPU; blackwater GPU is 65 % the non-fish non-plant bucket. Fixed CPU with nothing drawn: 2.2-2.6 ms (6.5-6.9 stress). Consequence for the reserve (section 2): BV1 / LO1 / AX1 CPU shares do not cost delivered frames on planted and blackwater on this machine, but they do on stress and on a lower-end CPU.
- **Lower-end proxy (DPR 2 + 4x CPU throttle).** CPU p50 planted 78-85 ms, blackwater 99-103 ms, stress 265-339 ms (5-7x), so every scene becomes CPU-bound and fish CPU is worth about 5x more there. A GPU-side proxy does not exist in the harness. Tier definition remains Nathan's decision (section 6).

## 10. Hardware targets and per-platform measurement plan (Nathan 2026-12-06; provisional until real-device testing)
**Minimum-supported reference tiers** (engineering references, not whitelists): Windows i5-1135G7 / Iris Xe / 8 GB; Mac M1 / 8 GB; Galaxy A54; iPhone 11 (A13); Galaxy Tab A9+ (SD695); iPad 9th gen. Intel UHD 620 is a stretch compatibility target only: full quality is not constrained around it. **Goals at the minimum tier:** sustained 30 FPS on simple and typical tanks, 20 FPS on stress tanks; p95 frame interval at most 50 ms typical and 75 ms stress; responsive editing and camera; stable over 20-minute animation and editing sessions. **Comfortable hardware:** 45-60 FPS typical, 30 FPS complex. Phones, tablets and computers are told apart by viewport, pixel budget, thermal limits and observed performance, never by device identity; biology, design functions and stocking accuracy are identical on every platform.

**Where this machine stands against the minimum tier (screening estimate, not a measurement of any target).** The dev machine (Core Ultra 7 165H, Arc iGPU) is faster than the Windows reference: from public specifications the 1135G7's single-thread speed is about 1.5-2x lower and Iris Xe's shader throughput about 2x lower (estimates; confirm on a real i5-1135G7). So the local screens are: CPU = this machine with a 2x CDP throttle (the 4x throttle used in section 9 is closer to a phone CPU and is a harsher screen), GPU = this machine's GPU time times about 2 for pixel-bound parts (the DPR 1 to DPR 2 runs, 4x the pixels, raised GPU p50 only 1.5x on planted, 1.8x on blackwater and 1.4-1.7x on stress, so the cost is not purely pixel-bound and the factor is a range). To hold 30 FPS (33 ms) on the Windows tier, this machine must therefore show roughly 16 ms CPU and 16 ms GPU on typical tanks, and about 25 ms each on stress for 20 FPS (50 ms). Today (section 9): planted CPU 15 / GPU 27-41, blackwater 14 / 21-27, stress 44 / 46-51. CPU is near the line on typical tanks (and over it on stress by about 1.8x); GPU is over the line on every scene by 1.3-2x. Reading: fish CPU work (option A, and further equivalent-fidelity fixes) matters most on stress; typical tanks at the minimum tier are GPU-bound, which makes the non-fish buckets (plants 39 % of planted GPU, water/room/post 65 % of blackwater GPU) and the flagged adaptive-resolution mechanism the levers that decide whether 30 FPS is reachable. This is an estimate until a real i5-1135G7 run.

**What can be measured locally and what needs a real device.**
| Question | Locally (this machine) | Needs a real device |
|---|---|---|
| CPU cost of an app change (ms per frame) | yes: alternating-frame A/B, CPU throttle 2x (Windows tier) and 4x (phone-class) as screens | absolute fps on A54, iPhone 11, iPads, M1, Iris Xe |
| GPU cost of an app change | relative only (alternating frames, hide-bucket deltas); DPR and canvas-size scaling as a pixel-bound proxy | any absolute GPU time, tile-based mobile GPU behavior, fill-rate and bandwidth limits, driver differences |
| Delivered-frame pacing, p95 interval | desktop Edge, `scripts/po1-bench.mjs` (vsync on) | presented-frame pacing on Android Chrome and iOS Safari (their compositors, refresh rates, power modes) |
| Animation cadence (poses per second) | B-33 method on desktop | mobile (the loop's own throttling decides it) |
| Interaction latency (input to next presented frame) | desktop only | touch input and gesture handling on phones and tablets |
| Memory | `perf-retention.mjs` heap and GPU object counts (section 4) | mobile memory ceilings (iOS Safari tab kill, Android low-memory); no `performance.memory` on iOS |
| Thermal degradation | not measurable in headless desk runs | 20-minute run on each device, first 2 minutes vs last 5 minutes |
| Graphics-context stability | count `webglcontextlost` / restored in long runs | backgrounding, rotation, memory pressure on mobile |
| Emulation and throttling | screening only: they do not establish mobile GPU performance (Nathan) | |

**Reference tanks (reproducible, in the repo):** simple = `src/examples/ss2-clownnano.json`; typical = `src/examples/planted.json` and `src/examples/ss2-blackwater.json`; stress = `research/perf/stress-scene.json`. Fixed seed, frozen fx clock, fixed canvas per platform class (desktop 1050x850 at DPR 1 and DPR 2; phone 375x812 at the device's reported DPR), orbit and swim modes as in `scripts/po1-bench.mjs`. Add a large-tank scaling family (objective 4) only when a minimum-tier miss needs it.

**Per-platform plan.**
1. Desktop (this machine now, an i5-1135G7 / M1 later): `po1-bench.mjs` delivered-frame pacing with the GPU timer, `perf-harness.mjs` alternating-frame A/B with `--throttle 2`, `--throttle 4` and `--dpr 2`, `perf-retention.mjs` for heap and GPU objects, and a 20-minute swim-and-edit soak with the heap and frame-time trend (not yet run).
2. Android Chrome (Galaxy A54, Tab A9+) and iOS Safari (iPhone 11, iPad 9th gen): no remote automation exists in the repo and none is planned without Nathan's yes. Proposed minimum: a page-address flag that runs the reference tank for a fixed time and shows the result (frame-interval p50 / p95 / p99, long-frame counts, pose cadence, `webglcontextlost` count, heap where the browser has it, a copyable JSON), which a tester opens on the device and sends back. It would be new instrumentation behind a flag and does not change the image. Borrowing a device needs nothing; **buying or renting devices or a paid device cloud needs Nathan's explicit yes (asked through the coordinator; not planned around).**
3. Reporting: one table per platform per reference tank with p50 / p95 frame interval against the goals above, plus thermal and context-stability notes. Any adaptive-quality mechanism that changes the image is a flag, default off, with a matched strip; turning it on is Nathan's decision.

## 11. State for PX2 (2026-12-06, written by PX1 at handoff)

**On main:** option A (`?po1=fishu`, default off, exact-uniform trace test `test/fishu.test.ts`, `scripts/px1-fishu-trace.mjs`), the limiter table, lower-end proxy, cost asks, retention tooling, hardware targets (section 10), and all `research/chatgpt/PX1-*.md` write-ups.
**Queued:** `ready/px1-bench-0812812c4` (commit d956fdbee): on-device bench page `?bench=<clownnano|planted|blackwater|stress>[&mode=swim|orbit|both][&secs=N][&soak=1][&edit=1]` (`src/render/benchPage.ts`, `scripts/px1-bench-page-check.mjs`), lazy fishu record (flag off allocates nothing), hardened retention gate (`scripts/px1-retention-summary.mjs`, exit 2 NO VERDICT without complete evidence, gates backing slope too, test `test/px1RetentionGate.test.ts`), pandacory block A/B (`scripts/px1-block-ab.mjs`), live fishu check (`scripts/px1-fishu-live.mjs`), baseline split (`scripts/px1-baseline-split.py`), raw data `research/chatgpt/data/PX1-bv1-settle/` and `PX1-fishu/live-*.json`. Live URLs are `https://tanklook.com/?bench=<tank>` once it deploys (check `node scripts/live-status.mjs`). **Failed:** none known. Verify the entry actually landed before relying on any of this.
**BV1 cost settled:** pandacory fits the 0.6 / 1.1 ms reserve (sim step +0.1 to +0.4 ms, whole frame inside the +-0.5 ms floor; fixed about 0.2 ms, about 0.025 ms per extra cory). The old profile-based 0.6-0.9 ms estimate was profiler inflation.
**Fishu review items (PR #3 comments 7462876880, 7456876002):**
- Done: lazy allocation (flag-off resource parity by construction, not measured against pinned main); live-motion parity in the animated loop, 0 mismatches over 142,500 (planted, AX1 flags off and on), 553,000 (stress), 4,500 (mouth1), 131,000 (bh1) mesh draws; retention budget baseline split by canvas size (Baseline workload split paragraph, section 3); retention gate hardened.
- Missing before a default flip can be asked: (1) normal-loop pacing result: plan `research/perf/px1/plan-fishu-loop.json`, runner `fishu-loop.sh`, output `research/chatgpt/data/PX1-fishu/loop/` (was still running at handoff, NOT analyzed and NOT committed; analyze with `scripts/px1-analyze.py`: CPU and gap p50/p95/p99, long33/50, pose cadence); (2) flag-off heap and build/rebuild comparison against pinned main (measure); (3) material/program transition and refresh counting plus hook vs refresh vs submit time separation; (4) LO1 review; (5) Compare view and export beyond thumbnail; (6) real minimum-tier hardware (use the bench page); (7) a longer soak. Keep fishu experimental; unicache stays closed.
- Retention scope caveats still to state in section 4: per-cycle figures are not matched to PF2 (three scene loads per cycle vs six); the transmission-texture finding is not closed; six cycles is smoke; a longer no-switch soak and a matched extended rotation are needed.
**R332 (fish detail by size), cost-model plan:** AX1's `?detail` slice is `ready/ax1-articulation-7307592b3`. AX1 channels cost about 0.03 ms, so gains must come from animation sampling (cadence of drawn-only fields). **PX2 2026-12-07 measured result (`research/chatgpt/PX2-R332-cost-model-2026-12-07.md`): that 0.03 ms figure was wrong; breathe + finart + strike cost +0.7 / +0.5 / +1.5 ms of hook time per frame (planted / blackwater / stress), `?detail=1` adds +0.8 / +1.0 / +2.5 ms hook and +0.8 / +0.8 / +2.7 ms CPU with nothing skipped, and the animation-sampling ceiling (pose copy only, k=4, fish under 45 px) is 0.3 / 0.9 / 1.9 ms per frame, 1 to 4 % of CPU.** First check mesh and texture resolution against the closed list (failed approaches: unicache, mesh/texture LOD) and reopen only with new evidence, stating it. Then: per-fish cost of each axis (mouth/jaw/gill, fins and secondary motion, animation sampling, surface detail) against projected size on planted, blackwater, stress (alternating A/B for flag-only, `px1-block-ab.mjs` for flags that rebuild), then A/B plus strips at 2-3 zooms on AX1's allocation flag. LO1's guard: `test/simDrawGuard.test.ts` proves the sim never reads the draw layer and that the pose stream is bit-identical at any draw read cadence; the allocation flag may only change cadence and its on/off pair goes into that test's `cadences`. Sampling-safe fields (copied from LO1-sampling-safety-for-AX1.md):
- Safe to sample less often (drawn animation only): tail beat and body wave `calm`, `beat`, `thrust`, `headWhip`, `headWhipHz` (shader integrates beat phase from time; ramp amplitudes, never sample a beat PHASE at low rate); body shape `bend`, `und`, `curl`, `ss`, `dip` (8-15 Hz with linear interpolation is invisible for small or far fish; never hold-and-jump); fins `fan`, `finAmp`, `pelvicAmp`, `finCalm`, `flare`, `dorsalFold`, `fold`; AX1 pectoral inputs `pecBrake`, `pecTurn`, `pecRev` (already smoothed 0.15 s); `sub`, `disp` (rare state codes, 10 Hz fine).
- MUST stay full rate (or interpolated every frame): `x`, `y`, `z`, `yaw`, `pitch`, `roll`, crawler `qx qy qz qw` and `retract`; surface contact `contact`, `contactN`, `contactBelow`, `rest`, `dig`; `breath` (BV1's `feedStrike` detects the rise of `p.breath`, so read it every frame where `feedStrike` runs, downsample only the copy sent to the shader), plus `flare`/`disp` if an edge detector is added; the clocks `BREATHE.now()`, `STRIKE.now()`, `FINART.now()`, `LIPS.now()` called live each frame.
- Frame-count dependence: `finDraw` brake state (`fbT/fbC/fbP/fbB`) relaxes per call, so keep its 0.5 s relax in seconds, not calls. The guard proves the sim side only; the draw layer is untested and the visual effect of a cadence is for strips and Nathan's eye.
**PX2 item 4 measured (2026-12-07, `research/chatgpt/PX2-item4-soak-rotation-gpu-split-2026-12-07.md`):** the 'other' GPU bucket is mostly hardscape (Blackwater: 7 solid meshes 28 to 34 % of GPU, 0.5 to 1.0 ms each, not proportional to triangles) and substrate grain scatter (planted: about 600k triangles, 10 to 13 %); plants are 40 % of planted GPU, shadows 8 to 14 %; fish are the CPU lever (16 of 23 ms planted). Measured on this PC's Arc iGPU, not Iris Xe; removal savings are upper bounds.
**Next objectives, in order:** (1) confirm `px1-bench` landed and live, run the bench URLs on a phone and iPad via Nathan; (2) analyze the fishu loop run and write `research/chatgpt/PX1-fishu-validation-*.md`, then the fishu missing items above; (3) R332 cost model; (4) Blackwater composite bucket split (water / glass / room / post one at a time; hide deltas overlap, never add), then plant vertex vs fragment profile; (5) 20-minute soak via `?bench=<tank>&soak=1` with heap trend; (6) section 4 retention caveats.

## Research requests
None open. Candidate for ChatGPT review of this plan: PR #3 packet with the budget table and the pass rules.
