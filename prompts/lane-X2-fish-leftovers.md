Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with its current-lanes table (the X2 row) and the
"Coordinator protocol" paragraph, then the lane sections for S, S2, X and F2 (fin parameters: MedianFin, dorsal2, gono,
pelvic ext/w, pec, tail.cut / sword / split, gape / gapeDrop, rostrum, lead, eye.bulge, noseCap, barbelR) and "Model
review sheet". Memory: shared-folder-commits.md, fish-art-not-cartoony.md.

You are lane X2: the fish leftovers from lanes X and F2. Worktree C:\Users\nreed\Glass-Box-fish-x2, branch fish-x2,
launch config `fish-x2`, port 5583 (npm ci is already done). First git fetch + merge origin/main. No other lane is in
the fish files right now.

Work, in this order:
1. Rounded snouts: apply F2's Plan.noseCap to neon, cardinal, chili and cpd (+ cpd~f), whose snouts lane X left
   slightly pointed. PLANS entries only.
2. Characin dorsal taper: a MedianFin option so a dorsal can run from high in front to low at the rear (OFF by default,
   every other look unchanged). Apply it to the tetras that need it (neon, cardinal, ember, rummynose; check their
   audit rows).
3. Male platy and molly: give them a gonopodium using lane S's `gono`. They have no male variant today: if that means
   adding `platy~m` / `molly~m` looks or a sex switch, show Nathan pictures and ask before adding variants.
4. Fantail goldfish: the doubled anal fin (lane F2 left it open), alongside F2's tail.split.
Out of scope: head geometry (cheeks, jaws, cory scutes); Nathan rejected it in lane F2.

New generic options go OFF by default, each on its own small commit, with every existing fingerprint unchanged on
/review.html. No scene version bump.

For each step, show Nathan before/after sheets on /review.html (all four views, both lights) and wait for his yes
before pushing. Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Record ONLY your own models:
restart the dev server after merging origin/main and before pressing Record (it reads the build number at start-up),
then check build number = commit count. Subagents run on Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when each step is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
