# QA24: one price for the inferred marine skimmer (2026-12-11)

## Asked vs done
Asked: on a marine tank the flag-off (default) total priced the inferred hang-on skimmer with the flat in-sump row `gear:skimmer` ($302), while the same gear priced through techDemand (flag on / any Tech choice) is the hang-on skimmer sized to the tank ($136 on 16 gal). Make one price; do not change which gear is inferred or ?fitgear. Coordinator add-on (ChatGPT review of CH2 L2): check skimmer kind, size, overrides and sump controls before generalizing; no filter/heater/lid change without its own test.
Done: `src/demand/engine.ts` (the salt line of the wet-gear block) prices the skimmer of a tank with no `S.tech` through `optionCost(S, 'skimmer', techOf(S).rows.skimmer)` (src/scene/tech.ts), the same function techDemand calls. The flat row stays only as a fallback when the option has no priced part. With `S.tech` set techDemand still replaces the row, so explicit picks, sump choices and ?fitgear are unchanged. Filter, heater and lid were NOT touched.

## Before / after (cost header setup total, 2 clownfish; freshwater 2 neon tetra)
| tank | flag off before | flag off after | flag on | skimmer off before / after / on |
|---|---|---|---|---|
| 16 gal marine (door) | $664 | $498 | $488 | $302 / $136 / $136 |
| 40 gal marine (g40b) | $826 | $746 | $671 | $302 / $223 / $223 |
| 90 gal marine (g90) | $1,247 | $1,274 | $954 | $302 / $329 / $329 |
| 20 gal freshwater (g20l) | $175 | $175 | $214 | no skimmer |
| reef example (no tech, setup mean) | 3673.971 | 3664.219 | n/a | skimmer line only; upkeep, minutes, risk unchanged |
| clownnano example (no tech, setup mean) | 1606.355 | 1456.816 | n/a | skimmer line only (flat row mean 250 -> sized hang-on 120 mode); re-pinned in test/gearFilters.test.ts and test/tech.test.ts |
Raw: research/chatgpt/data/QA24-skimmer/before-after.json.

## Case table (test/qa24-skimmer.test.ts, test/ch2b-challenge.test.ts; all pass)
| case | result |
|---|---|
| kind: no tech infers hang-on (g20h, g40b, g75, g90, g125) and is priced by the hang-on option row | pass |
| size: price rises with tank volume (5 sizes, more than 2 distinct values) | pass |
| no tech equals the same inferred rows written as tech | pass (g20h, g75) |
| user price override (key `skimmer`) replaces it exactly, marked yours, guess kept; with and without tech | pass |
| explicit skimmer product pick prices as that product, differs from the inferred one | pass |
| sump choice (g75, g125 with a sump filter): skimmer is the in-sump option row, differs from the hang-on | pass |
| 16 gal flag off == flag on == $136 (was it.fails) | pass |
| 90 gal flag off == flag on | pass |
| freshwater: no skimmer line, total $175 unchanged | pass |

## Findings
- The skimmer line now equals flag on at every size. On 90 gal it goes UP ($302 -> $329): the flat row was a 75 gal in-sump price; the sized hang-on at 90 gal costs more.
- Without S.tech, inferTech always infers a hang-on skimmer, at any size (the in-sump skimmer needs a sump filter, which only an explicit Tech choice gives). So "a marine tank >60 gal gets a sump skimmer" is not true of the no-tech default; sump pricing is the techDemand path and is unchanged.
- The $136 / $223 / $329 sizes come from the existing optionCost parts; I did not re-source them against retailer pages.

## Remaining gap, NOT changed
Filter, heater and lid still differ between flag off and flag on (16 gal: filter $66 vs $30, heater $35 vs $30, lid none vs $30; 40 gal: filter $131 vs $60, heater $96 vs $30; 90 gal: filter $471 vs $119, heater $96 vs $44). They are different models (engine defaultFilter/defaultHeater sizing vs the Tech option rows), flag on at 90 gal shows a hang-on filter where inferTech says canister above 60 gal, and the flag-on lid is a separate drawn item. Totals therefore still differ by that amount.

## Files
- src/demand/engine.ts
- test/ch2b-challenge.test.ts (it.fails flipped; 90 gal and freshwater tests added)
- test/qa24-skimmer.test.ts (new)
- research/chatgpt/data/QA24-skimmer/before-after.json

## Not validated
- No browser or visual check; numbers come from the cost view in vitest.
- Targeted vitest only (no full suite). Sized skimmer prices not re-sourced.

## Open questions for ChatGPT
1. Should flag-off filter and heater also move to the Tech option path (filter $66 -> $30 at 16 gal), or is the engine's turnover sizing better for marine? Each needs its own tests first.
2. Is a hang-on skimmer at 90 gal ($329) a sensible default, or should inferTech infer a canister plus sump skimmer above 60 gal on salt?
