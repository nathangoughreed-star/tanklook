# R351 / NM1: nitrogen model assumptions, paired fixtures, sensitivity and the verified-vs-calibrated boundary (lane NM1, 2026-12-11)

Model under review: the nitrogen budget in `src/scene/nitrogen.ts` as of build 5361 (origin/main `6d39da5a0`), with `?nitrogen` (B-18, R320; lanes NR1-NR3) both OFF and ON. Default is still OFF. **No model behavior changed in this block**; the lane adds one test, two fixture files and raw data. Continues `NR2-B18-nitrogen-corrections-2026-12-08.md` and `NR3-B18-nitrogen-labels-2026-12-09.md`.

## Asked vs done

| Ask (CHARTER "NM1", lane brief) | Done |
|---|---|
| Paired fixed-gear / regenerated fixtures for small community, planted, big fish | 4 cases x {fixed, regenerated} x {flag off, on} = 16 pinned outputs: `test/fixtures/nitrogen/paired-cases.json` (inputs), `paired-pins.json` (results), `test/nitrogenPaired.test.ts` (pin test). |
| Units, provenance, sensitivity of every output | Tables below; sensitivity raw in `research/chatgpt/data/NM1-nitrogen/sensitivity.json`. |
| Verified vs calibrated boundary | Section 4; two conservation/identity tests added. |
| 37 expert lists as a screen only | Done (cheap): `screen37.json`, section 5. Not used to calibrate. |
| `?nitrogen` default recommendation, conditional | Section 6. |
| Defects | None that needs a failing test. One provenance mismatch (plant rates) and two model quirks, section 7. |

**What the model does NOT output.** The brief asks for predicted TAN, nitrite and nitrate. The model has no nitrite state and no ppm-TAN concentration at all. It is a steady-state mass balance of nitrogen flows (grams of N a day) with three verdicts: filter bar (percent of the safe nitrification load), nitrate rise (mg N per litre per week) and the weekly water change that holds about 40 ppm nitrate. "Build-up time" does not exist as an output: the only timing text is a fixed sentence ("cycle it, about 4-6 weeks, ammonia and nitrite at 0", `src/ui/fullnessTile.ts`). "Nitrite" appears only in test-kit and cycling advice. Any reading of the panel as "predicted TAN / nitrite in the water" would over-read it.

## 1. Paired results

Internal units: g N a day (TAN and nitrate alike, 9 mg N/L = 40 ppm as NO3, 1 ppm NO3 = 0.226 mg N/L); filter capacity g TAN a day; filter bar percent (100 = at the 70 % headroom line); water change percent of the tank a week (uncapped; routine <= 50, high 50-100 as two changes, failure beyond). Sizes in US units: tank gallons and deg F are in the pin file; the code is metric.

Cases (full inputs in `paired-cases.json`):
- **small-community**: 8 neon tetra + 4 bronze cory, 21.3 gal (20 gal long), 74.3 F, no plants.
- **heavily-planted**: 10 neon + 6 ember tetra, 42.5 gal, 75.2 F, 13 plant items incl. a floater, CO2, PAR 65.
- **oscar-75**: 1 oscar, 78.8 gal, 77 F, sword + grass.
- **discus-75**: 6 discus + 12 cardinal tetra, 78.8 gal, 81.5 F (86 F target as the matrix fixture sets it), 8 plants.

FIXED gear = the build the generator picks with the flag OFF, evaluated under both flags. REGENERATED = the generator re-run under each flag.

