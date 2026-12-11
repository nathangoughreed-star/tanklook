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
Not validated (block 2): browser behavior; the 02A reload hash itself (only the parseScene round trip); other definitions of a "compatible" kit.

## Block 3 (ChatGPT review of QA19, PR #3 comment 7623356822)
1. Equipment "Use" on a kit tank was silently reverted (block 1's `holdKitAndModel` only made the model agree). Leaving the kit IS supported: `breakNote` / `releaseProduct` / `mayChange` (src/scene/integrated.ts ~183-204) back the Tech menu's "Change it anyway" (panels.ts `gate`, tankPick.ts `unholdBtn`). Fix: new `pickItem` (src/shell/logic/equipment.ts, before `setOwned`), used by the Equipment row's Use button (src/shell/equipment.tsx `Row.use`). A pick that differs from what the kit supplies for light / filter / heater asks with the existing breakNote text (window.confirm, as the Tech menu does); yes = release the kit + put the item on, one undo step; no = nothing changes. No new UI. Picking what the kit already has asks nothing; custom tanks are unaffected.
   Tests (test/qa19-kit-filter-swap.test.ts, rewritten; explicit product / model / outcome, no `model ?? design`): cancel keeps kit, design and model; confirm gives fB on design and in model, tank custom, one Undo restores the kit; same-item and light cases; Must-use on the kit filter (cancel keeps the lock and kit; confirm: the lock entry is left untouched, so the Must-use list then names the old kit filter while another is in use: an open question for Nathan whether leaving the kit should also drop that lock).
2. Scope vs locks: documented, not changed. The five tabs have no gear tab; kit light / filter / heater sit on 'tank', so the raw delta and the landed design name the same tab. Comment added at `checkProposal` (src/scene/proposal.ts). Tests: tank-only kit swap accepted (touches = ['tank'], `after` is the kit-normalized design); tank-only swap vs Must-use filter refused with reason 'locks'; animals-only edit on an existing kit tank accepted and leaves the kit gear alone; acceptPlan (A/B -> applyProposal) refused on a Must-use filter and accepted without.
Not validated: the confirm dialog in a browser (logic tested with an injected `ask`); the preset ladder / other Equipment entry points that call `useItem` directly (unchanged).
