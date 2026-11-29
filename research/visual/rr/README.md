# Plan RR: room realism (lane RR, R215)

Plan: `prompts/plan-RR-room-realism.md`. Brief: `prompts/lane-RR-room-realism.md`. Judge: `research/visual/photo1/compare.png`.

## How room / stand / gear materials reach aqPatch today (read before changing anything)
- Every opaque `MeshBasicMaterial` in a built scene gets `aqPatch` (render/lighting.ts) through `applyLighting(sc)` at the end
  of `buildTank` (build.ts). Transparent ones are skipped unless `userData.cached`; `userData.nolight` objects are skipped.
- A mesh with `userData.room` passes it to its materials (`m.userData.room`), which sets the uniform `uRoomMat = 1` and puts
  `r` in the program key. Room-flagged: the wall (`addWall`, `basic(S.wall.color)`), skirting, ceiling, floor (`addFloor`,
  `basic(0xb3aca1)`), every `shadedBox` / `shadedSolid` / `shadedPrism` (generic stand, legs, frame stands, tables, lid parts,
  hood box and clips), the product stands (standModel.ts builds every piece with build.ts `shadedBox` passed in as `mk`, plus
  `sheenQuad` / `sheenPlane` overlays), the person card.
- `aqLight()` for `uRoomMat`: `vec3(uRoomK) + uSpill * facing / (1 + r^2)`: a flat room level (`roomLevel(light.room)`) plus
  the tank's spill from the nearest point of the tank box (extended up to the fixture), falling off over `uSpillR`
  (`spillReach`). No normal-based shading: the 3D read comes only from per-face colour factors baked at build time
  (`shadedBox`: +x/-x 0.78, top 1.08, bottom 0.5, front 0.95, back 0.7) and the ink lines (`ink`). That is the SketchUp look.
- Room materials skip the tone map (`AQ_TONE` tests `uRoomMat < 0.5`) and keep the old hue-keeping normalise.
- The spill was `0.9 x (1 - 0.75 x roomLevel)`: in photo-60t (room 0.1, level 0.56) the room sat at 0.56 and the spill at
  about 0.5, so the room was nearly as bright as the tank.
- Gear: gear/common.ts sorts each part into a bucket; the `room` bucket (parts outside the water: canister, HOB body, hoses
  above the rim) becomes one mesh with `userData.room`, so it is lit as a room surface too (RR1 dims it with the room, as
  the plan asks). The `wet` bucket is lit as tank content.

So RR1 can be done with uniform values alone (no GLSL), and RR2 is plain geometry.

## Baseline (origin/main 9aa30980, build 3309), photo-60t front, shipped fx set
`research/visual/rr/base/` (taken under load: other dev servers running, cpu 22 %).

| view | GPU ms | CPU ms | calls | tris k | geo/tex/prog | first frame (dev) |
|---|---|---|---|---|---|---|
| photo-60t front | 14.51 | 5.7 | 261 | 3882 | 139/27/69 | 8752 ms |

## RR1 (fx `roomlight`) and RR2 (fx `roomcontact`): what changed
- **RR1** lighting.ts `setLightUniforms` only (no shader text): with a fixture on, the room level x `RR_LIGHT.room` (0.5),
  the spill `RR_LIGHT.spill x (1 - RR_LIGHT.adapt x level)` (1.4 x (1 - 0.45 x level)) instead of the old curve, carried
  `RR_LIGHT.reach` (1.25 x) as far, and leaving from the top 40 % of the tank box (`uTankMin.y = 0.6 H`, `RR_LIGHT.from`).
  First try (0.6 / 1.5, whole box) drew an even glowing halo round tank and stand; from the top it lights the wall above
  the tank, as in the photo. No fixture: unchanged (the room is the only light). Cost: zero (uniform values).
- **RR2** new render/roomLight.ts `roomContact()`: one mesh, vertex alpha, no texture: the stand on the floor (from the stand's
  real bounding box), the seam round the tank base on the stand top, the stand + tank against a back / end wall (fades out by
  the gap), and the wall meeting the floor. Hooked in build.ts `buildTank` (`addRoomContact`) when `FX.roomcontact`; viewer.ts
  rebuilds on the key (one-line hook). AR hides it with the room (`userData.room`). Cost: +1 draw call.
- Not done yet (left for after Nathan's look): the dark band under the hood, darker inside cabinet corners (vertex colour in
  standModel.ts), the screen vignette (would need a shader line or a draw call).

## Sheet 1 (RR1 + RR2), 2026-11-29
`research/visual/rr/rr12-sheet.png`: Nathan's photo beside photo-60t straight on and from the corner, shipped / +RR1 / +RR2 /
both. Single pictures in `rr12/`.
- Draw calls: +2 with roomcontact (the mesh, and once more in a second scene pass, most likely the water mirror); +0 roomlight.
- GPU / p95: NOT MEASURED cleanly. The machine was under heavy load in every run (GPU frame 30 to 150 ms, paired deltas of
  +3 ms within noise). RR1 is uniform values only (no cost by construction); RR2 is 144 vertices, alpha-blended. Re-measure
  on a quiet machine before turning either on.
- Cold link: no new shader text, no new program (roomContact is an unlit MeshBasicMaterial; one extra program at most).
- vf-shots quirk: in one invocation only the first view shows the real scene (later views showed an empty tank or blank),
  so each view was run on its own; zoom 0.55 with the point at y -250 shows the stand and floor.

**2026-11-29: Nathan said "Yes, both on" to sheet 1; `roomlight` and `roomcontact` are ON in `FX_DEFAULT`.** GPU cost still to re-measure on a quiet machine.