| Case | Gear | Flag | Filter | TAN g N/day | Filter cap g TAN/day | Filter bar % | Nitrate rise mg N/L/wk (= ppm NO3/wk) | Water change %/wk (state) |
|---|---|---|---|---|---|---|---|---|
| small-community | fixed | off | Internal filter (small) | 0.0136 | 0.0941 | 20.6 | 1.18 (= 5.2) | 13.1 (routine) |
| small-community | fixed | on | same | 0.0137 | 0.0941 | 20.8 | 1.19 (= 5.3) | 13.2 (routine) |
| small-community | regenerated | off / on | same gear both | 0.0136 / 0.0137 | 0.0941 | 20.6 / 20.8 | 1.18 / 1.19 | 13.1 / 13.2 (routine) |
| heavily-planted | fixed | off | 2 x Internal filter (small) | 0.0044 | 0.1947 | 1.3 | 0 | 0 (routine) |
| heavily-planted | fixed | on | same | 0.0034 | 0.1947 | 1.0 | 0 | 0 (routine) |
| heavily-planted | regenerated | off / on | same gear both | 0.0044 / 0.0034 | 0.1947 | 1.3 / 1.0 | 0 / 0 | 0 / 0 (routine) |
| oscar-75 | fixed | off | 4 x Sponge filter (small) | 0.2409 | 0.4793 | 71.6 | 5.64 (= 25.0) | 62.6 (high) |
| oscar-75 | fixed | on | same | 0.3694 | 0.4793 | **109.8** | 8.65 (= 38.3) | 96.1 (high) |
| oscar-75 | regenerated | off | 4 x Sponge filter (small) | 0.2409 | 0.4793 | 71.6 | 5.64 | 62.6 (high) |
| oscar-75 | regenerated | on | **sump** | 0.3694 | 1.8216 | 28.9 | 7.65 (= 33.8) | 84.9 (high) |
| discus-75 | fixed | off | 3 x Internal filter (small) | 0.2276 | 0.3971 | 79.9 | 5.22 (= 23.1) | 58.0 (high) |
| discus-75 | fixed | on | same | 0.3009 | 0.3971 | **106.1** | 6.92 (= 30.6) | 76.9 (high) |
| discus-75 | regenerated | off | 3 x Internal filter (small) | 0.2276 | 0.3971 | 79.9 | 5.22 | 58.0 (high) |
| discus-75 | regenerated | on | **4 x Sponge filter (small)** | 0.3009 | 0.5676 | 74.2 | 6.92 (= 30.6) | 76.9 (high) |

Reading it:
- The flag is a no-op for a small community (TAN +1 %), lowers TAN 22 % for a school of very small fish (the old model gave a 0.2 g fish more than 100 % of the nitrogen it ate), and raises TAN 32-53 % for big fish. Same direction and size as NR2's matrix result.
- Fixed gear shows the model's own consequence (the oscar and discus filter bars cross 100 %); regenerated shows the app's consequence (the generator buys a sump for the oscar, four sponges for the discus). With the flag on, **gear recommendations change** for big-fish stocks; that is the user-visible effect, not the bar (the filtration bar is shelved in the UI, Nathan 2026-10-30).
- The heavily planted tank: plant uptake in the model (0.0119 g N/day) exceeds the animals' whole TAN (0.0034), so predicted nitrate rise is exactly 0 and the water-change line is 0 (the 10 % routine floor in `scene/stocking.ts` still applies). This is an extreme output of an uncalibrated plant credit (section 3).
- Flag-on user text for the two high cases: "High water-change maintenance to hold nitrate near 40 ppm (see the nitrate line). The 40 ppm target is a ceiling, not a safe level: ... (Camargo et al. 2005) ...". No case here reaches the 'failure' wording; the 37-list screen does (section 5).

## 2. Provenance of every coefficient (source file = `src/data/provenance.ts` FORMULAS; research notes are in `research/filtration/`, not `research/bio/`)

