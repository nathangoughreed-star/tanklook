# QA19: owned flag and kit-swap fixes (R351, Sprint 2), 2026-12-11

## Asked vs done
Fix the two defects FC1/CH2 pinned (owned flag lost on a "Not sure" answer; kit tank swap leaves the gear model stale and beats a Must-use lock) and characterize the reverse kit case. All done; every pin is now a plain `it(...)`. A4 and the nitrogen items untouched.

## Per defect
1. Owned flag, "Not sure" (live). Before: sheet answer "generic" is stored in the model as `care`; the unit is generic, so `syncOwnedFlag` (src/shell/logic/equipment.ts ~342) found no match and the next owned tap cleared the flag. After: `care`/`unknown` count as the generic unit. Also `applyOwned` (src/ui/ownedGear.ts, end) now mirrors ticked heater/filter/light answers into an existing gear model (FC1 G4/G4b, applyOwned alone). Tests: ch2 A3; fc1 G4, G4b.
2. Kit swap (assistant `set_tank_preset`, `?assistant`). Before: locks and the model reconcile ran on the bare delta; the kit's gear was laid on afterwards by `holdIntegrated`. After: `checkProposal` (src/scene/proposal.ts ~67) runs `holdIntegrated` on a clone before `lockViolations` and returns that landed design, so a Must-use filter refuses the swap and `reconcileGearAfterApply` sees the kit gear. Touches/scope are still computed from the raw delta. Tests: ch2 A1, A2; fc1 G1 (x3 entry points), G3 (x2).
3. Reverse case, characterized: BUG. On a kit tank the Equipment screen `useItem(filter, B)` left design = generic (kit filter restored by `holdIntegrated`) but model = B. Fix: Store.update's scene pass (src/scene/store.ts `holdKitAndModel`) reconciles the model against the pre-hold design after `holdIntegrated`, only when the tank is a kit and has a gear model. Test: test/qa19-kit-filter-swap.test.ts (the Equipment case is the real pin; before: model aquaclear-30 vs design generic).

## Verification
`npm run build` passes. 46 test files touching gear/lock/proposal/card/integrated: 645 pass, 1 expected fail (G5, the A4 print rows, untouched). Earlier broader run over 64 equipment-related files was started; the 46-file run above is the one reported.

## Not validated
No browser check of the Guided sheet or Equipment screen. The Discover-card case in the qa19 test is vacuous when no gear model exists before the swap (it asserts agreement only). Kit tanks with a Must-use filter on the Equipment screen path (not via proposal) are not refused; the kit simply wins and the model now follows.

## Open questions
Should a kit tank's Equipment-screen filter pick tell the user the kit filter was kept? Today it silently reverts (design behavior unchanged; only the model now agrees).

## Queue
Single entry at the tip (three commits: #1, #2, #3 + writeup); commit 1 alone has A1/A2 flips in the ch2 file so it is not independently green.

## Block 2 (ChatGPT review of FC1 + LJ1, PR #3 comment 7622950922)
New file test/qa19b-kit-ownership.test.ts (17 tests, all pass; no source fix needed: block 1's fixes already cover each case).
1. Kit swap: fixture asserts (Must-use fA held, kit would replace it) are plain `it`; applyCard refuses with reason 'locks' and leaves the design untouched; acceptPlan (A/B Make It Yours) refuses and writes nothing; acceptPlan with no lock is accepted and the model follows the kit; a COMPATIBLE kit (Must-use on the kit's own filter, same kit re-applied) is accepted with model and lock intact. The only remaining `it.fails` in FC1/CH2 is G5 (printed-plan rows, out of scope); it has no kit or ownership precondition to move.
2. Guided ownership, filter / heater / light: after `applyOwned` the model use and unit flag agree; the next Equipment `setOwned` in the category keeps the flag and another owned item survives; plan rows are identical after a parseScene save/reload round trip, and owned never costs more than unowned (filter, light: strictly less). Heater: the default room needs no heater, so the plan prices it the same either way (asserted >=, a weaker claim). A Must-use heater lock survives a filter sheet answer.
3. layout.comp: an explicit "mound" survives reload; "any" and absent reload to the same value, a second round trip is byte-identical, and generated items are identical.
Not validated: browser behavior; the 02A reload hash itself (only the parseScene round trip); other definitions of a "compatible" kit.
