# PF1 baseline (lane PF1, R217, 2026-11-29)

Measured on origin/main `45637220` (build 3316), Intel Arc Pro, headless Edge D3D11, 1280x800 (canvas 1216x752), Full quality,
fish swimming. Shared machine under load (other chats' dev servers): read ratios, not absolutes. Scripts: `scripts/perf-fish.mjs`
(now takes `--q '?fx=...'`), `scripts/perf-baseline.mjs`. Raw: `raw-*.txt/json`, `stress-*.txt`, `pf1-baseline.json`.
Stress scene: `stress-scene.json` (72x24x24 in tank, 290 items = 260 plants + 30 stone/wood, 150 fish of which 122 render).

| Tank | fps if GPU-bound | GPU ms | CPU ms | Calls | Tris | Fish-hidden GPU / CPU |
|---|---|---|---|---|---|---|
| ss2-python (no fish) | 47 | 21.2 | 2.5 | 142 | 1.04 M | same |
| ss2-rainforest | 51 | 19.5 | 2.1 | 139 | 1.33 M | same |
| reef | 89 | 11.2 | 3.6 | 383 | 0.48 M | 9.9 / 3.1 |
| paludarium | 62 | 16.1 | 3.9 | 407 | 2.16 M | 15.8 / 2.9 |
| iwagumi | 52 | 19.1 | 13.6 | 778 | 1.72 M | 18.0 / 8.1 |
| planted | 44 | 22.5 | 9.4 | 722 | 2.86 M | 19.5 / 4.4 |
| ss2-blackwater (49 fish) | 49 | 20.6 | 17.0 | 790 | 2.18 M | 17.9 / 4.4 |
| STRESS (122 fish, 260 plants) | 35 (28 ms, a second run 33-45 under load) | 28-45 | 21-44 | 2300 | 6.65 M | 41 / 8.4 |

## What the numbers say
1. **Nothing here reproduces 3 fps on this PC.** The worst scene is ~25-35 fps. Nathan's 3 fps is either a weaker GPU (this one is an
   Arc Pro iGPU, so likely not) or a feature my scenes lack (pour substrate, a rock pile, many Bundle products). Ask Nathan for the
   exact tank (export scene) before claiming a fix; PF1 unit 2 should be proven on that file.
2. **A fixed GPU floor of ~15-20 ms exists even for 142 calls / 1 M tris** (ss2-python 21 ms, no fish). October's baseline had
   planted at 7.9 ms; now 22.5 ms and 3x the triangles (0.9 M -> 2.9 M). The floor is the full-screen passes and per-pixel shaders
   added since (shadows, mirror, caustics, waterline, contact, frost). Pixel-bound: cost scales with canvas area.
3. **Stress GPU split (hide-bucket, alternating frames, ms saved):** plants (plantClip + card + post) 10.8 of 28 (260 draws), basic-material
   stuff 3.0, hardscape (`solid`) 2.1, fish cards 1.8, post 1.7, substrate 1.5. Plants are the biggest single GPU bucket.
4. **Fish are mostly a CPU cost and a draw-call cost:** blackwater: render() 14.9 ms of 17 ms CPU with fish, 2.4 ms without
   (588 calls = 49 fish x ~12 parts). Fish animation itself is small (roam 0.9 ms); the cost is the draws.
5. **CPU per draw is three's bookkeeping, not our logic:** top self-times `getParameters` 4.9 ms, `uniform3fv` 3.5, `uniform4fv` 1.8,
   `getProgram` 1.3, `upload` 1.3 per frame (2300 calls). Many distinct materials / program-key lookups per draw.
6. fx switches on the stress scene (single noisy runs, GPU ms; treat as direction only): -caustics 45, -contact 37, -ground/-embed 36,
   -shadows 34, -mirror 33, -variety 33, none 44. Load swings (CPU 21 -> 44 ms) swamp them; they need an alternate-frame runtime switch
   (`window.__fx` is dev-only: unit 2 should expose it under `VITE_GB_HANDLE`).

## Ranked fix list (expected gain, no look change)
1. **Plants: merge/instance into fewer draws and cull** (planted stems/carpet/fern). ~10 ms GPU + ~0.3 ms CPU per 100 draws on the stress scene. Biggest.
2. **Fish: one draw per fish part-group (merge fish meshes / instance identical species), distance-skip tiny far fish.** 10-12 ms CPU on 50-122 fish.
3. **Cut the three.js per-draw cost: shared materials, stable program cache keys, avoid per-draw uniform uploads** (`getParameters` 4.9 + uniforms ~6.5 ms CPU/frame).
4. **Full-screen floor: render passes at lower cost without look change** (skip shadow-map / mirror / caustic re-renders when nothing moved, half-res for the soft ones). Expect 3-8 ms GPU; needs the alternate-frame fx switch to cost each.
5. Hardscape `solid` shader and `MeshBasicMaterial` items (3 + 2 ms): cheaper grit path, merge pebbles/grains.
6. Substrate (1.5 ms), post (1.7 ms): small.

Not measured yet: pour substrate (SP2), R211 physics, `?bh`, a real Bundle tank, DPR 2.

