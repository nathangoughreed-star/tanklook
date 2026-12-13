# QA40: the "system evaluation manager" (one place for every warning, with its fix): inventory and proposal

Request R373 (Nathan 12-13): split the warnings into the area they belong to; one central place where issues are presented and fixes made possible.
Status: **design only, nothing built, no product code touched.** Read against `main` at 51ca4edaa (12-13). **QA38 has landed** (`needFix.ts`: buttons for plants, cave, heater, filter, lid, group on Habitat and Notes rows; open: sex ratio, plant gear in Habitat, see its writeup). **QA39 (colour rule R371) has not landed**; rows below marked "pending QA38" are now done for cover and group-size, and the three yellow rows QA38 flagged as breaking R371 (crowd, narrow temperature/humidity, fullness 75-100%) are QA39's to recolour, so this design's severity table must be rebased on QA39 once it lands. Everything here is a read of the code plus one real run of the engines on two tanks (section 5); where a claim comes from reading rather than running, it says so.

Rules this design obeys (already decided by Nathan): yellow = "you need something to complete this properly" (R371); red = "you have personally made decisions that are incompatible" (R371); a missing thing is never a problem, only a warning that stays in the alert mailbox (R360); every yellow gets a fix button that adds the thing (R367); grey = not researched or a tip; generators stay strict; every price is a guess plus a user override; US units in anything shown.

Pictures (static HTML plus screenshots, headless Chrome, no app code): `research/screens/QA40/`
- `system-check-mockup.html` (open it; `#betta` or `#trio` after the address picks the state; the area list is clickable, the Why lines open)
- `qa40-betta-desktop.png`, `qa40-betta-412.png`, `qa40-trio-desktop.png`, `qa40-trio-412.png`

---

## 1. Inventory: every place the app evaluates or warns today

"Severity" is what the surface emits as the person sees it. "Fix" is a button that changes the tank. Paths are under `src/`.

