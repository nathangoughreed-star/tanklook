Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the SF row) and its "Coordinator
protocol" paragraph, the "Model review sheet" section (review.html, d67ac73) and the "Efficiency review" section.
Memory: shared-folder-commits.md, push-live-is-fine.md.

You are lane SF: the single-file build is broken. Worktree C:\Users\nreed\Glass-Box-single-fix, branch single-fix
(npm ci is already done). First git fetch + merge origin/main.

Lane E2 (code audit) found: dist-single/tanklook.html has been BROKEN since d67ac73. Adding the review.html entry made
Vite split three.js and the render code into shared chunks, and scripts/build-single.mjs only inlines the main entry,
which still imports ./three.module-*.js. So the zero-install single file (the thing coworkers / visitors open with no
server) fails to load.

Do:
1. Reproduce: npm run build:single, open dist-single/tanklook.html directly from disk in the browser pane, confirm the
   failure (console error) and note it.
2. Fix it so the single file is fully self-contained again while review.html keeps working in the normal build. For
   example: build the single file from its own Vite pass with only the main entry (no review.html, inlineDynamicImports
   / manualChunks off), or make the inliner follow and inline every chunk the entry imports. Pick the simpler, more
   robust one and say why.
   Also lane GR4's plant prebuild worker (render/plantWorker.ts, built as its own chunk assets/plantWorker-*.js,
   381 kB): from disk the single file can't load it and falls back to no prebuild (cold first drags). Inline it too
   (e.g. Vite `?worker&inline`, or a Blob URL from the inlined source) so the single file gets warm drags.
3. Guard it: add a check (a test or a step in build-single.mjs) that fails if the single file references any external
   ./*.js chunk, so this can't silently break again.
4. Verify: open the rebuilt single file from disk: start menu, an example, 3D, a model, AR button hidden on desktop,
   no console errors; desktop and 375 px. Check that the normal build and /review.html still work.

Files you own: vite.config.ts, scripts/build-single.mjs, the new guard. No src/ changes unless the fix truly needs one
(tell the coordinator first). Lane E1 (perf baseline) times the production single-file build: tell it via the
coordinator when your fix lands so it can re-run that part.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + the single-file check, commit by path only
(never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own
dated section at the top of HANDOFF.md. When done, preview_stop any server you started. Subagents run on Sonnet only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
