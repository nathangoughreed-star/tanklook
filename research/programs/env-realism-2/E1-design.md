# E1: room shading architecture (code + design phase, 2026-12-16, branch er2-e1)

Status (updated 12-16 after the GPU run): code behind three flags, all OFF, defaults unchanged. The arm code is now a LAZY chunk (see Lazy loading); first renders, timing and cold runs are in E1-results.md. The first version of this file (written before any GPU run) said nothing had been rendered; that no longer holds.
Installed three.js: **0.170.0** (`package.json` ^0.170.0; node_modules 0.170.0).

## How room materials work today (verified)
- Every room part is a `MeshBasicMaterial` (vertex colours and/or a `map`) on a mesh tagged `mesh.userData.room = true` (build.ts `shadedBox`, `addWall`, `addFloor`, hood, standModel). `applyLighting(sc)` (lighting.ts, end of `buildTank`) copies the tag to `m.userData.room`, then patches the material with `aqPatch` (`onBeforeCompile`, program key `progKey`: `aq...r[x]`, `uRoomMat=1`).
- The `aqPatch` room branch has no normal term: `uRoomK + uSpill * (0.3 + 0.7 max(N.L_tank, 0)) / (1 + r^2)`. Form (window key, ceiling fill, floor bounce, foot / head AO) is baked into vertex colours at build time by ER1 `roomform` (`roomLight.ts formColors`, `wallFormGeometry`, `floorFormGeometry`).
- Room surfaces skip the tone curve (hue-keeping normalise) but get the same water filter / depth shift as everything else (a wall seen through the tank is tinted).
- The frosted film is a `MeshPhysicalMaterial` rendered with ZERO scene lights (aqPatch relies on it). This is why arm C does not add scene lights (see below); no architectural conflict was found.
- AR hides the room by `userData.room` and finds the wall by `material.userData.wallPaint` and the floor by geometry width 8000 (ar.ts `roomObjects`); USDZ export (arUsdz.ts) accepts Basic and Standard materials and reads `vertexColors`, `map`, `color`.

