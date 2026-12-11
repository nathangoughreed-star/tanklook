# FC1: fix completeness of live R302/R312 fixes (Sprint 2, R351), 2026-12-11

Base: origin/main build 5361 (6d39da5a0). Lane FC1, run by Coordinator 39. Test file: `test/fc1-fix-completeness.test.ts` (15 tests: 7 pass, 8 are `it.fails` known gaps; the suite stays green).
Run: `npx vitest run test/fc1-fix-completeness.test.ts`; `npm run build` (tsc over src and test + vite) passes.

## What was asked vs done
Asked: pick 5-8 live fixes, map every entry point of each original finding, check the fix reaches each, turn each gap into a durable failing test plus a one-line fix brief; do not fix gaps.
Done: 8 fixes mapped by reading `src/` (grep for every writer / caller), 5 gaps proven by tests that fail at the intended assertion (each `it.fails` was also run as a plain `it` and its failure message read), 3 claims refuted or narrowed. No gap was fixed.

## Fix x entry point table

| Fix (SHA) | Original acceptance | Entry points found | Reached | Evidence |
|---|---|---|---|---|
| R349/R344 gear sync (QA15 28c8cd8cd, QA17 79f3f129d) | After Discover Apply `brief.project.gear.*.use` names the part on the design; unit `owned` = item in owned list (R349 row) | `applyProposal` (proposal.ts:87); `applyCard` (discover/logic.ts:143, from shell/discover.tsx:93); preview Apply (discover/logic.ts:315 -> applyProposal); A/B `acceptPlan` (ab/logic.ts:227); `projectStart.ts:53`; `rulesSwitch.ts:36`; assistant `runCommands` (execute.ts:92 -> applyProposal) | yes for a plain gear change (all go through the reconcile); NO when the change is a kit tank (gap G1) | `fc1` G1 x3 |
| (same) assistant path | "`execute.ts:88` writes the tank with no gear reconcile" (C38) | execute.ts:88 is only a scratch clone for `kitViolations`; the real write is `applyProposal` at :92, which reconciles | claim refuted for plain presets (test "REACHED: the assistant reaches the reconcile"); the real gap is G1 | fc1 |
| R346 owned flag (QA13 0793a40f5) | Equipment "I own it" on a filter: row "Owned - $0", header and cost lines drop | Equipment screen `setOwned`/`useItem` (equipment.tsx:50 -> equipment.ts:322/333); Guided "What you have" sheet `applyOwned` (guided/equipmentStep.ts:38, ownedGear.ts:194) | Equipment yes; Guided sheet NO (G4) | fc1 G4, G4b |
| R336/R341 lock validator (QA2 2a16f9b05, 7debe8eda; QA5 56bbb5cf7) | Must-use light/filter/heater cannot change through a proposal when an unrelated scene lock exists; lock intent not changed | `checkProposal` (all apply paths), `lockConflicts`/`reEvaluate` (ab/logic.ts:174, proposalHistory.ts:188), `pairGen.ts:443` (lockViolations default merges), `applyCard` | yes for direct gear changes (tests: applyProposal, applyCard, assistant preset); NO when the change arrives as a kit tank (G3) | fc1 G3 x2 |
| R337 tank product kept (QA2 2a7b6cd3a) | plants-only / whole-tank Apply on a Kept catalogue tank keeps product, kit, custom-tank identity | every producer goes through `confine` (discover.ts:227, pairGen.ts:142/213/468, combine.ts:29, projectStart.ts:64) | yes by code reading; existing `qa2-tank-product.test.ts` covers propose, nextCandidates, finishSetup | not re-run here beyond reading |
| R335 recovery copy (QA1 d13268c06) | recovery bytes survive failed saves and reload; only the consumed copy cleared after a confirmed write; Discard works; no stale-tab overwrite; newer third-tab copy not deleted | the only writer of the autosave slot is `attachAutosave` (autosave.ts); the legacy writer `ui/panels.ts:2430` is in `attachPanels`, which nothing calls (dead) | yes; `saveSafety.test.ts` "QA-001" block (8 cases) | read, not re-run |
| R340 library race (QA4 7b5911080) | a concurrent save in another tab never drops an index entry | all index writers are in `library.ts`; saveToLib callers: `saveHere` (files.ts:73), `addOpenedToLibrary` (files.ts:97) | yes; `libraryRace.test.ts` covers saveHere; fc1 adds addOpenedToLibrary under interleave (passes) | fc1 R340 |
| R345 delete truthfulness (QA11 fbb87e01b) | delete reports truth, keeps current id on failure | callers of `deleteSaved`: `shell/files.tsx:142` (live), `ui/panels.ts:402` (dead); `deleteFromLib` has no other caller | yes; known residual (delete vs concurrent save race, Web Locks) is a proposal in the QA4/QA11 writeups, not a gap | read |
| R348b cost lines = header (QA15 28c8cd8cd) | each line equals what the header adds (`setupOf`) | `shell/logic/checks.ts:170-175` fixed; other per-line figures: `scene/plan.ts:171` (printed plan rows), `ui/ownedGear.ts:168`, `scene/equipPlan.ts:48`, `demand/fit.ts:31` (internal ordering only, caller is dead panels.ts) | checks.ts yes; printed plan NO (G5, cause probable not proven) | fc1 G5 |

