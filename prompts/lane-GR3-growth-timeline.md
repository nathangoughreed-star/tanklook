Read HANDOFF.md first: "Plant growth" (top: decisions, GR1 landed, "For GR3"), the current-lanes table in "Parallel
lanes (2026-10-13)" (the GR3 row) and its "Coordinator protocol" paragraph. Memory: shared-folder-commits.md,
perf-ab-alternate-frames.md.

You are lane GR3 (plant growth, part 3) in a new worktree C:\Users\nreed\Glass-Box-plant-time, branch plant-time,
launch config `plant-time`, port 5593 (npm ci is already done). First git fetch + merge origin/main.

Work unit: a whole-tank growth timeline (Nathan's decisions: no calendar units; unitless Time; species speed slow /
medium / fast; a tank setting that scales speed).
1. Tank setting: Low-tech / Ferts / CO2 + ferts (a field on the tank, validated, default Low-tech, older files load as
   Low-tech, no scene version bump). Show it near the plant controls.
2. Timeline: a Time slider (0 = as planted ... end = everything overgrown) that sets each plant's `it.growth` from its
   planted growth, `PLANT3D[type].grow.speed` and the tank setting. Decide with Nathan (pictures) whether moving Time is
   a preview you can drop back from, or writes growth into the items (undo in one step either way). Individual Growth
   sliders keep working.
3. Cost: use GR1's reveal path (cheap per step). Each plant's FIRST growth builds its extras once (65..170 ms), so
   stagger that across frames when Time moves a dense tank; measure on the dense starter with alternate-frame A/B.
4. Optional, ask Nathan first: shaded plants grow slower, from the light map.
Tests: new test/growtime.test.ts (speeds, tank setting, clamping, round trip, undo).

Show Nathan pictures of the controls and a tank at three Time points (SendUserFile) and wait for his yes before
pushing. Questions about the UI or a plant come with pictures, per CLAUDE.md.

Files you own: new src/scene/growtime.ts + test, the tank-setting field in scene/types.ts / validate.ts / defaults.ts,
the timeline and setting rows in index.html / ui/panels.ts. You only READ PLANT3D[].grow.speed (art/plants.ts):
lane GR2 is editing art/plants.ts, render/plant3d.ts and the plant entries at the same time, so don't touch them; if you
need a data change there, ask the coordinator. Lane W (Android, paused) has a small landscape edit in style.css /
ui/panels.ts. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Update the "Plant growth" section of HANDOFF.md. When you finish, preview_stop your dev server. Subagents run on
Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
