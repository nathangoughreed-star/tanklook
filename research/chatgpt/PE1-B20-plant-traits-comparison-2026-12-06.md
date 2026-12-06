# B-20 consumer migration: old tables vs the unified trait table (switch `?traits`)

Lane PE1, R318, 2026-12-06. Status: **behind the switch, default off** (a decision for Nathan is recorded on R318). Nothing here changes live advice until he says so.

## What was migrated

One seam, `needOf(variant)` in `src/scene/lightneeds.ts`, plus `minPar`, `lightVerdict`, `plantDifficulty` (`demand/engine.ts`), `depthOf` (`src/scene/traitNeeds.ts`) and the nitrogen growth class (`scene/nitrogen.ts`). With the switch off every one returns the old row, byte for byte (test: `test/traitConsumers.test.ts`, "switch off"). With it on, a plant that has a table row reads the table; land plants, corals and ids with no row keep the old rows.

| Consumer | File | Reads now |
|---|---|---|
| light check (items, summary line) | `scene/lightcheck.ts` | `needOf` |
| set-up needs (ferts / CO2 asks) | `scene/setupNeeds.ts` | `needOf`, `minPar` |
| demand needs, swaps, difficulty risk | `demand/needs.ts`, `swaps.ts`, `engine.ts` | `needOf`, `plantDifficulty` |
| starter light kit | `scene/kitlight.ts` | `needOf` |
| gear fit (CO2 gear) | `scene/gearFit.ts` | `needOf` |
| tech summary | `scene/tech.ts` | `needOf` |
| plant-needs view and plant cards | `shell/logic/plantNeeds.ts`, `plantcards.ts` | `needOf` |
| stock summary | `ui/stockSummary.ts` | `needOf` |
| scapes (styles, finish) | `scene/scapes.ts` | `needOf` (already) |
| substrate depth check and its fixes | `scene/substrateCheck.ts`, `shell/logic/noteFixes.ts` | `depthOf` |
| nitrogen plant uptake | `scene/nitrogen.ts` | table growth class (fresh weight unchanged) |
| gate and live verdicts (`plantFit`, `outcomeOf`, `whyNot`, `fitItems`) | `scene/plantfit.ts` | `traitFit` (step 2) |

