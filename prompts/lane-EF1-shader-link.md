Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the EF1 row) and its "Coordinator
protocol" paragraph, and the "Efficiency review" section. Then research/efficiency/E1-perf-baseline.md and
research/efficiency/E2-code-audit.md. Memory: shared-folder-commits.md, perf-ab-alternate-frames.md,
push-live-is-fine.md.

You are lane EF1: cut the shader link time that makes a first visit wait 11-46 s for the first picture. Worktree C:\Users\nreed\Glass-Box-shader-link, branch shader-link, launch config `shader-link`, port 5633 (npm ci is
already done). First git fetch + merge origin/main. Measure with scripts/perf-baseline.mjs (lane E1's harness; it can
A/B with --ab) before and after, interleaved, and report the numbers.

E1 found: 92-98 % of a cold first load (fresh browser profile, Windows / D3D11) is shader program linking, and one
program, the hardscape material (render/items.ts solidMaterial + GRIT / gritK), takes 10-22 s on its own.
1. gritK calls gStone in 5 branches, so the D3D compiler inlines it (with its 27-cell crack search) 5 times. Restructure
   to ONE call with rough / cracks picked first: E1 measured 10.5 s -> 2.9 s link, same picture, no steady-draw change
   (~8 lines). Prove the picture is pixel-identical (screenshot diff on every example) and re-measure.
2. Iwagumi links TWO hardscape programs (9.3 s for the second), probably a clip-plane count difference. Make them share
   one program if the picture stays identical.
3. Don't block the first picture on the remaining links: three's compileAsync (KHR_parallel_shader_compile), or draw
   without grit until its program is ready and then swap in. Nathan should not see a visible pop: if there is one,
   show him pictures and ask.
Report cold first-picture time per example (fresh profile, x3 interleaved) before and after.

Files you own: render/items.ts (solidMaterial / GRIT / gritK only), the first-picture / compile path in
render/viewer.ts. Lane EF2 is in render/lighting.ts / build.ts / store at the same time, and EF3 in src/examples and
the examples hooks in panels.ts: keep out of those. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md and update the "Efficiency review" section. When done,
preview_stop your dev server. Subagents run on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
