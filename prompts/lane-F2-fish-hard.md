Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with its current-lanes table (the F2 row) and the
"Coordinator protocol" paragraph, then lane S's section (MedianFin, dorsal2, gono, pelvic ext/w, pec, tail.cut / sword,
gape / gapeDrop, rostrum, lead, eye.bulge, and its P2 notes), lane S2, lane Y, and "Model review sheet". Then
reference/model-anatomy-audit-v1.md: the P2 rows for Fancy goldfish, Kuhli loach and Harlequin rasbora, and the P1
row for Oscar. Memory: shared-folder-commits.md, fish-art-not-cartoony.md.

You are lane F2: the fish that need new shapes, not just parameters (Nathan 2026-10-14: "start them"). Worktree
C:\Users\nreed\Glass-Box-fish-hard, branch fish-hard, launch config `fish-hard`, port 5573 (npm ci is already done).
First git fetch + merge origin/main.

Models, in this order:
1. Goldfish (`goldfish`): make it a FANTAIL (Nathan's pick). Egg-shaped body, a paired double caudal that clearly
   splits and spreads sideways when seen from above, larger paired fins. Probably needs a generic "double caudal"
   option.
2. Kuhli loach (`kuhli`): blunter loach head, fine cylindrical barbels (not thick triangles), subtle volume changes from
   head to trunk to tail. Straight review pose is fine.
3. Harlequin rasbora (`harlequin`): deeper shoulder and slender peduncle (rhomboid profile), and the black marking
   reshaped into a triangular rear-body wedge, not a bean.
4. Oscar (`oscar`): the big jaw, heavy cheeks and opercular (gill-cover) bulk. Lane S noted it needs head geometry.
   If the head geometry works, say which other fish it could help (lane Y listed cory scutes / panda mask, loach and
   SAE heads, marine gill covers / cheeks as not done); don't do them here.
5. Lane X's generic leftovers, if cheap once 1-4 are done: a rounded nose tip option (geometry() bodyPts always makes
   a sharp corner, so neon / cardinal / chili / cpd snouts stay pointed), a MedianFin taper from high in front to low at
   the rear (characin dorsals), and a male gonopodium look for platy and molly. Off by default; then apply them to those
   species with Nathan's yes on the sheets.

Rules: in src/art/fishgen.ts touch your four species' PLANS / her() entries. New GENERIC options (double caudal,
barbels, head geometry, marking shape) go in fishgen.ts / render/fish3d.ts / art/paint.ts OFF by default: every existing
look stays identical (check all fingerprints on /review.html). Push each new option on its own small commit, and tell
the coordinator. Lane X is editing other species' PLANS entries in fishgen.ts at the same time: merges are expected, keep
both sides. If a species needs a whole new body template, show Nathan pictures and ask before building it. No scene
version bump.

For each model, show Nathan before/after sheets on /review.html (all four views, both lights) and wait for his yes
before pushing. Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Record ONLY your own models:
restart the dev server after merging origin/main and before pressing Record (it reads the build number at start-up),
then check build number = commit count. Subagents run on Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when each model is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
