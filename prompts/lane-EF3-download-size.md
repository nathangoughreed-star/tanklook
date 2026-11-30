Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the EF3 row) and its "Coordinator
protocol" paragraph, and the "Efficiency review" section. Then research/efficiency/E1-perf-baseline.md and
research/efficiency/E2-code-audit.md. Memory: shared-folder-commits.md, perf-ab-alternate-frames.md,
push-live-is-fine.md.

You are lane EF3: shrink the first download. Worktree C:\Users\nreed\Glass-Box-download-size, branch download-size, launch config `download-size`, port 5653 (npm ci is
already done). First git fetch + merge origin/main. Measure with scripts/perf-baseline.mjs (lane E1's harness; it can
A/B with --ab) before and after, interleaved, and report the numbers.

E2 / E1 found: the six examples are 240 of main's 426 kB, and dist/ also ships 4.8 MB of model-sheet JPEGs
(public/model-sheets, for review.html).
1. Load the examples on demand (dynamic import when the start menu or Open dialog needs them; the thumbnails can stay
   as small images). Target ~100 kB gzip off the first load. The start menu must still show its six cards at once
   (thumbnails first, the scene when clicked) with no visible delay; share links and opening a file are unaffected.
2. Model sheets: keep them out of the APP's first load / build without breaking review.html (e.g. review.html loads
   them lazily, or they're published separately). Lane SF owns vite.config.ts and scripts/build-single.mjs right now:
   do the code side first, and ask the coordinator before touching vite.config.ts.
3. Report: main bundle size and gzip, first-load bytes, and dist/ size before and after.

Files you own: src/examples/index.ts and the examples hooks in ui/panels.ts / index.html (start menu, Open dialog),
review.html's sheet loading. Lane EF1 is in render/items.ts / viewer.ts, EF2 in lighting.ts / build.ts / store, SF in
vite.config.ts / build-single.mjs. Keep out of those. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md and update the "Efficiency review" section. When done,
preview_stop your dev server. Subagents run on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
