# Eval 2: is the verdict right? (2026-11-29)

A Sonnet subagent ran this, using about 150k tokens. It could not write files, so the parent chat saved its report here. The raw data is in `raw.json` (round 1, open top), `raw2.json` (round 2, glass lid) and `run.log`. The scratch test has been deleted, and no src or test files were touched.

**Method.** A scratch vitest built each setup from `defaultSetup()` and read five outputs:
- `summaryOf()`: the five-category verdict
- `stockingMemo()`: room used %
- `lifeSupportOf()`
- `demandOf(defaultProfile())`: price and warnings
- `tankSummary()`

Every tank was standard US glass at 90 % water, with one heater, the default filter and the beginner profile. In round 1 the tops were open, which adds real "needs a lid" Problems for bettas, danios and kuhlis. Those are real but are not stocking verdicts, so the scores below come from round 2, with a lid.

## Known-good expert lists
| Setup | Tool says | Score |
|---|---|---|
| 40 gal: 15 cardinal, 8 cory, 1 gourami | Compatible, 56 %, $636 | OK |
| 55 gal: 15 harlequin, 10 cory, 1 bristlenose | Compatible, 71 %, $657 | OK |
| 10 gal: 8 ember tetra | Compatible, 54 %, $296 | OK |
| 29 gal: 1 fancy goldfish | Caution, 43 % ("usually kept alone only by necessity") | Fine, slightly nannying |
| 40 gal: 20 guppies / 8 mollies | Caution (sex ratio), 72 % / 43 % | Fine |
| 20 gal: 12 neon + 3 kuhli / 20 neon + 4 kuhli | Caution 77 % / Problem 107 % | Fine / mild false red |
| 10 gal: betta, 8 chili, 5 panda cory, 2 nerite (Co-Op's flagship) | Problem, 107 % (floor minimum "estimated from a gallon figure"; chili vs nerite pH) | **False red** |
| 55 gal: 6 angelfish | Problem: needs 15.7 in front to back, the tank is 13 in | False red, moderate (sourced) |
| 20 gal reef starter (BRS list) | Problem: royal gramma wants 30 gal, firefish 30 in | False red, moderate |
| 20 gal unheated: 12 danio + 5 cory | Problem 114 %, cory floor; heater caution | False red |
| 40 gal: 1 oscar | Problem: wants 59 in long, the tank is 36 in | Right |

Of these 11 lists, 3 came out green, 3 amber and 5 red. Every red traces back to a stated source or a labelled estimate, not to a bug. The tool leans conservative.

## Bad or tricky setups (about 20)
- **Correctly red or amber, never green:**
  - oscar in a 20 gal; oscar with neons or shrimp
  - arowana in a 55; blue and yellow tang in a 30
  - freshwater and saltwater animals together
  - puffer with guppies; discus with mbuna
  - rival sharks; axolotl with neons
  - a 10 gal overstocked to 403 %
- **Missing gear:** no heater gives Caution, with the reason (assumed 70 F room) and a Fix button. No filter works the same way.
- **Under-warns, moderate:** 2 goldfish + a betta in a 40 gal is only Caution. It names the shared 75 F, but not the waste load or the risk of harassment.
- **Under-warns, mild:** 3 bettas get only Caution, "expect fighting".
- **Medium miss:** carpet + red stem + rotala (all need CO2) at 5 % light, or at default light with no CO2, reads **Compatible**. "Needs CO2" shows up only among the gear-list warnings. `tankSummary()` returned null headless, so the in-app PAR line could not be reproduced.
- **Weak light never named:** a 10 gal clownfish + anemone tank is red for size and nitrate, but nothing mentions light. The output is identical at 15 % light and at default light.
- **Right colour, partly wrong reason:** oscar + jack dempsey + convict is red only because of the oscar's depth minimum. The fighting risk among the cichlids appears only as "cannot check" text.

## Misses ranked by harm (no dangerous green found for animals)
1. Plants and CO2 / light are outside the verdict (medium).
2. Goldfish + betta is amber, not red.
3. Several bettas are only amber.
4. The anemone's light shortfall is never mentioned.
5. False reds on published expert lists cost trust with experienced keepers.
6. The red for the cichlid trio rests on a single minimum.

## R163 honest verdict
- **Closed:**
  - Missing heater or filter is amber, with a Fix button.
  - Judgment-only pH, GH and look-alike rules are capped at Caution.
  - "(the tool cannot check this)" lines appear.
- **Not closed:**
  - Fable's rule was "a judgment can never render red". Predation (971 pair lines), temper (922) and fin-nipping are judgment-only and still render red, tagged "our judgment". They were right every time here, but it is an exception to the policy.
  - Plants and light are outside the verdict.
- **Tracking is stale:** requests.md says R163 is not merged, but the behaviour is in the tree.
- **Never validated:** the nitrate rule fires Problem on most heavily stocked tanks.

## Trust grade: B-
It points the right way on every dangerous case tried, with specific, sourced reasons and a fix. Against that, 5 of the 11 expert lists come out red, and plants have no verdict.

**Not covered:**
- the live UI (engine only)
- sex and age variants
- prices beyond a quick sanity read
