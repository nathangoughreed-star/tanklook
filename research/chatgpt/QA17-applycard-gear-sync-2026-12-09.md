# QA17: Discover card Apply keeps the gear model (R349 residual), 2026-12-09

**Bug (QA16, 3/3 on live 5325).** QA15's `reconcileGearAfterApply` ran only in `applyProposal`. The Discover card's Apply/Keep calls `applyCard` (src/ui/discover/logic.ts), which never reconciled: tech.filters/heaters changed, `brief.project.gear.*.use` stayed on the old pair, and Redo reapplied the stale pair.

**Fix.** `applyCard` now calls `reconcileGearAfterApply(store.tank, c.after)` before `store.update`, inside the same undo step (same as `applyProposal`).

**Tests.** test/qa17-applycard-gear-sync.test.ts (6 cases: keep=false and keep=true x not-owned, owned, undo/redo). All 6 failed before the fix, pass after. Also green: qa15-gear-consistency, qa13-owned-gear-cost, and the discover/proposal test files (79 tests total). `npm run build` run before queueing.

**Other write paths.** Grep of `tanks[i] =`: src/assistant/execute.ts:88 (assistant draft apply, builds a scene copy; not reconciled, not covered here), logic.ts:65 (preview `show`, history:false, never a design edit). proposal.ts:88 already covered.

**Open questions (not changed).** `applyCard` does not call `dropHeld` nor pass `store.effTank` to `checkProposal` as `applyProposal` does; no test showed a need.

**Not validated.** No deployed retest yet (rerun the QA16 harness on the live build after landing).