| # | Surface (where the person sees it) | Files | Reads | Severity it emits | Fix button |
|---|---|---|---|---|---|
| 1 | **Habitat drawer, "By topic"** (five topics: Tank minimums, Social needs, Environment, Behavior, Spatial fullness) | `shell/drawers.tsx` `Habitat`; `shell/logic/checks.ts` `habitatView`; `ui/stockSummary.ts` `stockSummary` | The tank: animals, plants, lid, tech rows, water; `scene/stocking.ts`, `scene/animalfit.ts`, `scene/territory.ts`, `data/careNeeds.ts`, `data/lidNeed.ts`, `scene/lifeSupport.ts` | Per topic `ok / caution / problem / unknown` (green / amber / red / grey). `?needwarn` (default ON) caps missing-thing lines to caution | Heater and filter only (`lifeFix.ts`); "Go to" links for lid, heater, filter. Plants/cover: pending QA38 |
| 2 | Habitat **pill** in the check bar and the result card | `shell/App.tsx` L222; `shell/result.tsx`; `checks.ts` | worst of the five topics, plus "too big" and "N not checked" | `ok / warn / bad / neutral` | none |
| 3 | Habitat **meters** (Room used, Floor, Tank minimum, Filtration, "Who fills it?") and the tank-minimum / stand warnings above them | `checks.ts` `habitatView`; `ui/logic/habitat.ts`; `shell/logic/why.ts`; `data/stands.ts` | stocking engine `stockingMemo`; stand weight | Meter level `ok / near / over` (green / amber / red); filtration capped at amber | none |
| 4 | Habitat **nitrate and water-change block** | `scene/nitrateFlag.ts` (`?nitrate`, default OFF); `ui/logic/habitat.ts` `nitrateView`; `scene/waterNotes.ts` | `stockingMemo(S).nitrogen`, tap nitrate, stock pH | Text only (no colour). The same condition also appears as a topic line (row 1, Environment: "Water changes cannot hold nitrate near 40 ppm") | none |
| 5 | **Notes drawer**, the "alert mailbox" (groups: Needs not met yet, Welfare and physical limits, Your limits, Preferences not met, Advice) | `shell/drawers.tsx` `Notes`; `checks.ts` `notesView`; `scene/verdict.ts` `verdictOf` (gates / hard / targets / advisories) | everything the verdict composes: stocking, summary cats, herp and growth checks, brief conflicts, substrate, owned-gear fit, light fit, coral light, cabinet gear, limits and totals; plus `lidTemp.ts` lid and temperature issues | Group, not colour: the pill is amber if any gate, limit or need exists, else grey. Individual items have no colour | One button per **kind** of fix, not per issue (`shell/logic/noteFixes.ts`: lid, heater, chiller, deepen substrate, raise a limit); "Go to" links |
| 6 | **Alert mailbox behaviour** | `scene/needwarn.ts` | Derived live from the tank every render | n/a | n/a. **Not stored**: no list, no saved state, no dismiss. It "stays" only because the need is recomputed from the tank, so it survives reload and undo for free and cannot be acknowledged |
| 7 | **Add-time "Heads up"** (the note after adding an animal) | `shell/logic/animals.ts` `headsUp`, `needNowOf`; `scene/needwarn.ts` `missingNeedsOf` | the needs that exist after the add and did not before (heater, filter, lid, cover) | Plain sentence, no colour. Says "stays in Notes" (names one surface) | none |
| 8 | **Species picker grey-out and its sentence** | `ui/pickerStrict.ts`; `scene/pickerKind.ts`; `shell/animals.tsx` (`tone`) | what the add would newly put in the stocking summary; missing things are ignored since QA34 | `problem` red, else amber | none |
| 9 | **Plants card** "In this tank" (light / CO2 / fertiliser, met mark per plant, one overall line) | `shell/plantNeedsCard.tsx`; `shell/logic/plantNeeds.ts` (`plantRows`, `plantNeedsView`); `scene/lightneeds.ts`; `scene/plantfit.ts` (`outcomeOf`); `scene/traitFit.ts` (`?traits`, default OFF) | each plant's PAR, CO2 and fertiliser against the tank's light and feed | met / not met per plant; amber text | **Yes, three**: stronger light, add CO2, add fertiliser (plus remove / replace with look-alikes) |
| 10 | **Plants in the Habitat Environment topic** | `ui/stockSummary.ts` L217-231 (`plant: true`) | the same `outcomeOf` as row 9 | caution, never red | none (points to the Plants card) |
| 11 | Plant-eater warning (B-12) | `ui/stockSummary.ts` L233; `data/plantEaters.ts` | animals that eat or uproot plants vs live plants | caution | none |
| 12 | **Light fit note** "your light is not used" and owned-gear fit (light dim/small) | `scene/lightcheck.ts` `lightFitNote`; `scene/ownedFit.ts`; `scene/verdict.ts` | PAR vs plants; the brief's owned and required gear | advisory, or gate when a Required item is too weak | none |
| 13 | Coral light (reef) | `scene/lightcheck.ts` `coralLightIssues`; `verdict.ts` | coral PAR needs vs the set light | advisory | none |
| 14 | **Filter and heater not chosen** (life support) | `scene/lifeSupport.ts` `lifeSupportOf` | heater: the temperature range the animals share vs the room (`temprange.ts`); filter: not set | caution, red only before `?needwarn` | Yes (`lifeFix.ts`) in Habitat; the Notes heater fix is a different registry (`lidTemp.ts` `tempFixes`) |
| 15 | **Older temperature notes** ("Water temperature ... add a heater", chiller, measured) | `shell/logic/lidTemp.ts` `tempIssues` | `scene/temprange.ts`, `scene/tech.ts` | advisory; merged with the heater need by a special case in `notesView` (QA35) | Yes (heater, chiller) |
| 16 | **Lid / open top** | `data/lidNeed.ts`; `scene/openTop.ts`; `lidTemp.ts` `lidIssues`; Tank screen `shell/tank.tsx` L233-239 | animals that jump or breathe air vs `S.lid` | Habitat: caution (was Problem); Notes: need; **Tank screen still writes a bold "Problem:"** | Yes ("Add a glass top") |
| 17 | **Cover** ("plant densely, about 9, you have 0") | `scene/territory.ts` `coverAdvice` | animals that fight or hide vs plant and cave count | caution + `need: 'cover'` | pending QA38 (`needFix.ts`) |
| 18 | **Water row on the check bar and Water drawer** (temperature, pH, hardness per species; "does not fit / tight / fits / no heater") | `checks.ts` `waterView`; `data/climate.ts` `climateOf` | per-species ranges vs the set temperature, pH, hardness | `ideal/fine/stretch/unsafe` -> ok / ok / amber / red | none |
| 19 | **Cost drawer "Not chosen yet" and "Incomplete: N basics"** | `checks.ts` `costView`; `scene/basics.ts` `basicsOf`; `scene/lifeSupport.ts` `notChosenLine` | demand engine rows vs a table of basics (light, substrate, lid, stand, heater; marine: rock, salt, RO/DI, powerheads, kits) | text; "risk" word becomes "Incomplete: filter not chosen" | none, but each basic carries a guess price |
| 20 | **Cost drawer "What makes it harder"** (risk breakdown warnings) | `checks.ts` `breakdownOf`; `demand/engine.ts` L215-248 (`D.warnings`) | plant struggles, per-animal care reasons, group sizes, feeding | text list | none |
| 21 | **Plan sheet and Full report** "Warnings and cautions" | `ui/report.ts` L80-87, L137; `ui/planSheet.ts` `planNeeds`; `scene/plan.ts` (`missing`, `verdict`, `hardTruths`); `shell/logic/print.ts` (`notChosen`, `incomplete`) | summary cats + `plan.missing` + care needs S1-S3 | `Problem` (red) / `Caution` / `Check`. **Care needs of severity S3 print as Problem** | none |
| 22 | **Care needs "the tool cannot check"** (feeding, cover, tankmates, group) | `data/careNeeds.ts`; surfaced in Habitat Environment as unknown ("the tool cannot check this"), in the plan sheet and report | per-species static lines, never evaluated | S1-S3 severity; Habitat grey; report S3 red | none |
| 23 | **Stand / floor load check** | `data/stands.ts` `standCheck`; `checks.ts` (warnings); `shell/tank.tsx` L166, L508; `scene/cabinetGear.ts` | filled weight vs the stand; gear that does not fit the cabinet | over -> red, else amber; cabinet note advisory | none |
| 24 | **Substrate checks** (depth for plants, anaerobic depth, bottom dwellers) | `scene/substrateCheck.ts`; `verdict.ts` | substrate type, depth, plants, animals | advisory | Yes: "Deepen the substrate" (`noteFixes.ts`) |
| 25 | **Group size, sex ratio, territory, crowding** | `scene/groupMin.ts`, `ui/stockPlanLogic.ts` `notesOf`, `scene/territory.ts` `crowdWarnings` | counts and sexes | Habitat Social: caution; Notes: **Advice** (no colour) | none (QA38/39 pending: too-few-of-a-group becomes yellow with a fix) |
| 26 | **Compatibility pairs** (predation, aggression, fresh + salt, shared temperature) | `scene/animalfit.ts` `whysAnimal`; `stockSummary.ts` pair loop; `scene/project.ts` `conflictsOf` | species traits, pair rules | Habitat: problem red unless judgment-only (then capped, except predation and aggression); Notes: gate | none |
| 27 | **Herps and growth** (terrarium: floor, height, heat, humidity; young fish outgrowing) | `scene/herpcheck.ts`, `scene/growcheck.ts`, `ui/stockSummary.ts` `airChecks` | enclosure vs `data/herpstock.ts` | warn -> gate or advisory | none |
| 28 | **Your own limits** (budget, monthly, time, space) | `scene/constraints.ts` `compliance`; `verdict.ts` (hard / targets) | totals vs the brief | hard = red-ish gate group; flexible = "Preferences not met" | Yes: "raise the limit" (`noteFixes.ts` `limitPlan`) |
| 29 | **Brief feasibility** before anything is proposed | `ui/briefFeasibility.ts`; `ui/infeasibleCard.ts` | locked animals' smallest tank vs the budget | text | none |
| 30 | **Discover / generator gates** (strict) | `explore/gate.ts` (eligible / provisional / blocked); `scene/rules.ts`; `verdict.ts` with `avoid: true`; `scene/gearFit.ts`, `scene/finalCheck.ts`, `scene/setupNeeds.ts` | the same verdict in strict mode | blocked / provisional / eligible | n/a (generators add what is needed) |
| 31 | **Equipment-screen warnings** (temperature hold) and Tank-screen glass / stand checks | `shell/equipment.tsx` L227; `shell/tank.tsx`; `scene/glassEnvelope.ts` | tech rows; glass thickness solver | text, amber | partial (lid) |
| 32 | **Get-started checklist** ("Needs heater and filter") | `shell/logic/checklist.ts` | `lifeSupportOf` | tick / hint | opens the section |
| 33 | **Dead code that still defines warnings**: `ui/checksStrip.ts`, `ui/fullnessTile.ts`, `ui/equipmentWarn.ts`, `ui/planSheet.ts` `planHtml`, `ui/stockPlan.ts`, `ui/panels.ts` | listed | Not imported by the shell (the old UI was deleted 11-26; `ui/panels.ts` has no importer). Only `planNeeds` and `report` are live | n/a | n/a. Candidate for deletion in step 9 |

