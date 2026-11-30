Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with the lane R line and the "Coordinator protocol"
paragraph, the lane L and lane O sections (snail shell builder, herps P1), and "Model review sheet". Then
reference/model-anatomy-audit-v1.md, the P2 rows for the axolotl and the zebra nerite snail. Memory:
shared-folder-commits.md.

You are lane R, anatomy audit P2 for the two models that aren't fish. Worktree C:\Users\nreed\Glass-Box-p2-small, branch
p2-small, launch config `p2-small`, port 5493 (npm ci is already done).

Work:
1. Axolotl (`axolotl`): keep the three pairs of gill branches, but make them soft and feathery with fine filaments,
   not rigid combs with repeated teeth. Refine the trunk volume, and make the dorsal fin run continuously into the tail
   fin.
2. Zebra nerite (`nerite`): lane L already gave it a low spire, a shorter foot and a head. Check what the audit row
   still asks for: a cleaner shell edge and spiral, a cleaner aperture, less exposed foot, and a distinct head joined to
   the opening. Fix only what is still visible on the sheet.

Files: you own src/art/herps.ts, src/render/herp3d.ts, src/art/snails.ts and src/render/snail3d.ts. Lanes L and O are
done; keep the other snails, the hermit crab and the frogs exactly as they are (check their sheets are unchanged).
Lane S will be in fishgen.ts / paint.ts / fish3d.ts: don't touch them. No scene version bump.

Before pushing, show Nathan before/after sheets on /review.html (all four views, both lights) and wait for his yes.
Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Model changes are recorded on /review.html:
restart the dev server after merging origin/main and before pressing Record (it reads the build number at start-up),
then check build number = commit count. Subagents run on Sonnet only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
