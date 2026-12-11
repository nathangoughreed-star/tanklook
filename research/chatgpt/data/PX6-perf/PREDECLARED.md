# PX6 predeclared plan (written and committed BEFORE any measurement), 2026-12-11

Lane PX6, Sprint 2 (R351). Nothing below is changed after data exists; deviations are listed in the writeup under "Deviations".

## Candidates (both from PX4/PX5, both inside `?pl1`, default OFF; no default is changed)
The equal-fidelity claim is only meaningful against a baseline that has the same plant fixes. PX4/PX5 show `?pl1` vs no flag changes the look on purpose (the lotus is redrawn), so "off" is NOT an equal-fidelity baseline. The baseline is therefore **full** = `?pl1=all&pl1g=0&pl1d=1` (PL1 fixes at full detail, the first-look). Candidates:
- **C1 trim** = `?pl1=all&pl1g=0` (PL2: detail 0.4 on every species). Claim: same look as full, fewer plant vertices.
- **C2 tier** = `?pl1=all` (PL3: lotus 0.4, every other species 0). Claim: same look as trim/full, fewer plant vertices on non-lotus scenes (PX4: -3.4 / +2.4 / -13.8 % vertices vs off).
Why these: they are the only PX4/PX5 variants whose stated purpose is to cut cost while keeping the look; PX5's smoke test only established that the flag does what it says on a shipped build.

## Fidelity check (gate: a candidate that fails it is "not equivalent / inconclusive", whatever its speed)
Deterministic stills (`scripts/px4-stills.mjs`: seeded Math.random, swim and sway frozen, fx clock frozen, adaptive off, 1050 x 850, DPR 1) of each candidate vs full at the three PX4 scenes (planted54, lotus31, mixed8). Pass = ALL of: (a) mean absolute pixel difference (luminance, 0-255) <= 0.6; (b) share of pixels with difference > 12 is <= 2.0 %; (c) the largest 64 x 64 block mean difference <= 10 (guards the localized silhouette changes that PX5 correction 1 says a whole-image mean cannot exclude). Control: full vs a second fresh full page must give mean <= 0.05, else the stills are not deterministic and the thresholds are void. Numbers plus side-by-side and x6 difference images are saved. Subjective acceptance stays Nathan's.

## Effect thresholds (what counts as a real win)
Primary metric: in-page GPU frame time (EXT_disjoint_timer_query_webgl2, all-plants-visible frames only), per-page p50 and p95 (ms). Candidate minus baseline, paired per rep (variant page mean vs that rep's two full pages).
- **Win**: median over reps of the p50 delta <= -1.0 ms AND of the p95 delta <= -2.0 ms, the deltas have the same sign in all 3 reps, AND the median p50 / p95 delta magnitude is larger than the largest A/A spread of the same scene (|full page 1 - full page 2| within a rep, p50 and p95 respectively; the variant/variant pairs are also reported). Fidelity must pass.
- **Regression**: the mirror (>= +1.0 ms p50 and >= +2.0 ms p95, same sign in all reps, beyond A/A).
- **No effect within noise**: neither of the above, and the medians inside +/-(the thresholds) or inside the A/A spread.
- **Inconclusive**: GPU query coverage below 95 % on any page, fidelity gate fails, a page rerun is needed, or other-lane CPU load above 40 % on more than one page of the comparison.
Secondary (reported, never decisive alone): CPU draw ms p50/p95; plant vertex counts; draw calls / triangles.

## Pacing claim (only made if all hold, else "no pacing difference established")
From the app's own loop (`scripts/po1-bench.mjs`, swim mode, vsync on, pinned cores; rAF intervals and draw gaps from the normal render loop, NOT a manual draw loop). Pacing win = median over reps of the gap p95 delta <= -2.0 ms AND of the delivered fps delta >= +1.0 fps, same sign in 3 of 3 reps, beyond the A/A (full vs full2 same-shape page) spread. Mirror for regression. The loop is vsync-quantized (PX4: gap p50 33.5 to 34.9 ms), so an effect smaller than one quantum may be unobservable; that is recorded as a limit, not as proof of no effect.

## Scenes, sample sizes, design
Scenes: planted54 (`research/perf/px2/planted-pl1-scene.json`), lotus31 (`research/perf/px2/gate-scenes/lotus-31.json`), mixed8 (`.../hornwort-8.json`).
- GPU pages: per scene, 3 reps of the fresh-page palindrome full, trim, tier, tier, trim, full (ABBA type; each page a fresh Edge profile; the two full pages, two trim pages and two tier pages of a rep are the same-shape A/A pairs). 600 frames per page (300 all / 300 noplants, shuffled blocks; only `all` frames feed the primary metric) after 80 warm-up frames. 54 pages total.
- Loop pages: per scene, 3 reps, 4 configs [full, trim, tier, full2] with po1-bench `--order ABBA` (counterbalanced by rep), 20 s measured after 6 s warm-up. full2 = full with an extra dummy query (`&x=2`) = the A/A. 36 runs.
- Stills: 3 scenes x {full, full-control, trim, tier}.
Analysis: paired per-rep deltas, median and [min..max]; A/A spreads beside them; individual per-page values in the raw JSON. No outlier removal. Tools: `scripts/px2-pl1-analyze.py`, `scripts/px4-loop-analyze.py` (adapted copies `scripts/px6-*` if the baseline name needs changing), `scripts/px6-fidelity.py`.
Environment: one Edge at a time under `%TEMP%\gb-browser-c38.lock` ("PX6"), via `scripts/lowprio.ps1`; the machine is shared with other lanes, load recorded per page. Hardware is the Arc iGPU of the dev laptop, not Iris Xe; conclusions apply to it only.
