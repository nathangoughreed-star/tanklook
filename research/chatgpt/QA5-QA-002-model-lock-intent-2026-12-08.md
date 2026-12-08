# QA5: QA-002 follow-up, a proposal could change equipment-model lock intent (2026-12-08)

- QA ID: QA-002 supplemental (gh#10 comment 7518315706). Request row R341. Lane QA5. Authorization: coordinator-confirmed contract below; no new lock policy.
- Contract: an accepted proposal never silently creates, drops or replaces a persistent lock in either representation (scene `locks`, or the equipment model's `brief.project.gear[cat].locked`). Explicit user lock/unlock and manual edits stay available. Non-lock brief changes still pass.

## Asked vs done
Asked: real-Store regression (clear / replace / add a model lock with physical gear unchanged), caller trace and reachability verdict, a fix at the shared gate, tests. Done: all three.

## Reachability verdict: LATENT GATE GAP, not a demonstrated user-facing defect
Callers of checkProposal / applyProposal: `src/ui/ab/logic.ts` (makePlan / acceptPlan: Make It Yours, history and favourites installs), `src/scene/discover.ts` and `src/scene/pairGen.ts` (candidate generation), `src/assistant/execute.ts`, `src/ui/discover/logic.ts` (preview check only).
- Discover / pairGen: the CONFINE step restores the brief before deltaBetween, so a candidate never carries a brief delta (protection, not bypassed).
- makePlan (Make It Yours; history and favourites go through it): explicitly deletes `locks`, `brief`, `constraints`, `camera`, `render`, `discoverOn` from `delta.set`.
- Assistant batch: builds `deltaBetween(store.tank, draft)`; no assistant code path writes `brief` (grep of src/assistant for "brief" is empty), so the delta cannot include it.
- Explicit lock/unlock (Equipment screen setLock / unkeepGear via `store.edit`, Discover Keep via `lockObject`) never goes through a proposal. Tested: still works, one undo step.
So no reachable producer emits the delta; the gate simply did not check it. Defence in depth for future producers.

## Fix
`src/scene/proposal.ts`: new `modelLockIntent(t)` (per category, sorted locked items; empty categories omitted so "no gear model" equals "empty model"). `checkProposal` reports the existing `{ kind:'locks', target:'locks', detail:'A proposal cannot change locks.' }` violation when scene locks OR model lock intent differ before/after. Same shape the UI already shows; applyProposal therefore rejects with reason 'locks' and nothing mutates.

## Tests
- New `test/qa5-model-lock-intent.test.ts` (15 tests): light and filter, with and without a tank-dimensions scene lock: clear, replace (valid LIGHT_PRODUCTS / FILTER_PRODUCTS ids), add; each via real Store, asserting no scene / rev / undo / mark change. Non-lock brief change passes and keeps the lock. Explicit Equipment-screen lock/unlock with undo. Save/reload (parseScene) keeps the lock and still rejects.
- Failure confirmed on unfixed main: 11 of 15 fail without the fix (all reject cases and the reload case; controls pass).
- With the fix: `test/qa5-model-lock-intent.test.ts` + `qa2-lock-validator` + `qa2-lock-reports` + `qa2-tank-product`: 4 files, 68 tests pass. `npm run build` OK.

## NOT validated
No browser run (no UI-reachable path found). Heater model-lock case not separately tested (same code path as filter; only light and filter were exercised). Legacy `brief.project.use` 'required' (pre-gear-model saves) is not compared; the gear model supersedes it once present. Full vitest not run (house rule).

## Retest for ChatGPT's QA browser check
Nothing user-visible changes. Optional: Keep a light on the Equipment screen, run Discover and Make It Yours from history/favourites; the kept light and its lock must be unchanged afterwards, and unlocking it on the Equipment screen must still work.

## Open questions
Should heater / tank / stand model locks get explicit tests? (Gate already covers any category.) Should reEvaluate / favourite lockConflicts also report lock-intent deltas? They compare designs, not briefs, so left alone.

## Raw data
None (unit tests only).
