# Environmental realism 2: renderer baseline (2026-12-16, lane er2; docs and data only, no src change)

Purpose: a trustworthy "before" for later look experiments. Everything here is the CURRENT default look on main.
Raw data: `research/programs/env-realism-2/baseline/` (listed at the end).

## Headline
| Item | Result |
|---|---|
| GPU p50 / p95 (default fx, 1187x870), per run (3 runs) | fig1 9.78/10.97, 7.08/9.87, 6.17/7.37 ms; photo-60t 23.98/55.12, 42.82/56.28, 43.82/55.57 ms; betta-bowl (cheap) 8.50/10.21, 8.52/9.46, 8.49/10.14 ms; bench-stress (heavy) 59.2/76.2, 55.7/81.1, 57.7/63.7 ms |
| Noise floor (A/A, 24 blocks of 10 frames x 3 runs, paired block delta) | median 0.00 to 0.28 ms on every scene; 95th percentile of |delta|: fig1 1.5 ms, betta-bowl 1.6 ms, photo-60t 26.9 ms, bench-stress 29.6 ms. Run-to-run spread of the p50: fig1 6.2 to 9.8 (60 %), photo-60t 24 to 44 (83 %), betta 8.49 to 8.52 (0.4 %), bench-stress 55.7 to 59.2 (6 %) |
| Cost of the current room look (default vs the 8 room flags off), pooled median paired delta | fig1 -0.39 ms (room look ON is about 0.4 ms CHEAPER), betta-bowl +0.08, photo-60t -0.21, bench-stress -0.40; all inside noise except fig1, where it is consistent in all 3 runs (-0.37 to -0.40) |
| All fx off (`none`) vs default, pooled median | fig1 -0.87, betta-bowl -3.29, photo-60t -6.93, bench-stress -7.80 ms (the full fx stack costs this) |
| Draw calls / triangles, default | fig1 85 / 1.18 M; photo-60t 188 / 4.62 M; betta-bowl 214 / 0.32 M; bench-stress 2278 / 8.28 M. Room flags off: fig1 152 calls, photo-60t 283, betta-bowl 277, bench-stress 2316 (the room look MERGES geometry, so it has fewer calls) |
| First-tank bundle (gzip JS+CSS, `size-budget.mjs`) | 1327 KB of 1350 KB: **headroom about 23 KB** |
| Shader programs after first load (three renderer.info) | fig1 23; betta-bowl 42; bench-stress 60; photo-60t 74 |
| Cold GL time (ms inside WebGL calls before the first frame, fresh profile, 5 runs) | fig1 96 / 102 / 95 / 96 / 87 ms (0.1 s); betta-bowl 573 / 2330 / 716 / 540 / 2079 (0.5 to 2.3 s); bench-stress 2988 / 2478 / 7015 / 4955 / 4375 (2.5 to 7.0 s); photo-60t 18945 / 18222 / 18726 / 22253 / 19457 (18 to 22 s) |
| Cold first frame (navigation to first frame) | fig1 3.8 to 4.5 s; betta-bowl 6.9 to 9.8 s; photo-60t 7.5 to 8.9 s; bench-stress 16.9 to 20.2 s. Warm (programs cached, same profile): fig1 0.8 to 1.3 s; betta 2.4 to 3.0 s; photo-60t 3.9 to 6.3 s; bench-stress 10.5 to 23 s |

Reading it honestly:
- The p50 of a single run on this machine is NOT repeatable to better than the noise above. Intel Arc steps its clock (block medians sit on plateaus, e.g. fig1 8.8, 9.9, 10.9 ms for the identical scene in one run), and other chats share the GPU. Absolute ms here differ by up to 60 % between runs; only the paired alternate-block delta is meaningful.
- On fig1 and the cheap scene, effects of about 0.5 ms and up can be resolved with 3 runs x 24 pairs. On photo-60t and bench-stress the paired delta noise is 25 to 30 ms at the 95th percentile (the scenes are GPU-bound and the clock/contention jumps mid-block), so nothing below roughly 2 to 5 ms can be claimed there without many more repeats or a quiet machine. ER1's earlier photo-60t numbers (17 to 23 ms) were taken on a quieter machine than this run.
- "fx off" for the room (item 3): `+-roomlight,-roomcontact,-roomtex,-sheen,-noink,-roomform,-roomwood,-roomsoft` applied over the defaults. "All fx off" is `none`. Both are shown above; the room look's measured GPU cost is zero within noise, its cost is in the cold link (see below, shader unchanged since ER1) and in vertex/texture data, not frame time.
- Cold link: the programs are the same with the room look on or off (it is vertex colours, textures and uniforms), so no cold A/B for the room flags was run; the cold numbers above are the whole production build at its defaults. photo-60t's 18 to 22 s of GL time is almost entirely a handful of 1 to 2 s `getProgramInfoLog` calls on the transmission/"linear" glass program variants (see `cold-build.json` `slow`).

