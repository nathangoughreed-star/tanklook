# Lane HS2: driftwood that looks like Nathan's photos (R213, solid route)

Worktree `C:\Users\nreed\Glass-Box-hs-relief`, branch `hs-relief` (not merged; coordinator C26 merges on Nathan's yes:
send it the sha). First read HANDOFF.md section "HS1" (grep it) and `src/render/woodsdf.ts`. Subagents on Sonnet only.

## Where it stands (2026-11-28)
- Unit 1 (stone and wood relief: grit height field bends the lighting normal, fx `relief`, default off) is done and waits
  for Nathan's yes: research/screens/HS1/hs-unit1-{stone,wood}.jpg.
- Wood pass 1 (b23175af): fluted twisted tubes, torn ends, groove colour.
- Wood solid (a7466cba): thick limbs as one SDF, surface nets, thin parts stay tubes. Stair-steps fixed (the field must
  stay continuous; test/woodsdf.test.ts). Nathan chose this route ("Fresh chat, solid route") but neither A nor B is
  close yet: research/screens/HS1/hs-wood-AB.jpg (his reference photo beside both).

## Reference
Nathan's photos (spider / Malaysian-type driftwood, Amazon listings; keep them out of the repo): warm red-tan wood,
pale worn ridges and fresh splinters, dark red-brown channels and hollows; long gnarled limbs that melt into each other,
big open hollows and holes through, deep channels spiralling along each limb, torn splintered ends. Ask Nathan to
re-send them if you need them; write the look down in research/hardscape/refs.md (species-art-method style).

## Order
1. Colour from the photos: warm base, ridges lighter, channels and hollows darker and redder, per wood type (mopani keeps
   its two-tone). Check it under the tank light (it currently reads flat dark brown).
2. Banding: ring-like bands on big bodies (suspect: the grain coordinate `hit.s` jumping between limbs, and the shader
   knots / rings on large flat areas). Fix before showing.
3. Shape: longer, more gnarled limbs and real hollows in the skeleton (scene/hardgen.ts PLANS) for spider, redmoor,
   Malaysian.
4. Speed: build 1.5-3.8 s per thick piece on the main thread, ~140k triangles: a worker and / or a coarser grid plus
   decimation. Measure before / after.
Show Nathan each step as a sheet: his photo, before, after, same camera (vf-shots `--views at:244/75/160/5` on
research/screens/HG1/scenes/*.json, DPR=2, two throwaway scenes first: the first ones often come out blank grey).