Count: **about 20 live surfaces** read **seven engines** (stocking, summary, verdict, lifeSupport, plantfit/lightneeds, temprange/climate, plan.ts) and word the same fact through up to five of them.

### 1a. Duplicates and contradictions found

Rows marked **[run]** were reproduced on a real tank (section 5); the rest are from reading the code.

| # | Finding | Where | Why it matters |
|---|---|---|---|
| C1 **[run]** | The **cover** need (plant densely) is said **once per species** in Habitat Environment (3 lines), **once per species** again in Notes (3 lines), and a **fourth** time in other words from care needs ("Cover: needs dense planting, wood and leaf litter ... the tool cannot check this") | rows 1, 5, 17, 22 | one need, 7 lines on a 3-species tank |
| C2 **[run]** | The **group / sex** need is a Habitat Social caution ("Kept 1 male to 3 females ... short on females"), a Notes **Advice** line (no colour, does not turn the pill amber), and again as a care-need grey line ("Group: keep a pair or one male with several females") | rows 1, 5, 22, 25 | the same fact is amber in one drawer and colourless in the other |
| C3 **[run]** | An **unverifiable care need** (scarlet badis feeding: "can starve in a plain tank, the tool cannot check this") is grey in Habitat, a "?" line on the plan sheet, and printed with the word **Problem** (red) in the report because the S3 severity maps to `problem` (`ui/report.ts` L85) | rows 1, 21, 22 | the report shouts red about something the tool never checked; R371 says grey |
| C4 | **Heater has three definitions**: `lifeSupportOf` (shared range vs the room, `temprange.ts`), `plan.ts` `wantsHeat` (a different test, so the plan's "missing" can disagree with Habitat), and `basics.ts` (marine: always). Notes also still carries the older `temp:hold:noheater` note, merged with the need by a special case | rows 14, 15, 19, 21 | a tank can be "missing a heater" on the report and not in Habitat |
| C5 | **Filter has three severities**: "Filter not chosen" (yellow need), `stock:filter` "filtration is too little" (a Notes **gate**, red-ish group) when the load is over, and the Habitat Filtration meter capped at amber; `plan.ts` has a fourth condition ("none on the list clears what these animals produce") | rows 3, 5, 14, 21 | different words and colours for one piece of equipment |
| C6 **(reading)** | **Room used 100-125 %**: Habitat caps it at a **caution** ("published stockings run this full"), but `verdict.ts` L63 gates on the raw `isOver(pct)`, so Notes lists "Too many animals for the room" under **Welfare and physical limits** for the same tank | rows 1, 5, 26 | the same tank is amber in one drawer and a red-group item in the other |
| C7 | **Lid** has a stockSummary line, a `lid:open` Notes issue, a `need:lid` issue deduplicated by a special case, a Cost-drawer basic, and the Tank screen still prints a bold **"Problem:"** (against R360); the care-need "Lid:" lines are filtered out by three different regexes | rows 16, 19, 22 | one need, five wordings, hand-written dedupe |
| C8 | **Plant light / CO2 / fertiliser** is the same engine (`outcomeOf`) but worded in the Plants card, the Habitat Environment topic, the verdict `light:fit` note, the owned-gear `light:dim` note and the Cost "What makes it harder" list | rows 9, 10, 12, 20 | five places, five phrasings, only one has buttons |
| C9 | **Two temperature engines**: `data/climate.ts` (Water drawer: "too far" is red) and `scene/temprange.ts` (Habitat: "no shared temperature range" is a red problem; heater need) | rows 14, 18 | can disagree at the edges |
| C10 | **"Not chosen" has four wordings**: Habitat "Filter not chosen: ...", Cost "Not chosen yet: a filter", Cost risk word "Incomplete: filter not chosen", print "Incomplete: N basics not chosen" | rows 14, 19, 21 | one fact |
| C11 **[run]** | **Wording bug**: "Betta needs a lid ...: Betta bettas jump", "Croaking gourami croaking gouramis" (species name pasted twice) | `data/careNeeds.ts` text meets `lidNeed.ts` | visible in both drawers |
| C12 | **Counts disagree**: the check bar shows "Habitat Caution" and "Notes 5", which count different things (topics vs items), so a tank can read "Notes 0" with a Habitat Caution, or the reverse | rows 2, 5 | there is no single number for "how many things are open" |
| C13 | **Heads-up** says the warning "stays in Notes"; with the central screen that surface changes name | row 7 | wording must read from the issue |
| C14 | Both the nitrate block and a nitrate **topic line** exist for the same condition when `?nitrate` is on; `waterNotes` adds a third | rows 1, 4 | the block should link to, not repeat, the line |

---

## 2. Proposed structure

### 2a. The areas (what the person sees)

| Area | Topics inside it | Draws today from rows |
|---|---|---|
| **Animals** | compatibility (predation, aggression, fresh + salt), group and sex, behavior, not-researched tips | 1, 25, 26, 22 |
| **Plants** | health (light, CO2, fertiliser), plant eaters, cover and density, substrate for plants | 9, 10, 11, 12, 17, 24 |
| **Equipment** | filter, heater, lid and cover, light, air, gear that does not fit the cabinet | 14, 15, 16, 12, 13, 23 |
| **Tank** | size and tank minimum, stocking (room used, floor), spatial fullness, stand and weight, glass | 3, 23, 26, 31 |
| **Water** | temperature, chemistry (pH, hardness), nitrate, water-change maintenance | 4, 18 |
| **Care** | your own limits: budget, monthly, time, space; "not chosen yet" basics with their guess prices | 19, 28, 29 |

Enclosure types are not more areas. A **terrarium or paludarium** swaps Water for **Climate** (heat, UVB, humidity, floor and height by stage; `herpcheck.ts`, `airChecks`); **marine** adds its basics (salt mix, rock, RO/DI, powerheads, refractometer) to Equipment and Water. Same model, a different `topic` set per enclosure.

### 2b. One shared issue model

```ts
type Severity = 'red' | 'yellow' | 'grey';
type Area = 'animals' | 'plants' | 'equipment' | 'tank' | 'water' | 'care' | 'climate';
interface Issue {
  id: string;                 // stable across edits, no numbers: "equipment.filter.missing", "plants.cover.low", "animals.group.females"
  area: Area; topic: string;  // topic is the sub-heading inside the area
  severity: Severity;         // yellow = needs something to complete; red = your decisions clash; grey = not researched or a tip
  who: { kind: 'species' | 'plant' | 'item' | 'tank'; id: string; label: string }[];  // ONE issue lists everyone it concerns (kills C1)
  message: string; short: string;   // the plain line and the one-line form the drawers use today
  why: { text: string; source?: string; basis: 'sourced' | 'judgment' };  // judgment rules stay tagged "our judgment"
  fix?: { kind: string; label: string; costUsd?: { guess: number; yours?: number }; apply: (S: TankSetup) => TankSetup; dry: string };  // dry = the exact words of what it does (as noteFixes.describe)
  alt?: Fix[];                // "other ways": the cheaper or different fixes
  noFix?: string;             // REQUIRED when severity is yellow and fix is absent: says why (a test enforces R367)
  strict: boolean;            // a generator still avoids it (avoidedLine today)
  dismissible: boolean;       // grey only
  legacy?: { habitat?: { cat: string; level: string }; notes?: string; report?: string };   // step 1 only: how each old surface placed it, so parity can be tested
}
```

Severity is **assigned in one table** (`severityOf(kind, facts)`), which is where R371 lives: missing things, too-few-of-a-group, plant needs = yellow; predation, aggression, fresh + salt, no shared temperature, overstocked or below a stated minimum, your own limits = red; unresearched or "the tool cannot check" = grey (so C3 disappears).

### 2c. One evaluation module

`src/scene/issues/evaluate.ts`: `evaluateTank(S, ctx) => Evaluation`, where `ctx = { units, brief, limits, totals, strict }` and `Evaluation = { issues: Issue[]; byArea: Record<Area, Issue[]>; counts: { red, yellow, grey; perArea } }`.
- **Pure, deterministic, memoised** on the scene revision (same as `verdictOf`'s one-entry memo); stable sort: red, yellow, grey, then area order, then topic, then id.
- It **calls the existing engines** at first (`stockSummary`, `verdictOf`, `lifeSupportOf`, `plantRows`, `coverAdvice`, `basicsOf`, `careNeeds`) and normalises their output into `Issue`s; it does not duplicate their maths. Later steps move the wording and severity logic inside, one need at a time.
- **Merging rule:** issues with the same `area.topic.key` merge and union their `who` (C1, C2, C7 solved by construction).
- `strict: true` returns the generator view (today's `avoid: true`): same list, `strict` issues only.

### 2d. Every screen becomes a view of that list

| Screen | Reads the list as |
|---|---|
| **Tank check** (new, the central place) | all issues, grouped by area, red first |
| **Notes** | the same screen (Notes becomes the "mailbox" name inside it, or goes away: question 1) |
| **Habitat drawer** | keeps the **meters** (Room used, Floor, Minimum, Filtration, Who fills it?) and the verdict word; its "By topic" lists become a projection of Animals + Tank + Water issues |
| **Plants card** | stays the per-plant editor; its met / not met marks and three buttons read the Plants issues |
| **Add-time heads-up** | issues that exist after the add and not before (diff of two evaluations); text read from `message`, surface named from the entry point |
| **Cost drawer** "Not chosen yet" | Equipment and Tank yellow issues that carry `costUsd` |
| **Plan sheet, Full report, Shopping list** | `Warnings and cautions` = the list, with the word for each colour; the S3 "Problem" bug (C3) is fixed by the severity table |
| **Picker grey-out** | strict view of "what this add would put in red"; yellow never greys a species (already QA34) |
| **Checklist** | the count of yellow issues in Equipment |
| **Discover / generators** | `strict` view (unchanged behaviour, parity-tested) |

### 2e. Where the alert mailbox fits

Today the mailbox is **not an object**: it is the Notes drawer re-deriving "needs" from the tank on every render (row 6). That gives the persistence Nathan asked for (the warning stays until the need is met or the animal is removed, across reload and undo) with no stored state, and it is the right base: **keep issues derived, never stored.** The one thing the present design cannot do is **"I have read this"** for grey tips. Proposal:
- Yellow and red are **never dismissible**; they leave only when the tank changes (R360).
- Grey tips are **dismissible per project**: a small `dismissed: string[]` of issue ids on the scene, saved in the project file, survives reload, restored by undo, and a dismissed grey is shown as "N tips hidden" and never counted. (Needs a `validate.ts` migration; step 7.)
- A **new** issue since the person last opened the screen shows a "new" dot (an in-memory diff of ids; nothing stored). This is also what the heads-up uses.

### 2f. The central screen

Name: **Tank check** (working name; Nathan said "system evaluation manager"). Mockups: `research/screens/QA40/`.

- **Entry point.** The check bar's "Habitat" and "Notes" pills are replaced by one **Check** pill showing the counts as dots: `Check  1 red  4 yellow`, or `Check  all clear`. Cost and time and Water pills stay (Water becomes the Water area's gauges). The Habitat meters stay reachable from the Tank area ("Open the tank gauges").
- **Desktop (1280 px).** A right-hand panel (the drawer already used by the check bar), 640 px wide: header with the verdict sentence and three count chips plus the total of all yellow fixes; a **left list of areas with one count badge each** (red if any red, else yellow, else grey, else green "ok"); the main column scrolls the areas, **areas ordered by worst severity**, **red first inside an area**.
- **Each issue** = a coloured left edge and the word Red / Yellow / Grey; the plain message; chips for who it concerns; a **Why** line that opens to the reason and the source (and "our judgment" when the rule is unsourced); the **fix button with its guess price** ("Add 9 plants about $54"); "or ..." alternatives; "Show on the tank"; "Got it" on grey only.
- **412 px.** The panel becomes the full sheet; the area list becomes a **sticky strip of chips with badges** you swipe; issues stack, the fix button is **full width, 44 px tall**; "Why" stays a tap.
- **Empty and clear states.** A new tank with a betta shows 4 yellow items (filter, lid, light, substrate) and the other areas "Nothing to fix here": the person sees what completes the tank, nothing is red. The badis + two gouramis tank shows no red either (the tool judges them compatible); its cover need is **one** card with three names instead of seven lines.

---

## 3. Migration plan

Every step is behind one flag, **`?checkmgr`** (default OFF, `window.__checkMgr` override; same pattern as `needwarn.ts` and `nitrateFlag.ts`), ships through the merge queue on its own, and leaves every old path as the default until step 8. **Step 1 must wait until QA38 and QA39 have landed**, otherwise the parity target moves under it.

| Step | What | Files | Risk | Tests | Old paths |
|---|---|---|---|---|---|
| **1** | **Pure module and parity test.** Types, `evaluateTank`, adapters over the existing engines, `legacy` placement per issue. No UI. | new `scene/issues/model.ts`, `evaluate.ts`, `adapters.ts`; new `test/issues-parity.test.ts` | Low: no screen reads it | **Parity**: for the corpus (`SCENES` in `examples/scenes`, the QA34 and QA35 species mixes, a marine and a terrarium scene, with `needwarn` on and off), project the list back through four shims and assert they equal today's output exactly: `habitatView().cats` texts and levels, `notesView().groups` (title + items), `report().warnings`, `lifeSupportOf` and `missingNeedsOf`. Plus determinism (same scene, same list, same order) and a memo test. A short `KNOWN_DIVERGENCES` list pins C1-C14 as expected differences so a later step fixes them on purpose. | all |
| **2** | **Severity table + merge rule.** One `severityOf` carrying R371; same-need issues merge with a `who` list; the S3 report bug and the "Betta bettas" wording fixed in the new list only. | `scene/issues/severity.ts`, `merge.ts` | Low | table-driven tests per rule; the divergence list shrinks | old output unchanged |
| **3** | **Tank check screen** (new Check pill + panel + 412 px sheet) reading the list, **alongside** Habitat and Notes. Fix buttons call the existing `FixPlan`s through a thin adapter. | new `shell/checkmgr.tsx`, `shell/logic/checkmgr.ts`, css; `shell/App.tsx` (pill, flag) | Medium: new UI | view-model unit tests; scripted headless Chrome screenshots at 1280 and 412 px for the two states above; no console errors | Habitat and Notes unchanged |
| **4** | **One fix registry.** `needFix.ts` (QA38), `noteFixes.ts`, `lifeFix.ts`, `plantNeeds.ts` fixes and `lidTemp.ts` fixes are keyed by issue id; each applies as one undo step with its dry-run description. | `shell/logic/fixes.ts` (adapter first, then merge) | Medium | **R367 coverage test**: over the corpus every yellow issue has a `fix` or a non-empty `noFix`; each fix applied clears its issue and changes nothing else (dry-run proof, as `lifeFix.ts` does today) | old buttons keep working |
| **5** | **Views.** Notes and Habitat's "By topic" become projections of the list; Plants card marks read it; Cost "Not chosen yet" reads it. | `shell/drawers.tsx`, `checks.ts`, `plantNeeds.ts` | Medium (touches existing drawers) | parity tests from step 1 now run the other way: the flag-on drawer equals the list; flag-off equals today | flag off = byte-identical DOM, tested as QA33 did |
| **6** | **Heads-up, picker, plan sheet, report, print** read the list (diff for the heads-up; strict view for the picker). | `shell/logic/animals.ts`, `ui/pickerStrict.ts`, `ui/report.ts`, `shell/logic/print.ts` | Medium (the report is Nathan's printed output) | report snapshot tests before / after; picker tests from QA30 and QA34 unchanged | flag off = unchanged |
| **7** | **Grey dismiss and "new" dot.** `dismissed` on the scene, migration, undo, per-project save. | `scene/types.ts`, `scene/validate.ts`, `scene/issues/*` | Medium (schema) | migration and round-trip tests; old project files load unchanged | n/a |
| **8** | **Dogfood, then flip the default.** One consolidated package for Nathan (screens, counts, what changed). `?checkmgr=0` keeps the old screens for one release. | flag default | Low if 1-7 hold | the full corpus parity run with the flag in both states | old path on `?checkmgr=0` |
| **9** | **Delete** the old paths and the dead `ui/` warning modules (row 33). | many | Low (deleting what is unreachable) | build + the touched tests | none |

Dependencies: 1 -> 2 -> 3 -> (4, 5 in either order) -> 6 -> 7 -> 8 -> 9. Steps 1 and 2 are small enough for one lane each; 3 is the only large one.

---

## 4. Mockups

`research/screens/QA40/` (static; example prices and counts are illustrative, the message texts are the app's own, taken from a real run):

| State | Desktop 1280 px | 412 px |
|---|---|---|
| New empty 20 gal tank, one Betta | `qa40-betta-desktop.png` | `qa40-betta-412.png` |
| 20 gal long, Scarlet badis + Croaking gourami + Sparkling gourami, 0 plants | `qa40-trio-desktop.png` | `qa40-trio-412.png` |

The badis tank is the one that shows the point: today the plant-density need is **7 separate lines** across two drawers; in the mockup it is **one yellow card with three chips and one button**.

---

## 5. Evidence for the inventory (a real run)

Both tanks were built from the app's own scene defaults (20 gal long, open top, no plants, nothing else chosen) and run through `habitatView` and `notesView`, `missingNeedsOf`, `lifeSupportOf` and `planNeeds` at 12-13 (scratch run, not committed; nothing in `src/` changed).

- **Betta, new tank:** Habitat Caution; Environment = 2 lines (lid, filter; filter has a Fix button, lid a "Go to"); Notes = group "Needs not met yet" with the same 2; the lid line reads "Betta needs a lid ... : Betta bettas jump" (C11).
- **Scarlet badis x2, Croaking gourami x2, Sparkling gourami x2:** Habitat "Caution - 4 not checked". Environment = 9 lines: cover x3, lid (both gouramis in one line), then 4 care-need lines marked "the tool cannot check this" (feeding, cover, tankmates, group), then filter. Notes "Needs not met yet" = cover x3, filter, lid; Notes "Advice" = the badis group-ratio caution. The plan sheet adds the same 4 care needs with S3 / S2 / S2 / S1 marks. Fixes offered: one ("Add a glass top").

---

## 6. Open questions for Nathan

1. **Entry point: replace the Habitat and Notes pills with one "Check" pill, or keep Habitat?**
   Recommend: **one Check pill** (red and yellow dot counts) and keep the Habitat meters (Room used, Floor, Minimum, Who fills it?) as "tank gauges" inside the Tank area. Why: today the bar shows two numbers that count different things (C12), which is the root of "where do I look"; the gauges are the part of Habitat that is not a list, so they stay.
2. **Can a yellow be set aside ("I will handle it later" / "I have one")?**
   Recommend: **no for yellow and red, yes for grey.** R360 says a need stays until it is met or the animal is removed; owned gear is already handled in My equipment. Grey tips get "Got it" saved in the project. Why: acknowledging yellow turns the mailbox into a to-do list the person can silently empty.
3. **Do grey items count in the headline number?**
   Recommend: **no.** The Check pill counts red and yellow only; grey is a quiet "4 tips not researched" line per area. The one exception: a not-researched care need that could kill an animal (scarlet badis "can starve in a plain tank") sorts to the top of grey with a plain "worth confirming before you buy" line. Why: today the report prints it as a red Problem (C3), and R371 makes red "your decisions clash".
4. **"Fix everything yellow" in one tap?**
   Recommend: **show the total ("about $151") on the header, but make it a confirm sheet** that lists each fix with its guess price and a tick box, never a silent one-tap, and ship it last (after step 6). Why: it spends money (a guess, overridable) on several things at once; a list with ticks keeps Nathan's "every price is a guess plus an override" rule visible and fits the existing undo-as-one-step behaviour.
5. **When one issue has several ways to fix it (plants too dim: stronger light, a lower-light plant, remove them), which does the main button do?**
   Recommend: **the cheapest that clears it**, with the others under "or ...". Why: the Plants card already shows all three side by side and that is the right place for choosing; the central screen should be one tap for the common case.

---

*Build N is the commit count on origin/main when the lane queued; see the queue entry in the lane report.*
