# E1 raw data manifest (added 2026-12-16, review ER2-INV-1 finding 8)
Code that produced the timing numbers: `ea33c3089eda621cf793d5c7a8da49bfe366af9a` (branch `er2/e1-code`, pushed). See E1-results.md "Correction".
- `time/<scene>-run<1-3>/vf-shots.json` : per-block GPU/CPU deltas, calls, triangles (fig1, betta-bowl, photo-60t; 3 runs each). `time/build.log`: first-tank size at the measured tree. `time/machine-cpu-load.csv`: typeperf 5 s samples (13:26 to 13:55 only).
- `time/build-c6fdab595.log`: build log of the finding-9 code (first tank 1331 KB of 1350).
- `shots/{tuned,untuned}-vf-shots.json`: logs of the picture runs.
- `cold/cold-ab.json`, `cold-summary.txt`: ORIGINAL cold run; every arm ran arm A (flag lost by the harness), do not use for arm comparison.
- `cold/cold-confirm-fig1-*.json|log`: valid cold re-run (fig1, 3 rounds, activation check passed). `cold-confirm-attempt1-FLAGS-NOT-APPLIED.log`: the first attempt, which the activation check correctly failed.
- `scripts/`: `er2-e1.as-measured.sh` (script at the measured tree), `er2-e1.after-review.sh` (current), `er2-e1-armcheck.mjs`, `vf-shots.mjs`, `cold-ab.mjs` (fixed), `lowprio.ps1`.
Dropped (not copied here): the per-view PNGs (`E1/keys/*.png`, ~25 MB) and the sheet JPGs under tuned/ and untuned/ (~5 MB); they are on branch `er2/e1-code` (path research/programs/env-realism-2/E1/). Not saved at the time and therefore unavailable: console logs of the timing and picture jobs.
