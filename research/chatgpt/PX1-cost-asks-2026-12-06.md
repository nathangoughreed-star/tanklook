# PX1 (R329) cost asks: BV1 `?bhsp=pandacory` (R326) and AX1 `?breathe`, `?finart`, `?strike` (2026-12-06)

Lane PX1. Measure only; nothing in the app changed. Machine: Intel Core Ultra 7 165H, Arc Pro iGPU, headless Edge ANGLE D3D11, 1050x850 DPR 1, Full quality, pinned cores, via `scripts/lowprio.ps1`. Other lanes' load is recorded per run (`busy` in the summaries: 11-82 % across the batches; the AX1 and finart runs mostly 11-30 %).

## AX1 flags: no CPU or GPU cost detectable on main
Method: alternating frames in one page (`scripts/perf-harness.mjs`, 4 fresh-browser runs x 250 pairs, one draw per frame, A = flag off, B = flag on through `__breatheSet`, `__finSet`, `__strikeSet`, the page loaded with all three flags so the program text is the flag-on one). CPU ratio off/on per run (above 1 = on is slower; A/A floor on this harness +-1-3 %, N for 5 % about 40-200 pairs):

| Flag | planted | blackwater | stress |
|---|---|---|---|
| `?breathe=1` | 1.000 0.953 0.989 0.982 | 1.000 1.000 1.000 0.994 | 0.979 0.994 1.005 0.980 |
| `?finart=1` | 1.006 0.976 0.970 0.988 | 0.987 0.963 0.978 0.959 | 0.977 0.976 0.947 0.970 |
| `?strike=1`, a strike firing every 0.4 s | 0.983 0.987 0.994 0.975 | 1.006 1.000 1.007 1.000 | 1.002 0.987 0.994 0.998 |

All inside the noise (a ratio below 1 means on measured faster, which is noise). Resolution: about 0.4 ms of planted CPU p50. GPU ratio 0.98-1.03, within the A/A +-2.2 %. So all three fit AX1's reserve (CPU p50 0.4 / 0.5 / 1.2 ms planted / blackwater / stress) with no measurable use.
Fresh-page check for the `?finart=1` program text (the in-page toggle keeps the compiled program fixed), 4 runs each, delivered-rate bench with GPU timer, other-lane load 11-23 %: GPU p50 planted ctl 23.1, ctl2 22.4, finart 22.4 ms; blackwater ctl 18.3, ctl2 18.4, finart 18.6 ms; CPU p50 21.7-22.2 / 17.6-17.9 ms in all configs. The extra uniform and two ops per pectoral vertex cost nothing measurable (`finart-fresh/`, `analysis-finart-fresh.txt`).
Not measured: `?lips=1` (not on main; AX1 branch); flags-off against pre-AX1 main (would need an old build; the flags-off path is `if (!FLAG.on)` guards, and the A/A and A/B above show no cost from carrying them).

## BV1 `?bhsp=pandacory` (R326): cost is a fixed overhead of the mixed sim; heap fits; whole-frame delta not resolvable
1. **What did NOT work.** Toggling the flag every frame in one page (`history.replaceState`) gave 80 ms vs 21 ms CPU on 4 and 8 corys. Invalid: switching between the old and the mixed sim every frame re-initializes the mixed sim each time it comes on, so it measures the transition. 0 corys under the same toggle: ratio 1.00 (`bv1-c0/`). The raw runs stay in `bv1-c4/`, `bv1-c8/` as the record of the artifact; do not quote them.
2. **Whole-frame CPU, fresh page per run** (flag constant in the page address; 0 / 4 / 8 panda corys added to the planted scene's 45 fish; app loop; 4 runs each round-robin; `bv1-fresh/`, `analysis-bv1-fresh.txt`): CPU p50 ms, median [min-max]: 0 corys off 16.5 [16.0-24.2], on 15.6 [14.4-32.4]; 4 corys off 22.1 [15.7-43.6], on 20.4 [16.1-25.4]; 8 corys off 19.5 [16.6-43.0], off again 17.4 [15.5-20.1], on 22.4 [17.9-22.4] (3 runs). The between-run spread (15-43 ms in one config) swamps any 1 ms effect: the flag's whole-frame delta cannot be resolved this way. With 0 corys there is no measurable difference.
3. **Where the cost is** (V8 sampling profile of `viewer.draw`, inclusive ms per draw by function, median of 3 runs of 200 draws, `perf-profile.mjs --incl 1`, unminified build; profiling inflates every figure, so read these as an upper bound; `bv1-profile/`, `diff.txt`):
   | Scene | `step` in `mixSim` (flag on) | flag off | other sim terms |
   |---|---|---|---|
   | planted + 0 corys | absent | absent | none (the mixed sim is not built) |
   | planted + 4 corys | 1.24 ms | 0 | `update` +0.43, `drawSway` +0.52 |
   | planted + 8 corys | 1.31 ms | 0 | `clearance` +0.21, `drawSway` +0.52 |
   So the cost is almost all **fixed once any cory is present** (about 1.2 ms profiled, 1.24 at 4 corys vs 1.31 at 8, so about 0.02 ms per extra cory), matching BV1's own reading (affordance map `stepFood`, shared colony, `flexOld` wrapper). With 0 corys, flag on costs nothing.
4. **Against the BV1 reserve** (planted CPU p50 0.6 ms): fixed overhead about 1.2 ms in a profile that inflates by an unknown factor (typically 1.3-2x), so the real figure is probably 0.6-0.9 ms: at or above the reserve, not clearly inside it. This cannot be settled more tightly with the current harness; a sim-step-only timer inside the page (BV1's `scripts/bv1-strip.mjs`) on the planted scene with the corys added is the right instrument, and the fixed part is the target to optimize before go-live.
5. **Heap** (`perf-retention.mjs`, dev server, planted + 8 corys then a clown scene, 4 rounds, flag constant; `bv1-heap-none.json`, `bv1-heap-pandacory.json`): heap after GC on the reference scene, off 33.99 / 34.44 / 34.94 / 35.24 MiB, on 34.94 / 35.48 / 35.83 / 36.50 (rounds 1-4). Delta +0.95 to +1.26 MiB, inside BV1's 3 MiB share. Both slopes about 0.4 MiB per cycle (the same small drift as main). Draw calls and GPU geometries identical (the sim draws nothing).

## Reproduce
`research/perf/px1/cost-asks.sh` (in-page A/B for AX1 flags and the invalid BV1 toggle), `research/perf/px1/plan-bv1-fresh.json` and `scripts/po1-bench.mjs` (fresh pages), `research/perf/px1/plan-finart-fresh.json`, `scripts/perf-profile.mjs --incl 1 --query '?bhsp=pandacory'` then `python scripts/px1-profile-diff.py <dir> c8-none c8-pandacory 3`, scene variants `research/perf/px1/scenes/planted-c{0,4,8}.json`.

## Limitations
One machine; other lanes ran during the BV1 batch (busy 15-48 %); profile numbers are inflated and sampled at 100 microseconds; the BV1 whole-frame delta is unresolved, so no "uses X of Y" figure is given beyond the bounded estimate above; the cory scenes add corys to planted, not a real cory tank; the corys' own sim state when the mixed sim has just been built is not separated.

## Raw data
`research/chatgpt/data/PX1-cost-asks/` (ax1-*, bv1-*, finart-fresh, analysis-*.txt, diff.txt). Not saved: browser traces.
