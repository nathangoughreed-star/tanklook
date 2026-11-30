Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the T1 row and the other running
rows) and its "Coordinator protocol" paragraph, the "Custom substrate: grain, colour, blends" section, lane SS's
scapeground notes and lane GR4's instancing notes. Then reference/roadmap/TankLook_Roadmap.txt (Nathan's roadmap:
Release 1 "convincing dry enclosure", sections 2-3). Memory: shared-folder-commits.md, perf-ab-alternate-frames.md,
push-live-is-fine.md.

You are lane T1: dry ground. Worktree C:\Users\nreed\Glass-Box-dry-ground, branch dry-ground, launch config
`dry-ground`, port 5633 (npm ci is already done). First git fetch + merge origin/main.

Goal (roadmap R1 acceptance test: "a believable planted glass terrarium with no animal whatsoever"): earthy terrestrial
ground that works in any tank with any water level (no ecosystem mode; a dry tank is just water level 0).
1. New substrate presets: soil / coco fiber, terrarium sand, clay, orchid bark, plus a layered option (e.g. drainage
   layer + soil) whose cross-section shows through the glass. Reuse the custom grain / blend machinery where it fits.
2. Leaf litter as a scattered layer over the ground: many small leaves (oak / magnolia / catappa looks) via instancing,
   with a Density slider and a seed, resting on the terrain and under plants / hardscape, never floating. Same idea
   ready for later scatter types (pebbles, fine grass): build render/scatter.ts as the shared scatter tool.
3. Substrate depth already exists; make sure the new ground types look right at every depth and on slopes / terrain
   hills, wet below the water line in a paludarium (darker, glossier) and dry above it.
4. Old files load unchanged (no scene version bump). Performance: litter at full density must keep steady draw under
   ~2 ms extra on the terrarium example (measure, alternate frames).
Pictures before shipping: each new ground in a dry 20-gal terrarium, a slope, and the paludarium's waterline; litter at
low / medium / high. Wait for Nathan's yes.

Files you own: the substrate section of scene/types.ts / validate.ts / defaults.ts, the ground build in render/build.ts,
substrate tiles in art/placeholder.ts / render/textures.ts, new render/scatter.ts, the Substrate section of
ui/panels.ts / index.html. Running at the same time: T2 (terrestrial plants: art/plants.ts, render/plant3d.ts, plant
entries of scene/items.ts), T3 (dry hardscape + anchors: non-plant render/items.ts, stone / wood / cave entries,
scene/anchors.ts), T4 (aquatic roster: species.json, new fish PLANS, coral3d.ts), FM (fish mesh merge: render/fish3d.ts
and the animal-mesh part of render/build.ts, so a build.ts merge with FM is likely: keep both sides). Keep out of
their files; merge origin/main often.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
