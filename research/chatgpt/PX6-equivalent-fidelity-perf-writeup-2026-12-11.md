# PX6: equivalent-fidelity perf, PL2 trim and PL3 tiers vs full detail (R351)

Lane PX6, 2026-12-11. Status: queued (docs, scripts and raw data only; no default or app code changed). Plan predeclared and committed first: `research/chatgpt/data/PX6-perf/PREDECLARED.md` (commit 94340b7d1). No deviations from it except those listed under Deviations.

## Asked vs done
Asked: pick the top 1-2 PX4/PX5 candidates claiming equal fidelity, predeclare fidelity check + effect thresholds, measure with fresh-page ABBA and an A/A control, normal-loop draw gaps for pacing, verdict per candidate.
Done. Candidates (flags default OFF): **C1 trim** (`?pl1=all&pl1g=0`, PL2 detail 0.4) and **C2 tier** (`?pl1=all`, PL3 tiers). Why: they are the only PX4/PX5 variants whose purpose is to cut cost while keeping the look. Baseline is **full** (`?pl1=all&pl1g=0&pl1d=1`), because `?pl1` vs no flag changes the look on purpose (PX4), so "off" is not an equal-fidelity baseline.

## Predeclared (summary)
Fidelity gate on frozen stills vs full: mean abs luminance diff <= 0.6/255, share of pixels > 12 <= 2 %, largest 64x64 block mean <= 10; control (full vs fresh full) mean <= 0.05. Win = paired median in-page GPU p50 delta <= -1.0 ms AND p95 <= -2.0 ms, same sign in all 3 reps, larger than the same scene's A/A spread (mirror = regression). Pacing claim only if median gap p95 delta <= -2 ms and fps >= +1, same sign 3/3 reps, beyond A/A. 3 scenes x 3 reps x palindrome full,trim,tier,tier,trim,full (54 GPU pages, 600 frames), plus 36 normal-loop runs (4 configs: full, trim, tier, full2 = A/A).

## Results
Fidelity (stills vs full, `research/screens/PX6/fidelity.json`, pictures `*-full-vs-{trim,tier}.jpg`):

| Scene | Control (full vs full) mean | trim: mean / >12 % / max block | tier: mean / >12 % / max block | Gate |
|---|---|---|---|---|
| planted54 | **5.66** (control FAILS; stills not deterministic here) | 5.67 / 13.5 / 60.9 | 5.67 / 13.5 / 60.9 | void: cannot judge |
| lotus31 | 0.00 | 10.68 / 23.6 / 125.3 | 2.50 / 6.1 / 18.1 | trim FAIL, tier FAIL |
| mixed8 | 0.00 | 0.21 / 0.56 / 5.9 | 0.47 / 1.19 / 15.5 | trim pass, tier FAIL (block 15.5 > 10) |

In-page GPU (all-plants frames), paired candidate minus full, median over 3 reps [min..max], ms; A/A = max |full page 1 - full page 2| of a rep (full/full) for that scene. Coverage 10800/10800 on every scene, min page 100 %.

| Scene | Cand | GPU p50 delta | GPU p95 delta | A/A full p50 max / p95 max | CPU p50 delta | Verdict |
|---|---|---|---|---|---|---|
| planted54 | trim | -1.10 [-1.41..-0.05] | -2.05 [-4.19..+0.03] | 4.46 / 9.33 | -0.05 | no effect within noise (p95 not same-sign, inside A/A) |
| planted54 | tier | -0.82 [-1.67..+0.59] | +1.66 [-4.95..+2.43] | 4.46 / 9.33 | +0.55 | no effect within noise |
| lotus31 | trim | -0.60 [-2.20..-0.14] | +0.18 [-3.36..+0.22] | 6.61 / 11.09 | -1.12 | no effect within noise; fidelity FAIL |
| lotus31 | tier | -0.50 [-2.47..-0.38] | 0.00 [-0.21..+5.89] | 6.61 / 11.09 | -0.63 | no effect within noise; fidelity FAIL |
| mixed8 | trim | +2.07 [-0.79..+3.21] | +2.88 [-2.65..+4.97] | 8.67 / 19.59 | +1.25 | no effect within noise (positive but inside A/A, not same-sign) |
| mixed8 | tier | +3.23 [-2.19..+11.52] | +2.55 [+1.87..+24.33] | 8.67 / 19.59 | +3.15 | no effect within noise; one rep +11.5 ms is a load outlier-sized A/A (tier/tier max 19.6) ; fidelity FAIL |