| Coefficient (symbol) | Value | Status in provenance | Source / basis |
|---|---|---|---|
| Fasted TAN `BASE` | 0.00035 x W^0.75 g TAN/day (about 350 x W^-0.25 mg/kg/day, 25 C) | researched, derived | `research-fish-nitrogen.md`, `research-ornamental-excretion.md`; +-40 % stated |
| Feed TAN `TAN_PER_FEED` | 0.02 g TAN per g feed (flag off only) | researched | same |
| Ration `FEED_PCT` | 0.5 / 1 / 2 % of body weight a day | in the BASE row | assumed reference ration (user setting `feeding`), not measured feed |
| Feed N `FEED_N` (flag on) | 0.064 g N/g feed (40 % protein / 6.25) | derived | feed protein 35-45 % |
| TAN band `TAN_FRAC_MIN/MAX` (flag on) | 0.60-0.95 of N taken in | **assumption** | RAS design equation gives 0.575; 0.60 kept; small fish near 0.95 |
| Temperature | x1.07 per degree C | `stocking.ts` `tempFactor` (not re-audited here) | |
| Class factors (shrimp, snail, herp), grazers 0.75, marine x1.5 | various | `MET_CLASS` guessed (header comment); loricariid 0.6-0.9 measured | |
| Filter media rate `MEDIA_RATE` | 0.10-0.15 g TAN/L media/day | researched, low confidence | one measurement: ceramic 0.06 g TAN/L/day in a fish farm; foam untested; **code is 1.7-2.5x the one measured value** (`research-nitrification.md`) |
| Media volumes | per product | cited / derived | manuals, retailers (`filtermedia.ts`) |
| `THROUGH`, `SURFACE_RATE` 0.0004, `HEADROOM` 0.7, `FILTER_BOOST_MAX` 0.5 | | assumption | HEADROOM a conservative default; boost is Nathan 2026-10-26 |
| Plant rates `RATE_100G` | slow 0.001 / medium 0.003 / fast 0.006 g N per 100 g FW a day; floaters 0.3 g N/m2/day | "researched: one Egeria study, classes extrapolated" | see section 7: the research note's own table says 0.0014 / 0.006 / 0.012 |
| `DIE_OFF_RETURN` 0.3, CO2 x1.3 / ferts x1.1 | | researched / interpretation | note says 0.2-0.4 and x1.5 |
| `PLANT_TUNE` parHalf 17, sizeExp 1.5, sizeMax 8, patchPar 20 (flag on) | | **assumption**, "tunable, uncalibrated" | |
| Plant fresh weights `PLANTS` | per variant | **assumption** | "guesses at the item's default size" |
| Root feeders count 0.5 | | assumption | Nathan 2026-10-20 |
| `PLANT_SHARE_MAX` 0.6 / filterless 0.4 | | **assumption** | "guesses" |
| `FERT_N` | | **claimed**, no source recorded | typical label doses |
| `NITRATE_TARGET_N` 9 mg N/L (40 ppm NO3) | | cited | aquariumscience.org 40-80 ppm range; user text adds Camargo 2005 |
| Water-change state thresholds 50 %, 2 changes | | assumption | Decision 2, linear steady state |

Nothing here is an aquarium-measured value of the same quantity the model outputs.

## 3. Sensitivity (flag on, regenerated gear; water change %/wk, filter bar % in brackets)

Raw: `research/chatgpt/data/NM1-nitrogen/sensitivity.json`. Ranges are chosen from the stated uncertainty (animal coefficients +-40 %; filter rate and plant rate x0.5 / x1.5; temperature +-3 C = +-5.4 F; feeding light / heavy).

| Input | small-community | heavily-planted | oscar-75 | discus-75 |
|---|---|---|---|---|
| baseline | 13.2 (20.8) | 0 (1.0) | 84.9 (28.9) | 76.9 (74.2) |
| Feeding light / heavy | 7.1 (11) / 25.0 (39) | 0 / 0 | 44.1 (15) / 166 (57) | 40.0 (39) / 148 (144) |
| Animal TAN x0.6 / x1.4 | 7.9 (13) / 18.5 (29) | 0 / 0 | 50.9 (17) / 119 (41) | 45.5 (44) / 108 (105) |
| Temperature -3 / +3 C | 10.8 / 16.3 | 0 / 0 | 69.0 / 105 | 62.2 / 95.1 |
| Filter capacity x0.5 / x1.5 | 13.2 (42 / 14) | 0 (2 / 0.7) | 84.9 (58 / 19) | 74.0 (148) / 76.9 (50) |
| Plant uptake x0.25 / x0.5 / x1.5 | no plants: no effect | 0.2 / 0 / 0 | 85.1 / 85.1 / 84.8 | 78.1 / 77.7 / 76.1 |
| Plant share cap 40 % / 80 % | none | 0 / 0 | none | none |
| PLANT_TUNE parHalf 10 / 30, sizeExp 1 / 2 | none | 0 | <= 0.1 point | <= 0.3 point |
| Source nitrate 0 / 20 / 40 ppm | 13.2 / 26.6 / failure | 0 / 0 / failure | 84.9 / 171 / failure | 76.9 / 155 / failure |

What matters, by case: (a) **feeding level and the animal TAN coefficient** set the answer almost linearly (water change roughly halves or doubles), (b) **temperature** moves it +-20 %, (c) **source-water nitrate** matters enormously in the schedule (the 100 % denominator is 9 mg N/L minus the tap value) but is an input the user controls, (d) filter capacity moves the filter bar but not the nitrate unless the filter is overloaded; when it is (discus x0.5, bar 148 %) the unprocessed ammonia is dropped from the nitrate budget, so the water-change figure falls (74 vs 77), a bookkeeping effect, (e) the plant credit knobs (`PLANT_TUNE`, share cap) do almost nothing in a fish-dominated tank and do nothing in the planted tank until plant uptake falls below about 0.29x (break-even where plant uptake equals animal TAN; at x0.25 the rise is 0.019 mg N/L/wk, i.e. 0.2 %). The planted result "no nitrate" therefore rests on the plant rate being at least about a third of the modeled one.

