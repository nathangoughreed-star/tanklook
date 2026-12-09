# QA7: DQA-02 usability corrections (R343), 2026-12-08

Lane QA7, coordinator C37. Source: `research/chatgpt/QA3-DQA-02-writeup-2026-12-08.md` (02B, O4, O5) and R337.

## Asked vs done

| Ask | Done |
|---|---|
| Part A: a plants-only Discover accept must change plants only | FIXED (default behaviour, no flag). Whole-tank mode unchanged. |
| Part B O5: "Fits this tank" holds back every animal until a filter and heater are chosen | Cause found; fix behind `?fitgear`, default OFF. |
| Part B O4: the animal door plans a tank that reads "Problem" at once | Cause found; fix behind `?fitgear`, default OFF. |

## Part A: cause and fix

Reproduced with a real design (20-long catalogue tank, flat light x2, hang-on-back filter, in-tank heater, 6 ember tetras, generated rock and plants) through the shell path (`nextCandidates`, scope plants, then `applyProposal`): after the accept the light became `led` x1, the tech rows were rebuilt (filter and heater products), `grow.feed` became `co2`, and the layout style changed. Two causes:

1. `confine` (`src/scene/discover.ts`) restored items, fish, tank identity and substrate for unchecked tabs, but never the supporting system (`light`, `tech`, `grow`, `lid`): they came from the generator's fresh candidate.
2. `fitGear` (`src/scene/gearFit.ts`, called from `pairGen.ts` `ingest` after confine) bought a stronger light and switched CO2 on for what was drawn.

Fix: `plantsOnly(scope)` (scope is exactly `['plants']`). `confine` then restores `light`, `tech`, `grow`, `lid` from the original; `ingest` calls `fitGear` with `fixedGear`, which leaves out plants the project's own light or feed cannot carry instead of changing the gear. Any other scope (whole tank, plants + hardscape, etc.) takes the old code path.

Deliberately NOT changed: `layout.id / comp / ground` (the plants' own look style: restoring it would collapse the variety of plants-only candidates), and `layout` seeds / density stops (generator state, comment in `narrow`). If Nathan wants the style held too, say so; it is a one-line addition to `confine`.

Test: `test/qa7-plants-only.test.ts` (failed before the fix on light/tech/feed, passes after): every plants-only candidate applied to the real design leaves non-plant items, fish, light, tech, feed, lid and everything outside the plants' look style identical.

## Part B: causes

- O5. The picker's strict reader (`src/ui/pickerStrict.ts`) judges a species by what NEW Caution/Problem line the stocking summary gets when the animal is added. `lifeSupportOf` (`src/scene/lifeSupport.ts`) emits "Filter not chosen" / "Heater not chosen" only when there are animals, and `filterState` is `unset` for every stock-first tank (a blank tank, and the animal-door tank). So with zero animals every candidate adds a fresh "not chosen" line and is held back. Not a species-vs-tank judgment at all. This is closer to a plain bug than a behaviour choice: the picker repeats a line the Habitat card already shows after the add, and the held-back reason text tells the user to turn the filter off. Evidence also shows the heater line held back Green neon tetra and the dwarf rainbowfish.
- O4. `animalScene` (`src/shell/logic/discover.ts`) builds the door tank with `lid: 'open'` and no filter, by design (`stockFirst`). A betta needs a lid (`openTopProblem`) and the filter reads "not chosen", so Habitat is "Problem" on arrival. A behaviour choice that happens to look like a defect; the product question is whether the door should start with the gear its animals need.

## Part B: the flag

`?fitgear` (`src/scene/fitgearFlag.ts`; `window.__fitGear` overrides; `0`/`off`/`false` = off). Default OFF.
- O5 on: `strictReader` ignores a fresh line that is exactly a `lifeSupportOf` "not chosen" text. Real reasons (tank too small, temperament, room fullness) still hold an animal back. The Habitat card still says "Filter not chosen" once the animal is added.
- O4 on: `startGear` in `animalScene` sets the species' default lid (`defaultLid`), an explicit generic filter unit (the inferred one) and the sized heater (`lifeFixPlans` heater plan). Cost goes up accordingly (betta: $118 to $138 setup, $7 to $6/mo) because the gear is now in the plan.
- Latent issue seen while doing this (not fixed): `lifeFixPlans` (`src/shell/logic/lifeFix.ts`) builds the filter "Fix it" with `withChoice(...,'filter',id)`, which `keepSet` drops when the id equals the inferred one, so on a stock-first tank `filterState` stays `unset` and the filter Fix it plan is silently absent. I worked around it with an explicit filter unit in the door only.

## Evidence

Screens in `research/screens/QA7/` (headless Edge, 1400 x 1000, production build served locally; script `scripts/qa7-shots.mjs`, run via `scripts/lowprio.ps1 node scripts/qa7-shots.mjs`, add `--fits-only` for the second pair; text in `evidence.json`, `evidence-fits.json`):

| Flow | Flag off (today) | `?fitgear` |
|---|---|---|
| O4 animal door, Betta, Plan a tank | `O4-door-betta-off-1-planned.jpg`, `-2-habitat.jpg`: header "Habitat Problem, $118, $7/mo"; Habitat lists "Betta needs a lid and the top is open" and "Filter not chosen" | `O4-door-betta-on-1-planned.jpg`, `-2-habitat.jpg`: "Habitat Compatible, $138, $6/mo", Environment Compatible, Filtration shown |
| O5 blank freshwater tank, Animals, search "neon", Fits this tank on | `O5-fits-neon-off.jpg`: 4 held back (neon tetra: "Filter not chosen"; green neon: "Heater not chosen") and nothing offered | `O5-fits-neon-on.jpg`: Neon tetra and Green neon tetra offered ("Add 8"); 2 held back for real reasons (black neon: tank too short, dwarf rainbowfish: 96% of swimming room) |

Tests (targeted): `test/qa7-plants-only.test.ts`, `test/qa7-fitgear.test.ts` (flag parsing; off = unchanged: neon held back by the filter line and the door scene byte-identical with the flag unset and with it forced false; on = neon fits and the door tank has a lid, filter and heater, zero Problems; a real mismatch (oscar in a 5 gal) is still held back). Neighbours passed: `qa2-tank-product`, `ab5gear`, `p8-gear-own`, `ab1`, `ab2`, `dq13`, `dx2` (97 tests). `npm run build` passed (tsc, vite, size budget).

## Not validated

- No full test suite (house rule); the merge queue runs the shards.
- Flag-on was checked on the betta door and on a blank freshwater tank only, not on marine or land doors (the land branch keeps its mesh lid; `startGear` only touches an open lid on a water tank).
- Layout style left free on plants-only (above). Heater fix for the door uses the existing "Fix it" sizing; not compared against the Equipment panel's pick.
- Browser checks used the local production build, not the deployed site.

## Decision for Nathan

Should the flag become the default: "Fits this tank" ignores gear that is not chosen yet, and the animal door starts with the lid, filter and heater its animals need (so a planned betta reads Compatible at $138 instead of Problem at $118)?

## Queue entry

Branch `ready/qa7-fitgear` (see the coordinator's report for the sha and queue state).
