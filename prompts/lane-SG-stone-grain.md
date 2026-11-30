Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the SG row) and its "Coordinator
protocol" paragraph, the "Hardscape surface grit" section, lane EF1's section and the "Efficiency review" section.
Then research/efficiency/E1-perf-baseline.md (item #11). Memory: shared-folder-commits.md, perf-ab-alternate-frames.md,
push-live-is-fine.md.

You are lane SG: a cheaper stone grain. Worktree C:\Users\nreed\Glass-Box-stone-grain, branch stone-grain, launch config
`stone-grain`, port 5653 (npm ci is already done). First git fetch + merge origin/main.

After EF1, the hardscape program (render/items.ts solidMaterial + GRIT / gritK, with gStone's 27-cell crack search) is
still the slowest shader to link on a cold first visit: 3-14 s on Windows / D3D11. On the reef, grit is also 8.4 of
~10.7 ms GPU per frame. E1 #11: make the stone grain cheaper or bake it.
1. Measure first, per grit kind (rock 2, river 1, reef 3, cork 10, moss 12, wood, caves): link time and GPU ms. Use
   scripts/cold-ab.mjs and scripts/perf-baseline.mjs, interleaved.
2. Options to compare: (a) a cheaper in-shader grain (fewer cells, a cheaper hash, no crack search where cracks are
   rare); (b) bake each piece's grain once into a small texture (per seed, cached, generated in a worker or idle time)
   and sample it; (c) a mix (bake the cracks, keep the fine grain live). Pick the one with the best link time and frame
   time for the least change in look.
3. This changes the look slightly, so show Nathan before / after close-ups of each grit kind (rock, river, reef rock,
   cork, moss, driftwood, cave; same view and light) and the numbers, and wait for his yes before pushing.

Files you own: render/items.ts solidMaterial / GRIT / gritK (and a new bake module if you choose (b)).
Running at the same time: lane PL (progressive first load: render/viewer.ts first-picture path, render/build.ts
buildTank order, a load hint in index.html / style.css), lane SS (scape styles: scene/items.ts starter section,
scene/starter.ts, the layout picker) and lane LA (leaf algae: render/algae.ts, the plant material hook in
render/plant3d.ts). Your "Tube lights" neighbour works in the main checkout on render/lighting.ts. Keep out of all of
those; merge origin/main often. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
