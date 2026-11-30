Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the EF2 row) and its "Coordinator
protocol" paragraph, and the "Efficiency review" section. Then research/efficiency/E1-perf-baseline.md and
research/efficiency/E2-code-audit.md. Memory: shared-folder-commits.md, perf-ab-alternate-frames.md,
push-live-is-fine.md.

You are lane EF2: make the slow edits fast (water colour 120-170 ms, light power 33-41 ms). Worktree C:\Users\nreed\Glass-Box-edit-speed, branch edit-speed, launch config `edit-speed`, port 5643 (npm ci is
already done). First git fetch + merge origin/main. Measure with scripts/perf-baseline.mjs (lane E1's harness; it can
A/B with --ab) before and after, interleaved, and report the numbers.

E1 found: a water colour edit takes 120-170 ms because it links NEW shader programs (84 ms on iwagumi, half of it in
the frost transmission pass); a light power edit spends 33-41 ms in store listeners (not yet profiled). Other edits
have a median of 9-24 ms.
1. Water colour: make colour (and similar look-only water settings) uniforms, so an edit never creates a new program.
   Check the frost transmission pass too. Target: under ~25 ms, like the other edits.
2. Light power: profile the 33-41 ms in the store listeners and cut it.
3. E2's light-key note: scene/lightout.ts unitKey JSON.stringify ~3x per viewport per draw (via lighting.ts 147-175).
   E1 timed it under 0.1 ms, so only fix it if it falls out of the above.
Keep incrementalCheck at 0 differ and the picture identical (screenshot diff before / after on every example).

Files you own: render/lighting.ts, the water / frost rebuild path in render/build.ts (envKey etc.), the store listeners
in scene/store.ts, scene/lightout.ts. Lane EF1 is in render/items.ts solidMaterial and viewer.ts's first-picture path;
EF3 in src/examples and panels.ts examples hooks. Keep out of those. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md and update the "Efficiency review" section. When done,
preview_stop your dev server. Subagents run on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
