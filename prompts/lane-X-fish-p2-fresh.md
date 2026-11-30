Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with its current-lanes table (the X row) and the
"Coordinator protocol" paragraph, then lane S's section (top of the file: MedianFin, dorsal2, gono, pelvic ext/w, pec,
tail.cut / sword, gape / gapeDrop, rostrum, lead, eye.bulge, and its P2 notes) and "Model review sheet". Then
reference/model-anatomy-audit-v1.md, the P2 rows for your species. Memory: shared-folder-commits.md,
fish-art-not-cartoony.md.

You are lane X: anatomy audit P2, the freshwater mid-water fish. Worktree C:\Users\nreed\Glass-Box-fish-fins, branch fish-fins, launch config `fish-fins`, port 5503
(npm ci is already done). First git fetch + merge origin/main (run npm ci again if package-lock.json changed).

Species: neon, cardinal, ember, rummynose, chili, danio, cpd (+ cpd~f), cherrybarb (+ cherrybarb~f), tigerbarb, platy, molly. Fix each against its P2 row with lane S's parameters. Lane S rated these cheap (PLANS only), except neon, cardinal, chili and cpd, which are only partly cheap: do what the parameters allow and list what's left. Do them in
batches of about five.

Rules: in src/art/fishgen.ts touch ONLY your species' PLANS / her() entries. Two other lanes edit other species'
entries in the same file at the same time (lane Y: corys, oto, loach, SAE and the marine fish; lane S2: hatchet, swordtail, guppy, betta, pea puffer): fishgen.ts merges are expected, keep both sides. If you truly need a
new GENERIC parameter, add it OFF by default (every existing look unchanged; check all fingerprints on /review.html),
push it on its own small commit right away, and tell the coordinator so it can tell the other lanes. Don't change
existing generic parameters' behaviour, and keep paint.ts / fish3d.ts edits to that same off-by-default rule. No scene
version bump.

For each batch, show Nathan before/after sheets on /review.html (all four views, both lights) and wait for his yes
before pushing. Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Record ONLY your own models:
restart the dev server after merging origin/main and before pressing Record (it reads the build number at start-up),
then check build number = commit count, and that every other model's fingerprint is unchanged. Subagents run on
Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when each batch is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
