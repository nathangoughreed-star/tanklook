# PX1 / R329 fishu validation: flag-off resource parity and normal-loop pacing (PX2, 2026-12-07)

Lane PX2, answering ChatGPT PR #3 comments 7462876880 and 7456876002 (fishu `?po1=fishu`, option A; default stays OFF). Changes no app code. Tooling: `scripts/px2-parity.mjs` (new), `scripts/px2-loop-analyze.py` (new), `scripts/po1-bench.mjs` (only adds `reapOnExit`), runners `research/perf/px2/fishu-validation.sh` and `fishu-bw-orbit.sh`.

## What was asked vs done
| Asked (comment 7462876880 item 3) | Done |
|---|---|
| Flag-off resource parity: build/rebuild and heap against main | Done, section 1 |
| Normal-loop validation (delivered pacing, p95/p99, long gaps), not forced alternation | Done, section 2 |
| Live-motion parity (LO1/AX1, mouth1), Compare, export, renderer/pass boundaries | Not redone here. PX1 recorded 0 mismatches over millions of mesh draws in the animated loop; Compare and export are still unverified |
| Material/program transition counts, hook vs refresh vs submit time | NOT done (open) |

## Method
- Builds: `dist-px1` = origin/main bbc12e6ff, `dist-pre` = 309cc2e66 (the commit just before fishu landed, f10b3af21^), both `VITE_GB_HANDLE=1` production builds, flags at defaults (fishu off, AX1 flags off).
- Hardware/loop: headless Edge, hardware GPU (Core Ultra 7 165H laptop, integrated graphics), pinned to cores 4,6,8,10 at High priority, fresh page per run, seeded `Math.random`. Other lanes were also using the machine: every run records other-lane CPU busy % before/after (median about 14 to 25 %); pairs with other load above 25 % are counted in `loop-paired.txt`, not dropped.
- Parity: 3 reps x 3 scenes (planted, Blackwater, stress), build order counterbalanced per (rep, scene), cold load, then 3 scene switches (target to a small alternate scene and back), heap after double GC, 400 swim frames with the V8 allocation sampling profiler (bytes only, no time attributed to it).
- Pacing: `po1-bench` normal loop (adaptive resolution ON, the app's own redraw loop, vsync ON so cadence is what a viewer sees), 20 s measured after 6 s warm-up, 3 reps, round-robin order. Configs: off vs `?po1=fishu` on planted, Blackwater, stress in orbit and swim modes; AX1 flags (breathe, finart, strike, lips) off vs on+fishu on planted; an A/A (`?x=2`) on planted. Paired per-rep deltas (variant minus baseline from the same round).
- Follow-up (section 3): Blackwater orbit, 5 reps, adds an A/A and a FIXED-quality pair (adaptive off).

## 1. Flag-off resource parity (current main flag-off vs pre-fishu main)
Medians of 3 runs; B-A is current minus pre-fishu.

| Scene | geometries / textures / programs / materials / meshes / calls | heap after load (MiB) A / B | alloc bytes per frame A / B | scene switch task ms A / B | cold load to first draw ms A / B |
|---|---|---|---|---|---|
| planted (31 fish) | 448/96/62/467/770/828 vs 447/96/62/467/770/826 | 34.3 / 34.5 | 1,229,156 / 1,241,530 (+1.0 %) | 2497 / 2434 | 13,436 / 12,680 |
| Blackwater (48) | identical (419/59/53/560/675/705) | 34.7 / 34.4 | 883,091 / 871,869 (-1.3 %) | 3129 / 3180 | 16,679 / 14,896 |
| stress (122) | identical (1043/126/66/1268/2374/2315) | 51.7 / 51.6 | 2,922,050 / 2,969,004 (+1.6 %) | 6363 / 5985 | 21,885 / 21,747 |

- Resource counts are equal (the one-geometry and two-call differences on planted are the live fish position at the sampled frame). Per-fish material copies (`perFishMaterials`) equal: 254 / 384 / 984.
- Heap after load is within 0.3 MiB in every scene. Allocation per frame differs by -1.3 to +1.6 % with mixed sign, inside the run-to-run spread (planted A 1.225 to 1.243 M, B 1.237 to 1.251 M). The 288 bytes of typed arrays per fish the review flagged are not present with the flag off (lazy record): 288 x 122 fish would be 35 KB per frame if they were allocated per frame, and the stress difference is 47 KB with the same sign and spread as planted, so it is not distinguishable from noise either way. Scene-switch heap drift after the first switch is equal (planted 8.04 vs 8.04 MiB, Blackwater 7.68 / 7.59, stress 21.7 / 22.4), i.e. both builds retain the alternate scene identically.
- Stress "heap steady" is bimodal in BOTH builds (54.8 or 86.6 MiB depending on GC timing after the switches), so it is reported in the raw data but not used.
- Verdict: flag-off resource parity holds at the resolution of this measurement (about 1 to 2 % on allocation rate, 0.3 MiB on heap).
- Caveat: `loadTaskMs` / `loadScriptMs` in the raw files are invalid (the renderer process changes at navigation, so the metric baseline is not comparable; some values are negative). Only `loadMs` (navigation start to first draw) and the scene-switch task / script times are used. Cold load includes plant generation that is identical in both builds and varies run to run (planted A: 20.9, 13.4, 10.5 s), so it shows no regression but cannot show a small one.

## 2. Normal-loop pacing (fishu on vs off, paired per rep, 3 reps)
Median paired delta [min..max], ms unless stated. A/A (`?x=2` vs `?x=1`, planted) gives the noise floor.

| Config | delivered fps | CPU p50 | gap p95 | gap p99 |
|---|---|---|---|---|
| planted orbit fishu | +0.6 [-3.7..+5.3] | -0.8 [-3.2..+2.4] | -0.2 [-1.6..+3.1] | +0.5 [-6.6..+3.4] |
| planted orbit A/A | +0.0 [-11.1..+7.3] | -0.5 [-4.0..+5.5] | +0.6 [-5.0..+8.2] | -0.1 [-9.2..+21.5] |
| planted swim fishu | -0.1 [-1.9..+4.8] | 0.0 [-3.9..+2.0] | 0.0 [-1.1..+1.8] | -3.7 [-5.4..+3.9] |
| planted swim A/A | +2.9 [+0.9..+3.1] | -0.7 [-2.5..-0.3] | -0.6 [-15.0..-0.3] | -4.1 [-17.8..-3.3] |
| planted orbit, AX1 flags on, fishu | +2.9 [-0.0..+6.9] | -1.1 [-2.7..-0.2] | -2.6 [-6.5..+1.1] | -5.0 [-23.7..-0.4] |
| planted swim, AX1 flags on, fishu | +1.9 [-1.3..+5.2] | -1.5 [-3.6..+1.8] | -0.2 [-16.3..0.0] | -2.0 [-2.6..+0.4] |
| Blackwater orbit fishu | -3.8 [-4.9..+0.2] | +1.9 [+0.3..+3.1] | +4.7 [-0.4..+5.8] | +2.8 [-1.1..+6.2] (resolved in section 3) |
| Blackwater swim fishu | -0.6 [-3.1..+2.3] | -0.2 [-0.4..+2.5] | +3.8 [-12.3..+15.3] | +5.7 [-21.6..+17.6] |
| stress orbit fishu | -0.3 [-0.7..+0.6] | +0.8 [-1.3..+3.9] | +1.4 [-1.3..+5.5] | +1.5 [-3.3..+4.0] |
| stress swim fishu | +0.4 [+0.3..+0.8] | -1.3 [-4.3..-0.3] | -1.6 [-2.8..-0.9] | -11.3 [-13.2..-3.3] |

- Every fishu pair lies inside the A/A range, with one qualification: the AX1-on planted CPU p50 is lower in 3 of 3 orbit pairs (-0.2 to -2.7 ms) and 2 of 3 swim pairs, consistent with the earlier draw-cost result (20.2/23.5 to 18.5/21.1 ms) but not separable from the A/A floor (A/A CPU range -4.0..+5.5) and not visible in delivered cadence. The stress swim gap p99 improvement (-11.3 ms, 3 of 3) is the one consistently-signed tail result; the same scene in orbit shows nothing, and the baseline there is the noisiest, so it is a hint to re-test, not a finding.
- Swim mode sits at about 30 to 37 fps in all variants (the app's throttled redraw loop, about 34 ms gaps), so a draw-cost saving cannot show up as cadence there; the gap p95 and p99 columns are what to read.
- Long frames per 100 draws (> 33.4 ms and > 50 ms) are in `loop-paired.txt` and show no consistent fishu sign.
- Verdict: no harm to delivered pacing in the normal loop; no demonstrated pacing benefit either, beyond what the A/A floor hides. This is a draw-cost saving on the CPU side only.

## 3. Blackwater orbit follow-up (5 reps, A/A and fixed quality)
The three-rep Blackwater orbit pair looked slightly worse with fishu (CPU +0.3..+3.1 ms), but the adaptive resolution governor chose different pixel ratios in the pairs (off 0.8, 0.8, 0.51 vs fishu 1.0, 0.8, 0.8). Rerun with an A/A and a fixed-quality pair:

| Pair (5 reps) | fps | CPU p50 | gap p95 | gap p99 |
|---|---|---|---|---|
| adaptive on, fishu vs off | +0.5 [-2.0..+6.9] | -0.8 [-5.8..+1.3] | -2.6 [-7.7..+4.2] | -0.6 [-17.2..+6.3] |
| adaptive on, A/A | -0.1 [-1.2..+4.4] | -1.1 [-4.5..+1.1] | -2.3 [-4.4..+3.4] | -1.8 [-4.8..+3.2] |
| fixed quality (adaptive off), fishu vs off | +0.4 [-0.4..+6.4] | 0.0 [-1.9..+0.6] | -1.9 [-5.5..+0.9] | -2.4 [-4.4..+3.7] |

The earlier signal was noise plus the governor; at fixed quality the CPU delta is 0.0 ms. Note that fishu does not move the Blackwater CPU at all (consistent with PX1's alternating A/B, near zero in Blackwater).

## What this does NOT validate
- Material/program transition and refresh counts per pass, and hook computation vs renderer refresh vs submission time (review item 2): not measured; fishu's claimed mechanism is still unproven at that level.
- Live-motion parity beyond PX1's earlier runs, Compare view and export beyond thumbnail, `mouth1`/`bh1` draws in the new builds, LO1 review, renderer/pass-boundary invalidation: not re-checked here.
- Real minimum-tier hardware, 30/20 FPS readiness, a longer soak, thermal behavior: not covered (this is one laptop, headless, 1050 x 850, DPR 1).
- Parity vs a build with ONLY the fishu code removed was not built; pre-fishu main differs from current main by 67 commits (all flag-gated or lazy). Resource equality holds across them, but a difference below 1 to 2 % cannot be attributed.
- Other-lane CPU load during runs was 10 to 50 % (median 14 to 25 %), so absolute ms are diagnostic only; the paired design and A/A are what carry the result.

## Recommendation
Keep fishu experimental. It passes flag-off parity and does not hurt normal-loop pacing, but it has no demonstrated pacing benefit and review items (transition counting, Compare/export, hardware) remain open. A default flip is not asked.

## Open questions for ChatGPT
1. Is "inside the A/A floor, consistent sign on CPU with AX1 flags on" enough to keep investigating fishu, or should it be closed like unicache?
2. Should the transition/refresh counting be built before any more pacing work, given the planted/Blackwater/stress effect on CPU is at most about 1 to 2 ms?

## Raw data
All under `research/chatgpt/data/PX1-fishu-validation/`:
- `parity/` per-run JSON (heap, allocation top frames, per-switch times, per-frame CPU) and `parity/summary.json`; `parity-run.log`.
- `loop/` 54 per-run `po1-bench` JSON (raw gaps per run); `loop-paired.json`, `loop-paired.txt` (paired analysis), `loop-run.log`.
- `loop-bw-orbit/` 25 per-run JSON; `loop-bw-orbit-paired.json`, `loop-bw-orbit-paired.txt`, `loop-bw-orbit-run.log`.
- Not saved: a first parity attempt and a first loop attempt (aborted when benchmark browsers leaked and one run hung; replaced by the complete runs above), PX1's earlier partial loop output (2 of 3 reps, 25 to 50 % other load; the new run supersedes it), and the V8 allocation profiles themselves (only top 8 frames per run are kept).

## Queue entry and status
Queued as `ready/worktree-agent-aa6d166e33a784e15-02af8bf99` (commit 02af8bf99); the Measurement record below went in a following docs commit. Status: queued.

## Housekeeping
- Benchmark browsers: `scripts/px2-parity.mjs` and `scripts/po1-bench.mjs` now end their Edge via `scripts/edge-reap.mjs` (`reapOnExit`, synchronous `killProfile`), after the first attempt leaked browsers. After every run, 0 orphan msedge processes from these profiles remained.
- PX1's earlier loop process (node pid 52644, hung since 3:06 PM on 2026-12-06) still existed when this lane started; it was not mine and was not stopped.

## Measurement record
1. **SHA.** Builds: `dist-px1` = origin/main bbc12e6ff (fishu code with lazy record, flags default off); `dist-pre` = 309cc2e66 (main just before fishu, f10b3af21^). Measuring tools: `scripts/px2-parity.mjs`, `scripts/po1-bench.mjs`, `scripts/px2-loop-analyze.py` at commit 02af8bf99.
2. **Configuration.** Both builds `VITE_GB_HANDLE=1 npx vite build --outDir <dist>`; headless Edge, `--use-angle=d3d11`, hardware GPU, cores 4,6,8,10 at High priority, canvas 1050 x 850 DPR 1, seeded `Math.random`, fresh browser per run. Pacing: adaptive resolution on (off in the fixed-quality pair), vsync on, 6 s warm-up then 20 s measured, round-robin order, 3 reps (5 for the Blackwater follow-up). Parity: 3 reps, build order counterbalanced per (rep, scene), 3 scene switches, 400 swim frames. Scenes: `src/examples/planted.json`, `src/examples/ss2-blackwater.json`, `research/perf/stress-scene.json`; alternate scene for switching `src/examples/betta-bowl.json`.
3. **Individual measurements.** Every run is its own JSON in `research/chatgpt/data/PX1-fishu-validation/{parity,loop,loop-bw-orbit}/` (raw per-draw gap, CPU and rAF arrays for pacing runs; per-run heap, allocation and switch times for parity). Aggregates: `parity/summary.json`, `loop-paired.json` and `.txt`, `loop-bw-orbit-paired.json` and `.txt`. Per-run other-lane CPU load is in each JSON (`cpuBusyBeforePct`, `cpuBusyAfterPct`).
4. **Repro.** Build both dists, then `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 <bash.exe> research/perf/px2/fishu-validation.sh` (parity, then the 54-run loop), then the same with `research/perf/px2/fishu-bw-orbit.sh`; analysis `python scripts/px2-loop-analyze.py <loop dir>`.
5. **Limitations.** One laptop (Core Ultra 7 165H), headless, other lanes at 10 to 50 % CPU during runs, 3 reps (noise floor wider than any fishu effect); see "What this does NOT validate".
