# Lane VF-B: plant variety and greens

Follow `prompts/lane-common-c20.md` first, with one change: your plan is `prompts/plan-VF-visual-fidelity.md`
(read "What the code already is", "Rules for every stage", stage VF2, and the lane list: stay out of VF-A's and
VF-C's files). Skip the sandbox plan the common file names.

Start after lane VF-A's VF0 milestone has been merged (the coordinator tells you): you need its three reference
tanks, `scripts/vf-shots.mjs` and `src/render/fx.ts`. Worktree `../Glass-Box-vf-b`, branch `vf-b-plants`, launch
config `vf-b`, port 6022.

Problem (Nathan's screenshot 1, a planted 4 ft tank): the grass clumps and swords read as copy-paste. Blades share
height, lean and one saturated lime green, so the plants look procedural and plastic.

Build (stage VF2):
1. **Variety inside a species.** From a NEW random stream (copy how lane GR1 added growth draws in render/plant3d.ts
   without moving the existing ones, so every saved plant keeps its shape): per plant a small change in height,
   lean, turn and overall hue / brightness; per leaf a small hue and brightness jitter in the vertex colour; for
   clumps, some asymmetry in spread. Small enough that every plant still reads as its species (a sword stays a
   sword; memory real-gear-true-colours). Deterministic from the seed, built once, nothing per frame. Behind the
   `variety` fx switch from render/fx.ts.
2. **Greens.** Pull the lime greens in PLANT3D (art/plants.ts) toward real aquarium greens: deeper, a touch olive,
   and different between species. Do the colour retune only after Nathan has picked a tone mapping in lane VF-A's
   VF1 (the coordinator tells you), since that changes every colour; the shape variety can go first.
3. Check the grass base darkening: form shading already darkens bases (plant3d.ts header); deepen it for grass-type
   clumps only if the base still looks pasted onto the sand.

Proof: before / after of the three reference tanks plus one close-up of a grass clump and one of a sword group, same
seed and view, with `scripts/vf-shots.mjs`; build time per plant and frame time unchanged. Send them to Nathan
(SendUserFile) and wait for his yes before reporting for merge. Tests: an old save loads with the same plant count and
footprint; the variety switch off gives the exact old geometry.

Files you own: render/plant3d.ts, art/plants.ts. Not yours: render/lighting.ts, render/viewer.ts, render/fx.ts
(VF-A; ask it for a change), render/grains.ts, render/textures.ts, render/contact.ts (VF-C). No scene version bump.
When done, preview_stop your dev server. Subagents on Sonnet only.
