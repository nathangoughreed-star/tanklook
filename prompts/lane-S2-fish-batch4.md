Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with its current-lanes table (the S2 row) and the
"Coordinator protocol" paragraph, then lane S's section (top of the file: MedianFin, gono, pelvic ext/w, pec, tail.cut,
gape) and "Model review sheet". Then reference/model-anatomy-audit-v1.md, the P1 rows for hatchetfish, swordtail,
guppy, betta and pea puffer. Memory: shared-folder-commits.md, fish-art-not-cartoony.md.

You are lane S2: fish batch 4, split off from lane S (session local_b5a88177-59eb-444c-a739-87538eb980fa, which keeps
batches 2-3 and owns the fin machinery). Worktree C:\Users\nreed\Glass-Box-fish-fins-b4, branch fish-fins-b4, launch
config `fish-fins-b4`, port 5513 (npm ci is already done). First git fetch + merge origin/main: it must include lane
S's batch 2 push (gape and the batch 2 fins). If it doesn't yet, wait and ask the coordinator.

Models: hatchet, swordtail + swordtail~f, guppy + guppy~f, betta + betta~f, peapuffer + peapuffer~f. Fix each against
its audit row using lane S's parameters: the hatchetfish's big raised pectorals and long anal base; the swordtail's long
tapering sword (male only) and gonopodium, longer bodies, upturned mouth; the guppy's gonopodium, a natural female tail
fan, upturned jaws; the betta's anal fin starting further forward, pointed paired pelvics, upturned jaw (keep lane D's
R3 drape and the male / female fin lengths); the pea puffer's skin instead of scale pattern, eyes with volume, a small
beak mouth.

Hard rules from lane S: in src/art/fishgen.ts touch ONLY these species' PLANS / her() entries. No changes to MedianFin,
medianPts, gonoPts, tailPts or pairedFins, and none to src/art/paint.ts or src/render/fish3d.ts. If you need a new
generic parameter (for example a longer sword tail shape, or pea puffer skin), ask lane S with send_message to its
session id above, and it adds it. Exception: the pea puffer's skin may need a paint.ts change; ask lane S first. No
scene version bump.

Show Nathan before/after sheets on /review.html (all four views, both lights) and wait for his yes before pushing.
Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Record ONLY your own models on /review.html:
restart the dev server after merging origin/main and before pressing Record (it reads the build number at start-up),
then check build number = commit count. Check the other fish's fingerprints are unchanged. Subagents run on Sonnet
only.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. fishgen.ts merges
with lane S are expected: keep both sides. Add your own dated section at the top of HANDOFF.md. When done,
preview_stop your dev server.

Coordinator protocol: when your work is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
