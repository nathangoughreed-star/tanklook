# PX2 objective 4: 20-minute soak, matched extended rotation, the "other" GPU bucket split, Iris Xe levers (2026-12-07)

Lane PX2 measures; no app code changed. Everything here is headless Edge on this PC's integrated GPU (ANGLE, Intel Arc Pro, device 0x7D55), 986x802 canvas for the GPU split and 525x425 for the bench page. **Nothing here was measured on an Iris Xe (i5-1135G7, 80 EU) machine**; section 4 says what that means for the levers.

## Short answer
1. **20-minute soak (planted, `?bench=planted&soak=1`, orbit with a scene edit every 5 s): no leak found, one bounded growth that is the undo stack.** Post-GC heap went 26 MiB (start) to 37 MiB (2 min, warm-up: geometries 162 to 418, textures 10 to 78, both then flat to the end), then rose about 0.9 MiB per minute in step with the edit count, and stopped climbing when the undo stack reached its 200-entry cap at about 18.6 min (53.2 MiB at 18.6 min, 50.8 MiB at 20.7 min). Backing storage +3.6 MiB per 10 min (153.5 to 163.7 MiB), no context loss. **Not shown:** behaviour well past the undo cap (only two post-cap checkpoints), so "bounded" rests on the cap, not on a long flat tail.
2. **Matched extended rotation (PF2's six scenes, 12 cycles, production build): heap +0.06 MiB per cycle** (cycles 2 to 12, last half +0.057), against PF2's recorded 15.6 MiB per cycle before the R295 fix; geometries flat at 798, backing flat at 734 MiB, DOM nodes and listeners flat. **One residual: the texture count rises by exactly 1 per cycle (175 at cycle 2 to 185 at cycle 12).** It does not show in heap (textures that are alive but small or GPU-side), and Located afterwards (`PX2-pl1-cost-2026-12-07.md` section 3): it is the iwagumi scene's frosted background film (set `render.bg` to black and it stops). This answers caveat (4) of section 4 for scene-graph retention; it does NOT close the transmission-texture finding (the one-texture-per-cycle residual is the open item).
3. **The "other" GPU bucket is mostly hardscape and substrate, not one thing.** In Blackwater `hide:other` is 12.3 ms of 19.0 ms GPU, of which the 7 solid hardscape meshes are 6.5 ms (34 %), unflagged basic meshes 2.2 ms (11 %), post meshes 1.2 ms (6 %). In planted `hide:other` is 6.5 ms of 23.2 ms: the 10 substrate-grain scatter meshes (about 60k triangles each) are 0.2 to 0.56 ms each (about 3.4 ms summed, class hide 2.4 ms), the remainder is small (solid 0.8 ms, line segments, glow, sub). In Blackwater the same scatter meshes cost about 0 each.
4. **Levers (this PC's iGPU, not Iris Xe):** plants (40 % of planted GPU, 33 % of stress), hardscape in Blackwater (28 to 34 %), substrate grain scatter in planted (10 to 13 %), shadows (8 to 14 %). Fish are a CPU lever (hiding fish saves 16 ms of 23 ms CPU planted) and a smaller GPU one (19 to 27 %).

## Method and configuration
- Build `dist-px1` = origin/main `bbc12e6ff`-based worktree (HEAD `27e817d6a`), `VITE_GB_HANDLE=1` production build (exposes `window.__gb`), served statically with COOP/COEP headers (5 microsecond timer). Fresh headless Edge per job, cores 4,6,8,10 at High, one job at a time under the heavy-bench lock via `scripts/lowprio.ps1`.
- **Soak:** `scripts/px2-soak.mjs` opens `?bench=planted&soak=1&secs=1200` (the bench page's own orbit + edit-every-5-s mode); an outside CDP sampler reads the heap every 30 s and, every 120 s, forces a double GC and records post-GC heap, backing storage, geometries, textures, programs, DOM nodes and listeners; an injected rAF logger records per-minute frame intervals. The forced GC every 120 s is an intervention (it perturbs pacing slightly at those moments) and is why there are two kinds of samples. Analysis: `scripts/px2-soak-analyze.py`.
- **Rotation:** `scripts/px2-rotate.mjs`: the six PF2 scenes (planted, iwagumi, ss2-blackwater, reef, ss2-clownnano, betta-bowl) migrated once through the app's own load path, then `store.replace(parsed scene)` (the real scene-build path) in order for 12 cycles, waiting for the viewer to settle after each load, with a double-GC checkpoint at the end of each cycle (always on planted). Swim and sway off. Slope = least squares on cycles 2 to 12. The first attempt failed (a double-encoded scene string passed to `store.replace`); fixed and rerun, only the rerun is in the data.
- **GPU split:** `scripts/px2-gpu-split.mjs` / `scripts/px2-gpu-split-analyze.py`: hide one class (or one mesh) at a time, or switch one live fx off, in shuffled blocks within one page, and read GPU time from EXT_disjoint_timer_query_webgl2 plus draw CPU per frame. Savings overlap (shared pixels, shared shadow pass, early-z), so per-class and per-mesh numbers are never added; the overlap line in each table says so. Mesh classes come from material flags (solid = hardscape solid materials, post = lit-shader patch surfaces, room, sub, glow, card, frost, unflagged by type). fx switches limited to the ones that change a uniform at runtime (caustics, shadows, mirror, absorb, depth, relief, roomlight); sheen, contact, ground, waterline and embed recompile programs and are excluded.
- Class-level run: three scenes (Blackwater, planted, stress) x 3 runs. Mesh-level run: Blackwater and planted x 3 runs, 50 samples, `--expand solid,post`.

## 1. Soak (planted, 20 min)
Post-GC checkpoints (every 120 s; `data/PX2-soak/analysis.txt`):

| min | heap MiB | backing MiB | geometries | textures | edits (undo) |
|---|---|---|---|---|---|
| 0.1 | 26.2 | 153.5 | 162 | 10 | 1 |
| 2.1 | 37.1 | 158.8 | 418 | 78 | 24 |
| 6.2 | 41.4 | 159.9 | 418 | 78 | 72 |
| 10.2 | 45.2 | 161.0 | 418 | 78 | 120 |
| 14.5 | 49.4 | 162.1 | 418 | 78 | 171 |
| 18.6 | 53.2 | 163.2 | 418 | 78 | 200 (cap) |
| 20.7 | 50.8 | 163.7 | 418 | 78 | 200 |

Slopes over post-GC checkpoints: heap +10.05 MiB per 10 min overall, +5.57 per 10 min in the last half (it includes the warm-up and the pre-cap climb); backing +3.6 / +2.6 per 10 min; geometries and textures 0.0 per 10 min after the first 2 minutes; DOM nodes flat at 536 to 537 until the bench page rendered its result panel at the end (749). 80 KiB per edit is the climb rate before the cap (about 1.9 MiB per 24 edits).

Frame pacing (rAF intervals per minute, headless, adaptive resolution live; `data/PX2-soak/soak-planted.json` `perMinute`): p50 18.0 to 18.5 ms in every minute except minute 3 (35.0 ms); first-quarter mean p50 21.5 ms vs last-quarter 18.1 ms; p95 mean 55.7 vs 50.1 ms; p99 mean 178 vs 231 ms; long frames over 50 ms about 144 vs 122 per minute. The bench's own result: delivered 30.77 FPS over 1200 s, orbit draw gap p50 24 ms, p95 53.9 ms, p99 204 ms, max 1.9 s; contextLost 0. **No degradation trend in p50 or p95; p99 and max are noisy (the minute-1 max of 20 s is page start-up) and the forced GC every 120 s and a shared machine contribute to the tail, so tail numbers are not claimed as app behaviour.** The bench's `heapMB` (183.5 to 264.3) is the non-GC-forced heap and is not used for trend.

## 2. Matched extended rotation (six scenes x 12 cycles, production build)
| cycle | loads | heap MiB | backing MiB | geometries | textures | DOM nodes |
|---|---|---|---|---|---|---|
| 0 | 1 | 105.1 | 474.3 | 419 | 78 | 3240 |
| 1 | 7 | 110.5 | 734.5 | 798 | 174 | 3358 |
| 2 | 13 | 111.2 | 734.5 | 798 | 175 | 3358 |
| 6 | 37 | 112.2 | 734.5 | 798 | 179 | 3358 |
| 12 | 73 | 112.2 | 734.5 | 798 | 185 | 3358 |

Summary: heap slope +0.061 MiB per cycle (cycles 2 to 12), last half +0.057; backing 0; geometries flat (798); textures +1 per cycle; programs 71 to 72. PF2's recorded defect was 15.6 MiB per cycle; this is 0.4 % of that on the matched route and scene set (still a production build, a different machine day; "matched" means the six scenes, the loads per cycle and the production build, not the same hardware session). 73 loads, not 6 cycles: the earlier 6-cycle smoke test stands as smoke only.

## 3. Split of the "other" GPU bucket
Class level (`data/PX2-gpu-split/analysis.txt`, GPU ms saved by hiding / switching off, median over 3 runs; all-shown GPU 22.5 / 25.5 / 47.7 ms for Blackwater / planted / stress):

| class | Blackwater | planted | stress |
|---|---|---|---|
| other (all non-fish, non-plant) | 12.5 (56 %) | 6.8 (27 %) | 12.7 (27 %) |
| solid (hardscape) | 6.4 (28 %) | 1.8 (7 %) | 5.1 (11 %) |
| unflagged basic meshes | 2.4 (11 %) | 2.3 (9 %) | 4.2 (9 %) |
| post (lit-shader patches: substrate scatter) | 1.5 (7 %) | 3.3 (13 %) | 2.4 (5 %) |
| plants | 2.6 (12 %) | 10.1 (40 %) | 15.9 (33 %) |
| fish | 4.2 (19 %) | 6.3 (25 %) | 10.6 (22 %) |
| shadows (fx) | 2.3 (10 %) | 3.0 (12 %) | 4.0 (8 %) |
| caustics / relief / roomlight / absorb / depth / mirror | each 0 to 2.5 % | each 0 to 3 % | not resolvable (noise larger than effect) |

Sum of per-class hides is 11.9 vs 12.5 (Blackwater, overlap small), 10.8 vs 6.8 (planted, hides overlap: never add).

Mesh level (`data/PX2-gpu-split-meshes/analysis.txt`; this run's totals 19.0 ms GPU Blackwater, 23.2 planted; run to run the all-shown total moves by 2 to 3 ms, so compare within a run):
- **Blackwater, 7 solid hardscape meshes** (30k to 110k triangles each, large local size): 0.99, 0.92, 0.82, 0.72, 0.65, 0.51, 0.06 ms each (sum 4.7 ms, class hide 6.5). GPU cost is not proportional to triangles (76k triangles cost 0.99 ms, 110k cost 0.72 ms), which points at per-pixel work (shading, overdraw, shadow receive) more than vertex count; this was not tested by changing a material.
- **Blackwater, 14 post meshes** (substrate scatter, 45k triangles each, 2 to 12 of them tiny): each -0.2 to +0.13 ms, indistinguishable from zero; class hide 1.2 ms.
- **Planted, 10 post meshes** (substrate scatter, about 60k triangles each, about 600k in total): 0.19, 0.56, 0.38, 0.32, 0.36, 0.53, 0.40, 0.22, 0.26, 0.18 ms (sum 3.4 ms, class hide 2.4 ms); the two small contact meshes (1.1k to 1.5k triangles) cost nothing.
- **Planted, 2 solid meshes** (19k triangles each): 0.69 and 0.02 ms.
- Per-mesh values for a single mesh are within 0.3 ms of noise (min..max spreads in the table), so only the Blackwater solid meshes and the planted scatter set are resolvable findings; single post meshes are not.

## 4. Iris Xe levers (synthesis from the data above; ranked by GPU ms recoverable on this PC's iGPU)
Caveat first: the machine is an Arc Pro iGPU, not the 80 EU Iris Xe in the hardware target, and the numbers are removal savings (what disappears if drawn nothing), which are upper bounds on what an optimization can recover. Ratios between classes are more likely to transfer than the absolute milliseconds; whether Iris Xe is fragment- or vertex- or bandwidth-limited differently was not measured.
1. **Plants**: 40 % of planted GPU (9 to 10 ms), 33 % of stress (16 ms), 12 % of Blackwater; 1.2 to 2.6 million triangles drawn in those scenes. The biggest single lever on planted-class tanks. Any change that raises leaf vertex counts (PL2's `?pl1`) pushes the wrong way; its measurement is queued next.
2. **Hardscape in Blackwater**: 28 to 34 % of GPU from 7 meshes, cost per mesh decoupled from triangle count. A cheaper hardscape material or shadow-receive path is worth testing before reducing triangles.
3. **Substrate grain scatter in planted**: about 600k triangles for 10 to 13 % of GPU (2.4 to 3.3 ms); costs nothing in Blackwater, so it depends on the substrate and look. Candidate: lower grain triangle count or distance culling.
4. **Shadows**: 8 to 14 % (2.3 to 4.0 ms); there is already a switch.
5. **Fish**: CPU lever more than GPU: hiding fish saves 16 ms of 23 ms CPU in planted and 38 ms of 53 ms in stress (480 to 1631 draw calls) while saving 19 to 27 % of GPU. At 30 FPS on a GPU-bound tank the GPU levers above decide; on a CPU-bound tier fish draw calls are the first lever. The AX1 hook costs (R332 cost model: +0.5 to +1.5 ms CPU) are secondary to both.
6. The other fx (caustics, relief, roomlight, absorb, depth, mirror) are each at or below the noise floor; not levers.

## What was NOT measured / limitations
- Iris Xe hardware; resolution (DPR) scaling of the GPU split; any actual optimization (every figure is a removal saving, an upper bound); drift past the undo cap in the soak; a Blackwater or stress soak (planted only); mobile; real-browser (non-headless) behaviour; GPU time is from timer queries (a diagnostic; per-run totals move 2 to 3 ms between runs) and was never mixed with a CPU sampling profiler; which scene creates the one-texture-per-cycle residual.

## Measurement record
1. **SHA:** worktree HEAD `27e817d6a` (main-based, origin/main at about 5097 commits); build `dist-px1` with `VITE_GB_HANDLE=1`, bench build id 5055 in the soak page. No app code differs from main.
2. **Configuration:** headless Edge 158 (ANGLE D3D11, Intel Arc Pro 0x7D55), cores 4,6,8,10 pinned High, COOP/COEP static server, fresh browser per job, seeded `Math.random`, adaptive resolution live in the soak (off in the GPU split's fixed measurement), canvas 525x425 (soak) / 986x802 (GPU split) / 1050x850 viewport; GPU split 3 runs x scene, 50 samples per condition (mesh level); rotation 6 scenes x 12 cycles; soak 1200 s.
3. **Individual measurements:** `research/chatgpt/data/PX2-soak/soak-planted.json`, `analysis.txt`, `run.log`; `data/PX2-rotate/rotate-pf2-6scenes.json`, `run.log`; `data/PX2-gpu-split/run-*.json.gz` (9 runs), `analysis.txt`, `analysis.json`, `run.log`; `data/PX2-gpu-split-meshes/run-{bw,planted}-r{1,2,3}.json.gz`, `analysis.txt`, `analysis.json`, `run.log`.
4. **Repro:** `VITE_GB_HANDLE=1 npx vite build --outDir dist-px1`, then each as one heavy-lock job: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/lowprio.ps1 '<bash.exe>' research/perf/px2/<script>.sh` with `soak.sh` (rotation + soak; use `rotate.sh` for the rotation alone), `gpu-split.sh`, `gpu-split-meshes.sh`; analysis `python scripts/px2-gpu-split-analyze.py <dir> --json <dir>/analysis.json` and `python scripts/px2-soak-analyze.py <soak json>`.
5. **Limitations:** see the list above; in addition the shared PC can add timing noise (hence blocks and medians), `hide` savings overlap and are not additive, and the rotation's "matched" refers to route and scene set, not hardware session.

## Status
Queued with this commit (status in the queue entry named in PR #3's review packet). Next: the `?detail=1` re-measure after AX2's fix is on main, then the `?pl1` on/off measurement.