Overall for the GPU timer: **no win, no regression established for either candidate in any scene.** The A/A spread of the in-page GPU p50 on this machine is 4.5 to 8.7 ms, larger than every delta. The plant-attributable estimate (all minus noplants, a local estimate, see PX5 correction 3) is -0.8 to -1.5 ms for trim/tier on planted54 and lotus31 in every rep, with trim/tier on mixed8 mixed-sign; that is smaller than the page-to-page A/A and is reported as secondary only.

Normal-loop pacing (po1-bench, swim, vsync on, 20 s after 6 s warm-up; paired per rep vs full; median [min..max]; full2 is the A/A):

| Scene | Cand | fps delta | gap p95 delta (ms) | A/A (full2) fps / gap p95 | Pacing verdict |
|---|---|---|---|---|---|
| planted54 | trim | -0.45 [-5.94..+0.46] | +0.1 [-10.2..+4.9] | -7.37 / +13.4 | no pacing difference established |
| planted54 | tier | -2.98 [-9.03..+0.72] | +4.8 [-0.3..+9.8] | same | no pacing difference established (A/A itself moved -7.4 fps) |
| lotus31 | trim | +3.25 [+0.61..+4.29] | -15.4 [-17.0..0.0] | +0.02 / +0.1 | signal in 2 of 3 reps, rule not met (rep 3 delta 0.0, fps +0.61); fidelity FAIL |
| lotus31 | tier | +4.18 [+0.61..+4.23] | -16.7 [-16.9..0.0] | same | same |
| mixed8 | trim | -1.15 [-5.78..-0.90] | +1.3 [+0.6..+17.5] | +0.23 / -0.1 | no pacing difference established |
| mixed8 | tier | -0.15 [-3.40..+0.64] | 0.0 [-0.2..+1.9] | same | no pacing difference established |

lotus31 detail (fps, gap p95 per rep, from the run files): full 32.85/53.2, 32.83/52.9, 36.68/36.2; trim 37.14/36.2, 36.08/37.5, 37.29/36.2; tier 37.03/36.3, 37.06/36.2, 37.29/36.2; full2 28.47/56.2, 32.85/52.2, 36.90/36.3. In reps 1 and 2 the variants sit one vsync step faster than full (gap p95 36 vs 53 ms) while full2 (same shape as full) does not; in rep 3 full itself reaches 36.7 fps. This is a suggestive signal for lotus31 in 2 of 3 reps, but it does not meet the predeclared 3-of-3 rule, other-lane load before the runs ranged 13 to 33 %, and the same candidates fail the fidelity gate there (the lotus is visibly changed), so it is not an equivalent-fidelity win.

## Verdicts
- **C1 trim vs full:** GPU: no effect within noise (planted54, lotus31, mixed8). Pacing: no difference established except a lotus31 signal that misses the predeclared rule. Fidelity: fails on lotus31 (mean 10.7), passes mixed8, planted54 undeterminable. Not shown to be an equivalent-fidelity win.
- **C2 tier vs full:** GPU: no effect within noise. Pacing: same as trim (lotus31 signal misses the rule; planted54 point estimate -3.0 fps but inside the A/A, which itself moved -7.4 fps). Fidelity: fails lotus31 (2.5) and mixed8 (block 15.5), planted54 undeterminable. Not shown to be an equivalent-fidelity win.
Nothing here supports changing any default. Inconclusive is an acceptable outcome (evidence standard): record and close; no extension to rescue it.

