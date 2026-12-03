# Perf benchmark harness (lane PH1 / BX1, 2026-12-03)

**Verdict.** Absolute frame ms on this shared PC cannot be made repeatable by pinning: run-to-run medians swing +-15 to +-75 %
in every condition, pinned or not (GPU ms is bimodal, about 30-60 ms or 110-120 ms, for the same build and scene). What IS
repeatable is the **alternating A/B ratio inside one run**: A/A ratios came out within +-1 to +-3.6 % across 5 runs in 15 of 16
condition sets (one +-7 % outlier, unpinned idle CPU). So the harness is good enough to detect a change of about 5 % **if** you
(a) alternate A and B every frame in the same page (the harness does), (b) pool 150-350 pairs per run and 5+ fresh-browser runs,
and (c) never compare absolute ms across runs or sessions. It is NOT good enough for absolute budgets ("is planted under 16 ms").
For that you need a quiet window (no other chat's browser, dev server or render for the duration) or a dedicated machine with its
own GPU, because the iGPU is shared and CPU affinity cannot isolate it.

## What was built
`scripts/perf-harness.mjs` (no app code changed). Production build with the debug handle (`VITE_GB_HANDLE=1 npx vite build --outDir dist-perf`),
headless Edge, hardware GPU (ANGLE D3D11, Intel Arc Pro), `viewer.draw()` timed per frame (CPU ms, GPU ms by timer query),
conditions alternating frame by frame. Added over `scripts/perf-fish.mjs`:
- Isolation: browser and all children start through `cmd start /affinity MASK /HIGH`; the real mask/priority of every browser process is read back
  and stored in each run JSON (`browserProcs`). Default cores 4,6,8,10 (mask 0x550, one thread of four P cores). `--reserve` moves all other
  node/msedge/chrome/claude processes onto the other cores for the run and restores them afterwards (tested: 96 processes moved and restored).
- Fixed: seeded `Math.random`, frozen fx clock, 1050x850 DPR 1 (canvas 986x802), scene `src/examples/planted.json`, swim/sway on, same warm-up.
- A/A: `--a` and `--b` default to the same expression. Each run is a fresh browser. `--suite` / `--conds` run conditions round-robin.
- `--warm-s S` (seconds of back-to-back drawing before measuring), `--discard N` (first N pairs dropped), a burst diagnostic (10 draws in one
  timer query) and the rAF interval per run.
- `scripts/perf-harness-analyze.mjs`: A/B-ratio spread per condition and the pairs N needed for 5 %.

## Measurement record
- Build under test: origin/main `a53b46bd` (build 4235), `dist-perf`. Machine: Intel Core Ultra 7 165H (16 cores / 22 threads), Intel Arc Pro iGPU,
  Windows 11, plugged in (AC, battery 99 %), power plan Balanced (unchanged; see limitations). Other chats were running throughout.
- Repro: `VITE_GB_HANDLE=1 npx vite build --outDir dist-perf` then
  `node scripts/perf-harness.mjs --suite --rounds 5 --pairs 100 --out research/perf/harness` (set 1) and
  `node scripts/perf-harness.mjs --conds idle,idle-pinned,busy-pinned --rounds 5 --pairs 300 --warm-s 45 --discard 30 --out research/perf/harness-warm` (set 2),
  then `node scripts/perf-harness-analyze.mjs research/perf/harness research/perf/harness-warm`.
- Conditions: idle = nothing added (other chats still running, CPU 14-68 % busy); busy = 22 spinning node processes at normal priority (CPU about 91 %);
  pinned = cores 4,6,8,10 at High; reserved = also evict everyone else from those cores.
- Raw data: `research/perf/harness/` (set 1: 25 runs + summary.json, 100 pairs, 40 warm-up frames; its run files predate the burst/rAF fields) and
  `research/perf/harness-warm/` (set 2: 15 runs + summary.json, 300 pairs, 45 s warm-up, first 30 pairs discarded). Every run file has the raw per-frame
  cpu/gpu/calls arrays for A and B.

### Absolute noise (A and B pooled; +- = (max - min) / 2 / median of the run medians, 5 runs)
Set 1 (100 pairs):

| Condition | CPU med ms (+-%) | CPU p95 | GPU med ms (+-%) | GPU p95 |
|---|---|---|---|---|
| idle | 12.2 (35) | 18 (54) | 94 (44) | 117 (33) |
| idle-pinned | 18.1 (21) | 20.9 (34) | 101 (46) | 141 (43) |
| busy | 17.2 (5.2) | 20.2 (7.9) | 119 (8.1) | 127 (20) |
| busy-pinned | 16.8 (3.6) | 22.3 (10) | 121 (11) | 134 (14) |
| busy-pinned-reserved | 16.9 (16) | 27 (26) | 116 (7.2) | 127 (19) |

Set 2 (warm-up, 300 pairs, discard 30):

| Condition | CPU med ms (+-%) | CPU p95 | GPU med ms (+-%) | GPU p95 |
|---|---|---|---|---|
| idle | 10.1 (16) | 25.6 (42) | 52 (34) | 119 (19) |
| idle-pinned | 16.9 (13) | 42.3 (35) | 114 (20) | 131 (9.8) |
| busy-pinned | 36.7 (33) | 52.1 (34) | 50 (75) | 120 (24) |

Pinning did not bring absolute noise to +-5 % except for CPU median in set 1 busy (+-3.6 to +-5 %), where the machine was uniformly saturated, not quiet; the same
condition in set 2 was +-33 %. Pinned CPU is also slower than unpinned idle (17 vs 10 ms): the pinned cores are shared with other chats, while the scheduler otherwise picks free ones.
GPU run medians in set 2 busy-pinned: 45.6 47.2 49.0 49.0 49.1 49.9 50.0 50.7 119.3 120.3 (A and B of each run): two states, not a continuum.

### The number that works: A/A ratio of the same build (per-run ratio of medians over 5 runs)
| Set / condition | CPU ratio spread | GPU ratio spread | Pairs N for 5 % (CPU / GPU), one run |
|---|---|---|---|
| 1 busy-pinned | +-1.2 % | +-0.2 % | 80 / 13 |
| 1 busy-pinned-reserved | +-1.5 % | +-0.2 % | 124 / 69 |
| 1 busy | +-1.2 % | +-0.1 % | 45 / 28 |
| 1 idle-pinned | +-2.3 % | +-3.6 % | 131 / 68 |
| 1 idle (unpinned) | +-7.2 % | +-0.4 % | 349 / 54 |
| 2 busy-pinned | +-1.2 % | +-2.5 % | 180 / 235 |
| 2 idle-pinned | +-2.2 % | +-3.2 % | 308 / 138 |
| 2 idle (unpinned) | +-3.0 % | +-2.4 % | 349 / 125 |

Individual per-run ratios: re-run the analyzer (they are not tabulated here). N = ((1.96 + 0.84) * per-pair sd / 0.05)^2: two-sided 95 %, power 80 %, per-pair sd 6-29 %.
Reading: with 300 alternating pairs per run and the median of 5 runs, a 5 % change is detectable in every condition; unpinned idle needs the most (CPU N about 350).
Pinning helps the CPU ratio a little (+-2 % vs +-3 to 7 % unpinned idle), not the GPU ratio. Warm-up and discard (set 2) did not tighten anything: set 2 ratios are not better than set 1.

### GPU ms vs PF1's 22 ms
Here GPU is 30-120 ms per frame; PF1 reported 22.5 ms for planted. Not the scene file (same scene, 31 swimming fish; size 1050x850 vs PF1's 1280x800, which would make ours cheaper).
The burst diagnostic (10 draws in one query, GPU kept busy) gave 24-68 ms per draw (about 42-58 in most runs): still 2x PF1 and still varying 3x between runs, so it is not only the
one-draw-per-frame idle-clock penalty. The query (TIME_ELAPSED around `draw()`) is the same method as PF1's, so the values track what else uses the iGPU (other chats' browsers) and
its clock state. Not proven: the High-performance power-plan test was NOT run (below).

## Limitations / not done
- **Power plan not changed.** Only Balanced exists here; High performance would mean creating a plan, a system setting that needs Nathan's own go-ahead (a peer message is not that).
  The downclocking hypothesis for "idle noisier than busy" is only weakly tested: warm-up (45 s) and the burst diagnostic did not remove it. Busy was quieter than idle in set 1
  (busy saturates the CPU into a stable state; idle lets clocks and other chats' load wander).
- The iGPU is shared with every other chat's browser; CPU affinity cannot isolate it. Fish roaming uses wall-clock time and is not frozen (A and B alternate, so it cancels in ratios).
- `--reserve` only moves processes that exist at the start of a run; new ones can land anywhere. It restores affinity afterwards.
- One machine, one scene (planted), one build, 5 runs per condition; idle numbers depend on what other chats were doing at that minute (CPU busy 14-68 %).
- Headless Edge, not a visible window.

## Use it
Compare builds A and B inside one page where possible (a switch expression for `--a` / `--b`, like perf-fish conditions). For two separate builds, run them interleaved in
alternating runs (A run, B run, A run, ...), pool 300 pairs x 5+ runs, report the median of per-run ratios, and include an A/A in the same session.
