# QA2: QA-002, the proposal validator ignored model-kept gear when any scene lock existed (2026-12-08)

- QA ID: QA-002 (ChatGPT independent QA lane, GitHub issue #10; matrix row DQA-02)
- Authorization: R336 (enforcement of the existing Keep / Must-use lock contract under R312; B-31 generation correctness, R324). No new lock policy.
- Lane: QA2
- Finding: VALIDATED on current main (0cb1f4350), fixed.
- Implementation commit: `2a16f9b05` on branch `ready/qa2-lock-validator-2a16f9b05` (queued; merged / live status: see `check` and `node scripts/request-status.mjs`; not yet confirmed at the time of writing).

## What was wrong

`checkProposal` (`src/scene/proposal.ts`) called `lockViolations(lockBase, after, base.locks)`. In `src/scene/locks.ts` the third parameter's default merges the equipment-model locks (`locksOf`, which adds the gear the Equipment screen's "Use this one for sure" holds, via `modelLockTargets` in `src/scene/gearOwn.ts`). With `base.locks` undefined the default ran and the merge happened. With ANY scene lock object present (for example Keep tank dimensions, or an empty `{objects: [], roster: []}`), the explicit argument replaced the default and the merge was skipped, so a proposal that changed a model-kept light, filter or heater was accepted with zero violations. Ordinary Discover was not the path (its `confine` already uses `locksOf(orig)`); the defect was the shared acceptance boundary.

## What changed

- `src/scene/proposal.ts`: `checkProposal` now passes `locksOf(base)` (the union of scene locks and model locks) instead of `base.locks`. Everything else is as before: the `lockBase` / `effectiveTank` held-value overlay is still the "before" design, the "a proposal cannot change locks" rule is untouched, scope and stale-revision checks are untouched. No generator was edited; no flag or default was touched; manual edits are not constrained.
- `test/qa2-lock-validator.test.ts` (new, 21 tests).

## Evidence

Regression written first, run on unmodified main (0cb1f4350) with the fix absent: 9 of 21 FAIL, exactly the cases the finding describes:
- the QA repro (model-kept light + `lockObject(t,'tank',['dimensions'])`, light changed to a second `LIGHT_PRODUCTS` entry: `checkProposal.ok` was `true`);
- `applyProposal` on a real `Store` for the same case (applied instead of refusing);
- the "mixed" and "empty scene-lock object" cases for light, filter and heater (6 tests);
- the saved-locks round-trip (after parseScene the kept light was still changeable).
The "model-only" and "scene-only" cases already passed on main, which matches the QA lane's isolated check (no scene locks rejects; adding an unrelated lock accepts).

After the fix: all 21 pass. Targeted run, 10 files, 140 tests, all pass:
`npx vitest run test/qa2-lock-validator.test.ts test/p8-gear-own.test.ts test/dx0.test.ts test/dx5.test.ts test/dq9.test.ts test/kitLocks.test.ts test/discovery.test.ts test/discoverydf1.test.ts test/discoverygs3.test.ts test/s10-discover.test.ts`
`npm run build`: exit 0 (size budget 1279 KB of 1350 KB).

What the new test file covers: model-only, scene-only, mixed and empty-scene-lock states each reject a change to a kept light, filter and heater (`checkProposal` and `applyProposal`); a rejected `applyProposal` leaves the scene JSON, `rev`, `canUndo` and `mark` unchanged; changing unkept gear succeeds and is one undo step; unrelated tank-dimension and roster locks stay enforced; stale revisions and out-of-scope changes still reject; a Discovery held value (scene lock with a held patch, checked against `store.effTank`) still behaves; a proposal that edits `locks` is still refused; saved locks round-trip through `parseScene` with valid product IDs and the kept light is still enforced afterwards.

## NOT validated

- UI reachability: whether a real user flow can reach the bug (another lane, QA3, runs DQA-02A in a real browser). All results here are model-level tests; the delta in them is a hand-built (injected) proposal, not one produced by a generator in the UI.
- No browser check, no screenshot.
- Not tested: kit locks (`kitViolations` passes an explicit kit-only lock set on purpose and was not changed).

## Limitations and observation for the coordinator

- Two other call sites pass an explicit scene lock object to `lockViolations` and so have the same shape as the defect, but they only REPORT conflicts, they do not gate acceptance: `src/scene/proposalHistory.ts` line 188 (`lockViolations(project, S, project.locks)`) and `src/ui/ab/logic.ts` line 173 (`tank.locks`). They were outside this brief and were not changed; they may under-report a model-kept gear change in the history / compare views when a scene lock exists. Worth a follow-up row if the coordinator wants it.
- `src/scene/pairGen.ts` line 443 uses the default and is unaffected.

## Exact retest

In a worktree on a build containing `2a16f9b05`:
1. `npx vitest run test/qa2-lock-validator.test.ts` (21 pass).
2. To confirm the failure before the fix: check out `src/scene/proposal.ts` from `0cb1f4350` over the fix and rerun step 1: 9 tests fail.
3. By hand in the model: build a tank with a valid light L1, `keepGear(t,'light',L1)`, `lockObject(t,'tank',['dimensions'])`; a proposal setting the light to another `LIGHT_PRODUCTS` id with scope of all five tabs must give `checkProposal(t,p).ok === false` with a violation whose target is `light`.
4. UI: DQA-02A (QA3).

## Follow-up (R336): the two report-only call sites, fixed

Both sites were confirmed to be the same defect shape (an explicit `project.locks` / `tank.locks` passed to `lockViolations`, which skips the equipment-model merge whenever any scene lock exists). Neither is intentionally different: they feed what the user reads about a design, so under-reporting hid a changed kept light, filter or heater.
- `src/ui/ab/logic.ts` `lockConflicts` (and so `championConflicts`, the favourite's "does it still honour the locks" check) now passes `locksOf(tank)`.
- `src/scene/proposalHistory.ts` `reEvaluate` (its `lockConflicts` and the `usable` flag) now uses `locksOf(project)` for both the violations and the roster-floor extension.
- `kitViolations` untouched (its kit-only lock set is deliberate); `pairGen.ts` uses the default and was unaffected.
- Implementation commit `7debe8eda`, queue entry `ready/qa2-followup-7debe8eda` (queued; merged / live not confirmed at the time of writing).

Evidence: new `test/qa2-lock-reports.test.ts` (28 tests: light, filter, heater x {model plus an unrelated tank-dimensions scene lock, model plus an empty scene-lock object, model only}; each checks `lockConflicts` / `championConflicts` list the change, `reEvaluate().lockConflicts` names the part and `usable` is false, and a design that keeps the part reports nothing; plus an unrelated tank-size lock is still reported). Written first and run on main (9728dc6c5): 12 of 28 FAILED (the unrelated-lock and empty-lock cases, both sites, all three parts; model-only passed, as in QA-002). After the fix: 28 pass. Neighbors, all pass: `test/qa2-lock-validator.test.ts`, `test/ab2.test.ts`, `test/ab3.test.ts`, `test/ab-integration.test.ts`, `test/kitLocks.test.ts`. `npm run build` exit 0 (1279 KB of 1350 KB).

Not validated: the on-screen wording in the favourite banner or the history card (model-level only; no browser run); the designs in the tests are hand-built snapshots (injected), not generator output.

Retest: `npx vitest run test/qa2-lock-reports.test.ts`; to see the failure, restore `src/ui/ab/logic.ts` and `src/scene/proposalHistory.ts` from 9728dc6c5 and rerun (12 fail).
