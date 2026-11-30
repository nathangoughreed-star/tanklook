# Lane VF-C: substrate patterning and grounding

Follow `prompts/lane-common-c20.md` first, with one change: your plan is `prompts/plan-VF-visual-fidelity.md`
(read "What the code already is", "Rules for every stage", stages VF3 and VF4, and the lane list: stay out of VF-A's
and VF-B's files). Skip the sandbox plan the common file names.

Start after lane VF-A's VF0 milestone has been merged (the coordinator tells you): you need its three reference
tanks, `scripts/vf-shots.mjs` and `src/render/fx.ts`. Worktree `../Glass-Box-vf-c`, branch `vf-c-ground`, launch
config `vf-c`, port 6023.

Problems (Nathan's screenshots): the sand reads as a pale ground peppered with evenly spread, same-size dark dots;
the driftwood, rocks and plant clumps sit on the ground as if pasted on, with no contact.

Build, in order:
1. **VF3 substrate.** Fine grounds (sand, mud, soil, clay: the painted tile; coarse grounds already have 3D grains in
   render/grains.ts): add broad, faint colour patches (low-frequency world-space variation) and make the flecks
   cluster instead of spreading evenly (thin them with a clumping field, more near slopes and hardscape). A sparse
   few coarse grains near rocks and wood through render/scatter.ts (instanced, a few draw calls at most). The
   cross-section seen through the front glass: darker and denser toward the bottom, the way gravel looks pressed
   against glass. No bulk pebble meshes. Per-frame cost about nil.
2. **VF4 grounding.** New `render/contact.ts`: one InstancedMesh of soft radial blobs on the ground under every
   hardscape piece and plant clump (darker and tighter under wood and rock, faint under plants), multiply-blended, no
   depth write, following the ground's slope: one draw call in total, hooked from render/build.ts. Rock recesses:
   darken by height above the ground in the vertex colour; try concavity only where a mesh is dense enough to show
   it, otherwise skip it. Behind the `contact` fx switch from render/fx.ts. Must update when an item is dragged
   (cheap: rewrite one instance matrix).

Proof: before / after of the three reference tanks plus close-ups of the substrate and of the driftwood base, same
seed and view, with `scripts/vf-shots.mjs`; GPU ms and draw calls before / after (alternating frames). Send them to
Nathan (SendUserFile) and wait for his yes before reporting each stage for merge. Tests: an old save loads with the
same layout; the contact blobs follow a dragged rock; the switch off gives the old picture.

Files you own: render/grains.ts, render/scatter.ts, render/textures.ts, art/placeholder.ts GRAIN_LOOK / substrate
looks, new render/contact.ts, its hook in render/build.ts. Not yours: render/lighting.ts, render/viewer.ts,
render/fx.ts, render/items.ts glassMats (VF-A); render/plant3d.ts, art/plants.ts (VF-B). No scene version bump. When
done, preview_stop your dev server. Subagents on Sonnet only.