## Gaps (each has an `it.fails` in `test/fc1-fix-completeness.test.ts`)
- **G1 kit tank leaves the gear model stale** (applyProposal, applyCard, assistant `set_tank_preset` with a kit product such as `n_flex_9gal`). Cause: `reconcileGearAfterApply` runs on the pre-hold tank; `Store.update` then runs `holdIntegrated` (store.ts:320, integrated.ts:104), which lays the kit's generic filter/heater/light on the design, so the model still says `aquaclear-20` (owned) while the design holds the kit's filter and the unit lost its owned flag. Brief: run the reconcile after the kit hold (apply `holdIntegrated` to `c.after` inside applyProposal/applyCard before `reconcileGearAfterApply`, or call reconcile from the store after hold).
- **G3 kit tank changes a Must-use item** (same entry points, filter with a model lock). `checkProposal` sees only the delta (tank, product, integrated), not the gear the kit adds later, so the lock check passes and the kept filter becomes generic. Brief: in `checkProposal`, hold the kit on `after` (holdIntegrated) before `lockViolations`, so the Must-use change is refused.
- **G4 Guided "What you have" sheet** writes unit flags only. After the Equipment screen has created the gear model, the sheet's owned/in-use item is not in the model (G4), and the next Equipment tap in that category silently un-owns it (G4b, cost rises with no message). Brief: after `applyOwned`, set the model's owned/use for light/heater/filter (setOwned/useItem), or make `syncOwnedFlag` not clear a flag whose product is not the model's `use`.
- **G5 printed plan rows vs its own total** (probable): fixture 36x18x16 in planted tank, rows sum $1,385 vs `setupUsd` $1,454 (ratio 1.0498, about the store price level); `plan.ts:171` uses `mean3` where the total uses `setupOf`. Cause not proven beyond the ratio (priceScape sale pricing and skipped rows could also contribute). Brief: use `setupOf(r)` in plan.ts rows, then re-test.

## C38 open question: applyCard lacks `dropHeld` and `effTank`
`effTank`/`dropHeld` exist only for PS1 "held" locks (A/B "Keep for Discovery": a lock carrying a piece or value the design does not have yet; created only in `ui/ab/logic.ts:119-133,154`). Test "C38 open question" pins the difference: with no held lock the two paths behave identically; with a held-piece lock a gear-only proposal is refused against `effTank` (applyProposal) and accepted against the bare design (applyCard), and applyCard leaves `held` on the lock. No test or user-visible case I could build shows harm (Discover cards are generated from `effTank`, discover/logic.ts:291, so they already contain held values). Verdict: not needed for any case proven; it is a behavior difference that only exists after an A/B Keep-for-Discovery followed by a Discover card Apply. Not validated in a browser.

## Items still being implemented elsewhere (not gaps)
None found tied to a candidate SHA in `research/requests.md` for these fixes. Proposals, not started: R347 (recovery copy after the edited retry), R348a (preview header label), multi-slot recovery, Web Locks for library saves.

## Raw data
No benchmark data. Evidence is the test file above plus probe observations (assistant `set_tank_preset` over the first 400 catalogue models: 146 accepted, 14 changed the design's lid or gear; of the changes I printed, `n_flex_9gal` and `n_flex_15gal` turn filter/heater generic while `gear.filter.use` stays `aquaclear-20`; I did not print all 14, so how many are kits is not counted). The probe script was not kept; G1 tests reproduce it.

## What was NOT validated
No browser run (no live repro of G1/G3/G4/G5; the tests use the real Store and real engine, not the DOM). Did not re-run the existing QA1/QA2/QA4/QA11/QA15/QA17 test files. R337, R335, R340/R345 conclusions are from code reading plus existing tests. The G5 cause is probable only. Did not check the Equipment screen UI text for G4.

## Open questions for ChatGPT
1. Is a Must-use filter meant to survive a kit-tank swap (G3), or does a kit deliberately override gear (the 2026-10-26 kit-holds-gear decision)? The expected behavior in the G3 test is "refused, or the kept item stays".
2. G4: which side is the source of truth after the Guided sheet, the unit flag or the model?

## Queue and status
Entry: see commit on branch `fc1` (queue name in the lane report). Status: queued, not yet merged at time of writing.
