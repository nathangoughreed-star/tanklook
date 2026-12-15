# Lane ER1: room form study (R387, OBJ-visual-realism; investigation, nothing becomes default)

Read first: `research/programs/visual-realism.md`, `prompts/plan-RR-room-realism.md` (Constraints), top half of `research/visual/rr/README.md`, header of `scripts/vf-shots.mjs`, `scripts/lib/browser-lock.mjs`.

Question: how much of the SketchUp look goes away with changes that cost about nothing per frame?

## Scenes (lock camera, seeds, light; save the JSON under research/visual/er1/scenes)
- `fig1`: EMPTY 40 gal breeder (36 x 18 in), black trim, glass canopy, gravel about 3 in, dark back, no light fixture, oak table, wood floor, person on, camera matching the baseline picture: `C:/Users/nreed/AppData/Local/Temp/claude/s/873802763771/scratchpad/brief/fig1.jpg` (look at it once).
- `photo-60t` and `planted4` (existing, research/visual/vf0/scenes): lit tanks, so nothing regresses.

## Variants: each its own fx key in render/fx.ts, default OFF, label in fxPrefs.ts
1. `noink`: no crease lines, no silhouette hull on room pieces, skirting, lid; no wall-corner seam; no black glass edge lines. Functional selection outlines stay.
2. `roomform`: replace the fixed per-face factors with soft daylight form baked into vertex colours at build time: a window key from front-left and above, a brighter ceiling fill, a warm floor bounce, gentle darkening where parts meet. Faces that share a direction must still separate. Prefer no shader change; if one line of GLSL is unavoidable, use a uniform and report cold link time.
3. `roomwood`: lower grain and plank-seam contrast, believable plank width and grain scale, grain along each part's length. True colour of catalogue stands stays.
4. `roomsoft`: the wall and floor shadow falls off gradually from the contact, no panel edge.
5. Camera and person are scene settings, not code: shoot `fig1` also at a lower angle with a longer lens, and with the person off.

Then the combinations: 1+2, 1+2+3+4, and that set with the camera change. Iterate on your own pictures (look at each, fix what is plainly wrong) before reporting. "Lines off" alone is expected to look mushy; show it anyway.

## Evidence
- Strips: one labelled side-by-side PNG per scene (shipped | each variant | combined), plus a large shipped-vs-combined pair for `fig1` and `photo-60t`, under research/visual/er1/. Keep PNG/JPG files small.
- Cost per variant and combined against shipped: GPU ms and CPU ms median and p95 from ALTERNATING frames, draw calls, triangles, scene build time, bundle bytes. Include an A/A run. Raw JSON in research/visual/er1/data/. State the commit, machine, browser, size. If the machine is too busy for clean timing, say "not measured", never guess.
- `research/visual/er1/README.md`: what was tried, what works, what does not, what is inconclusive, your recommended set, the exact commands.

## Limits
- This shared PC was taken down today by a full test run. NEVER run `npm test` or the whole vitest suite. Run only the test files you touch, with `--no-file-parallelism`. Browser work through browserSlot; timing through scripts/lowprio.ps1 with the exclusive slot, short runs.
- With every new key off the picture must be pixel-identical to main: prove it for `fig1` and `photo-60t`.
- Keep AR working (room hidden by userData.room, floor found by its 8000 width). Do not touch fish, plants, water or grains.
- Own: build.ts (room parts only), roomTex.ts, woodGrain.ts, roomLight.ts, standModel.ts, fx.ts, fxPrefs.ts and their tests.
- Commit on your branch; do not queue, push or change defaults. Report once: sha, recommended set, cost table, picture paths, what is not established.
