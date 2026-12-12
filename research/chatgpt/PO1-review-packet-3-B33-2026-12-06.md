# PO1 review packet 3: B-33 / R325 fish pose cadence (perf evidence)

Report (queued to main as `ready/po1-b33-567e649c8`, commit 567e649c8; build benchmarked main `6434251fb50d5a9f8e1030e70936900c7ef1aabc`): `research/chatgpt/PO1-B33-cadence-2026-12-06.md`. Raw: `research/chatgpt/data/PO1-B33/` (39 per-run JSONs with per-draw times and animation clock, analysis, plan). Measure only; no app change.

## Claim to check
Pose steps (the animation clock `swayT` advancing) are **even in light scenes** (nano 53.3 ms, CV 0.01-0.05; reef CV 0.12-0.20, 60 Hz) while draw gaps are uneven (CV 0.34-0.39) because each pose step is paired with a caustic-only draw. In heavy scenes (planted, blackwater, stress) pose steps are slow and uneven (CV 0.22-0.64, p95 91-594 ms) but because of the cost-proportional `swayDue` throttle and the stress hold-still rule, not two clocks. So the L6-R1 "one clock" trigger is **not met**; no perceptual benefit tested.

## Please check
1. Is "pose update = draw where `swayT` changed" a valid proxy for what the person sees move (plants, fish, bubbles all use it)?
2. Is the CV + median/p95 + pose-rate reading adequate under the row's caveats (low CV with steady slow cadence; high CV from a few stalls)? I did not use a ">50 ms" long-gap rate because the normal step is 53 ms.
3. Load: other lanes shared the PC (CPU busy up to ~90 % at worst, 30-60 % typical); heavy-scene pose rates are indicative. Is that acceptable for a screening verdict?
4. Is "L6-R1 not triggered" the right call, or should the heavy-scene slowness (cost throttle) be a separate item (the earlier `cad` variant addressed part of it)?
