# R319 (B-17): four body-mass rows corrected, space factors refit in the same change (lane PR1, 2026-12-06)

**What was asked:** BACKLOG row 17: demasoni, labeo and scarletbadis get a family or 3D-volume mass, rummynose about 0.75-1.0 g at 50 mm, pandacory stays; refit the space factors in the same change; report every verdict the B-10 matrix changes.

## The rows (mass at the species length; `src/data/bodymass.json`, sources in `scripts/lw-sources.json`)
| Species | Before | After | 3D body (`bodyvolume.json` x 1.02) | After / 3D | How |
|---|---|---|---|---|---|
| demasoni, 70 mm | 1.69 g (class default a 0.00389, b 3.12) | 3.9 g | 3.09 g | 1.26x | estimate between the 3D body and the cichlid family row (4.9 g); `volume-estimate` |
| labeo, 120 mm | 9.06 g | 24.4 g | 25.9 g | 0.94x | Labidochromis caeruleus row (a 0.01445, b 2.99), `fishbase-family` |
| rummynose, 50 mm | 0.59 g | 0.90 g | 0.76 g | 1.19x | inside the 0.75-1.0 g the challenge gave; the congener row (1.7 g) would overshoot; `volume-estimate` |
| scarletbadis, 22 mm | 0.046 g | 0.139 g | none (no body plan) | n/a | glowlight tetra row (a 0.01259, b 3.05) as a stand-in; `estimate`, not a species row |
| pandacory | unchanged | unchanged | 3.0 g (3.3x) | | per the backlog; a note records the open 3D disagreement and the 0.41x genus-median condition factor |

## Space factors refit (`src/data/spacefactor.ts`)
Factor x mass^0.45 x the under-2 g discount is held: demasoni 1.89 -> 1.04 (now over 2 g, so no tiny discount), labeo 1.32 -> 0.85, rummynose 1.47 -> 1.22, scarletbadis 1.58 -> 0.95. One-species tank, 36 gal (36 x 12 x 18 in), water-column Space reading before -> after: demasoni x20 102.6 -> 103.0 %, labeo x18 144.8 -> 145.5 %, rummynose x20 62.5 -> 62.7 %, scarletbadis x10 12.9 -> 12.8 %: all within 1 %. (A per-fish check against the old row is in `test/bodymass.test.ts`.) `scripts/space-factors.mjs` regenerates the whole file from `research/fit.tsv`; re-running it would undo these four lines until fit.tsv is refitted.

## B-10 matrix: verdicts that change
Only one fixture moves (`all-mbuna`, 78.8 gal): floor 45 % -> 55 %, filter 27 % -> 44 %. Its verdict words are unchanged (floor ok, filter ok, tank minimum meets recommended); water stays 71 %. No other fixture changes. The baseline diff is in the same commit.

## Other readings that move (by design: mass is heavier, so waste and floor footprint grow)
| One-species tank, 36 gal | floor before -> after | filtration before -> after |
|---|---|---|
| demasoni x20 | 54.8 -> 72.5 % | 4.1 -> 8.4 % |
| labeo x18 | 86.4 -> 120.2 % | 15.7 -> 64.6 % |
| rummynose x20 | 0 -> 0 | 1.7 -> 2.4 % |
| scarletbadis x10 | 0 -> 0 | 0.1 -> 0.3 % |
Labeo x18 now reads floor 120 %; Space (the larger of water and floor) is still 145 % from the water column, so the headline reading is unchanged. **Accepted by Nathan (2026-12-06, via Coordinator 35, "D5 accept"):** a labeo floor of 120 % is consistent with the 145 % headline and stands as is. (The floor model uses mass directly.)

## Checks
- New in `test/bodymass.test.ts`: condition factor (mass over length cubed) within 0.5x-2x of the genus median, for genera with 3+ species, unless a row has a note (pandacory has one); the three fixed rows are within 1.3x of the 3D mass; none of the four keeps the 0.00389 / 3.12 default; rummynose is 0.75-1.0 g; each fish's own space load is within 10 % of before.
- `scripts/body-mass.mjs` cannot be re-run on this tree (it throws on `bluetangc`, which has no row in `lw-sources.json`, before this change), so `bodymass.json` was updated by hand for the four rows and the table check lives in the test instead.
- Provenance: new `fishbase-family` and `volume-estimate` branches in `src/data/provenance.ts`; scarletbadis stays `estimate` (claimed).
- Ran: bodymass, spaceaudit, spaceband, stocking, nitrogen, starterfull, starters2, examples, aqcompare, provenanceTankmin, hvMethodPage, regressionMatrix; `GEN_RULE_STATUS=1 npx vitest run test/hvNoRedAudit.test.ts` (its regenerated `ruleStatus.json` and `hv-pair-severity.md` carried unrelated drift from other lanes' species, so they were not committed).

## Not validated
Whole-app starter re-bless beyond the tests listed; the scarletbadis mass is a stand-in estimate (a species length-weight row or a body plan would replace it); no live check yet.

## Queue entry and status
Merged to main as build 4836 (entry `ready/pr1-price-override-56896f-cd5730933`; live after the deploy, not yet checked on tanklook.com). Two earlier entries failed the queue gate because stored calibration fixtures still held the pre-B-17 masses: `test/calibtables.test.ts` (round tables, `GEN_RETABLE=1`; rummynose space reading +0.09 points) and `test/calibv4.test.ts` (`research/calib/fit-round-1-2-3a-3.{json,md}` re-fit with `node scripts/calib-fit.mjs`; water x0.943 -> x0.9425, floor x1.007 -> x1.0074). `research/calib/tables/v4.json` was regenerated too (`GEN_RETABLE_V4=1`). A sweep of the 86 test files that read stored fixtures or the four species, run on the final tip, passed (1092 tests, 7 skipped GEN_ modes).
