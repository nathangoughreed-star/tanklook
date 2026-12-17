# R406 / R407 test plan: minimum instrumentation and narrow reproductions (D01, D02, D03, D08)

Status: design only (2026-12-17). Nothing here has been run. Everything below is harness-side (CDP injection, page expressions on the `VITE_GB_HANDLE=1` build, vite dev server for unminified names). **No new production renderer behavior**; nothing flips a default.
Companion notes: `R406-trace-triage.md` (what the trace shows), `R407-substrate-and-gpu-hint.md` (what the substrate draws).

## 1. What already exists (reuse)

- `scripts/perf-harness.mjs`: pinned headless Edge on the hardware GPU, per-frame CPU and GPU timer-query ms, alternating conditions frame by frame, fixed seed/clock/canvas, per-run renderer string (`UNMASKED_RENDERER`), `--query`, `--throttle`, `--a/--b` page expressions.
- `scripts/vf-shots.mjs`: three reference scenes, fx sets via `__fx.set`, `--blocks` (rebuild A/B with build ms), `--raw`, `--require-gpu <regex>`, draw calls and triangles, `--rest` (orbit/idle for N s).
- `scripts/cold-ab.mjs`: fresh browser profile per load, navigation to first frame, ms in WebGL calls over 100 ms, `--probe`/`--done` page expressions, `--warm N`.
- In the app already: `performance.mark('tank part N' | 'tank at once' | 'tank complete')` (viewer.ts:632, 654); `viewer.fullMs` (last full build ms, private but reachable on the handle build); `swimFieldFor(...).ms` (swimWorld.ts:11, "what the last real build cost").

## 2. Minimum new harness-only instrumentation (injected before page load via CDP `Page.addScriptToEvaluateOnNewDocument`; no app edit)

| # | What | How | Answers |
|---|---|---|---|
| N0 | Unprofiled baseline | all new probes run with tracing/profiler **off**; a second pass with `Tracing`/profiler on, same scripted steps, for the overhead delta | measurement overhead vs real behavior |
| N1 | Deployed revision and scene identity | record `location` path only (no query), the served chunk names (from `performance.getEntriesByType('resource')` basenames), `renderer` string, flags in the page, `__gb` scene hash, fish count | ties hashes to commit (fixes triage section 2); positive verification |
| N2 | First rendered vs first usable frame | first `renderer.info.render.calls > 0` + next rAF (first rendered; as cold-ab); first usable = `performance.mark('tank at once' or 'tank complete')` AND a scripted `pointermove`/click round trip with `PerformanceObserver({type:'event', durationThreshold: 16})` giving event-to-next-paint | D02 split: startup vs time to usable |
| N3 | Time to first interaction | scripted CDP `Input.dispatchMouseEvent` drag at 1 s, 3 s after 'tank complete'; record the Event Timing entry | INP-like number without DevTools |
| N4 | Long tasks with attribution | `PerformanceObserver` for `longtask` (50 ms threshold) and `long-animation-frame` (script/function attribution, source basenames) counted at >50, >100, >500 ms | task counts and names on an unprofiled run; replaces the profiler for the quick cases |
| N5 | Frame interval distribution | rAF timestamps: p50, p95, p99, max, counts over 50/100/500 ms; distinguish CPU-blocked (task long) from GPU-saturated (gap long, task short) using N4 | the "freeze incidence" metric the handoff asks for |
| N6 | GL call timing (cold shader work) | wrap `WebGL2RenderingContext.prototype` `linkProgram`, `compileShader`, `getProgramParameter`, `getProgramInfoLog`, `getShaderInfoLog`, `useProgram`, `drawElements*` with `performance.now()` deltas; record per call count, sum, max, and tag each call over 5 ms with the current script basename (`new Error().stack`, basenames only) | blocking link/introspection vs async (H1); programs per edit; replaces the 100 ms threshold of cold-ab |
| N7 | `toDataURL` probe | wrap `HTMLCanvasElement.prototype.toDataURL` and `toBlob`: count, ms, canvas width x height, caller basename | H3: how many encodes per build, per fish |
| N8 | `buildAndLink` and hit-test timing | wrap `__gb.viewer.buildAndLink`, `__gb.viewer.hitTest0`, and `handleAt` (JS-visible on the handle build); record ms per call and rate | build ms (H3, H2) and hover pick (H4) |
| N9 | Field rebuild count | wrap `__gb.viewer` roam/cling/crawl `update` boundaries is too coarse: use the dev-server build (unminified names) with N4's attribution, and `swimFieldFor` `ms` via a window hook set by the dev build only | H2 identity (resolves the minified `te/E/j` doubt) |

