Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the G1 row and the other running
rows) and its "Coordinator protocol" paragraph, lane T3's section (scene/anchors.ts: point / normal / kind / limb,
perch poses, limbPaths), lane O and lane R (herps.ts / herp3d.ts: the frog, newt and axolotl builders), lane M (the
shrimp builder: how a new body plan was built from scratch), "Tree frogs climb the glass" and "Model review sheet".
Then reference/roadmap/TankLook_Roadmap.txt sections 4-5 (first terrestrial animals; poses and anchors are core, not
polish). Memory: shared-folder-commits.md, fish-art-not-cartoony.md, push-live-is-fine.md.

You are lane G1: the crested gecko and a reusable lizard body plan (roadmap Release 2). Worktree
C:\Users\nreed\Glass-Box-gecko, branch gecko, launch config `gecko`, port 5663 (npm ci is already done). First git
fetch + merge origin/main.

1. A lizard body-plan builder (new render/lizard3d.ts + its data), not an adapted frog or fish: head with a distinct
   jaw and eyes (crested gecko: crests / "eyelashes" above the eyes, lidless eyes), neck, trunk, four limbs with real
   joint chains (shoulder / elbow / wrist, hip / knee / ankle), toe pads (lamellae) that grip, and a tail (crested
   gecko: prehensile, tip pad). Parameterize it so the leopard gecko (ground stance, thick tail, no toe pads) and later
   lizards reuse it.
2. Crested gecko (Correlophus ciliatus, ~20 cm TL incl. tail; terrestrial category, cat 'reptile', not aquatic; AqAdvisor
   doesn't apply): species data, a look or two (e.g. harlequin / flame), and poses on T3's anchors: clinging to glass /
   the 3D wall (head up or down), perched on a branch or ledge gripping it, resting on cork. Shuffle places it on
   anchors, never floating or underwater. If time allows in the same lane: the leopard gecko on the floor with a proper
   ground-contact stance (roadmap's benchmark: a 20-gal-long leopard gecko terrarium).
3. Tests: poses stay on their anchor through save / load / Shuffle; no part clips into the glass or the perch.
Sheets on /review.html (all four views, both lights) and pictures of each pose in a dry terrarium (with T1's ground if
it has landed) before shipping; wait for Nathan's yes. Record only your own models (restart the dev server after
merging main, before pressing Record; build number = commit count). Questions about a model come with pictures
(SendUserFile), per CLAUDE.md.

Files you own: new render/lizard3d.ts (+ data), the hooks it needs in art/herps.ts / render/herp3d.ts and in the
animal() pose choice in render/build.ts, the gecko entries in data/species.json (lane T4 also edits species.json and
aqadvisor.json for corals right now: add only your entries, merges expected, keep both sides). scene/anchors.ts is T3's
(done): use its API; if you need to change it, tell the coordinator. Running at the same time: T1 (dry ground: the
ground build in render/build.ts, substrate, render/scatter.ts), T2 (vines on branches via anchors: plant files), T4
(corals: render/coral3d.ts, coral entries). Keep out of their files; merge origin/main often. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