## Measurement record
1. **Commit.** Benchmarked: `61f3eda8753cc20f085684f0db1a63ba340620e7` (origin/main at 2026-12-16, build 5967, merged into branch er2; the working tree differs only by an untracked `node_modules` junction to the c42 worktree and these baseline files, so vf-shots printed "src dirty"). Baseline SHA = the same commit (this IS the baseline).
2. **Configuration.** Scenes: `research/visual/er1/scenes/fig1.json` (empty 40 gal breeder on oak table, "fig1"), `research/visual/vf0/scenes/photo-60t.json` ("photo-60t", 60 gal), `src/examples/betta-bowl.json` (cheap), `src/examples/bench-stress.json` (heavy). Front view, 1187x870, DPR 1. Graphics settings: app defaults (`FX_DEFAULT`; tone map ACES; Full quality, adaptive governor not part of this measurement). fx sets A/B: `default`, `default` again (A/A), room-off, `none`. Hardware: Intel Core Ultra 7 165H, 31.4 GB RAM, GPU measured: Intel Arc Pro Graphics (ANGLE D3D11; the NVIDIA RTX 500 Ada is present but headless Edge ran on the Intel adapter as the project always does), Windows 11 Pro 26300, power plan Balanced, plugged-in state not recorded. Browser: headless Microsoft Edge 159.0.4402.55, hardware GPU, vsync / frame cap per `scripts/vf-shots.mjs`. Timing: EXT_disjoint_timer_query_webgl2 around `viewer.draw()`; 240 valid queries per set per run, 0 lost.
3. **Individual measurements.** In `baseline/gpu-<scene>-run<1-3>/vf-shots.json`: per set p50/p95 GPU and CPU, calls, triangles, build ms, and for every A/B the 24 per-round paired deltas plus the 24 block medians per side (`deltas`, `blockGpuA`, `blockGpuB`). Cold: `baseline/cold-build.json` (every run: first frame, settled, GL ms, program count, slow calls, 2 warm reloads). Bundle: `baseline/build-size-budget.txt`.
4. **Reproduce.** (needs `node_modules`, then from the repo root)
   - `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 npm.cmd run build` (bundle size table)
   - `node scripts/er1-run.mjs --exclusive --lowprio bash research/programs/env-realism-2/baseline/run-timing.sh` (about 45 min: 4 scenes x 3 runs; each run is `node scripts/vf-shots.mjs --scenes <scene> --fx "default@default;AA@default;roomoff@+<8 room flags off>;fxnone@none" --no-shots --blocks --pairs 24 --block 10 --size 1187x870 --dir <out>`; blocks alternate A and B with a scene rebuild per block because the room flags are build-time)
   - `node scripts/er1-run.mjs --exclusive --lowprio bash research/programs/env-realism-2/baseline/run-cold.sh` (`scripts/cold-ab.mjs --dirs build=dist --rounds 5 --warm 2`, fresh browser profile per load)
5. **Known limitations.**
   - Noise as described above; A/A deltas are the yardstick for any later comparison. photo-60t and bench-stress GPU numbers are too noisy here to resolve effects under a few ms; fig1 and betta-bowl are the usable scenes.
   - Machine shared with other chats, heavy lock held for each job, but not isolated; no CPU load log per run (vf-shots does not record it); power plan Balanced, not High performance.
   - Granularity: the block method rebuilds the scene per block, so it measures steady-state frames after rebuild, not rebuild cost (buildMs is in the JSON, about 40 ms on fig1).
   - Cold figures are for headless Edge with a fresh profile (no shader disk cache) on this one GPU; no cold A/B of the room flags and no comparison to a prior build (only one build measured). Program count is renderer.info at load, not after all UI paths.
   - Draw-call counts go UP when the room look is off (85 to 152 on fig1): the look merges meshes. Do not read call count as cost.

## NOT measured (cannot be, on this machine)
Intel Iris Xe (the typical low-end laptop target), Apple M1, any phone (iOS or Android), integrated-GPU-only battery mode, other browsers (Safari, Firefox), non-headless windowed vsync behavior, and the NVIDIA RTX 500 as the rendering GPU. Every number is Intel Arc Pro iGPU, headless Edge. `research/programs/hardware-targets.md` lists the intended targets; no data for them exists.

## Files (`research/programs/env-realism-2/baseline/`)
`gpu-{fig1,photo-60t,betta-bowl,bench-stress}-run{1,2,3}/vf-shots.json`, `cold-build.json`, `build-size-budget.txt`, `run-timing.sh`, `run-cold.sh`.
