# QA30: ?fitgear split into ?fitpick (A) and ?fitstart (B), 2026-12-11

## Asked vs done
Asked (C40, from ChatGPT PR #3 comment 7632011174): make Nathan's two decisions independent in code. A = Animals picker correction, B = starter gear on new projects, with B limited to freshwater and marine on hold. Every default stays OFF.
Done: two new flags plus the old one as an alias; tests for each case ChatGPT named. No default changed.

## Flags (all default OFF)
| Flag | Part | Effect | Code |
|---|---|---|---|
| `?fitpick` | A | the picker ("Fits this tank") ignores filter/heater that are not chosen yet; adds no gear | `fitPickOn()` in `src/scene/fitgearFlag.ts`, used by `strictReader` (`src/ui/pickerStrict.ts`) |
| `?fitstart` | B | the animal door starts a FRESHWATER tank with the lid, filter and heater its animals need; marine, land and mixed get nothing; picker unchanged | `fitStartOn(freshwater)`, used in `animalScene` (`src/shell/logic/discover.ts`); freshwater = water on, not salt, not mixed |
| `?fitgear` | alias | A plus B on every tank kind (exactly today's behaviour; existing links keep working) | `fitGearOn()` |
Test overrides: `window.__fitPick`, `__fitStart`, `__fitGear`.

## Cases (`test/qa30-fitgear-split.test.ts`, 12 tests, all pass; qa7-fitgear and ch2b-challenge still pass)
| Case | Result |
|---|---|
| URL parsing, default off, `=0/off` off | pass |
| A alone: neon in a 20 gal tank is held back off/start, fits under pick/gear | pass |
| A alone: door scene identical to off (no gear added) | pass |
| A: explicit no-filter keeps its "filter" summary line and the not-chosen life-support report | pass |
| A: undersized tank (5 gal, oscar) still held back, reason is not a "not chosen" line | pass |
| B alone, betta: lid on, nothing missing, no "not chosen" note, price total higher, price lines include filter and heater | pass |
| B, less gear: white cloud (coldwater) gets lid and filter, no heater, no heater price line | pass |
| B alone equals `?fitgear` on a freshwater door | pass |
| B marine (2 clownfish): `?fitstart` scene identical to off; `?fitgear` still differs (today's gear) | pass |
| B land (crested gecko) and mixed (gecko + betta): `?fitstart` scene identical to off | pass |
| Existing saved scene (made flags off) parses identically with pick/start/gear on | pass |
| Share round trip of a `?fitstart` scene (receiver has no flag): scene, lid, gear and price total preserved (price to the cent; the link rounds floats at 1e-9) | pass |

## NOT validated
- No live browser run; nothing seen on screen. The flags were exercised through the same code the UI calls (`animalScene`, `strictReader`, `costView`).
- Land and mixed doors tested only as "no change under `?fitstart`", not their own readings.
- Marine B behaviour under `?fitgear` is unchanged and still carries the CH2 skimmer pricing gap (`it.fails` in `test/ch2b-challenge.test.ts`).
- "Existing saved project is not modified" is tested at the parse level (no load-time code path reads the flags); the real localStorage restore path was not run.
- Other doors or kit flows that might want starter gear were not touched.

## Open questions for ChatGPT
- Is "freshwater" defined well enough (water on, not salt, not mixed)? Brackish counts as freshwater here because it has no salt flag distinct from the water kind.
- Should `?fitgear` stay an alias after Nathan decides, or retire once A and B have their own defaults?

## Status
Queued via `scripts/queue.sh` (entry in the commit; see C40's report for the ready/ name and sha).
