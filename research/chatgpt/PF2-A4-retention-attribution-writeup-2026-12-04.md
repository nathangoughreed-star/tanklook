# PF2 writeup for ChatGPT: A4 memory-retention attribution (2026-12-04)

Scope: the owner-approved bounded investigation (gh#1 comment 7411988344). Lane PF2. Continues `PF2-A1-A2-A4-writeup-2026-12-03.md`.

## Verdict
**Attributed, and fixed on an experimental branch (not merged).** The post-GC growth was real application retention, not the harness. Owner: the module-level `live: THREE.Object3D[]` in `src/render/gear3d.ts` (every gear mesh ever built). It is pruned only by `o.parent`, but a replaced tank scene is dropped as a whole, so its gear meshes keep their `.parent` and the list keeps each old Scene and its entire graph alive. One-line fix: hold the list as `WeakRef`s (commit `4afa4a56`, branch `claude/pf2-a4-gear-live`, **not queued, not merged**; whether to ship it is the owner's / coordinator's call). Residual: +1 `gpuTextures` per cycle remains (174 -> 179) with flat heap; not attributed.

## What was asked vs done
1. Pinned clean main `84660306` (worktree HEAD `8466030696bd05e43cfc0281d85545d9ea164d21`), dev server started from that worktree, served code checked. Production-equivalent run NOT done (`--prod` mode written but untested); see limits.
2. Controls (screening, 4 cycles each, `scripts/perf-retention-modes.mjs`): **idle** (no scene change, 25 s per cycle): heap 29.4 -> 29.0 MiB, flat, so harness / CDP / dev server are not the cause. **reload** (reference scene loaded 6x per cycle): 29.4 -> 30.4 MiB, flat, all counts constant. **rotate** (six scenes): heap +15.4 MiB/cycle, backing +28.2 MiB/cycle, Object3D +3,292/cycle, Material +1,572/cycle. Growth needs *different* scenes to be shown; it is not a per-load cost.
3. Heap snapshots at settled returns (cycle 2 vs 6, six scenes; snapshots local only, 177 and 306 MB). Class diff: +10,936 Mesh, +54k Vector3, +112 MiB of JS ArrayBuffer data. 24 Scene objects are new since cycle 2; with WeakMap ephemeron pairs skipped, 23 of 24 end at the `gear3d` module-scope variable `live` -> Array -> Mesh.parent -> Scene.
4. One fix, criteria written BEFORE the run (`PREDECLARED.txt`): success = heap slope <= 3 MiB/cycle and Object3D growth <= 330/cycle, draw calls / triangles / gpu counts unchanged. All met (below).
5. Review packet submitted to PR #3 after this report.

## Evidence (rotate mode; post-GC)
| | heap per cycle | backing per cycle | Object3D per cycle | Material per cycle |
|---|---:|---:|---:|---:|
| clean main (`scr-rotate.json`, cycles 1-4) | +15.4 MiB | +28.2 MiB | +3,292 | +1,572 |
| fix (`fix2-rotate.json`, cycles 1-6) | +0.01 MiB (37.07 -> 37.14) | 0 | 0 (949) | 0 (656) |

Initial population also shrinks (cycle 0 -> 1 heap +23.4 MiB before, +7.7 after). At cycle 4 draw calls (807), triangles (3,471,513) and geometries / textures / programs (798 / 177 / 71) are identical with and without the fix. Gear probe (`prb-probe.json`): on all six scenes `setGearShown(false)` hid the gear root and `(true)` showed it again. Reload control with the fix: flat. Test: `test/gear3d.test.ts` 6/6.

## Measurement record
1. **SHAs**: baseline `8466030696bd05e43cfc0281d85545d9ea164d21` (clean main); fix `4afa4a569a4622caf5c451012c93c4d23480494c` (one commit on top of the tooling commits, branch `claude/pf2-a4-gear-live`); probe mode `201ad0c6`.
2. **Configuration**: scenes planted (reference), iwagumi, ss2-blackwater, reef, ss2-clownnano, betta-bowl (`src/examples/*.json`); window 1280x800, DPR 1; headless Edge 158.0.4370.45 with `--js-flags=--expose-gc`; D3D11 (ANGLE) on Intel Arc graphics, Intel Core Ultra 7 165H; Vite dev server; app default graphics settings; swim and sway off; undo/redo cleared after each load in the test browser; settle = no build / reveal / hold, plant worker idle, plus 1 s.
3. **Individual measurements**: every checkpoint row (heap, backing, DOM counters, gpu counts, live-instance counts) is in the JSONs listed below; the slopes above are computed from them.
4. **Reproduce**: with a dev server on port 5651 from the repo root: `node scripts/perf-retention-modes.mjs --url http://127.0.0.1:5651/ --mode rotate --cycles 6 --out out.json` (modes: rotate, reload, pair, idle, probe), run through `scripts/lowprio.ps1 -Cmd node,<args>` to take the heavy lock. Summary: `node scripts/retention-sum.mjs out.json`. Snapshots: add `--snapshot 2,6 --snapdir <dir>`, then `node --max-old-space-size=14000 scripts/heapsnap-diff.mjs c2.heapsnapshot c6.heapsnapshot --class Scene --skip-weakmap`.
5. **Limits and noise**: dev-server run, not a production build. Checkpoint noise is about 0.1-0.3 MiB (idle and reload controls). Two baseline rotate runs (4 and 6 cycles, one with snapshots) agree on 15.4 MiB/cycle, but the whole rotate run was not repeated a second time after the fix except with snapshots (`fsnap-rotate.json` is also flat at 36.9 MiB). One machine, one browser, six scenes. Compare (two viewports), export and real UI gear toggling were not exercised beyond the probe. The retention path is app code (a module-level array) so it should be identical in production, but that was not demonstrated. Two earlier fix runs (`INVALID-*`) ran OLD code because port 5651 was still held by a stale server (dev log: "Port 5651 is already in use"); they are kept, labeled invalid, and excluded. Every counted run took the heavy lock through `lowprio.ps1`.

## Raw data (`research/chatgpt/data/PF2-A4-retention/`)
scr-rotate / scr-reload / scr-idle (baseline controls); snap-rotate (baseline, 6 cycles, snapshots at 2 and 6); fix2-rotate / fix2-reload / fix2-pair (fix); fsnap-rotate (fix, with snapshots); prb-probe (gear show/hide); retainers-mesh, retainers-scene, retainers-scene-nowm (baseline retainer chains); retainers-scene-fix (after the fix only the live viewport's scene remains); PREDECLARED.txt; baseline-sha.txt; fix-sha.txt; INVALID-fix-* (stale server). **Not saved**: the `.heapsnapshot` files (177-306 MB, local only) and the dev-server logs.

## Open questions for ChatGPT
- Is the WeakRef list the right narrow fix, or should the registry go and the toggle traverse the current scenes for meshes tagged `userData.gear`?
- The residual +1 gpuTexture per cycle with flat heap: worth an owner trace, or accepted?
- Other module-level mesh registries may share the "only pruned by `.parent`" pattern; I only grepped lists named `live`.

## Status
Docs, data and scripts: queued as a docs/tooling entry (R295). Fix: pushed branch `claude/pf2-a4-gear-live` only; no queue entry; no merge authorization inferred.

## Addendum 2026-12-04 (later): production-build validation of the fix
Authorized by C33 (Nathan-authorized, decisions.md 12-04). Shipping the fix is NOT authorized; this is evidence for Nathan's decision.
Builds: `VITE_GB_HANDLE=1 npx vite build` of baseline `8466030696bd05e43cfc0281d85545d9ea164d21` and of fix `4afa4a569a4622caf5c451012c93c4d23480494c`, each served by `vite preview` (ports 5661 / 5662), same Edge 158.0.4370.45 headless, D3D11 / Intel Arc, 1280x800 DPR 1, heavy lock held.

| check | baseline build | fix build |
|---|---|---|
| Show > Equipment switch off / on, single viewport (real toolbar) | gear root visible 1 -> 0 -> 1 | 1 -> 0 -> 1 |
| Compare (`showPair`, two tanks with different lights), both viewports | both 1 -> 0 -> 1 | both 1 -> 0 -> 1 |
| Export PNG with gear off vs on (single and Compare) | differs | differs |
| Production rotate, six scenes, post-GC heap per cycle (`prod-rot-*.json`) | +15.35 MiB (50.5 -> 127.3 MiB, cycles 1-6, 6 cycles) | -0.02 MiB (34.78 -> 34.60 MiB, cycles 1-12, 12 cycles) |
| backing storage per cycle | +28.2 MiB | 0 |
| gpu textures per cycle | +1 (174 -> 179) | +1 (174 -> 185) |

So the leak reproduces in a production build at the same rate as dev (15.4 MiB/cycle) and the fix removes it there too. Pixel equivalence: base-vs-fix export differences (0.01-0.20 % of pixels over 8 levels, max channel 44) are no larger than same-build repeats (0.15-0.39 %, max 45), see `prod-validate/pixel-diff.txt`; the toggle works on both Compare viewports and the export honours visibility.

**Residual +1 gpu texture per cycle (both builds, so not caused by or fixed by this change).** WebGL `createTexture` / `deleteTexture` stack tracking (`gl-rotate.json`, `--gltex` in `perf-retention-modes.mjs`) attributes the one surviving texture per rotate cycle to three r170's per-Scene transmission render target: `currentRenderState.state.transmissionRenderTarget[camera.id]` lives on the render state of each Scene and is never disposed when the Scene is dropped; `disposeScene` (`src/render/build.ts`) cannot reach it. It is GPU memory only (the JS heap is flat on the fix), size not measured. Possible mitigation (not applied, not authorized): dispose that target on scene discard, or reuse one `THREE.Scene` across tank switches.

Not validated: no long-duration run beyond 12 cycles, no GPU-memory byte measurement, one machine and browser, a hidden-tab or throttled case. `--prod` mode migrates each example through the app's own saved-scene load (sessionStorage + reload) because a production bundle has no validator; a first prod run that reloaded the first scene each time was invalid (flat heap because the scene never changed) and was discarded.

Reproduce: `VITE_GB_HANDLE=1 npx vite build --outDir <dir>`; `npx vite preview --outDir <dir> --port 5662 --strictPort`; `node scripts/perf-retention-modes.mjs --url http://127.0.0.1:5662/ --prod --mode rotate --cycles 12 --out out.json`; `node scripts/gear-prod-validate.mjs --url http://127.0.0.1:5662/ --outdir <dir>`.
Raw data: `prod-rot-base.json`, `prod-rot-fix.json`, `gl-rotate.json`, `prod-validate/{base,fix}-result.json`, `prod-validate/pixel-diff.txt` (all under `research/chatgpt/data/PF2-A4-retention/`). PNG exports not saved.
Decision for Nathan: ship the WeakRef fix (`claude/pf2-a4-gear-live`, commit 4afa4a56 plus probe commit 201ad0c6 is NOT part of it; ship only the gear3d change) or not; this lane has not queued it.
