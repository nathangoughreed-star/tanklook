Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with the lane S line and the "Coordinator protocol"
paragraph, lane C (marine fish, PLANS), lane D's review fixes (R2 + R3, just landed), and "Model review sheet". Then
reference/model-anatomy-audit-v1.md: the P1 table (the 20 fish species) and "Systemic model-generation hypotheses".
Memory: shared-folder-commits.md, fish-art-not-cartoony.md.

You are lane S, anatomy audit P1 for the fish. Worktree C:\Users\nreed\Glass-Box-fish-fins, branch fish-fins, launch
config `fish-fins`, port 5503 (npm ci is already done). First git fetch + merge origin/main: lane D's R2 + R3 changed
these files, and you build on them.

The 20 species (29 models with the ~f variants): hatchetfish, swordtail, guppy, betta, dwarf / honey / pearl gourami,
German blue ram, Bolivian ram, kribensis, angelfish, discus, oscar, bristlenose, pea puffer, firefish, banggai,
watchman goby, yellow tang, coral beauty.

Work, in this order:
1. Fin structure first, once, for every fish. The audit's main finding: fins vary in outline, not in structure, so
   median fins come out as rear rounded paddles. In the fish plans, make these separate parameters: fin count (one or
   two dorsals), where each fin starts, how long its base runs along the body, a spiny front part vs a soft rear part,
   and trailing / extended rays. Also pelvic size and sex-specific anatomy (gonopodium, male extensions). Existing fish
   that aren't on the list must come out the same: check a sample of their sheets.
2. Then the species, in batches of about five, each against its audit row. Head and mouth shape (upturned jaws, the
   tang's snout, the oscar's jaw and cheek) goes with its species.
3. Write down which P2 fish rows (reference/model-anatomy-audit-v1.md, P2) the new parameters make cheap, for a later
   lane. Don't do them here.
4. Optional, only if cheap: lane M's shrimp no longer use shrimpMarksCanvas or fish3d's p.glass branch. Check nothing
   else does, then prune them.

For each batch, show Nathan before/after sheets on /review.html (all four views, both lights) and wait for his yes.
Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Model changes are recorded on /review.html:
restart the dev server after merging origin/main and before pressing Record (it reads the build number at start-up),
then check build number = commit count. Push each approved batch, so work lands as it goes. Subagents run on Sonnet
only. Before fanning out more than 3, measure one and tell Nathan the cost.

Files: you own src/art/fishgen.ts, src/art/paint.ts and src/render/fish3d.ts. Shrimp are in render/shrimp3d.ts /
art/shrimps.ts (lane M, done): don't change them. Lane R is in herps / snails files. A one-line hook elsewhere (for
example render/build.ts) is fine; name it in your HANDOFF section. No scene version bump. If a species looks like it
needs a different body template rather than new fin parameters, ask Nathan before building one.

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when each batch is pushed to main and when you are done, send_message to the coordinator,
session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the commit hash, what landed, what's still
open, and which files are now free. Questions for Nathan stay in your own chat.
