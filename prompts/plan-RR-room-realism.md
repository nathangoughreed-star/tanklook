# Plan RR: room realism, out of the water (2026-11-28)

Why: a reviewer called the app "a fish tank in SketchUp" (Nathan, 2026-11-28: "they arent wrong, it does look
like that. How do we fix that cartoony look in the tank, equipment, stand, and room?"). Plan VF fixed the water
(caustics, depth, contact, ground, ACES, water line). Everything OUTSIDE the water is still flat colour under even
light. Evidence: `research/visual/photo1/compare.png` (Nathan's 60 gal photo beside the app's render of the same
tank, scene `research/visual/vf0/scenes/photo-60t.json`).

## What reads as SketchUp (from the comparison)
1. Flat colour, no texture: the wall is one beige (`addWall`, build.ts ~990, `basic(S.wall.color)`), the floor is
   one grey (`addFloor`, `basic(0xb3aca1)`), and the stand is one flat black. No grain, no paint, no floor material.
2. The room is as bright as the tank. In a photo the tank is the light source: it glows, the room is dimmer, and
   light spills onto the wall above / behind, the stand top and the floor in front.
3. No reflections or shine on glass, black trim, lid, or plastic gear (unlit materials; only the stand's
   `sheenQuad` planes in standModel.ts fake it).
4. No contact shadows outside the water: the stand on the floor and wall, the tank-to-stand seam, inside cabinet
   corners.
5. Perfect corners and a dead-centre, long-lens camera.
6. The water backdrop is an even, saturated blue; real backs are hazy, brighter at the top, and uneven.

## Constraints (inherited from plan VF, still true)
- Keep the custom lighting path (`aqPatch` in render/lighting.ts, spliced via onBeforeCompile). No switch to
  MeshStandardMaterial / real-time PBR and no SSAO / EffectComposer pass: cold shader link on Windows is already
  the known cost (lanes EF1 / SG). Every GLSL line in aqPatch lengthens every program's link.
- Switch effects with **uniforms, not #defines**. Each stage gets its own `fx` key in render/fx.ts
  (`FX_DEFAULT`), OFF until Nathan says yes, so `?fx=` compares.
- Measure with alternating A/B frames (memory perf-ab-alternate-frames) via scripts/vf-shots.mjs: GPU ms, p95
  frame, draw calls, cold link time. Budget for the whole plan: +0.3 ms GPU on photo-60t, +3 draw calls, link time
  within noise.
- Room materials must stay consistent with the tank under ACES (VF1): whatever tone the room gets, the tank gets.
- Real gear keeps its real per-part colours (memory real-gear-true-colours); a texture or sheen sits on top of
  the true colour, it doesn't replace it.
- AR view (render/ar.ts) hides the room by `userData.room` and finds the floor by its 8000 geometry width: keep
  both working.

## Reference scenes
- `photo-60t` (front, his camera) beside `research/visual/photo1/photo.webp`. This is the main judge.
- `planted4`, `reef`, `nano` (front) so nothing regresses.
- One stand close-up, one corner-wall view (az 40 / el 12), one zoomed-out room view.

## Stages (in this order; each: before | after sheet to Nathan, his yes, then default ON)

**RR1 The tank is the light (fx `roomlight`).** Lower the room's light relative to the tank (start at 0.6x, a
uniform on room / stand / gear-outside-water materials only), then add light spill: one soft, multiply/add-
blended blob mesh (the contact.ts pattern) on the wall above and behind the tank, the stand top in front of the
tank, and the floor in front, tinted by the fixture's colour and scaled by its strength (off with no fixture or
the light off). A faint screen vignette if it is one uniform. Expected to be the biggest single win; cost about
zero.

**RR2 Contact shadows in the room (fx `roomcontact`).** Reuse render/contact.ts's radial blobs: the stand on the
floor (wider and soft), the stand / tank against the wall when close (by `wallGap`), a dark seam where the tank
sits on the stand, a dark band under the hood/lid. Bake darker inside cabinet corners and the back of open shelves
into vertex colour in standModel.ts. One draw call.

**RR3 Real surfaces (fx `roomtex`).** Build-time textures only: the stand gets grain or laminate by its StandLook
(woodGrain.ts exists; black stands get a faint satin grain, not flat black); the wall gets faint low-frequency
paint noise; the floor gets a choice of wood plank / carpet / tile (default wood), seamless, mipmapped, world-
space so it doesn't stretch with ROOM_SPAN. A faint floor reflection of the stand only if it costs no extra pass
(a darkened flipped blob is fine). No per-frame cost.

**RR4 Shine (fx `sheen`).** One small shared reflection texture (a 128 px matcap or 6 x 32 px cube of a generic
room: window, wall, ceiling light) read once per pixel in aqPatch for materials flagged glossy (glass panes, trim,
lids, plastic gear bodies, stand gloss/satin finishes), with a Fresnel lift at grazing angles. Strength per
material from a tiny table (glass, gloss plastic, satin plastic, metal, laminate). Replaces the stand's
`sheenQuad` planes if it looks at least as good. Watch the VF6 lesson: Nathan called the first pane reflection
"washed out"; start faint.

**RR5 Rounded edges.** Small bevels (1-3 mm, scaled by part size) on stand carcass and doors, tank trim, hood, and
every gear box (gear/common.ts has the bevel helper; build.ts hood already bevels). Geometry only. Check the
triangle count on planted4 / reef stays within +5 %.

**RR6 Camera and backdrop.** Default camera a little above the tank's mid height with a normal-lens field of view
(compare with the photo's framing); keep saved cameras as saved. The default water backdrop gets a vertical
gradient (brighter at the top, under the light) and broad, faint unevenness. Optional, only if under budget: a
small bloom on the light bar and water line.

## Out of scope
Plant density and spacing (plant lanes); fish models (build-B pipeline); people / furniture props.

## Done when
Nathan has said yes to each stage's sheet, the shipped set renders photo-60t beside his photo in one sheet
(`research/visual/rr/final.png`), the budget numbers are recorded in `research/visual/rr/README.md`, and HANDOFF.md
has an RR section.