**Not migrated, deliberately:** `ROOT_FEEDERS` and the per-plant fresh weights in `nitrogen.ts`; `MIN_PAR` stays as the switch-off value; the old tables are NOT retired (needs Nathan's yes on the three R318 questions first).

## Mapping from the table to the old words (one place: `src/scene/traitNeeds.ts`)

- **co2**: needed is required; helps with a large gain is recommended; anything else is none. No page says any plant *requires* injected CO2, so carpet and red stems fall from required to recommended.
- **ferts**: liquid ferts needed is required; root tabs with a large gain is recommended; else none.
- **par** = the thrive range (what lightVerdict calls comfortable); **minPar** = the floor (below it the plant struggles).
- **difficulty**: table 1 / 2 / 3 becomes 0 / 1 / 2. **depth**: inches to mm. **growth**: the table class.

## Per plant: what changes (old to new)

| Plant | Field | Old | New |
|---|---|---|---|
| Anubias | par | 0-50 | 10-40 |
| Java fern | par | 0-50 | 10-40 |
| Bucephalandra | par | 0-50 | 10-40 |
| Bucephalandra | ferts | recommended | none |
| Java moss | par | 0-50 | 10-50 |
| Marimo moss ball | par | 0-50 | 5-30 |
| Cryptocoryne | par | 0-50 | 20-50 |
| Cryptocoryne | ferts | recommended | none |
| Crypt balansae | band | low | medium |
| Crypt balansae | par | 0-50 | 15-60 |
| Crypt balansae | ferts | recommended | none |
| Amazon sword | par | 15-80 | 15-60 |
| Amazon sword | difficulty | 1 | 0 |
| Echinodorus 'Ozelot' | par | 15-80 | 20-60 |
| Echinodorus 'Ozelot' | difficulty | 1 | 0 |
| Vallisneria | ferts | recommended | none |
| Vallisneria | difficulty | 1 | 0 |
| Dwarf sagittaria | band | medium | low |
| Dwarf sagittaria | par | 15-80 | 15-50 |
| Dwarf sagittaria | co2 | recommended | none |
| Dwarf sagittaria | ferts | recommended | none |
| Dwarf sagittaria | difficulty | 1 | 0 |
| Tiger lotus | difficulty | 1 | 0 |
| Hornwort | difficulty | 1 | 0 |
| Anacharis | par | 10-80 | 20-80 |
| Anacharis | minPar | 0 | 10 |
| Anacharis | difficulty | 1 | 0 |
| Stem plant | co2 | recommended | none |
| Stem plant | ferts | recommended | none |
| Stem plant | minPar | 25.5 | 15 |
| Stem plant | difficulty | 1 | 0 |
| Ludwigia | co2 | recommended | none |
| Ludwigia | ferts | recommended | none |
| Ludwigia | minPar | 25 | 15 |
| Ludwigia | difficulty | 1 | 0 |
| Rotala | band | high | medium |
| Rotala | co2 | recommended | none |
| Rotala | ferts | required | none |
| Rotala | minPar | 29.75 | 20 |
| Rotala | difficulty | 2 | 0 |
| Red stem plant | par | 40-150 | 50-150 |
| Red stem plant | co2 | required | recommended |
| Red stem plant | minPar | 34 | 40 |
| Red stem plant | difficulty | 2 | 1 |
| Carpet patch | par | 50-400 | 50-150 |
| Carpet patch | co2 | required | recommended |
| Carpet patch | minPar | 42.5 | 40 |
| Dwarf hairgrass | band | high | medium |
| Dwarf hairgrass | co2 | recommended | none |
| Dwarf hairgrass | ferts | recommended | none |
| Dwarf hairgrass | difficulty | 2 | 1 |
| Red root floaters | band | high | medium |
| Red root floaters | ferts | recommended | required |
| Water lettuce | ferts | recommended | none |

22 of 24 plants change at least one field; full old/new data per plant: `data/PE1-B20-plant-traits/plant-needs-old-vs-new.json`.

## End to end: the B-10 matrix fixtures with the switch on

44 fixture tanks (house examples, recorded starters, audit problem cases), each run through the generator and the verdict surface with the switch on and compared with today's recorded output (`baseline.json`). **22 of 44 fixtures change.**

| Fixture | Lines changed | Gaps vs sourced expectations (off / on) | First changes |
|---|---|---|---|
| ex-planted | 2 | 0 / 0 | `plants.fit.stem`: plainer (stays sparse and leggy without CO2) -> thrives<br>`plants.fit.stemred`: struggles (needs injected CO2; needs liquid ferts) -> struggles (needs liquid ferts) |
| ex-iwagumi | 1 | 0 / 0 | `plants.fit.grass`: struggles (needs root tabs in plain gravel or sand) -> thrives |
| ex-paludarium | 2 | 0 / 0 | `plants.fit.grass`: struggles (needs root tabs in plain gravel or sand) -> thrives<br>`plants.fit.sword`: struggles (needs root tabs in plain gravel or sand) -> plainer (grows slower and plainer without root tabs or aqua soil) |
| ex-arid | 1 | 0 / 0 | `plants.fit.hairgrass`: struggles (needs root tabs in plain gravel or sand) -> thrives |
| ex-blackwater | 3 | 0 / 0 | `plants.fit.crypt`: struggles (needs root tabs in plain gravel or sand) -> thrives<br>`plants.fit.ozelot`: struggles (needs root tabs in plain gravel or sand) -> plainer (grows slower and plainer without root tabs or aqua soil) |
| st-ember-nano | 4 | 0 / 0 | `gen.finishLush[1]`: plant:hornwort x10 -> plant:ludwigia x6<br>`gen.finishLush[2]`: plant:sword x1 -> plant:stem x4 |
| st-neon-cory | 5 | 0 / 0 | `gen.finishLush[0]`: artificial:plasticstem x14 -> plant:carpet x1<br>`gen.finishLush[1]`: artificial:plasticsword x2 -> plant:grass x2 |
| st-danio | 3 | 0 / 0 | `gen.finishLush[3]`: plant:sagittaria x6 -> plant:hairgrass x5<br>`gen.finishLush[4]`: stone:river x5 -> plant:sagittaria x1 |
| st-dart-paludarium | 8 | 0 / 0 | `gen.finishLush[0]`: artificial:plasticstem x5 -> plant:anubias x3<br>`gen.finishLush[1]`: artificial:plasticsword x3 -> plant:fern x5 |
| pleco-neon | 9 | 0 / 0 | `gen.finishLush[0]`: artificial:plasticstem x6 -> plant:anubias x2<br>`gen.finishLush[1]`: artificial:plasticsword x1 -> plant:carpet x3 |
| goldfish-rooted | 5 | 0 / 0 | `verdict.bars[3]`: filter ok 42% -> filter ok 41%<br>`verdict.filterLoad`: ok 42% -> ok 41% |
| silverdollar-plants | 3 | 0 / 0 | `plants.fit.crypt`: struggles (needs root tabs in plain gravel or sand) -> thrives<br>`plants.fit.stem`: plainer (stays sparse and leggy without CO2) -> thrives |
| jackdempsey-plants | 2 | 0 / 0 | `plants.fit.grass`: struggles (needs root tabs in plain gravel or sand) -> thrives<br>`plants.fit.sword`: struggles (needs root tabs in plain gravel or sand) -> plainer (grows slower and plainer without root tabs or aqua soil) |
| carpet-amazonia | 6 | 0 / 0 | `gen.finishLush[0]`: artificial:plasticstem x14 -> plant:carpet x1<br>`gen.finishLush[1]`: artificial:plasticsword x2 -> plant:grass x2 |
| carpet-pea | 6 | 0 / 0 | `gen.finishLush[0]`: artificial:plasticstem x14 -> plant:carpet x1<br>`gen.finishLush[1]`: artificial:plasticsword x2 -> plant:grass x2 |
| discus-86 | 13 | 2 / 1 | `gen.finishLush[0]`: artificial:silkstem x20 -> plant:anubias x4<br>`gen.finishLush[1]`: plant:anubias x4 -> plant:carpet x19 |
| hornwort-82 | 5 | 0 / 0 | `gen.finishLush[0]`: artificial:plasticstem x14 -> plant:carpet x1<br>`gen.finishLush[1]`: artificial:plasticsword x2 -> plant:grass x2 |
| angel-neon | 8 | 1 / 1 | `gen.finishLush[0]`: artificial:silkstem x15 -> plant:carpet x3<br>`gen.finishLush[1]`: artificial:silksword x1 -> plant:grass x4 |
| gbr-plants | 6 | 0 / 0 | `gen.finishLush[1]`: plant:fern x1 -> plant:carpet x6<br>`gen.finishLush[2]`: plant:grass x11 -> plant:fern x1 |
| mystery-molly-plants | 5 | 0 / 0 | `verdict.bars[3]`: filter ok 26% -> filter ok 25%<br>`verdict.filterLoad`: ok 26% -> ok 25% |
| hornwort-84 | 6 | 1 / 0 | `gen.finishLush[0]`: artificial:plasticstem x14 -> plant:carpet x1<br>`gen.finishLush[1]`: artificial:plasticsword x2 -> plant:grass x2 |
| cpo-plants | 2 | 0 / 0 | `plants.fit.crypt`: struggles (needs root tabs in plain gravel or sand) -> thrives<br>`plants.fit.sword`: struggles (needs root tabs in plain gravel or sand) -> plainer (grows slower and plainer without root tabs or aqua soil) |

Gaps against the sourced expectations (`intended.json`), all fixtures: off 13, on 11.

## Raw data

- `research/chatgpt/data/PE1-B20-plant-traits/plant-needs-old-vs-new.json`: per plant, old and new value of every migrated field.
- `research/chatgpt/data/PE1-B20-plant-traits/matrix-fixtures-switch-on.json`: per fixture, every changed output path with its off and on value, and the gap counts.
- Earlier steps: `research/plants/b20-before-after.md` (gate and live verdict grid, 24 plants x 25/40/65 PAR x 3 care levels).

## Measurement record

1. Commit benchmarked: the commit that adds this file (see queue entry); baseline = main before it. Nothing here is a performance measurement: these are deterministic output comparisons.
2. Configuration: node vitest, no browser, no graphics. Fixtures: `test/fixtures/matrix/fixtures.json`; clock fixed by the harness (`NOW` 2026-12-05).
3. Individual results: the two JSON files above (no averages).
4. Reproduce: `GEN_TRAIT_CONSUMERS=1 npx vitest run test/traitConsumers.test.ts`.
5. Limits: the matrix covers ~40 tanks, not every tank; several consumers (`kitlight`, `swaps`, `plantNeeds` view, nitrogen) are exercised only where a fixture reaches them, and their per-consumer outputs are not diffed separately; nothing was looked at in a browser.

## Open for Nathan (R318)

1. Carpet item: Monte Carlo (sourced) or HC Cuba (today's values). 2. May the table's PAR estimates ship, labelled as estimates. 3. Make the switch the default (then retire the old tables, one consumer at a time).
