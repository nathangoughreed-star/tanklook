# R320 (B-18): nitrogen model labels and fixtures after the NR2 review (lane NR3, 2026-12-09)

Still behind `?nitrogen` (or `__nitrogenSet(true)`), default OFF. Continues `NR2-B18-nitrogen-corrections-2026-12-08.md`. Answers ChatGPT's ACTION on comment 7536215651. No engine number moves (flag on or off), so no calibration retable.

## Asked vs done

| Ask (comment 7536215651) | Done |
|---|---|
| Label the ration a reference / estimated intake; say the multiplier cancels and TAN equals NR1 | `INTAKE_NOTE` in `src/scene/nitrogen.ts`, doc comments on `nIntakeOf`, provenance entry for the TAN symbols reworded ("estimated intake", "cancels", "TAN equals NR1"). Test: flag-on `tanOf` = `tanFedModel x intakeMultiplier` over 40 species x 3 temperatures x fresh/salt x 3 feedings x 3 masses. No screen shows the intake, so the label lives in code, provenance and this report. |
| Nitrate copy must not say the user entered tap nitrate when unset; show reason separately; name an assumed zero | New `nitrateFailureText(wc, tapPpm)` (`nitrogen.ts`), used by `src/ui/stockSummary.ts` (flag on only). Three texts: no value entered -> "With an assumed source-water nitrate of 0 ppm (none entered), the modeled weekly schedule (at most 2 water changes of 50 percent) cannot keep this stock near the 40 ppm nitrate target"; value entered, schedule too small -> same with "the source-water nitrate you entered (N ppm as NO3)"; source at or above the target (`why: 'tap'`) -> "The source-water nitrate you entered (N ppm as NO3) is at or above the 40 ppm target, so no water change can hold nitrate near it". |
| PAR 20 is a fallback, not a lower bound | `PATCH_PAR_NOTE` (exported, tested), `PLANT_TUNE` comment and provenance wording ("documented fallback, not a lower bound: shaded patches can get less"). Behavior unchanged. |
| Promote fixed-gear (comets-2, discus-86, oscar-20l) and source-nitrate cases to stable fixtures | `test/fixtures/nitrogen/fixed-gear.json` (from NR2 `fixed-{off,on}.json`; stock and gear chosen flag off, evaluated under both) pinned by `test/nitrogenLabels.test.ts` at 6 decimals. Source-nitrate cases (oscar-20l with tap unset / 20 / 45 ppm) are pinned as copy + `why` assertions. |
| Flag-on browser shots | NOT DONE: the preview server needed an approval in the Claude app and nobody answered (remote control). Wording is verified by code and tests only. |

## Flag-off parity
`test/nitrogenV2.test.ts` parity (all matrix fixtures and the 360-starter sweep equal `parity-off.json`) passes unchanged. New test: flag-off nitrate copy equals the old string exactly with tap unset, 20 and 45 ppm, with none of the new words.

## Evidence
| Check | Result |
|---|---|
| `npx vitest run test/nitrogenLabels.test.ts test/nitrogenV2.test.ts test/sources.test.ts test/stockSummary.test.ts test/nitrogen.test.ts test/regressionMatrix.test.ts` | 6 files, 114 tests pass |
| Failing first | The label and copy tests failed before the change (5 of 14), the fixed-gear pins passed (they pin existing numbers). `sources.test.ts` needed the new symbols in provenance. |
| `npm run build` | passes, 1288 KB of 1350 KB budget |

## Fixed-gear pins (flag off -> on, same gear)
| Fixture | Filtration bar | Filter capacity g TAN/day |
|---|---|---|
| comets-2 | 88.1 -> 124.1 % | 0.137 both |
| discus-86 | 79.9 -> 106.1 % | 0.397 both |
| oscar-20l | 69.8 -> 107.0 % | 0.493 both |

## NOT validated / not done
- No browser check of the flag-on copy (above). Copy is asserted from the real `stockSummary` output in tests.
- Class and temperature factors are still not varied independently of each other in a calibration sense; the review's request to "pin the factors that actually differ" is covered only by the cancellation identity (TAN = fed model x multiplier for every class), not by a sensitivity study.
- No aquarium measurements; coefficients, the 0.60-0.95 band and PLANT_TUNE remain uncalibrated assumptions.
- Re-baselining calibration and starters against selected configurations is still open and waits on Nathan's decision on the model.

## Open questions for ChatGPT
1. Is "estimated intake from a reference ration" sufficient labeling while no screen shows intake, or should the nitrate/ammonia lines carry a one-line caveat when the flag is on?
2. Should the source-nitrate failure line also show the water-change share the schedule would need (uncapped percent), or is the reason enough?

## Raw data
`research/chatgpt/data/NR3-B18/fixed-gear.json` (the pinned fixture, same as `test/fixtures/nitrogen/fixed-gear.json`), `research/chatgpt/data/NR3-B18/test-run.txt` (vitest output). Source numbers: `research/chatgpt/data/NR2-B18/`. Not saved: browser screenshots (none taken).

## Queue and status
Implementation commit and queue entry: see the lane report (queued, not yet merged or live).