## 4. The boundary

**Numerically verified** (the code computes what its equations say; tests prove it): TAN is conserved across plants, bacteria and unprocessed (`byPlants + byBacteria + unprocessed = TAN`, 1e-12); filter bar = (TAN - plant uptake) / (0.7 x filter capacity); water change = nitrate rise / (9 mg N/L - source nitrate); the three shares sum to 1; an independent replica of the mass balance in the test reproduces `nitrogenBudget` at the identity (so the sensitivity table is the model's own arithmetic); flag-on TAN over estimated N intake stays inside 0.60-0.95 for the oscar and discus animals; flag-off parity with the pre-B-18 engine (NR1) and the NR3 cancellation identity still pass. Every pinned number above is reproducible from `test/nitrogenPaired.test.ts`.

**Calibrated prediction** (do the numbers match real tanks): **not established, for any output.** No measured tank (stock, feeding, plants, weekly nitrate rise, filter) has been compared with the model. The inputs that dominate the sensitivity table (the TAN coefficient and the 0.60-0.95 band, the feeding reference ration, the plant credit, the media rate) are each an extrapolation from one or a few studies, or an assumption. The 40 ppm target is a hobby rule of thumb (the app text itself says the ceiling is not safe for sensitive species).

**What the 37 expert lists can and cannot do.** An accepted published list says a seller or writer considers a stocking workable; it does not give a TAN or nitrate. It can only flag outputs that contradict that judgment (section 5). It cannot move any coefficient.

## 5. The 37 published lists as a screen (flag off vs on; max counts, default filter, `screen37.json`)

TAN on/off ratio across the 37: min 0.67, median 1.01, max 1.53. Water-change states: off 35 routine / 1 high / 1 failure; on 30 / 5 / 2. Surprises flagged:

| List | Change |
|---|---|
| Co-Op 40 gal flowerhorn | TAN x1.53; high -> failure; filter bar 106 -> 207 % |
| Co-Op 55 gal angelfish school | already failure off; bar 146 -> 226 % |
| Co-Op 29 gal angelfish pair | filter bar 31 -> 105 %; routine -> high (water change 19 -> 75 %) |
| Aqueon 29 gal fancy goldfish (4) | bar 77 -> 206 %; routine -> high |
| Gensou 55 gal combo A; Saltwater Blog 40 and 55 gal damselfish | routine -> high (water change roughly doubles) |
| Fishkeeping World 10 gal ember school | TAN x0.67 (tiny fish) |

So flag on makes a published two-angelfish 29-gallon tank and several goldfish and marine lists read as high-maintenance. That is consistent with the model's direction (more TAN from big fish), and these lists are exactly the stockings the old model under-counted on mass-balance grounds. It is a screen for review, not evidence that the new numbers are right or wrong.

## 6. `?nitrogen` default recommendation (conditional; Nathan decides)

**Keep the default OFF now.** Flag-on is better supported than flag-off on mass-balance grounds for large animals (NR1/NR2: old TAN was 0.37-0.45 of the nitrogen fed for a big fish, below the 0.575 design reference), neutral for small communities, and it changes the gear the generator recommends for big-fish stocks. But no output is calibrated. Conditions for turning it on by default:

1. **Calibration.** Compare model nitrate rise (mg N/L/wk) and weekly water change against logged real tanks: a handful each of small community, heavily planted and big-fish tanks with known stock, feeding, plants, filter and measured weekly nitrate rise. Predeclare the acceptance rule before looking (suggest: right ordering across the three cases and within a factor of about 1.5; ChatGPT may tighten it). The planted case needs the most scrutiny because the model predicts exactly zero nitrate there.
2. **Wording.** Flag-on shows no label that the numbers come from a different model; flag-on only rewrites the nitrate-failure line. Before a default flip the user-facing copy should say the figures are a modeled steady-state estimate, that it does not predict nitrite or the ppm TAN reading, and widen the caveat (below).

Flag-on wording users see now, and what it promises:
- Panel rows (`src/ui/logic/habitat.ts` `nitrogenRows`): "Animals make N mg N as ammonia (TAN), on normal feeding"; "Plants take ..."; "Filter bacteria ... the bar is full at ..."; "Nitrate rises about N mg N/L a week."
- Caveat line (`src/ui/fullnessTile.ts`): "Rough figures: animals +-40 %, plant and bacteria rates from few studies." It promises roughly +-40 % on the animal term and flags weak plant and bacteria rates. It does not cover the 0.60-0.95 TAN band, the reference ration, the plant credit's PAR and size heuristics, or the nitrate target, so under flag on it understates the uncertainty of the new parts.
- Cycling line: "A new filter has no bacteria yet: cycle it (about 4-6 weeks, ammonia and nitrite at 0) before the full stock goes in." Static advice, not a model output.
- Failure caution (flag on only, `nitrateFailureText`): "With an assumed source-water nitrate of 0 ppm (none entered), the modeled weekly schedule (at most 2 water changes of 50 percent) cannot keep this stock near the 40 ppm nitrate target", or with the entered value. It promises only that a modeled schedule of at most two 50 % changes a week would not hold the stock near 40 ppm; the word "modeled" is accurate.
- High caution (both flag states): "High water-change maintenance to hold nitrate near 40 ppm", plus the Camargo ceiling sentence.

## 7. Findings and defects

No failing test was needed. Three items for the owner:
1. **Provenance mismatch, plant rates** (`src/scene/nitrogen.ts` `RATE_100G`, `src/data/provenance.ts`). The coded rates (0.001 / 0.003 / 0.006) are 0.7x / 0.5x / 0.5x of the research note's own table (0.0014 / 0.006 / 0.012, `research/filtration/research-plant-nitrogen.md`), and the die-off (0.3 vs 0.2-0.4) and CO2 (1.3 vs 1.5) differ too. I found no recorded rationale (HANDOFF-archive SE2 entry states the coded values without a reason). The conservative direction (less plant credit). Fix brief: either add the rationale to the `RATE_100G` provenance row or align the constants; the second moves engine numbers and triggers the GEN_RETABLE rules, so do it as its own lane. Effect on the planted case is nil at x0.5 (section 3), large only below x0.29.
2. **Quirk, overloaded filter lowers the nitrate figure.** Unprocessed TAN is excluded from the nitrate budget, so a weaker filter reports a smaller water-change need (discus x0.5: 74 vs 77 %). By design (the unprocessed ammonia is shown separately), but a user reading only the water-change line could misread it.
3. **Source nitrate at the target reports "failure" for a tank that adds no nitrate** (planted case with a 40 ppm tap: state failure, uncapped Infinity). Per Decision 2 by design ("no change can lower it"), the copy says "for this stock". Question for the owner whether a stock with rise 0 should be a failure.

## Not validated

No aquarium measurement of any kind; no browser or flag-on UI screenshot (wording quoted from the code, not seen on screen); the filtration bar is shelved in the UI, so bars are reported only as model output; the 37-list screen used each list's max counts, the default filter and standard tank dimensions, not the generator's gear; marine cases (damselfish lists) appear only in the screen; `tempFactor` and `MET_CLASS` provenance not re-audited; the replica in the test covers only the module-private constants the sensitivity table varies; fixtures cover four tanks, not the full matrix (NR2 covers that); build-up time and nitrite are not modeled so nothing could be checked.

## Open questions for ChatGPT

1. Is "keep default OFF until a small set of real-tank nitrate logs agree within a factor of about 1.5 and the copy says 'modeled steady-state estimate'" the right bar, or would you set another acceptance rule?
2. The planted tank predicts exactly zero nitrate. Is a plant credit that fully absorbs the animals' nitrogen acceptable in a default, or should the credit be capped (for example never more than a share of the fish N) until measured?
3. Should the caveat line be rewritten when `?nitrogen` is on to cover the 0.60-0.95 band and the plant credit?
4. Should a "failure" verdict be possible when the stock adds no nitrate (source water alone at or over the target)?

## Raw data

`research/chatgpt/data/NM1-nitrogen/paired.json` (the 16 pinned outputs, full fields incl. nitrate warning text), `sensitivity.json` (all rows per case), `screen37.json` (37 lists, flag off/on, flags), `test-run.txt` (vitest output). Pinned copies: `test/fixtures/nitrogen/paired-cases.json`, `paired-pins.json`. Reproduce: `NM1_DUMP=research/chatgpt/data/NM1-nitrogen npx vitest run test/nitrogenPaired.test.ts` (add `NM1_PIN=1` to rewrite the pins); the default run checks the pins: `npx vitest run test/nitrogenPaired.test.ts`. Not saved: browser screenshots (none taken).

## Queue and status

See the lane report (queued, not yet merged or live at the time of writing). `npm run build` passes (1289 KB of 1350 KB budget).
