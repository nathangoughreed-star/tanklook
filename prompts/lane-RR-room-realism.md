# Lane RR: room realism (tank frame, gear, stand, room)

Follow `prompts/lane-common-c20.md` first, with one change: your plan is `prompts/plan-RR-room-realism.md` (read
all of it: the diagnosis, "Constraints", the stages). Skip the sandbox plan the common file names. The coordinator
assigns the worktree, branch, launch config and port.

Nathan (2026-11-28): "I had someone review this and they were like 'oh its a fish tank in sketchup?' ... And they
arent wrong, it does look like that. How do we fix that cartoony look in the tank, equipment, stand, and room?"

## Start here
1. Render `photo-60t` front with the shipped set (`node scripts/vf-shots.mjs --scenes photo-60t --views front
   --fx "caustics,depth,contact,ground,tonemap:aces,variety,waterline,embed"`, through scripts/lowprio.ps1, `--dir`
   not `--out`) and check it still matches `research/visual/photo1/compare.png`. That is your baseline; record its
   numbers (`--perf`, `--cold`) in `research/visual/rr/README.md`.
2. Find how room / stand / gear materials reach `aqPatch` today (build.ts `basic()`, `shadedBox`, standModel.ts,
   gear/common.ts). Write the answer at the top of the README before changing anything: every stage depends on it.

## Stages
RR1 first and RR2 second (the cheap, big wins); send Nathan one sheet with both, each toggled, beside his photo,
before starting RR3. Then RR3 to RR6 in order, one sheet each. Every new effect is an fx key in render/fx.ts, OFF
by default until Nathan says yes; then flip it ON in `FX_DEFAULT` in the same commit as his yes.

## Files you own
render/fx.ts (new keys only), the room parts of render/build.ts (`addWall`, `addFloor`, the stand / hood calls),
render/standModel.ts, render/woodGrain.ts, render/gear/common.ts (bevels only), a new render/roomLight.ts, and
research/visual/rr/. Changes to render/lighting.ts `aqPatch` stay small and uniform-switched (plan constraints);
name each one in your report.

## Report
To the coordinator once per sheet (branch + sha + the sheet path), with the GPU / p95 / draw call / cold link
numbers against the baseline. Questions for Nathan come with the picture (CLAUDE.md "Asking Nathan a question").
