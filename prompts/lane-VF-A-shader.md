# Lane VF-A: shader effects (baseline, tone mapping, caustics, depth, water line, final tune)

Follow `prompts/lane-common-c20.md` first, with one change: your plan is `prompts/plan-VF-visual-fidelity.md`
(read all of it: "What the code already is", "Rules for every stage", your stages, and which files lanes VF-B and
VF-C own: stay out of theirs). Skip the sandbox plan the common file names.

Worktree `../Glass-Box-vf-a`, branch `vf-a-shader`, launch config `vf-a`, port 6021.

Nathan (2026-11-11): "make this look better and more realistic ... ideally without slowing down the computer greatly."

## Stages, in order
1. **VF0 baseline (first, and report it as a milestone).** Save the three reference tanks as fixed setups a script
   can load: planted 4 ft freshwater with grass clumps, driftwood and a sand / black-fleck substrate (Nathan's
   screenshot 1); a small rimless neon tank on gravel with driftwood and red stem plants (2); a reef bow-front with
   live rock and corals (3). Lock the camera, light preset and seed. Write `scripts/vf-shots.mjs` that renders all
   three (front view plus one close-up of the substrate and one of rock) with any set of fx switches, and records
   GPU ms / p95 frame / draw calls (reuse `scripts/perf-baseline.mjs`) and cold link time (`scripts/cold-ab.mjs`),
   alternating A/B frames (memory perf-ab-alternate-frames). Run renders through `scripts/lowprio.ps1`. Save to
   `research/visual/vf0/`. Send the coordinator the branch + sha THEN (lanes VF-B and VF-C wait for the setups and
   the script), and continue.
2. **VF1 switches + tone mapping.** An fx object (query flag `?fx=caustics,depth,contact,tonemap,variety` or a dev
   settings entry) that VF-B and VF-C read too: put it in a small new module (e.g. `src/render/fx.ts`) and land it
   with VF0 so they can import it. Tone mapping goes into `aqPatch` (render/lighting.ts) just before
   `colorspace_fragment`, switched by a uniform (no #define: every variant is another program to link). Room and
   gear materials need the same so the room does not shift against the tank. Render the three tanks unchanged /
   AgX / ACES, send Nathan the pictures side by side, and wait for his pick before anything else depends on it.
3. **VF5 caustics** and 4. **VF6 depth, water line, glass**: as the plan describes. Caustics: one 256 px procedural
   tileable texture made once, two scrolling samples combined with min(), weighted by upward facing, the light level
   already computed in aqPatch and depth below the surface; sharper under spots, softer under tubes and bars; weak on
   cards; off for dry / terrestrial. Depth: desaturate and shift toward the water hue with distance from the front
   glass, at most about 15 %, no haze and no brightness loss (Nathan rejected a "fog inside the tank" tint earlier:
   see render/waterTint.ts header). Water line: thin mirrored band at waterY through front and side glass, faint
   meniscus. Glass (render/items.ts glassMats only): faint diagonal reflection gradient on the front pane.
5. **VF7 final tune**, after VF-B and VF-C have been merged (the coordinator tells you): freshwater and reef
   separately; reef gets darker, richer coralline on live rock and a blue actinic cast under reef lights. Drop any
   effect that is noticeable but not convincing. Final pictures and numbers against VF0.

Budget for all your effects together: about +0.5 ms GPU on the reef tank, cold link time within noise. If caustics
or depth cost more, make them cheaper before asking for anything.

Files you own: render/lighting.ts (aqPatch and the light shaders), render/waterTint.ts, render/viewer.ts renderer
settings, render/items.ts glassMats only, new render/fx.ts and render/caustics.ts, scripts/vf-shots.mjs,
research/visual/. Not yours: render/plant3d.ts, art/plants.ts (VF-B); render/grains.ts, render/textures.ts,
art/placeholder.ts GRAIN_LOOK, render/contact.ts, the contact hook in render/build.ts (VF-C).

Every stage that changes the look: before / after pictures of the three tanks to Nathan (SendUserFile) and his yes
before you report it for merging. Report each finished stage to the coordinator (branch + sha, build + test result,
numbers, pictures). No scene version bump. When done, preview_stop your dev server. Subagents on Sonnet only.
