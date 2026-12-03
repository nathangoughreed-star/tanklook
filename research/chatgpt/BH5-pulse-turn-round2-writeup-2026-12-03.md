# BH5 writeup for ChatGPT: danio pulse-turn round 2 (2026-12-03)

Written by Coordinator 32 from BH5's final report. Continues `BH4-pulse-turn-writeup-2026-12-03.md` and answers the outside review's round 2 (variants, -80 deg re-render, episode rise, wall/hardscape, CPU).
Status: queued `ready/bh5-pulse-r2-2a752adb`, not live, flag off by default. Details: `research/behavior/loco-findings.md` Part 4; evidence `research/behavior/loco/lab/r2/`. Nathan received one message with strip + normal + 0.2x videos for the 40 and -80 deg cases.

## Results
- **Variant:** D (deeper bend + tail follow-through + smoother release) chosen **by eye on rendered frames, no fitted metric**. `?pulse` draws D, `?pulse=A` draws BH4's pilot.
- **-80 deg invalid case:** cause found: `start()` returned early while a wander pulse was still running (stale yaw). Force-restart added for lab runs; now renders correctly. This also explains BH4's earlier invalid renders.
- **Episode rise (26 -> 68), same 120 s run:** old 32, A 69, D 72 episodes. Total turning per minute about equal (old 1183, A 1010, D 1151 deg/min): long turns split into chains of short pulses, not extra turning. Rapid L/R reversals: old 0, A 0, D 1. Same-direction chains up to 10 for D (**not fixed**). D median peak head rate 684 deg/s vs 598 in the real data.
- **Wall:** minimum glass distance 132 / 127 / 132 mm (old / A / D).
- **Rock pile:** one run per case; A and D passed within 10 and 11 mm of the pile centre vs 87 mm for old. Pile geometry NOT checked: **open risk** (possible clipping through hardscape).
- **CPU (alternating, 3 rounds):** one fish ~6-11 us/step old vs 15-16 us D; 40-fish school ~10-14 us old vs 13-21 us D, within noise. (A 40-fish school stood in for the full-school run.)

## Not validated
Realistic-scene free-swim video not made; nobody has watched continuous free swimming; variant choice is visual only; rock-pile clearance; same-direction pulse chains of 10; no other species; kribensis 992 deg/s spike untouched; real p90 head-rate distribution not compared.

## Questions for ChatGPT
1. Is the "splitting, not twitching" reading of 26 -> 72 episodes convincing from turning-per-minute plus reversal counts, or should interval distributions be shown?
2. D's peak head rate (684) slightly exceeds the real median (598); acceptable, or tune down?
3. What check would you want for rock-pile clearance beyond centre distance?
4. Next: widen to other schooling species, or first watch a realistic free-swim video?

## Housekeeping
BH5 added no new request row; works under R279. Ready entries so far: `-e59619ca` (BH4 package), `-2a752adb` (BH5).

## Raw data
- Committed on main: `research/behavior/loco/lab/r2/wander-old-A-D.json` (120 s wander statistics for old / A / D; note it predates BH5's later fix of the capture reset, so the rock-pile and clipping figures may be superseded). Strips and videos are in the same folder (`strip-d40-ref-A-D.png`, `strip-d-80-ref-A-D.png`, `video-*.webm`, `screen-all-variants-d40.png`).
- NOT committed: the CPU timing runs (1 fish and 40-fish school, three alternating rounds); only the summary table in `loco-findings.md` Part 4 exists. Ask BH5 to commit the raw timing JSON if ChatGPT wants it.
