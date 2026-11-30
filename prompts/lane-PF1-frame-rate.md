# Lane PF1: frame rate on full tanks (R217)

Nathan 2026-11-29: "we need to work on some optimization and if that doesnt do enough, better graphical tune down because we are getting like 3 fps on some tanks full of stuff."

Read HANDOFF.md "Start here" (grep it by section, never whole) and the GS1 "Graphics settings menu" section. Your own worktree and branch; push the branch after every commit; send the coordinator (Coordinator 27) the sha when a unit is ready. Sonnet subagents only. Renders and profiles go through `scripts/lowprio.ps1`; machine is shared, so A/B timings alternate frames (memory: perf-ab-alternate-frames).

## Unit 1: measure (no code change)
1. Find the slow tanks: the heaviest Example tanks / Bundles, plus a stress scene (large tank, many fish, dense plants, rock pile, driftwood, pour substrate). Record fps and frame ms at 1280x800 in the in-app browser, Full quality, on current origin/main.
2. Profile where the frame goes (scripts/perf-profile.mjs, perf-baseline.mjs, perf-fish.mjs; Chrome performance trace): CPU per system (fish behaviour/animation, plant sway, BH mind behind ?bh, physics from R211, substrate) vs GPU (draw calls, triangles, shadow passes, caustics, transmission/glass, post effects, pixel ratio). Use `?fx=` switches to cost each effect.
3. Write `research/perf/pf1-baseline.md`: a table per tank (fps, draw calls, triangles, top 5 costs) and a ranked fix list with expected gain each. Report it to the coordinator before unit 2.

## Unit 2: optimise (no visible change)
Fix the top items without changing the look: instancing / merging (plants, pebbles, grains, rocks), shared materials, frustum and distance culling, LOD for far fish and plants, throttle off-screen or tiny-fish animation, avoid per-frame allocations and shadow-map re-renders of static things. Target: 30 fps or better on the worst tank at Full quality on this PC. Prove each gain with the alternate-frame A/B, and a side-by-side shot proving the look did not change.

## Unit 3 (only if unit 2 falls short): graphical tune-down
Propose, do not ship silently: which effects drop at the lower levels, and whether auto quality comes back. Note R24 (Nathan 11-13): automatic quality changes were turned OFF on his request (AUTO_QUALITY = false in render/perf.ts). Re-enabling it is Nathan's call: ask him, with before/after shots per level, in your own chat.

Rules: `npm run build` + your own tests before every push; never the full vitest locally. Do not touch fish model files or the RR room-realism lane's files without asking the coordinator (RR runs at the same time: share findings, since RR adds lighting cost).
