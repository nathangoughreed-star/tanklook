# QA15: gear model vs design after Apply, cost line vs header, R344 gaps (2026-12-09)

Lane QA15 (coordinator C38). Requests R349, R348(b), R344 gaps; harness fix for 04C.

## Asked vs done
| Item | Done |
|---|---|
| R349 gear model stale after Discover Apply | Fixed (`src/scene/gearSync.ts`, called from `applyProposal`). |
| R348(b) $41 override: line +$67, header +$73 | Root cause confirmed, fixed in the panel lines (`src/shell/logic/checks.ts`). |
| R344 (a) test against the old generic row | Added; fails on the pre-QA10 code, passes now. |
| R344 (b) "2 x flat light, 0 W" | Real display bug (wording), fixed in `src/ui/discover/gearDiff.ts`. |
| Harness 04C 0.9 s header read | Every pre-read wait is now 2.6 s (`SETTLE`). |

## Root causes
1. R349: a proposal replaces whole fields (`tech`, `light`); `applyProposal` stored them but never touched `brief.project.gear`, so `gear.<part>.use` kept the old filter/heater id. Since QA13 the unit's `owned` flag is derived from that id, so ownership could be mis-marked (an owned unit replaced by a bought one, or an owned item chosen by the proposal still priced).
2. R348(b): not a pricing policy. The header total sums `setupOf(item)` (mean x store price level, a typed figure exact). The "costs most to set up" lines showed `setup.mode` (a different number: mode, no price level). The price fields and the set-up breakdown already used `setupOf`; only these lines were the odd one out. So an override changed the line by (mode - 41) = $67 and the header by (mean x level - 41) = $73.
3. R344(b): the default light is the fixture `flat` ("None (room light only)"), whose power is 0 W by design (`wattsOf`). Not a lookup bug: the preview called it "2 x flat light, 0 W". Also, other fixtures read `light.watts ?? 0`, so an unset-watts puck/bulb showed 0 W instead of its typical draw.

## Fixes
- `gearSync.reconcileGearAfterApply(before, after)`: runs on the tank about to be stored, same undo step. For light/filter/heater with an in-use entry in the model: if the part's item changed, the model's `use` becomes the item now on the design (custom "own:" brands count as the generic unit; a hood's light is left alone); then the unit's `owned` flag is set exactly when that item is in the owned list. The owned list itself is never edited (an owned item the proposal replaced stays owned; the new unit is not marked owned; an owned item the proposal picks is marked owned, $0). Locks are untouched (checkProposal already refuses lock changes). Parts with no model entry are skipped.
- Panel lines: `rows` now show `setupOf(item)` and sort by it (display change: each line is about 6-9 % higher, equal to what the total adds). Line change equals header change for any override (rounding only).
- Preview light label: "no light (room light only)" for the none fixture; real watts (typical when unset) for the others.

## Tests (`test/qa15-gear-consistency.test.ts`, 7 tests)
Fail-before (source files reverted to origin/main, test as written): 6 of 7 failed: replaced owned filter/heater (model still old id), picked owned item (unit not owned), undo/redo, unchanged part flag kept, panel line `$130` vs `$136`, label "2 x flat light, 0 W".
R344(a) (generic row): run with `src/ui/discover/logic.ts` taken from the pre-QA10 parent 8dfc9d8e4^: fails ("Equipment and settings that go with it" present); passes on current code.
After: 7/7 pass. Also green: qa13, qa10, qa5, qa7 (2 files), gearownership, s6-equipment, shellChecks, pricesweep, priceoverride, ev2honestlist, discovery, s10-discover (102 + 18 tests). `npm run build` passes (1289 KB of 1350 KB).

## Not validated
No browser run (no deployed or local headless check). Apply is covered at store level with a hand-built proposal (tech swap), not through a real Discover card. The custom-brand ("own:") and hood branches of the sync have no dedicated test. The 04C harness edit is syntax-checked only, not re-run.

## Deployed retest steps (after live)
1. 20 gal, Equipment: Use Tetra Whisper IQ 20 filter and an AQUANEAT heater, "I own it" on both. Discover > Whole tank, Accept card 1. Export: `brief.project.gear.filter.use` / `heater.use` equal `tech.filters[0].product` / `tech.heaters[0].product`; the new filter/heater are not owned and are priced; Equipment shows the old ones still in the owned list. Undo: both return together; Redo: both again.
2. Same, but own the Tetra PF20 first (not in use): after Accept the filter unit is owned, header has no filter purchase line.
3. Override "Light (10 W)" with $41: the line in "costs most to set up" and the header move by the same amount (+/- $1).
4. Discover preview, default light: row reads "Light: no light (room light only) -> led light, 10 W ...".
5. `node scripts/dqa-case-04C.mjs` via the usual runner: header sequence $72 -> $97 -> $72 with the longer wait.
