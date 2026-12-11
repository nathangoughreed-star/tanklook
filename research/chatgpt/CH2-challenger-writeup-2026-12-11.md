# CH2 challenger, block 1 (Sprint 2, R351), 2026-12-11

Asked: re-check 13 claims from other lanes from the source alone (origin/main 56cb95472), with my own tests; judge user reach. I read no FC1 / NM1 material. Tests: `test/ch2-challenge.test.ts` (12 pass, 3 `it.fails` expected-fail pins for the defects). No code was changed.

## Verdicts

| ID | Verdict | Decisive evidence | User-reachable | Severity |
|---|---|---|---|---|
| A1 | PARTLY | Confirmed on the assistant path: `applyProposal` runs `reconcileGearAfterApply` (proposal.ts:87) on `c.after`, which holds the new `integrated` (no `sig`) but the old `tech`; `holdIntegrated` adopts the kit inside `store.update` (store.ts:~322) afterwards. Test `A1: after the swap gear.filter.use ...` (it.fails): `use` stays `aquaclear-20`, design filter is the kit's (`generic`, `kit:true`). Not confirmed for Discover: the generator only sets `w.product = {model}` (discover.ts:171), never `integrated`, so no card carries a kit swap; `applyCard` has the same order but nothing to trip it. | Only via `?assistant` (App.tsx:334) set_tank_preset of a kit variant | Low |
| A2 | PARTLY (mechanism confirmed, same narrow reach) | Test `A2: a filter locked as "Must use"...` (it.fails): kit swap returns `ok:true`; `gear.filter.locked` still names the replaced filter. `checkProposal` sees no tech change in the delta. The assistant's own `kitViolations` check only covers kit locks. | `?assistant` only. The direct tank picker (tankPick.ts) never consults model locks at all, which is the wider gap | Medium if the assistant ships |
| A3 | PARTLY | "Never touches brief.project.gear" is wrong: `syncEquipment` -> `setEquipment` -> `reconcileGear` (project.ts:25, gearOwn.ts:146) mirrors a product answer (test `a product the sheet marks owned is mirrored...` passes: use and owned list follow, flag survives the next tap). The real gap is the "Not sure, use a generic one" answer: model in-use is `care`, unit is `generic`, `syncOwnedFlag` (equipment.ts:338-341) finds no match and clears the owned flag on any later `setOwned`/`useItem` in that category (it.fails test). Cost line flips from "you have" ($0) to bought. | Yes: Guided "What you have" -> generic filter/heater/light -> Equipment screen tap | Low-medium |
| A4 | PARTLY | True that rows (`mean3`, plan.ts:~171) differ from the total (`setupOf` x priceLevel): test shows total > row sum by under 15%. Not hidden: planSheet.ts:40,49 prints "adds about $X to these listed prices: prices vary between stores". A defect only if that note is missing in another output (txt/print path not checked). | Yes | Cosmetic |
| A5 | CONFIRMED | execute.ts:88 `structuredClone(store.scene)`, :92 `applyProposal` (which reconciles). The Charter's "writes the tank with no gear reconcile" is wrong. Source-pin test. | n/a | n/a |
| A6 | CONFIRMED | No file in src imports ui/panels; `saveLocal` has one non-panels caller, shell/autosave.ts:101. Test scans src. | n/a (dead code) | None |
| N1 | PARTLY | Oscar +53.3% (exact), discus +34% (5 fish, 78.6 gal; claim 32%), but small-fish 19-gal community (8 neon + 2 cory) goes DOWN 21%, not +1%: depends on body mass (the v2 TAN fraction is 0.6-0.95 of N fed). Test pins all three. | Flag off by default: no | n/a |
| N2 | PARTLY | Oscar on a hang-on filter 107% (flag on) vs 70% off; on the canister 93%, sump 29%. 5-6 discus peak at 72% on a hang-on, i.e. NOT over 100% in my fixture (would need ~8+ discus or a smaller filter). The "generator switches oscar to a sump" part was not tested. | flag off: no | n/a |
| N3 | CONFIRMED (mechanism) | nitrate = max(0, TAN - plant uptake) exactly when the filter covers the TAN (nitrogen.ts:~239-247). Test: 2 stems 0.018 mg N/L/wk, 3 stems exactly 0. Their 0.29x break-even is fixture specific (= TAN / plant uptake), not reproduced. Flag-on plant credit in my fixture was ~0 (plants at x=0 got no PAR), so flag-on break-even is not checked. | Flag off: yes (live) | Medium: a planted tank shows no water-change need at all |
| N4 | CONFIRMED | No nitrite or ppm field in `Nitrogen`; "nitrite" appears only as advice text (fullnessTile.ts:123, waterNotes.ts:21). Test on keys and source. | yes | Feature gap |
| N5 | PARTLY | Ratios right: code 0.001/0.003/0.006 vs table 0.0014/0.006/0.012 (0.71/0.5/0.5). A rationale IS recorded: research-plant-validation.md:56-58 recommends fast 0.006, medium 0.003, slow 0.0008-0.0014 (measured Egeria 0.002-0.008). The research table (lines 33-37) was superseded by it. | yes | Doc drift only |
| N6 | CONFIRMED | Same 3 oscars: hang-on (past capacity, unprocessed TAN > 0) predicts less nitrate than a sump (nitrogen.ts `nitrateG = byBacteria - fromNitrate`; unprocessed is dropped). Note it only bites past FULL capacity, not past the 70% safe line (2 oscars at 124%: nitrate identical). Also more load never lowers it: it plateaus. | Flag off: yes | Low (a red bar shows alongside) |
| N7 | PARTLY | `nitrogenV2()` is read in exactly one UI string, stockSummary.ts:236; the "±40 %" caveat (fullnessTile.ts:125, not 123) is ungated and shows flag-off too. But every number in every line moves with the flag (oscar filtration 62 -> 95%), so "only text that differs" holds for templates, not content. | n/a | n/a |

## Not validated
Discover/applyCard with a real kit (cannot be generated); the assistant UI itself (no browser); N2 generator-switches-to-sump; flag-on plant credit with properly placed lit plants; print/txt output of the plan for A4; the discus count behind N2.

## Missed by the claims
1. Reverse of A1: on a kit tank, a Discover filter swap is accepted (model use := new filter), then `holdIntegrated` puts the kit's filter back (L.filter), same mismatch. Not tested.
2. N6's plateau: past full capacity extra load changes nothing in the nitrate line while the ammonia bar climbs (989% at 8x).
3. Flag-on plant credit needs a lamp reaching the plant; with a lamp but plants outside its PAR map the credit is 0 and nitrate rises, so flag-on planted tanks can look worse than flag-off for reasons of placement.

## Open questions
Should model "Must use" locks gate the direct kit picker too (A2)? Should `care` be treated as `generic` in `syncOwnedFlag` (A3)?
