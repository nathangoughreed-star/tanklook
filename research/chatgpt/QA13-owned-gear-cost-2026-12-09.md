# QA13 (R346): owned gear still priced after "I own it"

## Asked vs done
Asked: deployed DQA-04 04C found that on a new 20 gal tank, Equipment > Filter, "I own it" on Tetra Whisper IQ 20 shows "Owned - $0" on the row, but the header stays $97 ($4/mo) and the cost panel still lists "Filtration: Hang-on-back filter $23" as a purchase. Expected: $0 everywhere, one total.
Done: root cause found and fixed (filter, heater, light); two side observations from the same run examined (below).

## Root cause
The Equipment screen's "I own it" / "Use" wrote only the gear model (`brief.project.gear`). The cost engine (`demandOf`, `ownedGearLines`, `capableCredit`) reads the scene's own flag (`owned` on the light, first heater unit, first filter unit), which only the older My-equipment sheet (`src/ui/ownedGear.ts`) set. So the row said $0 (it reads the model) while every cost read still priced the unit.

## Fix
`src/shell/logic/equipment.ts`: `setOwned` and `useItem` now call `syncOwnedFlag`, which sets or clears the scene flag so the unit on the design is owned exactly when the item in use for the category is in the owned list (a brand not listed counts as the generic unit; `paidUsd` is kept; the tech preset is not changed; a hood in use leaves the light alone). The flag is synced BEFORE the gear model is written, because an emptied model is re-derived from the scene flags (`migrateGear`) and would otherwise re-own the item. Owning an item that is not the one on the design leaves the design priced. Nothing else changes; defaults and sourced estimates/overrides are untouched.

## Tests (`test/qa13-owned-gear-cost.test.ts`)
Before the fix (current main code): owned filter test and owned heater test FAILED (flag undefined, filter still priced). After: 5/5 pass. Also green: test/s6-equipment, gearownership, myEquipment, ownedGear, eq2-equipment-tree (49 tests). `npm run build` passes (tsc, vite, size budget).

## (a) Discover preview header shows $325 while Accept gives $904
Not reproduced and not the same root cause (different code path: the header cost read while a Discover proposal is previewed; no ownership involved). Unit level cannot show it; needs a browser/component repro. Left; coordinator to open a row.

## (b) $41 override moved the header $74 and the line $67
Engine arithmetic checked (test "QA13 (b) probe"): with a price override the header total moves by exactly the change in the line (`setupOf`), no tax or other term in `totals.setupUsd`. So the 74 vs 67 gap is not in `demandOf`; it comes from how the panel/line figures are derived (the line shown is likely before the price-level scaling or a different layer than the header). Not fixed; needs the deployed repro with the exact line label. Left for a row.

## Not validated
No browser run (no deployed or local headless check); the owned-filter flow in the live UI, undo/redo and reload of the owned flag are covered only by the store-level tests. (a) and (b) not reproduced in the UI.

## Retest for the deployed QA executor (04C)
New 20 gal tank, Equipment > Filter, "I own it" on Tetra Whisper IQ 20 (the filter in use). Expect: row "Owned - $0"; header total drops by about the filter's price ($23 line); cost panel has no "Filtration: Hang-on-back filter $23" purchase and lists the filter under what you have ("Filter: ... you have"); monthly unchanged. Undo, redo and reload keep the owned flag and the same totals. "I don't have this" restores the $23. Switching the in-use filter to a different product (not owned) prices it again. Repeat for Heater.
