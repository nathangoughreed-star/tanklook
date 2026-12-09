# QA8: the filter "Fix it" on a stock-first tank (R343, DQA-02)

## Asked vs done
QA7 found that the Habitat "Add a hang-on-back filter" plan (`src/shell/logic/lifeFix.ts`) was silently absent on a tank planned from animals (stockFirst, no filter of its own), and worked around it only behind `?fitgear`.

**Cause.** The plan applied a bare row choice, `withChoice(s, 'filter', id)`, where `id` is the inferred default. `keepSet` (scene/tech.ts) drops a row equal to the inferred one, so nothing was recorded. `filterState` of a stock-first tank stays `unset` (FL1), so the plan's own dry run saw no change and the plan was never offered; applying it by hand would have left "Filter not chosen" in place.

**Fix (minimal, no flag).** The plan now writes an explicit unit, `withUnits(techOf(s), 'filter', [{ kind: id }])`, which `keepSet` always keeps (units are part of its signature). `keepSet` itself is unchanged, so every other caller behaves as before. `startGear` in `src/shell/logic/discover.ts` (the QA7 `?fitgear` workaround) now just calls the plan, so there is one path. The heater plan needed no change: a stock-first tank with no tech counts the inferred heater, and the test shows nothing is missing after the filter plan.

## Evidence
- Test `test/qa8-lifefix-filter.test.ts` (written first; the stock-first case failed before the fix): stock-first tank offers the filter plan, applying it makes `filterState` 'chosen' and removes the filter line; nothing else missing afterwards; a tank whose filter is already chosen offers no plan and its tech is byte-identical.
- Neighbours: `hvLifeSupport`, `qa7-fitgear`, `fl1FilterUnset` passed (27 tests with QA8's); `qa7-fitgear` and `qa8` re-run after the discover.ts edit, 8 passed. `npm run build` passed.
- Browser (`scripts/qa8-shots.mjs`, via lowprio, real clicks, flag off): animal door, Betta, plan a tank, Habitat. Before: "Filter not chosen" with "Add a hang-on-back filter". After clicking: the line is gone and a Filtration row appears; the lid line remains (separate, expected).
  - `research/screens/QA8/betta-habitat-1-before.jpg`, `research/screens/QA8/betta-habitat-2-after.jpg`, `research/screens/QA8/evidence.json`.

## Not validated
- Only the filter path; a Tech-menu pick of a row equal to the inferred default on a stock-first tank still goes through `keepSet` (not part of this ask).
- Neither the full suite nor the door-tank flow with `?fitgear` on was re-shot.

Queue entry: see the coordinator's report.
