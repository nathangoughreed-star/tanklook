# PO1 / R300 owner package: large-tank frame rate vs visual quality (2026-12-05)

Objective (issue #5): raise sustained frame rate and frame pacing of complex tanks, preserving fidelity where possible; deliver measured, non-dominated alternatives to dogfood. **Nothing here is a default and nothing is merged as one.** Variants are URL flags, default off, on branch `exp/po1-r300` (implementation SHA `9adb29dfd3a1faf41618b81e8e357b49b226aac2`, which includes the unicache fix and the review-2 grain correction; the report and data are on main). Baseline = main `5f0a83ddf1bb840462bec62f68218e7b31d97644`. Milestone-1 report and ChatGPT review 1 (keep A/B/C): `PO1-pareto-writeup-2026-12-04.md`.

## Correction after ChatGPT review 2 (2026-12-05): flag-off parity bug fixed, grain8 and unicache re-measured
**Bug (found by review 2, confirmed):** my grain8 edit put a comment on the same line as `g0.deleteAttribute('normal'); g0.deleteAttribute('uv');`, commenting them out, so grain geometry differed from pinned main even with every flag off. All earlier "ctl" runs used that build, so the within-build effects were not tainted, but the "baseline = main" claim was not true. **Fixed** in `9adb29dfd` (deletes restored).
**Parity check (fixed build, flags off, vs pinned main `5f0a83ddf`, frozen-clock stills, 790 772 px):** planted normal 8 px differ, planted close 9, blackwater normal 42, blackwater close 0; all max channel delta 1, none over 8/255 = same as the A/A floor. Flag-off now equals main. Data: `data/PO1-pareto/parity-flagoff-vs-main.json`.
**Re-measurement (fixed build, pinned, rotated run order so no variant always sits in the same slot, 3 reps, 24 configs):** `data/PO1-pareto/analysis-rerun-rotated.txt`, `rerun-raw-runs.zip`, plan `plan-rerun.json`; `rerun.log` is gitignored and was NOT saved. Median fps; A1 and A2 are two identical controls (their difference is the noise).
| Scene / mode | A1 | A2 | unicache | grain8 | reading |
|---|---|---|---|---|---|
| planted orbit fixed | 38.9 | 43.4 | 45.5 (p95 41 ms, p99 81 ms, long frames 39 vs 24/5; one 23 fps run) | 48.2 (p95 25 ms, long 2) | grain8 about +11 to +24 % depending on control (A1/A2 differ 11 %): positive but noisy; unicache not shown beneficial, tails worse |
| blackwater orbit fixed | 52.2 | 52.3 | 49.8 (p95 38 vs 24 ms, long 47 vs 1-2) | 54.3 (+4 %) | grain8 inconclusive (within +-5 %); **unicache tail regression reproduced** |
| stress orbit fixed | 20.7 | 19.9 | 22.6 | 20.3 | all inconclusive |
| planted / blackwater / stress swim | 33.0 / 34.0 / 19.7 | 32.4 / 33.7 / 18.6 | 33.7 / 33.8 / 19.6 | 32.1 / 33.3 / 19.3 | all within noise; **the earlier stress-swim unicache +12.8 % did not repeat (-0.4 %)** |
Consequences: (1) grain8 stays a visible-tradeoff candidate for pixel-bound gravel-heavy tanks, the planted gain is now stated as roughly +11-24 % with the control spread shown, not a single +19.7 %. (2) **unicache is demoted**: no fps benefit anywhere, its CPU saving does not repeat as a benefit on settled stress, and the p95/p99 and long-frame regression reproduced under rotated order on blackwater and planted. It is not recommended for dogfood; kept only as evidence. (3) Earlier dominance wording is softened: gov20/gov16/shadows-off/grain8/cad are separate visible choices, none strictly better than another (gov helps motion only; shadows-off and grain8 help the rest view). **gov20 is the suggested first dogfood point** (+19-23 % in motion on the pixel-bound scenes, only softer while moving). (4) **cad power claims are unmeasured**: no GPU-busy / power data was taken, so "costs more GPU work" is an inference from more draws per second, not a measurement.

## How to open each variant (same build, same scene, same camera; the flag is only read from the page address, nothing is written to saved tanks)
```
git fetch && git checkout exp/po1-r300 && npm install && npm run dev      (then open http://localhost:5173/ + the query below)
```
| Alternative | Query to add to the address | What it is |
|---|---|---|
| Baseline | (none) | main behaviour, nothing changes with the flag absent |
| unicache | `?po1=unicache` | skips re-sending uniform values the GPU already holds. Invisible, but **not recommended** (frame-time tail regression reproduced, see correction) |
| grain8 | `?po1=grain8` | gravel/sand grains under 8 mm are 8-triangle instead of 20-triangle. **Visible at close range** |
| shadows off | `?fx=-shadows` | the existing switch. **Visible** (soft contact shading) |
| governor budget | `?po1=gov20` or `?po1=gov16` | the existing motion-time governor with a 20 / 16 ms budget (default 26). **Visible only while the camera moves**; rest frame stays sharp |
| settled cadence | `?po1=cad` | settled swim/sway redraws at least every 25 ms at 2x cost (default 33 ms, 3x): smoother pacing, more GPU work |
Combine with a comma, e.g. `?po1=unicache,grain8`. Proof each opens the intended variant: for unicache `window.__po1uni` exists (146 240 of 146 349 uniform calls skipped in one frame set); grain8 draws 1.70 M triangles vs 2.25 M on blackwater (identical scene/camera/clock); `?fx=-shadows` changes pixels in the paired stills; gov/cad change the measured pixel ratio / draw cadence (tables). Limitation: I did not click through a saved user tank; the examples and stress scene were loaded through the app's own scene storage in a fresh browser profile per run, so no saved tank was touched.

## Results (delivered draw rate = what the loop actually draws; pinned cores, no vsync, fresh browser per run, counterbalanced order; "ctl" = same build without the switch; A/A = a second identical control)
Noise: A/A medians differ by 0.1-5 % in the good runs, per-run spread up to 25 % on a busy machine (other lanes were running during some). **Effects inside roughly +-5 % are inconclusive.** Per-run values are in `data/PO1-pareto/analysis-*.txt` and the zips.

### Fixed-quality camera orbit (governor off), fps change vs ctl, median of 3 (planted/blackwater unicache: 5-6 reps)
| Scene (ctl fps, diagnosis) | unicache | grain8 | shadows off | unicache+grain8 |
|---|---|---|---|---|
| planted (37, pixel-bound GPU, CPU 23 ms) | +0.1..+0.5 % (5-6 reps; the first 3-rep +14.6 % did not repeat), CPU -2 to -3 ms | **+19.7 %** (runs 44.6/49.0/43.6 vs ctl 29.5-40) | **+25 %** | +16.7 % |
| blackwater (47-53, pixel-bound) | -3.5 / +1.6 / +10 % in three separate runs: **null on fps**; CPU -2 to -8 ms | +8.6 % (overlaps ctl range) | +13 % (one 27 fps outlier) | +5 % |
| stress (19-25, GPU and CPU both limiting) | +6 % (A/A +4 %): inconclusive | +0.8 %: none | -2.9 %: none | +10 % (A/A +4 %): inconclusive |

### Settled swimming (the app's own throttled redraw)
| Scene | unicache | grain8 | shadows off | cad (cadence) |
|---|---|---|---|---|
| planted (ctl ~32 draws/s) | +3.5 % | +11.8 % | +3 % | **+39 %**, p95 gap 50 -> 34 ms |
| blackwater (ctl ~32) | +3.2 % | -4 % | -4 % | **+46 %**, p95 gap 50 -> 32 ms |
| stress (ctl ~19-22, CPU-bound, 51 ms CPU) | **+12.8 %**, CPU 50.9 -> 37.7 ms, 3/3 runs above 3/3 ctl | +4 % | +11 % (noisy) | 0 % |

### Governor budget during orbit (adaptive on; pixel ratio chosen by the governor)
| Scene | ctl (ratio) | gov20 | gov16 |
|---|---|---|---|
| planted | 46 fps (1.0) | +19 % (0.80) | **+59 %** (0.50) |
| blackwater | 54 fps (1.0) | +23 % (0.80) | **+38 %** (0.64) |
| stress | 23 fps (0.5 already) | +3 % | +8 % (already at its 0.5 floor) |
p95 draw gap falls with it (planted 24 -> 20 -> 16 ms). These trade resolution during motion only.

### Per-pass cost of existing live switches (planted/blackwater, alternating frames): all <= ~1 ms (inside noise) except **shadows 2.4-3.5 ms / 1.3-2.3 ms GPU**. Pass tweaks are not the lever; resolution and geometry are.

## Visible changes and known regressions (paired frozen-clock stills, A/A floor 1-55 pixels of 790 k; images in `data/PO1-pareto/images/`)
- **unicache:** pixel-identical to A/A (33 vs 55 pixels, max channel delta 1). **Known regression: frame-time tail.** With the switch, CPU per frame drops (blackwater 17.8 -> 9.9 ms in a quiet run, 20.9 -> 16.1 ms in the last) but the **p95/p99 draw gaps and long-frame counts get worse** (blackwater p95 20.9 -> 70 ms in the quiet run, 33 -> 44 ms in the last; long frames 3 -> 115 and 35 -> 95), after fixing one cause (a per-call rest-array allocation). Cause of the remaining stalls not established (candidate: CPU running ahead and then stalling on GPU back-pressure). So it is **not** a proven no-regression optimization and is not queued.
- **grain8:** normal view looks the same at a glance; **close-up gravel turns visibly faceted/angular** instead of rounded (see `planted-gravel-crop.png`). 61 k pixels differ on planted normal view, 255 k at close range; 11 k / 9 k on blackwater. Triangles -24 % (blackwater).
- **Shadows off:** loses soft contact/under-plant shading and cast shadows; 119 k pixels differ planted normal view, 387 k blackwater close-up.
- **gov16/gov20:** softer image only during camera motion; the sharp frame after 150 ms rest is unchanged. Not shown in stills (the stills are at rest).
- **cad:** no picture change; costs more GPU work per second and power at rest.

## Established vs inconclusive
- **Established:** the benchmark itself is repeatable on a quiet pinned machine (A/A within ~1 % in the quiet 6-rep run); planted and blackwater are pixel-bound, stress is CPU+GPU-bound; uniform re-uploads are ~99.9 % redundant and cost 10+ ms CPU on heavy scenes; grain8 and shadows-off and governor budget raise fps on pixel-bound scenes with visible tradeoffs; cad raises settled cadence 39-46 % on the two lighter scenes at higher GPU use; P-G1 is not worth building (gate fails).
- **Inconclusive:** unicache fps benefit on GPU-bound scenes (null); its tail-frame regression cause; stress-scene effects of everything except unicache on settled swim and the governor (CPU/GPU both limit; noisy); any combination being better than its parts (not shown); GPU-timer based per-draw numbers on stress (timer power-state artifact).
- **Not tested:** a second GPU tier, DPR 2 / mobile, the owner's own laggy tank, memory/scene-build latency (unicache and flags do not touch scene build; grain8 reduces grain geometry only), plant geometry B2 (no species dominates: stress plants average 10 k triangles over 260 meshes; deferred, no evidence of a small dominant set).

## Pareto view (this device, these scenes; not a claim across hardware)
- **Baseline** stays on the front for fidelity.
- **unicache: demoted, not for dogfood.** No fps benefit anywhere and a reproduced p95/p99 and long-frame regression (see correction section); kept only as evidence.
- **Visible tradeoffs, separate choices with no dominance:** shadows off (+13-25 % on pixel-bound scenes, loses shading), grain8 (roughly +11-24 % planted, noisy; visible only close), gov20/gov16 (+19-59 % in motion only, softer only while moving; do not help the settled view), cad (smoother settled pacing, power unmeasured). Which is better depends on whether the owner values the settled view, motion sharpness or shading; none strictly beats another. gov20 is the suggested first dogfood point.
- **Pacing:** cad gives smoother settled pacing at a GPU cost.
- **Dominated / dropped:** P-G1 growth-index pruning; combinations of unicache+grain8 (not additive).

## Owner decisions needed (tradeoffs, not techniques)
1. Is a softer image only while orbiting (gov20/gov16) acceptable? It is the biggest measured gain for pixel-bound tanks.
2. Is faceted gravel at extreme close range acceptable for ~10-20 % on gravel-heavy planted tanks (grain8)?
3. Is shadow loss ever acceptable as a user setting (existing flag; no new work)?
4. Do you want the settled-cadence smoothing (cad) at higher power use?
Nothing is released or defaulted until you pick.
