Read HANDOFF.md first: the "Parallel lanes (2026-10-13)" section with the lane O line and the "Coordinator protocol"
paragraph, the "Lanes L + M" section, lane D's review-fix notes (R1 frogs), and "Model review sheet". Then
reference/model-anatomy-audit-v1.md, the P1 rows for the hermit crab, dart frog, White's tree frog, fire-bellied toad
and fire-bellied newt. Memory: shared-folder-commits.md.

You are lane O, anatomy audit P1 for the non-fish animals. Worktree C:\Users\nreed\Glass-Box-herps, branch herps-p1,
launch config `herps`, port 5463 (npm ci is already done).

Work, in this order:
1. Hermit crab (`hermit`): lane L's new closed shell is on main, or about to be. Put the abdomen inside the shell's
   aperture, not outside it like a straight connector. Give the claws real palms with opposing fingers, and the legs
   jointed segments.
2. Fire-bellied newt (`firenewt`): a broader trunk and a rounded head that reads as a head. The tail should be a
   flattened swimming tail with a full side profile, not a needle.
3. Frogs (`dartfrog`, `treefrog`, `firetoad`): lane D's R1 already did the thighs and eyes; don't redo them. Do what's
   left: articulated feet with toe discs (dart and tree frog), webbed hind feet and restrained raised warts (toad),
   a broader distinct head on the tree frog, and a shorter, broader body on the toad.

Files: you own src/art/herps.ts and src/render/herp3d.ts. The hermit shell comes from shellMesh in lane L's
art/snails.ts / render/snail3d.ts. Don't edit those; place the body from herps.ts. If you truly need a hook there,
ask the coordinator first. Lane D still holds fishgen.ts / paint.ts / fish3d.ts for R2 + R3; don't touch them. No scene
version bump.

Before pushing, show Nathan before/after sheets for each animal on /review.html (all four views, both lights) and
wait for his yes. Questions about a model come with pictures (SendUserFile), per CLAUDE.md. Subagents run on Sonnet
only. Model changes are recorded on /review.html (press Record, check build number = commit count).

Ship per the lane rules: git fetch + merge origin/main, tsc + tests + browser check, commit by path only (never -a),
git push origin HEAD:main, then git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main. Add your own dated
section at the top of HANDOFF.md. When done, preview_stop your dev server.

Coordinator protocol: when your work is pushed to main, when you are done, and at any milestone that frees files,
send_message to the coordinator, session local_d0390f66-339c-4fa1-ab38-43e9c2a35958 ("Lanes coordinator 2"): the
commit hash, what landed, what's still open, and which files are now free. Questions for Nathan stay in your own chat.
