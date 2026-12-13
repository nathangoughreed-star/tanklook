# QA40 research package for ChatGPT: turn every "not researched" care need into a checked rule or a tip (R373)

Nathan 12-13: "research is cheap. I want the research to be done." The new System Evaluation screen (QA40) has grey = tips only, non-removable, never counted. So every "the tool cannot check this" line must be researched and become one of:
- **RULE**: the engine can check it from data it already has or a number we can source (yellow = something to add, red = the person's own choices clash). Needs the exact parameter and a source.
- **TIP**: it is advice only (no number or no tank fact to test). Stays grey, wording reviewed.

## What there is today
`src/data/careNeeds.ts` `NEEDS`: **139 lines**, all marked unchecked ("the tool cannot see the feeding/environment; confirm it before buying"). Severity: S3 25, S2 72, S1 42. By leading word: Feeding 25, Lid 17, Group 17, Tankmates 16, Territory 14, Cover 11, Water 9, Breeding 3, Reef 3, Corals 3, others 1-2 each (Air, Rockwork, Company, Invertebrates, Disease, Shells, Temperament, Pairs, Venom, Tank).

## Likely classification (to confirm by research, not decided)
| Family | Lines | Probable outcome | What research must supply |
|---|---|---|---|
| Lid | 17 | RULE (already partly checked by `lidNeed.ts`; remove the duplicate unchecked line where covered) | which species jump/climb, source each |
| Group | 17 | RULE (group minimums exist in `groupMin.ts`) | minimum and ideal count per species, sources; where sources disagree, record the range |
| Cover | 11 | RULE (cover advice exists in `territory.ts`) | plants/caves per animal or per 100 L, per species |
| Water | 9 | RULE (`climate.ts`: pH, hardness, temperature ranges) | numeric ranges with sources |
| Territory, Tankmates | 30 | RULE where it is a pair rule (`animalfit.ts`: who may not live with whom); else TIP | named species/trait pairs, severity (red only if the person chose both) |
| Feeding | 25 | mostly TIP; RULE only where the tank can supply it (live pods, algae growth, tank age) | what the tank must contain, a testable condition, else tip wording |
| Venom, Disease, Air, Breeding, Pairs, rest | ~30 | TIP | reviewed wording, one line each |

## Deliverable back (one file per family)
For each of the 139 lines: species id, current text, verdict RULE or TIP, and for RULE: parameter(s) with units (US units shown, metric stored), the 2+ sources with URLs, whether sources disagree (give the range), and the colour it should emit (yellow = add something; red = incompatible choices); for TIP: final wording. Mark anything you could not source "no source" rather than guessing.

## Out of scope
No code. Implementation is QA40 (and the species data lanes) after Nathan sees the results. Variants never become defaults silently.