## Addendum (unit 2 start): the stress scene is geometry-bound, not pixel- or draw-bound
- Resolution test (alternating frames, 1216x752 / 608x376 / 304x188): GPU 37.6 / 37.1 / 37.2 ms. **GPU time does not move with pixel count.**
  So effects that cost per pixel (shadows, mirror, caustics) are not the limit on this scene; vertices / triangles are (6.6 M tris ~ 30-37 ms here).
- One render pass only (2300 calls, no extra shadow/transmission scene passes): `research/perf/passes.js`.
- Triangles by kind (`tris.js`, `tris2.js`): plants 2.50 M (260 meshes, 2-56 k each, avg 9.6 k), fish 2.16 M (122 fish x ~17.7 k; each fish's body
  is drawn 4 times at ~2.5 k = 10 k), solid hardscape 0.35 M, pebble/cached 0.42 M, other 0.30 M.
- So merging / instancing draws (my earlier fix 1 and 2) would mostly cut CPU, not GPU. The GPU lever is triangle count: screen-size LOD for plants and fish bodies
  (precedent: `CoatLOD` in render/tarantula3d.ts). Plants are procedural with several random streams, so a plant LOD must come from the built geometry (decimate / drop
  leaflets by screen size), not from rebuilding with other parameters, or the look changes.
- `window.__fx` is now also exposed when built with `VITE_GB_HANDLE=1` (render/fx.ts).

## Fix 1 shipped (PF1-a): fish cards draw once, not twice
**Cause (profile `scripts/perf-profile.mjs`, stress scene):** three draws every `transparent` + `DoubleSide` material in two passes (back faces, then front faces),
flipping `material.side` and `needsUpdate = true` around each. That makes it redo the program lookup (`getParameters` 11 ms/frame, `getProgram` 3, uniform
`upload` 3) for every such draw and doubles its draw calls. 390 of the stress scene's meshes are fish cards (tails, fins): 780 of its 2300 calls.
**Fix:** `forceSinglePass = true` on the fish card materials (`fish3d.ts` x4, `build.ts` 1808). A flat card shows only one face to the eye, so the two passes
drew the same pixels.
**Timing (alternating frames, 30 pairs, CPU ms of a frame / calls):** stress 40.8 -> 24.4 (2300 -> 1931 calls, render() 35.7 -> 19 ms),
planted 16.9 -> 10.4 (722 -> 622), blackwater 20.0 -> 9.1 (790 -> 643). GPU unchanged (33.6 / 22.9 / 20.1 ms): these tanks are now GPU-bound, so
the next gain is the triangle count (plants, fish bodies).
**Look:** deterministic A/B (clock frozen, `research/perf/abshot.js`; control A vs A = 0 pixels differ): planted 714 of 914 k pixels differ (0.08 %), 187 by more
than 8/255, max 40; blackwater 864 (0.09 %), 120 over 8; they are tail / fin edge pixels of small fish. Pictures: `research/perf/pf1-fishcard/`.

## After fix 1: where the rest goes, and why plant LOD is parked (2026-11-29)
- CPU profile on the stress scene after fix 1: `getParameters` 11.2 -> 1.6 ms/frame. Remaining CPU is three's per-draw uniform upload (`upload` 4.7, `uniform1fv` 4.0, `uniform4fv` 3.2,
  `uniformMatrix4fv` 2.1 ms) over 1931 calls, i.e. per-draw state, which only fewer / merged draws cut.
- Plants carry 2.5 M triangles, but only 5 % are hidden by growth (2.37 M show), so a growth-aware index saves little. The geometry is double-sided leaf grids built in a worker,
  bent and grounded afterwards (Sheets.grid -> bendPlant -> pack), so a coarser index per leaf grid has to be carried through that whole pipeline and changes leaf outlines at
  distance. Upper bound from the plant bucket: about 5 ms of the stress scene's 30 ms GPU. Look risk plus a deep pipeline change for a modest gain: parked until Nathan's slow tank
  or GPU tells us whether his limit is triangles at all.

## Fix 2 (PF1-a): fish body level of detail (render/fish3d.ts, `FISH_LOD`)
A fish whose body is under 12 % of the view height draws a coarser body (20 rings x 28 stations instead of 28 x 40; same shape and UVs) on all its body layers
(body, no-light copy, outline hull, projection layers) through a `FishLOD` (THREE.LOD with no levels, as the tarantula's CoatLOD). `__fishLod.on` switches it (handle builds).
Alternating frames, GPU ms: stress 34.8 -> 33.7 (-1.2, tris 6.45 M -> 5.72 M), planted 21.4 -> 20.5 (-0.9, tris 2.81 M -> 2.61 M). Small, as the fish bucket was ~4 ms of the stress GPU.
Look (frozen clock, default camera, LOD off vs on; `research/perf/ablod.js`): planted 0.8 % pixels differ (480 by more than 8/255, max 84), blackwater 0.5 %, stress 0.5 %: edge pixels of small fish; crop at 8x
in `research/perf/pf1-fishlod/`. Far zoom-out not separately measured (fish only get smaller, so the same class of difference).
