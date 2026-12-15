# RC1 / R318: the unified plant trait table as the default (recovered entry), for ChatGPT result review

Lane RC1 (coordinator C42), 2026-12-15. Status: **committed on branch `rc1-r318-traits` (62d739eaf), not on main.** It changes the plant verdicts people see, so it waits for this review before it becomes the default.

## What was asked vs done

- Asked (Nathan 12-06, research/decisions.md D4 row, R318): "D4 yes with all your recs" = carpet is Monte Carlo (sourced), table PAR figures labelled as estimates, `?traits` becomes the default, old tables retire one consumer at a time with comparisons.
- The original entry (commit eade60e18 on `failed/pe1-plants-ae776b-97b4d9177`) failed its merge-queue run and nobody re-queued it.
- Done: that commit ported onto current main. Main had not changed the trait or needs source files since 12-06, so the source applies unchanged. What moved:
  - `test/gearFilters.test.ts` and `test/tech.test.ts`: the locked example numbers were re-pinned on main's current values (main's QA24 sized skimmer keeps reef 3664.219 and clownnano 1456.816 setup; only upkeep, minutes and risk move with the trait table).
  - `test/fixtures/matrix/baseline.json` and `research/sprint-2026-12-04/B10-matrix.md` regenerated with `node scripts/matrix-baseline.mjs` (decided gaps 4 -> 2; the two that close are the hornwort 86 F harm lines, see Concerns).
  - Two more tests that CI would have failed on are pinned to the `?traits=0` off-ramp, like the nine the original commit pinned: `test/gc1-cheap-co2.test.ts` (7 failures) and `test/qa38-fixit.test.ts` (1). Reason: their plant premises are the OLD tables (stem CO2 recommended, red stems and carpet required); see Concern 2.
- Not changed: any rule. Nothing here was tuned; the concerns below are reported, not fixed.

## Every verdict that changes

Full per-field list (old and new value of every migrated field, 22 of 24 plants): `research/chatgpt/PE1-B20-plant-traits-comparison-2026-12-06.md` and `research/chatgpt/data/PE1-B20-plant-traits/plant-needs-old-vs-new.json`. Matrix fixtures: `.../matrix-fixtures-switch-on.json`. Light and care grid (24 plants x PAR 25 / 40 / 65 x low-tech / ferts / CO2 = 216 cells): `research/plants/b20-before-after.md`, regenerated on this branch and identical to the committed file.

Headline numbers from that grid: live verdict state changes in 47 of 216 cells, gate state changes in 59 of 216; advice against gate disagreements go from 216 to 0.

| live (outcomeOf) change | cells |
|---|---|
| thrive -> ok | 23 |
| struggle -> ok | 16 |
| ok -> struggle | 3 |
| thrive -> struggle | 3 |
| struggle -> thrive | 2 |

| gate (plantFit) change | cells |
|---|---|
| algae -> plainer | 20 |
| struggles -> plainer | 20 |
| struggles -> thrives | 11 |
| plainer -> thrives | 5 |
| harmed -> plainer | 3 |

Plants whose live or gate verdict changes in the grid (live, gate cells of 9): marimo 6/5, sword 5/4, ozelot 5/4, stem 5/4, rotala 6/2, stemred 3/2, carpet 8/7, hairgrass 0/5, sagittaria 3/4, lotus 3/3, redroot 3/0, crypt 0/4, balansae 0/4, grass 0/3, anubias, fern, buce, moss 0/2 each. No change: hornwort, anacharis, ludwigia, salvinia, frogbit, lettuce.

Carpet (Monte Carlo, D4): floor 15 PAR, thrive 30-100 PAR (estimates), CO2 recommended not required, liquid ferts none, difficulty 2 of 3 (risk term 1). Example tank risk figures that move: planted 7.246 -> 6.374, iwagumi 5.774 -> 5.019, paludarium 2.699 -> 1.986, terrarium 3.077 -> 1.917, arid 2.842 -> 2.166, blackwater 2.984 -> 2.647 (setup unchanged; planted upkeep 65.802 -> 65.863 and minutes 80.618 -> 81.134).

