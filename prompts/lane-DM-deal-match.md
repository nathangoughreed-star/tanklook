You are lane DM (deal match: "a bundle close to your build, as Tank B"). Worktree ../Glass-Box-dealmatch, branch dealmatch.
If the worktree does not exist, create it: git worktree add ../Glass-Box-dealmatch -b dealmatch origin/main, npm ci, and a
.claude/launch.json entry on the next free port (sweep listening ports 5170-5990 first). Fast-forward to origin/main first.
Coordinator: session local_408aa124-ce91-4651-abaf-a221f0ceac82 ("Lanes coordinator 4"). Message it (send_message) when work is
pushed, when you are done, and with any question about file ownership. Run on Opus for the design, Sonnet subagents only.

Nathan 2026-10-19 (his words): "if you are making a tank that happens to use tech similar to one that we found parts for on sale or
especially in a bundle, it would suggest that to you, with what changes would have to be made, how much you would save vs your
current build and then show it to you (using the B tank comparison feature), then if you like it you can simply make the new B tank
Bundle tank your main one."

What exists (read before designing):
- src/data/deals.ts + deals.json: Deal rows (tank size/dims, kit, includes, light/filter/heater spec, price, saleEnds, asOf, est).
  dealsFor() matches by gallons only (tight tolerance); dealAsKit() turns a deal into the engine's kit option.
- src/demand/deals.ts dealOffers(): saving vs. buying the parts, for deals the SAME size as the build. Shown as two lines in
  src/ui/demandPanel.ts renderDeals().
- src/demand/dealscene.ts sceneFromDeal(): a fresh scene from a deal (tank, stand, lid, kit light). src/demand/pinned.ts: the deal
  a scene is priced as.
- Tank B: store.splitTank() copies A into B; store.closeTank(0) closes A so B becomes the single tank (that is "make B my main
  tank" already); src/ui/diff.ts tankDiff() lists the settings that differ between A and B.

Work unit:
1. Same tank size only (Nathan 2026-10-19: "don't suggest it if it requires a tank size change. Only if you have the same tank
   size and like different heater/filter/light/stand setup"). Use dealsFor()'s existing size tolerance; never offer a different
   tank size. What may differ is the gear: heater, filter, light, lid, stand. A deal is a candidate when its gear is the same or
   better for this build's livestock and plants (use the existing gates: light needs, stocking, the demand engine). Rank by saving
   against the CURRENT build's setup cost, bundles ahead of single-part sales at equal saving. New module src/demand/dealmatch.ts +
   test/dealmatch.test.ts (include a test that a different-size deal is never offered). Build on dealOffers() rather than beside it.
2. The offer: "A bundle close to your build: <retailer name>, saves about $X. Changes: light <a> -> <b>, filter <c> -> <d>, stand added, ..."
   Changes are computed (tankDiff on the B scene), in plain words, at most ~4 lines, guesses flagged with dealGuesses(). Do not
   suggest a deal whose changes break a gate (fish no longer fit, plants lose their light): drop it, or say what it breaks.
3. "Show it as Tank B": build B from the CURRENT tank with the deal's parts swapped in (same tank; light/lid/stand/filter/heater from the
   deal; livestock, plants and hardscape carried over unchanged), split, and price B as the deal (pinned to tank 1, not
   the whole scene: pinned.ts is per scene today, so extend it per tank, saved with the scene only if cheap). The existing compare view
   shows the difference; the demand panel shows A and B costs.
4. "Make this my tank": one button on B that runs closeTank(0) and keeps the deal pinned. Undo brings A back.
5. Where it shows: one line in the demand panel deals area (only when the best match saves > a small threshold, e.g. $10 and 5 %),
   never a popup. Does not nag: dismissed matches stay dismissed for that scene.

Pictures before shipping (SendUserFile, per Nathan's rule: cropped, the new UI marked): the offer line on a real build, the A/B view
after "Show as Tank B", and B as the single tank after "Make this my tank". Wait for Nathan's verdict.

Files: you own src/demand/dealmatch.ts, test/dealmatch.test.ts, small additions to src/demand/pinned.ts and src/data/deals.ts
(new exports only). src/ui/demandPanel.ts and src/demand/* are owned by lane DS while it is open: ask the coordinator before
editing them; if DS is still open, put your UI in a new src/ui/dealMatch.ts and add only a one-line hook to demandPanel.ts after
the coordinator clears it. src/scene/store.ts: new methods only, no changes to splitTank/closeTank. No scene version bump without
asking Nathan.

Ship per the lane rules: git fetch + merge origin/main, tsc + the tests you touched (the suite has a 120 s timeout, ~90 s), commit
by path only (never -a), git push origin HEAD:main. Do NOT use git stash (shared across worktrees). The main checkout holds other
chats' uncommitted edits: never commit, pull, reset or stash there. Model changes are recorded on /review.html. When done,
preview_stop your dev servers and tell the coordinator which files are free.
