Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with the lane P line and the "Coordinator protocol"
paragraph, and the final check's section near the top. Then C:\Users\nreed\Glass Box\shots\final\FINAL.md (the main
checkout only, since shots/ is gitignored), the "Open items" table rows 1-6, with their shots. Memory:
shared-folder-commits.md.

You are lane P, the last polish before showing Glass Box to other people. Worktree C:\Users\nreed\Glass-Box-final-fixes,
branch final-fixes, launch config `final-fixes`, port 5473 (npm ci is already done).

Fix FINAL.md items 1-6:
1. S2: status messages can't be seen once the panel is scrolled (#status is at the top; in Animals it is off-screen,
   so "at most 500 animals" and "already in the stocking list" never show). Make them visible wherever the user is,
   e.g. a status line pinned to the panel's bottom or a short toast. Show Nathan the choice in pictures before building
   it, if it isn't obvious.
2. S2: on a phone (375 px), the split B tab still covers the right 11 px of Redo.
3. S3: touch targets under (pointer: coarse): sliders 32 px, checkboxes 22, colour inputs 32x26, section summaries 35.
   Bring them to about 40 px without making the desktop layout bigger.
4. S3: ticking Custom terrain turns point editing on, but the button still reads "Edit points" and the eye map doesn't
   step aside until the next sync (ui/panels.ts terOn handler).
5. S3: after lowering the water and raising it again, fish keep their x but stay low, because heights clamped at the
   low level get scaled back up from the clamped value (scene/water.ts setWaterLevel). Keep #1 (x kept) working; add a
   test for lower-then-raise.
6. After Saltwater > Reef starter > back to Freshwater, the Start from select still holds "reef" (option hidden).
   That's lane I's hook in panels.ts render(); lane I is done, so it's yours.
Not yours: item 7 (live-rock move 59-66 ms) is a watch item, and 8-9 are by design.

Files: you own src/style.css, index.html, src/ui/panels.ts and src/scene/water.ts. Lane N (share links) is adding a
Share control in panels.ts / index.html and a hook in src/main.ts, and lane Q (AR view) one AR button in index.html /
src/ui: leave their lines alone, and merge origin/main often.
No scene version bump.

Check every fix in the browser at desktop and phone width (375 x 812, touch). Send Nathan before/after shots for 1-4
(SendUserFile, cropped, the control marked) and wait for his yes before pushing. Subagents run on Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md, and mark items 1-6 done in FINAL.md. When done, preview_stop your dev server.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