Temperature verdicts (probe on this branch, PAR at each plant's thrive midpoint, injected CO2, ferts, sand; temperature stepped 50-94 F in 2 F steps): the only plants whose state changes with water temperature between the old tables and the table are:

| plant | old state | new state |
|---|---|---|
| marimo | harmed at 78 F and above | thrives at every temperature tested |
| hornwort | harmed at 84 F and above | thrives at every temperature tested |
| anacharis | harmed at 80 F and above | thrives at every temperature tested |

## Concerns, reported plainly (rules were not changed)

**1. "Thrives" outside the optimum, and at 86 F anacharis goes from harmed to thrives.** In the table the temperature range is a caution only: `src/scene/traitFit.ts` says "cautions first: they never change the state". So the plant is "thrives" at every temperature; a caution line appears only outside the tolerance range. For anacharis the table says tolerance 39-86 F and optimum 68-75 F (flowgrow egeria-densa and guidarium anacharis), and the draft's own note records a second source with a 50-82 F comfort range. So at 80-86 F the table says "thrives" with no caution, while its own optimum ends at 75 F and the second source's comfort range ends at 82 F; above 86 F it says "thrives" plus a caution. The old rule called it harmed from 80 F. Marimo (tolerance 39-82 F, optimum 59-75 F) and hornwort (tolerance 39-86 F, optimum 50-86 F) are the other two plants the old rule called harmed in warm water; marimo at 78-82 F is also outside its optimum.

Every plant whose verdict reads "thrives" at a temperature outside its optimum range (the state is "thrives" at all temperatures 50-94 F for each, so this is all of them; the optimum and tolerance are shown so the size of the gap is visible; carpet has no optimum range in the table):

| plant | tolerance F | optimum F |
|---|---|---|
| anubias | 54-86 | 72-79 |
| fern | 39-86 | 68-82 |
| buce | 68-79 | 68-79 |
| moss | 54-93 | 68-86 |
| marimo | 39-82 | 59-75 |
| crypt | 59-86 | 72-79 |
| balansae | 46-86 | 68-79 |
| sword | 64-86 | 72-79 |
| ozelot | 59-86 | 68-82 |
| grass | 41-86 | 68-82 |
| sagittaria | 39-86 | 64-82 |
| lotus | 59-86 | 72-82 |
| hornwort | 39-86 | 50-86 |
| anacharis | 39-86 | 68-75 |
| stem | 39-95 | 72-82 |
| ludwigia | 39-82 | 72-79 |
| rotala | 39-90 | 72-82 |
| stemred | 39-86 | 63-77 |
| hairgrass | 39-81 | 68-77 |
| redroot | 64-86 | 75-82 |
| salvinia | 50-90 | 75-82 |
| frogbit | 39-95 | 68-81 |
| lettuce | 59-95 | 72-86 |
| carpet | 68-82 | none |

(The probe lists 23 plants "thriving outside optimum" with carpet excluded only because it has no optimum; hornwort's 88-94 F is the only band outside its optimum.) Question for the reviewer: should an optimum range, or the second source's comfort range, move a verdict to "plainer" or add a visible note? The 12-06 decision did not decide this; it was a design choice of the lane (cautions never change state).

**2. The CO2 picker offers fewer kits for stem plants.** The sourced table says generic `stem` needs no CO2 (old table: recommended), `stemred` recommended (old: required) and `carpet` recommended (old: required). So `co2DemandOf` (src/scene/co2Pick.ts) returns `none` for a stem tank and `helps` for red stems, where it returned `helps` and `needed-high` before. Effect: a tank of plain stem plants is no longer offered the baking-soda or other cheap CO2 kits, and red stems or carpet no longer force the pressurized system. `gc1-cheap-co2` and `qa38-fixit` assert the old demand and are pinned to `?traits=0` until they are converted (their "demand follows the plants" and "needs-high never gets a cheap kit" cases need new fixtures, for example red stems for `helps`). That the old table said "required" for red stems and carpet was, per the table's own sources, not supported (no page says any plant requires injected CO2), so this is the intended direction of D4, but it is a visible change in what the picker recommends.

## Raw data

- `research/chatgpt/data/PE1-B20-plant-traits/plant-needs-old-vs-new.json`, `.../matrix-fixtures-switch-on.json` (from the original entry, unchanged).
- `research/plants/b20-before-after.md`, `test/fixtures/plant-old-verdicts.json`, `test/fixtures/plant-new-verdicts.json`: the 24 x 3 x 11 grid, old and new, all cells.
- `test/fixtures/matrix/baseline.json`: per fixture tank outputs with the default on, regenerated.
- NOT saved: the temperature probe output (a throwaway test file, run once; its table is the one above). Reproduction: stepping `tempF` 50-94 in `plantFit(variant, { par, co2: 'inject', liquid: true, rootTabs: true, substrate: 'sand', tempF })` with `setTraits(false)` and `setTraits(true)`, PAR at the midpoint of the plant's table `light.thrive`.

## Measurement record

1. Commit: branch `rc1-r318-traits`, head commit "R318: unified plant trait table is the default..." on top of main commit b88bbc646 (baseline = that main commit, which has no trait default). The commit SHA is in the merge-queue entry; the ported original is eade60e18.
2. Configuration: node v24.19.0, vitest, no browser, no graphics, no performance measurement; deterministic output comparisons only. Windows 11 PC, one test file at a time (`--no-file-parallelism`). Clock fixed by the matrix harness.
3. Individual measurements: the JSON and grid files above (no averages).
4. Reproduce: `GEN_TRAIT_REPORT=1 npx vitest run test/traitTable.test.ts` (grid and fixtures); `node scripts/matrix-baseline.mjs` (matrix baseline); `GEN_TRAIT_CONSUMERS=1 npx vitest run test/traitConsumers.test.ts` (consumers).
5. Limits: the matrix covers about 44 tanks; the temperature probe covers one PAR and care setting per plant; consumers that no fixture reaches are not diffed; the PAR figures are estimates by the table's own label; nothing was looked at in a browser. Tests that passed on this branch: regressionMatrix 47, tech 18, gearFilters 7, needs 16, demand 26, outcomes 4, setupNeeds 21, scapes 19, kitlight 24, conflictpaths 6, ab5gear 13, pl2-plantneeds 12, plantfit-gate 15, plantfit 6, plantfit-substrate 31, traitConsumers 3, traitTable 11, p3-items 15, shadeBright 2, gc1-cheap-co2 17 and qa38-fixit 16 (both pinned to the off-ramp).

## Queue entry and status

Not queued. Implementation to review: commit 62d739eaf on the public branch `rc1-r318-traits`. It stays off main until this review is processed.