## Measurement record
1. **SHA.** Benchmarked source: origin/main `78fc872c2180849b5d6d5b78113c803d319a7806` (code unchanged by this lane); dist built `VITE_GB_HANDLE=1 npx vite build --outDir dist-px6`, sha256 `21b79eb1c698c2c21521d2f7686b61926973198505af12d07b359e4f3a193810` (1914 files, 63,549,065 bytes), recorded in each run file. Baseline: full (`?pl1=all&pl1g=0&pl1d=1`) in the same build (same-build flag comparison). Lane commits: see queue entry (PX6 branch `px6`).
2. **Configuration.** Scenes `research/perf/px2/planted-pl1-scene.json`, `.../gate-scenes/lotus-31.json`, `.../hornwort-8.json`; GPU pages 986 x 802 canvas, DPR 1, adaptive off, seeded Math.random, swim and sway on, 80 warm-up frames, 600 frames (300 all / 300 noplants alternating shuffled blocks), pinned cores 4,6,8,10, high priority, fresh Edge profile per page; loop runs vsync on, 20 s after 6 s warm-up, `--pin --vsync`, adaptive governor as the app ships. Intel Core Ultra 7 165H laptop, Edge headless (ANGLE D3D11), Intel Arc iGPU (not Iris Xe; not validated). Other lanes ran concurrently (load per page in each run file).
3. **Individual measurements.** `research/chatgpt/data/PX6-perf/gpu-<scene>/run-*.json.gz` (per frame cond/CPU/GPU/calls/tris, inventory, coverage, load), `gpu-<scene>/analysis.{txt,json}`, `loop/run-<scene>-<cond>-r<rep>.json`, `loop/analysis.txt`. Fidelity: `research/screens/PX6/fidelity.json` and `*-full-vs-*.jpg`.
4. **Reproduce.** Build as above at the SHA, then `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 bash research/perf/px6/run-all.sh 78fc872c2180849b5d6d5b78113c803d319a7806` (stills, 54 GPU pages, 36 loop runs; about 90 min), then `python scripts/px6-fidelity.py research/screens/PX6`, `python scripts/px6-gpu-analyze.py <gpu dir>`, `python scripts/px6-loop-analyze.py research/chatgpt/data/PX6-perf/loop`. Plan file `research/perf/px6/plan-loop.json`.
5. **Limitations.** A/A noise is large on this shared machine: GPU p50 A/A spread up to 4.5 / 6.6 / 8.7 ms (planted54 / lotus31 / mixed8) and 9 to 20 ms at p95; loop A/A moved planted54 by -7.4 fps. Only 3 reps. The loop order is counterbalanced by reversing the whole config list on even reps (f,trim,tier,full2 / reverse), not a literal A,B,B,A per pair. The planted54 stills are not deterministic (control full vs full differs, mean 5.66; cause not investigated, plausibly plant or animation state not frozen in that scene), so its fidelity is undetermined. The fidelity thresholds were my own; a stricter or looser gate changes the lotus31/mixed8 trim result. Whole-image and 64 px block diffs are not a perceptual metric. Arc iGPU only; other-lane CPU load 13 to 34 % before loop runs; in-page GPU timer is diagnostic, not whole-frame GPU time.

## Deviations
Stills `-ctl` naming used `--name <scene>-ctl --modes full`, giving file `<scene>-ctl-full.png`. Loop `ABBA` mode is whole-list reversal (see limit above). Analyzers are copies of the PX4 scripts with the baseline renamed (`scripts/px6-gpu-analyze.py`, `scripts/px6-loop-analyze.py`; some header text still says "off", read it as full).

## Raw data
`research/chatgpt/data/PX6-perf/` (GPU gz runs, loop runs, analyses, PREDECLARED.md), `research/screens/PX6/` (fidelity.json, side-by-side JPGs). NOT saved: the full-size still PNGs (size; regenerate with run-all.sh), per-frame loop arrays beyond what the run files hold.

## Not validated
Iris Xe or any other GPU; non-Edge browsers; a rested machine; first-tank KB (no code changed); real UI paths; Nathan's own look at trim/tier (his call); why planted54 stills differ between identical pages; whether the lotus31 pacing step reproduces under a quiet machine and more reps.

## Open questions for ChatGPT
1. Is the lotus31 vsync-step signal (2 of 3 reps) worth a 10-rep follow-up on a quiet machine, given the fidelity failure there?
2. Is a per-scene fidelity gate (instead of the three predeclared thresholds) preferable?

## Queue status
Queued with branch `px6` via `scripts/queue.sh` (see report for the SHA). Review packet left to the coordinator.
