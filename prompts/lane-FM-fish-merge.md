Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the FM row and the other running
rows) and its "Coordinator protocol" paragraph, the "Efficiency review" section, and the fish lanes' sections (S, S2, X,
Y, F2, X2, CC: the 3D fish body, fin cards, outlines, the fish card texture that the fins still use). Then
research/efficiency/E1-perf-baseline.md (item #5) and research/efficiency/E2-code-audit.md. Memory:
shared-folder-commits.md, perf-ab-alternate-frames.md, fish-art-not-cartoony.md.

You are lane FM: merge each 3D fish's parts. Worktree C:\Users\nreed\Glass-Box-fish-merge, branch fish-merge, launch
config `fish-merge`, port 5683 (npm ci is already done). First git fetch + merge origin/main.

E1 found: every 3D fish is 10-20 meshes (body, outline hull, fin cards each with its own material, eyes, gape lines...),
125-348 meshes on fish-heavy tanks, costing 2.3-4.2 ms CPU + 1.3-2 ms GPU per draw (three's per-object setProgram
dominates the CPU).
1. Merge each fish's parts into as few draws as possible (one per material class: opaque body, see-through fins,
   outline), keeping swimming / fin animation, selection, picking and the per-species looks working.
2. The picture must stay pixel-identical: the opaque sort and transparent-fin order must not change what's drawn. Prove it
   with a canvas byte diff on every example + split, the model sheets (npm run sheets -- --record must bump nothing),
   and incrementalCheck (0 differ).
3. Measure draw calls and CPU / GPU per draw on the fish-heavy examples, before and after, interleaved.
Prefer the headless checks (npm run sheets, scripts/perf-baseline.mjs) over a preview server: four other lanes are using
preview slots (the app allows five per folder). Start a preview only for a final browser look, and stop it right after.

Files you own: the fish mesh assembly in render/fish3d.ts, the animal-mesh part of render/build.ts. Running at the same
time: T4 (aquatic roster: adds NEW species' PLANS entries in art/fishgen.ts and coral3d.ts; it won't touch fish3d.ts or
the shared fin code), T1 (dry ground: the ground build in render/build.ts, so a build.ts merge is likely: keep both
sides), T2 (terrestrial plants), T3 (dry hardscape + anchors). Keep out of their files; merge origin/main often. No scene
version bump. No look change: if something can't stay identical, stop and ask Nathan with pictures.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + the checks above, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md and a line under "Efficiency review". When done, preview_stop any server. Subagents run
on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
