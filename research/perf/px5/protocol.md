# PX5: Iris Xe counterbalanced-block pacing protocol (R331, R342)

For someone with an Intel Iris Xe laptop (11th/12th-gen Core, 80 to 96 EU). The PX4 measurements ran on an Arc Pro iGPU (Meteor Lake) and do NOT cover Iris Xe. This protocol answers one question: **does a plant condition (trim or tier) worsen delivered frame pacing on Iris Xe, beyond what an identical off-vs-off pair already shows on that machine?** Everything is flag-off / harness only; no default changes. All sizes in US units where quoted; data stays metric.

## Conditions (same as PX4)

| id | query | meaning |
|---|---|---|
| off | `?x=1` | no flag: the shipped plant path (the all-off block) |
| trim | `?pl1=all&pl1g=0` | PL2 trimmed detail 0.4 on every species (harness build only) |
| tier | `?pl1=all` | PL3 deterministic tiers (lotus 0.4, others 0) |
| aa | `?x=2` | identical to off: the same-session A/A |

Scenes (all in the repo): `research/perf/px2/planted-pl1-scene.json` (54 plants), `research/perf/px2/gate-scenes/lotus-31.json`, `research/perf/px2/gate-scenes/hornwort-8.json`.

## Setup (once)

1. Check out the commit under test and record its SHA: `git rev-parse HEAD` (PX4's: `4237edd0b6c70a2552f97722ecdb0d8755ff65f3`; a later main also works, say which).
2. `npm ci`, then a harness build (the `?pl1g` control exists only in harness builds): `VITE_GB_HANDLE=1 npx vite build --outDir dist-px5` (PowerShell: `$env:VITE_GB_HANDLE=1; npx vite build --outDir dist-px5`).
3. Hardware record: CPU, GPU and driver version (`dxdiag`, or the renderer string in each run file), display refresh rate, Edge version, plugged in, Windows power mode "Best performance", display scaling. Close everything else (browsers, chat apps, cloud sync, AV scans paused if you can). Do not touch the PC during blocks.
4. Background load: the bench records other-process CPU % before and after every run (`cpuBusyBeforePct`, `cpuBusyAfterPct` in each run file). Also log it independently: `typeperf "\Processor(_Total)\% Processor Time" -si 5 -o research/chatgpt/data/PX5-iris/cpu-log.csv` in a separate window for the whole session. Rule: if idle (other-process) CPU is above 15 % at the start of a run, wait and retry; keep every run in the data and flag it, do not delete.
5. Generate the plan: `node research/perf/px5/make-plan.mjs --dist dist-px5` writes `research/perf/px5/plan-iris.json` (4 conditions x 3 scenes = 12 configs per rep) and prints the block schedule.

## Block design (counterbalanced, matched shape)

One BLOCK = one scene x the four conditions, each as a fresh browser run (po1-bench runs every config in a fresh Edge), 20 s measured after 6 s warm-up, vsync ON (the delivered pacing a person sees), swim mode. A block therefore contains an off run, a trim run, a tier run and an aa run of the same shape; the **off and aa runs are the all-off block** that every comparison is paired with.

- 4 repetitions (`--reps 4 --order ABBA`): in odd reps the plan runs forward (lotus31, then planted54, then mixed8; within a scene `off, trim, tier, aa`), in even reps the whole list runs in reverse (`aa, tier, trim, off` and mixed8 first), so no condition or scene is always first or last. Blocks stay contiguous (all four conditions of one scene together).
- If a rep is interrupted (sleep, update, load spike), keep every file in the data folder, mark the rep `invalid` in the notes and re-run the whole rep once more at the end under a new rep number.
- Total: 48 runs of about 40 s each, about 35 minutes. Do not run during an antivirus scan or Windows Update.

## Commands

```
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 node scripts/po1-bench.mjs --plan research/perf/px5/plan-iris.json --dir research/chatgpt/data/PX5-iris/loop --reps 4 --order ABBA --pin --vsync --dur 20 --warm 6
python scripts/px4-loop-analyze.py research/chatgpt/data/PX5-iris/loop --json research/chatgpt/data/PX5-iris/loop/analysis.json
python research/perf/px5/check-threshold.py research/chatgpt/data/PX5-iris/loop
```

(`--pin` pins the bench to the cores listed by `--cores`; set `--cores` to the performance cores of that CPU or drop `--pin` and say so. If `lowprio.ps1` is not wanted, any normal launch works, but then say so in the record.)

## Step 1: A/A first (gate)

Before reading any variant, read the aa-vs-off pairs: per scene, the paired delta of aa minus off for delivered FPS and gap p95 over the 4 reps [min..max]. This is the noise span of THAT machine and load. If any scene's A/A span in gap p95 exceeds **10 ms**, or its FPS span exceeds **3 FPS**, the machine was too noisy for that scene: reduce background load and repeat that scene's blocks (up to twice); report the noisy runs anyway.

## Step 2: predefined regression threshold (fixed BEFORE running; do not change after seeing data)

For each scene and variant (trim, tier), compute per rep the paired delta vs that rep's off run, then:

- **Regression**: median over reps of delta gap p95 is **at least +5.0 ms** AND at least 3 of the 4 reps individually are at least +5.0 ms AND the median delta exceeds the scene's A/A span upper bound (max of aa minus off over reps) by at least 2 ms.
- **Screening signal** (PX4's lotus31 trim result, reported as such): any single rep that is outside the A/A span in BOTH delivered FPS (worse by more than the A/A span) and gap p95, but fails the regression rule. Repeat that scene/variant block four more times before concluding anything.
- **No regression detected**: neither of the above. This does NOT mean "no difference"; say "not detected at this sample size".
- Also report delivered FPS, gap p50, gap p99 and long frames (> 33.3 ms) per 100 draws as in the PX4 loop table.

`check-threshold.py` (stub) applies these rules to the raw run files and prints one line per scene and variant.

## Step 3: GPU timer pages (optional, diagnostic)

If the Iris Xe driver exposes `EXT_disjoint_timer_query_webgl2` (check the renderer line in a run file): `node scripts/px2-pl1.mjs --dist dist-px5 --src-sha <sha> --scene <scene json> --reps 2 --order off,trim,tier,tier,trim,off --frames 600 --out research/chatgpt/data/PX5-iris/gpu-<scene>`, then `python scripts/px2-pl1-analyze.py <dir>`. Report coverage (valid / issued) per condition. Remember all-minus-noplants is a local estimate of what plants add (it also removes shadow and occlusion work), not isolated plant time.

## The five Measurement-record items to deliver (CLAUDE.md)

1. Exact commit SHA benchmarked and the baseline SHA (the off condition runs from the same build; give `git rev-parse HEAD` and the dist sha256).
2. Test configuration: scenes (paths above), canvas size and DPR (recorded in each run file), quality settings (defaults, adaptive resolution on or off as in the run file), hardware (CPU, Iris Xe GPU and driver version, RAM, plugged in, power mode, refresh rate) and Edge version.
3. The individual measurements: commit all `run-*.json` files and `cpu-log.csv` to `research/chatgpt/data/PX5-iris/` (not just analysis output; keep each file small; no video).
4. Reproduction: the exact commands above, with the plan file and the dist build command.
5. Known limitations: the A/A result (step 1), reps per cell, background load per run, any invalid or repeated blocks, anything uncontrolled (thermals: note if the first block ran on a cold laptop and the last hot; battery or plugged in), what was not measured (visuals; other browsers; other GPUs).