Scripted sequences (fixed seed, fixed fish counts 0 / 5 / 20 / 50 of the same species list, fixed canvas 1050x850 DPR 1, same scene JSON): S-cold (fresh profile, load, wait for 'tank complete'); S-warm (`--warm`); S-orbit (settled tank, 20 s scripted drag orbit, no edits); S-hover (300 `pointermove` events across the canvas, no buttons); S-edit-a (add substrate / change substrate type); S-edit-b (add/move a rock); S-edit-c (change quality level 0 to 2 and back); S-edit-d (change fish count). Each ends with N2-N8 values.

## 3. Narrow reproductions, ordered by decision value

| # | Reproduction | Expected runtime | Could change | Contention |
|---|---|---|---|---|
| T1 | S-hover on photo-60t and bench-stress: ms per `hitTest0`/`handleAt`, rate, with and without a stand; triangle count of the pickable fish + item meshes | about 5 min, one browser, CPU only | whether H4 gets its own fix (57 of 70 long tasks in the trace); ranks it versus T2/T3 | light, still needs a browser: wait for a free window (see section 4) |
| T2 | Full builds at 0/5/20/50 fish with N7: `toDataURL` count, ms, sizes per build; fresh profile and second build in the same profile | about 10 min | confirms linear-in-fish `toDataURL` and the size of the saving; decides fix 1 (detach texture before clone) | CPU-bound; one browser |
| T3 | S-edit-a..d with N6: blocking link ms and programs added per edit, whether the edit's lastBuild is 'full'; repeat cold (fresh profile) vs warm | about 15 min | whether Task C is the add-substrate/quality-change/new-material path; decides "start links on incremental builds" | GPU process busy while linking; run alone |
| T4 | Field rebuild: `swimFieldFor` ms per edit type, rebuilds per edit, worldKey stringify cost per call (microbench in page, 1,000 calls on a large scene) | about 10 min | confirms Task B identity; decides off-frame build vs version counter | light |
| T5 | S-orbit baseline, unprofiled vs profiled, 3 fresh runs each, N4 + N5 | about 10 min | whether settled orbit has any >50 ms tasks without hover and edits (D01's "orbit froze" claim) and the profiler overhead | GPU timing is secondary; CPU-quiet machine wanted |
| T6 | S-cold decomposition x5 rounds, `--warm 2`: nav to first frame, first usable, first interaction; GL time in N6 | about 20 min | where D02 time goes (assets, build, link, upload) | needs the exclusive window for clean numbers |
| S1 | Substrate A/B, alternating frames: painted (sand) vs 3D (gravel) vs none, on a tank at 4 ft: GPU ms, CPU ms, triangles, calls; then grain meshes `visible=false` vs true | about 20 min | the dominant substrate cost (geometry vs fill) | exclusive window (GPU timing) |
| S2 | Scaling: `?grainmax=` 30k/60k/120k at levels 0 and 3, plus a page-expression lower cap (10k/5k) | about 20 min | whether cost tracks instance count (vertex-bound) or resolution (fill-bound); decides candidates 1-2 in R407 | exclusive window |
| S3 | Hint on/off on a dual-GPU machine, OS default (owner laptop only) | see section 5 | whether the one-line hint helps | n/a |

Ordering rationale: T1-T4 localize CPU causes cheaply and independently; their results decide which fix experiments are worth a window. S1/S2 need GPU timing and a quiet machine. Do not spend window time on sub-0.25 ms shader differences (handoff section 3); none of these needs better than 1-2 ms resolution, which the P1 baseline already supports.

## 4. What can run now without contention

- Static counts in node only (seconds, one core): grain instances per tank size and ground type from `grainLooks` + the count formula; triangles per shape from `stoneGeos`/`chipGeos` (no GL context needed); a repo audit of every site that clones objects whose `userData` holds a Texture (done for `swim.ts:117`; `grep` found one).
- Re-analysis of the existing trace (aggregates only).
- Nothing that opens a browser, uses the GPU, or builds the app: wait for a window or for C45 to allow a single short headless run (T1/T4 are the lightest).

## 5. The owner's dual-GPU laptop: only if truly needed

Needed only for S3 (does the hint pick the NVIDIA part under the OS default?) and for the substrate scaling on the real Intel UHD. S3 cannot be answered on this office machine. If requested after T1-T6, ask for one one-button command that: opens a page of the production build with a fixed scene, prints the `UNMASKED_RENDERER` string, the measured median frame time over 10 s of scripted orbit, and the p99 and max frame interval, once with the build's default and once with `?gpuhint=hp` (a harness-only query that the harness injects as a wrapper around `HTMLCanvasElement.prototype.getContext` adding `powerPreference:'high-performance'`, so the production code is not modified), with the Windows graphics setting left at its default and the result written to a small JSON file the owner can send back. Do not ask now; T1-T4 may close D01 without it.

## 6. Gate for any later fix (restated)

Matched before/after on the same scene and seed with visuals unchanged (fish behavior, thumbnail/export/capture and saved tanks preserved), reporting p95/p99/max frame interval and >50/100/500 ms counts, not mean FPS alone, with the actual renderer verified each run. No default flips without the owner.
