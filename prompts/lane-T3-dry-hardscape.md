Read HANDOFF.md first: the current-lanes table in "Parallel lanes (2026-10-13)" (the T3 row and the other running
rows) and its "Coordinator protocol" paragraph, "Hardscape surface grit", lane SG's section (baked grit tables), "Tree
frogs climb the glass", the coral seating (lane Z) and wall-cling notes. Then reference/roadmap/TankLook_Roadmap.txt
(Release 1 section 3, and Release 2 "surface anchoring": section 5 "Surface anchors" / "Pose variants"). Memory:
shared-folder-commits.md, push-live-is-fine.md.

You are lane T3: dry hardscape + surface anchors. Worktree C:\Users\nreed\Glass-Box-dry-hardscape, branch
dry-hardscape, launch config `dry-hardscape`, port 5663 (npm ci is already done). First git fetch + merge origin/main.

1. New hardscape pieces (roadmap P0/P1): cork bark flat and cork tube (back panels, shelters, climbing volumes), a rock
   ledge / slab that can sit against the glass or the 3D back wall as a shelf, a climbing branch (thin, dry, upright or
   diagonal, distinct from submerged driftwood), and a terrestrial hide (half-log / rock cave). Use the existing grit
   kinds (cork 10 exists) and SG's baked tables; don't change the GRIT shader core without asking the coordinator.
2. Surface anchors, the foundation for reptiles (roadmap Release 2): a new scene/anchors.ts that gives every surface an
   animal can sit on or cling to (floor, glass, 3D back wall, rock top, ledge, branch, cork, wood) a common query:
   nearest anchor point + normal + kind for a position. Hook the existing tree-frog / snail / wall cling and the rest
   height code onto it (no change in their behaviour: same positions within ~1 mm, tested), then let frogs PERCH on
   branches and ledges (sitting on top, gripping), which they can't today.
3. Tests: anchor queries per surface kind; tree frogs on a branch stay on it after Shuffle / save / load.
Pictures before shipping: each new piece in a dry terrarium and the paludarium; a White's tree frog perched on the new
branch and on a ledge. Wait for Nathan's yes.

Files you own: the non-plant branches of render/items.ts (new pieces' geometry; not solidMaterial / GRIT core), the
stone / wood / cave / hide entries of scene/items.ts LIBRARY, new scene/anchors.ts and its hook where cling / rest is
computed (tell the coordinator which file that hook lands in). Running at the same time: T1 (dry ground: ground build in
render/build.ts, substrate, render/scatter.ts), T2 (terrestrial plants: plant files; it may later ask to run vines along
your anchors), T4 (aquatic roster), FM (fish mesh merge: render/fish3d.ts, the animal-mesh part of render/build.ts).
Keep out of their files; merge origin/main often. No scene version bump.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check (desktop and 375 px), commit by
path only (never -a), git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main.
Add your own dated section at the top of HANDOFF.md. When done, preview_stop your dev server. Subagents run on Sonnet
only.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat; questions about how something looks
come with pictures (SendUserFile), per CLAUDE.md.