## The three arms
| | Flag | What it does | Program family |
|---|---|---|---|
| A | none (default) | exactly today | `aq...r` |
| B | `roomshader` | `src/render/roomShader.ts roomPatchMin`: the same `MeshBasicMaterial`, a small dedicated patch. `outgoing = albedo * (uRoomK * (hemi(N) * AO + key * vis * max(N.L,0)) + tank spill)`, then hue-keeping normalise, then the water filter / depth shift (copied from aqPatch's tail). Hemisphere = the ER1 numbers (sky .74 / side .52 / ground .46, warm floor bounce). Key direction = ER1 window (-0.72, 0.55, 0.42). AO = constant 1 times an analytic foot term (0.25 over 200 mm on upright faces, world y above the floor); vis = constant 1. Base colour is the linear albedo (vertex colour times map). Sheen (RR4) kept for gloss materials. No caustics, no fish / plant / light-map code | `rsB`, `rsBx` (gloss) |
| C | `roomstd` | `standardFor`: each eligible room mesh gets a stock `MeshStandardMaterial` copy (colour, map, vertex colours, side, polygon offset, userData incl. `wallPaint` / `gloss`), roughness by kind (wall .90, floor .45, stand .55, glossy stand .55 minus .3 x gloss), metalness 0, `envMap` = ONE shared 128x64 half-float equirect (`roomEnvTexture`, procedural, 64 KB, prefiltered by three's own PMREM the first time and cached) at intensity .5. The same key, hemisphere (50 %: the env supplies the rest) and tank-spill numbers are injected into three's light model (`RE_Direct` with a view-space `IncidentLight`; `irradiance +=`), so the lighting equation is three's own GGX / Lambert, with NO scene lights (frost untouched). Same water tail | `rsS` |
| shared | `roombevel` | `roomBevel.ts bevelBox`: stand boxes (default 2 mm, range 1-3), a rectangular table top (3 mm, 2-4) and the skirting (1 mm, 0.5-1.5) are rounded boxes (two segments per quarter turn, smooth normals), same uv / index layout as BoxGeometry, height splits kept. `?bevel=stand:3,top:4,trim:1.5` sets the radii (clamped to the ranges). Independent of the arm, so bevel on / off is isolated. Round table tops, door panels (the ER1 soft gap boxes), frame-stand tubes, hood and gear boxes are not bevelled (gaps below) | none |

Eligibility for B and C: mesh tagged room, `MeshBasicMaterial`, opaque, not `cached` (the person card is cached and keeps the old path), not frost. The contact-shadow mesh (`nolight`) is untouched in every arm, so contact darkening is identical across arms. Precedence: `roomstd` wins if both are on. With an arm on, the room's vertex colours are albedo only (`formColors`, `wallFormGeometry`, `floorFormGeometry` return plain colour) so light is not applied twice; door-edge gap darkening stays.

The arm is chosen at BUILD time (the viewer rebuilds when `roomshader`, `roomstd` or `roombevel` changes), not by a uniform: B and C are different program families on different material classes, and a uniform cannot switch between them without compiling both. Uniform values (key, hemisphere, AO, vis, foot) are shared `RSU` in roomShader.ts and are the inputs E2 feeds.

Cache identity: B `customProgramCacheKey` = `rsB` / `rsBx`; C = `rsS`; three adds map / vertexColors / etc. from its own parameters. None collides with `aq...`. Flag switches build new materials, so no stale program is reused.

The three keys also appear in Settings > Graphics (as `absorb` does), labelled "(experiment)". `?fx=all` turns on both arms (roomstd wins); `?fx=none` turns all three off.

## Files
New: `src/render/roomShader.ts`, `src/render/roomBevel.ts`, `test/er2-e1.test.ts`, `scripts/er2-e1.sh`, this file.
Changed: `fx.ts` (3 keys), `fxPrefs.ts` (3 labels), `viewer.ts` (rebuild on the 3 keys), `lighting.ts` (export `BOW_GLSL`; `applyLighting` routes room meshes to `applyRoomArm` only when a flag is on, loop turned into an index loop, default path statements unchanged), `roomLight.ts` (`ROOM_KEY`, `roomArmOn`, albedo-only `formColors`), `build.ts` (bevel option in `shadedBox` and the table top, albedo-only wall / floor colours under an arm), `scripts/cold-ab.mjs` (`--dirs name=dist?fx=...`: one build, one arm per entry).

## How to run the A/B (when C44 releases the GPU)
Scenes: fig1 (`research/visual/er1/scenes/fig1.json`) and photo-60t (`research/visual/vf0/scenes/photo-60t.json`), locked camera, same light parameters; the arms only change room-surface shading and the bevel geometry.
```
bash scripts/er2-e1.sh shots   # 6 sets x 2 scenes, front view, caustic clock 7.3 s, side-by-side sheet -> research/visual/er2-e1/shots
bash scripts/er2-e1.sh time    # GPU / CPU / draw calls / tris per set, A/A control -> research/visual/er2-e1/time-<scene>
npm run build   (background)   then   bash scripts/er2-e1.sh cold   # cold link per arm -> research/visual/er2-e1/cold-ab.json
```
Sets: A default; B `roomshader`; C `roomstd`; Abev / Bbev / Cbev = each with `roombevel`. A vs Abev isolates bevel geometry; A / B / C isolates the shading architecture. For a radii sweep, add `?bevel=...` to the dev URL, one range end at a time. Every shot / timing line is `vf-shots.mjs` (it switches `__fx.set`, which rebuilds). The wrapper runs each job through `scripts/lowprio.ps1`; run it only when the lane holding the GPU baseline is finished.

## What GPU measurements are still needed, and how
1. **Frame cost per arm** on both scenes. The arms are build-time, so frame-by-frame alternation of two builds in one page is not possible with this harness; use ER1's method (`--blocks`: rounds of 10-frame blocks per set, rebuild between, with an A/A control, 24 rounds), and report medians AND the A/A spread (noise on the iGPU is 6-16 ms p95 on photo-60t; nothing below about 1-3 ms resolves). If an arm looks within about 1 ms, escalate to true per-frame alternation: build both arms in one page and toggle mesh visibility per frame (a small harness addition, not done here).
2. **Cold link** per arm (`cold` mode; 5 rounds, fresh profile, builds alternate): first frame and ms in WebGL calls over 100 ms. To test: B replaces N `aq...r` programs with N smaller ones (likely faster to link); C adds the MeshStandard (physical) program, which is large, and a one-time PMREM conversion of the env at first use. Neither is measured.
3. **Warm** program count (perf-baseline `--perf`), draw calls, tris (bevel adds a few hundred), env upload.
4. Pictures to look at: matched crops of the stand edge, table top edge, skirting, wall gradient and floor; orbit and light-change checks (the tank's spill on the wall must still follow the light).
5. Devices: only the dev iGPU. Iris Xe, M1 and phones are NOT measured and need Nathan-supplied access.

## Known gaps
- Nothing has been rendered. The GLSL is untested on a GPU: the unit tests check string anchors only. The first GPU run may need shader fixes (compile errors show in the console; vf-shots `--anchors` lists unmatched patches).
- Exposure parity is by construction (the ER1 constants, albedo x level), not tuned: the arms will differ in brightness from A (key without ER1's wrap, white key, C splits ambient between hemisphere and env, the env's window lobe adds a little diffuse). Calibrate on the first sheet before judging looks.
- Foot AO uses one world floor y (`RSU.uRsFoot.x`, set when the floor mesh is lit): in the two-tank compare view the last built floor wins. AO / vis constants are placeholders for E2.
- Arm C: no sheen texture (reflections come from the env and roughness); no clearcoat; the env is a generic room, not the real window / tank, shared across tanks.
- Bevel: only the `roomform` (vertex-colour) path; not door panels, round table tops, frame-stand tubes, hood / gear boxes, glass edges. 1-3 mm is 1-3 px at the default distance: expect it to show only with a per-pixel light (B / C) and a close orbit.
- Corner-wall, hood and gear paths were read, not exercised.

## Risks
- **Cold link**: B should shrink the room programs; C adds one large physical program plus PMREM work at first use. Off by default means no cost unless a flag is on (programs compile only when a material uses them).
- **Bundle (estimated without building)**: new code about 5 KB minified (about 2.5 to 3 KB gzip, mostly GLSL strings), bevel about 0.6 KB gzip, flags / labels about 0.3 KB: roughly **+3 to 4 KB gzip in the first-tank chunk** (lighting.ts imports roomShader statically). The first-tank budget is 1350 KB and the last recorded headroom was about 6-8 KB (archive: 1342-1344 of 1350 KB), so this can trip the gate: run `npm run build` before any queueing. Mitigation if it does: register `applyRoomArm` from a lazy module loaded only when a flag is on, taking it off the first-tank budget. PMREM / equirect conversion is already inside three's renderer (no new three code is pulled in).
- **AR / USDZ**: unchanged by default. With arm B the materials stay MeshBasicMaterial (export identical). With arm C the room meshes carry MeshStandardMaterial with `wallPaint` and the 8000-wide floor geometry intact, so ar.ts still hides wall and floor; USDZ maps Standard materials (roughness included). Not exercised.


## Lazy loading (done 12-16)
`lighting.ts` no longer imports `roomShader.ts`. It holds a hook (`setRoomArmHook`), registered by `src/render/roomArmLoader.ts`, which dynamic-imports `roomShader` (own chunk, about 4 KB gzip) only when `roomshader` or `roomstd` is on. The viewer's frame loop holds the build until the chunk is in (`armsWanted() && !armsReady()`), so a rebuild after toggling a flag always builds with the arm; direct synchronous builds (thumbnail, vf-shots blocks) must preload with `window.__loadArms()` (dev handle, vf-shots does it). `roomBevel`, the flag labels and the albedo-only vertex colour branches remain in the first chunk (small). Measured: first-tank bundle 1330 KB with E1 vs 1327 KB for the merge base (same method, `npm run build`): +3 KB, 20 KB under 1350.

## Tuning (the "reasonably tuned" arms; every value)
The arms are matched BY CONSTRUCTION (the ER1 numbers) but came out dimmer than A on the wall (untuned: arm B wall -12 %, C -10 % of A's pixel value; floor +3 / +5 %, stand -2 / +5 %), because A's baked key is wrapped (half-Lambert, wrap .45) and the arms' key is plain max(N.L, 0): a wall facing the viewer gets N.L .42 in the arms vs about .60 wrapped in A. Tuning is a live uniform hook, `window.__rsu.tune({key, hemi, env, share})` (`roomShader.ts tuneRoom`), applied through vf-shots `--pre`; defaults are unchanged (tune() with no arguments resets).
| arm | key (x ROOM_SHADER.key .5) | hemisphere (x .74 / .52 / .46) | env intensity | hemisphere share (C) | effect |
|---|---|---|---|---|---|
| B tuned | x1.45 | x1 | n/a | n/a | wall -7 %, floor +8 %, stand +5 % vs A (mean +2 %; untuned mean -4 %) |
| C tuned | x1.30 | x1 | .50 (default .50) | .50 | wall -7 %, floor +9 %, stand +9 % vs A (mean +4 %); untuned C was wall -10 %, floor +5 %, stand +5 % (mean 0 %): the key raise helps the wall but overshoots the rest, so tuned C is a look variant, not a closer match |
Measured on the front view of fig1 (patches: wall x 30-120 / y 200-300, floor x 850-1150 / y 700-850, stand leg x 340-370 / y 480-680, 1187x870). The wall deficit is structural (no wrap term); a wall-only gain would need a per-material factor and is not applied, to keep the tuning to scene-wide numbers. Nothing else was tuned (roughness, bounce, AO, foot, bevel radii at their defaults).
