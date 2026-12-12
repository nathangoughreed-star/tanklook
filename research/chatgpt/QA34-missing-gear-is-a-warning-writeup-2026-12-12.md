# QA34: a missing thing is a warning, never a hold-back or a Problem, 2026-12-12

## Asked vs done
Asked (C41, Nathan 12-12, R360, his words): "not having a filter or heater or plants or whatever should never be a problem. if you add a fish that needs something, you simply get a warning message that then stays in the alert mailbox." Three jobs: audit; make the picker ignore missing-thing hold-backs by default; new behaviour behind `?needwarn` (default OFF).
Done: all three. The picker part is LIVE by default (`?fitpick=0` turns it off for a visit). `?needwarn` is built, tested and photographed, default OFF; nothing else changed default.

"Alert mailbox" = the **Notes drawer** (the "Notes N" pill in the bottom bar, `src/shell/logic/checks.ts` `notesView`). It already is a persistent alert surface: it is derived from the live tank on every change, so a warning in it stays across edits, reloads and undo until the need is met or the animal is removed, and the pill shows the count. No new storage was needed. The new part is a clearly labelled group in it, "Needs not met yet" (amber), and a one-line message at the moment of adding.

## What "missing thing" means here (in scope) and what it does not (out of scope)
In scope (the animals want X, the tank has none yet): heater, filter, lid (open top), cover (plants / a cave), a bottom dweller's substrate, water in an enclosure. Out of scope, behaviour unchanged: tank too small or too full, temperature range that two chosen animals do not share, aggression and predation between chosen animals, fresh with salt, group size and sex ratio, the owner's care level, the user's own budget / space limits.

## 1. Audit
Counts: 14 places where a missing thing has an effect; 9 are "missing thing" cases that behave against the rule today (4 hold an animal back, 1 blocks a flow, 4 turn something red / "does not fit"); 5 already fine (warning only). Genuine-incompatibility look-alikes that were checked and left alone: 8.

### A. Missing-thing cases (in scope)
| # | Where (file:line, at this commit) | What it does today | (a) holds animal back | (b) blocks a button / flow | (c) red Problem | After QA34 |
|---|---|---|---|---|---|---|
| 1 | `src/ui/stockSummary.ts:236` (`lifeSupportOf`) via `src/ui/pickerStrict.ts:58` | "Filter not chosen" / "Heater not chosen" are Cautions; the exact picker reading held the animal back for them (Caution grays a row) | yes | no | no (Caution) | picker ignores them (live); with `?needwarn` they are in the Notes needs group |
| 2 | `src/ui/stockSummary.ts:207-211` (`openTopProblem`, `src/data/lidNeed.ts:147`) | an open top with an animal that needs a lid is a red PROBLEM line. A new tank's lid is open (`src/scene/defaults.ts:31`), so with the old picker 20 of 109 species could never be added to a new tank (betta, zebra danio, CPD, hatchetfish, kuhli, SAE, hillstream, both gouramis, 4 crayfish and crabs, 2 snails, ADF, axolotl) | yes | no | **yes, red** | picker ignores it (live); with `?needwarn` it is a Caution, tagged `need: 'lid'`, `capped` so generators still avoid it |
| 3 | `src/ui/stockSummary.ts:205` (`coverAdvice`, `src/scene/territory.ts:80`) | "plant densely (about 9 plants...)" / "add a cave or arch" are Cautions that held scarlet badis, pea puffer, krib-type species back | yes | no | no | picker ignores it (live); `?needwarn`: Notes needs group |
| 4 | `src/scene/verdict.ts:76-83` + `src/scene/herpcheck.ts:72` ("needs water in the enclosure") | a land/amphibian animal in a dry enclosure puts a welfare GATE in the Checks / Notes "Welfare and physical limits" and makes the verdict infeasible | no | Discover drops candidates with a gate (`src/scene/rules.ts:18`) | no (gate, amber pill) | `?needwarn`: advisory `need:water` in the needs group (generators still gate) |
| 5 | `src/scene/verdict.ts:62-70` (summary lid Problem becomes a verdict GATE) | the red lid line is also a gate: Notes "Welfare and physical limits", `feasible=false` | no | Discover / Make-it-fit drop a candidate with it (`src/scene/discover.ts:246`) | n/a | `?needwarn`: advisory in the needs group, `feasible` stays true; generators (`avoid:true`) unchanged |
| 6 | `src/scene/substrateCheck.ts:69-70` -> `src/scene/rules.ts:18` (`isNeedsIssue`) | "bottom dweller on a substrate it cannot live on" is an advisory that GUIDED Discover still treats as blocking | no | yes, Guided Discover candidate dropped | no | unchanged for Discover (the user did not add the animal; a generator should not pick it); `?needwarn` lists it in the needs group in Notes |
| 7 | `src/scene/plan.ts:181-183, 196` | the plan's `missing` (no heater / filter on the list) makes `fits = false`: the plan text says "It does not fit yet" | no | no | "does not fit" | `?needwarn`: `fits` ignores `missing` (the "!" lines stay) |
| 8 | `src/ui/report.ts:81` and `:83` | `plan.missing` and every S3 care need (the lid lines) are printed as PROBLEM in the report | no | no | **Problem** | `?needwarn`: Caution |
| 9 | `src/scene/plan.ts:97-99` (`rangeVerdict` / `checkLevel`, temperature with no heater) | on the plan sheet, water outside the range because there is no heater reads `bad` | no | no | red line in the plan sheet | NOT changed (see open items) |
| 10 | `src/shell/logic/checks.ts:200-207` (water pill "no heater") | amber chip, not red | no | no | no | fine, unchanged |
| 11 | `src/shell/result.tsx:20`, `src/ui/planSheet.ts:44` ("Not chosen yet: ...") | amber note with a "Choose a heater / filter" button | no | no | no | fine |
| 12 | `src/shell/logic/checks.ts:172` (cost riskWord "Incomplete: ... not chosen") | words only | no | no | no | fine |
| 13 | `src/shell/logic/lidTemp.ts:44-48` (`lidIssues`, Notes advice, "never a gate") | the same lid said in Notes "Advice" with a Fix button | no | no | no | fine; `?needwarn` moves it into the needs group |
| 14 | `src/shell/logic/animals.ts:140`, `src/shell/animals.tsx:228-229` ("Add anyway") | a held-back row can still be added, one tap | n/a | no | n/a | n/a |

Where the add buttons are (b): none is disabled for a missing thing. `Plan a tank for these` (`src/shell/discover.tsx:233`) is disabled only when `doorPlan.ok` is false, which is tank size / compatibility (`src/shell/logic/discover.ts:68`): genuine. The picker hides held-back rows while "Fits this tank" is on (`src/shell/logic/animals.ts:98`) and lists them without an Add button under search (`heldRow`, line 108/119): that is what cases 1-3 were doing.

### B. Genuine incompatibility, checked and left alone (out of scope)
Tank minimums (`stockSummary.ts:148`), too many animals (`:247`), group size / sex ratio (`:156-160`), fresh with salt (`:163`), pairwise aggression / predation / water chemistry (`:164-180`), shared temperature range of two animals (`:200`), males of a solo species (`:185`), air / humidity of land animals (`:117-122`), grazers outnumbering the algae (`:208-212`, a count, not a missing thing), the owner's care level gate (`pickerStrict.ts` `gate`), the user's own limits (`verdict.ts` `hard`), owned required gear too weak (`verdict.ts` `ownedFit`, the user's own requirement).

## 2. Picker correctness (LIVE by default)
`src/scene/fitgearFlag.ts`: `fitPickOn()` is true unless `?fitpick=0|off|false` or `window.__fitPick = false` (the old `?fitgear=0` also turns it off). `?fitstart` and the `?fitgear` alias stay as they were (B stays OFF, marine still on hold; DP1 choice B is not touched).
`src/ui/pickerStrict.ts`: the "ignore" set is now `missingNeedsOf()` (new `src/scene/needwarn.ts`): heater, filter, lid, cover, using the same text the stocking summary uses. It used to be only the two heater / filter lines, which is why a betta, danio or hatchetfish was still held back for its lid even under `?fitpick`. Every other hold-back stays (measured on an empty 20 gal tank: 42 of 109 species show Add by default with the glass-lid tank, versus 0 before; of the rest, none is held back for a missing thing).
Consequence to know about: with the picker live and `?needwarn` still off, a lid-needing animal can now be added to an open-top tank and the tank then reads the red Problem (today's reading). That is the state Nathan's rule wants removed, and `?needwarn` removes it; flip them close together.

## 3. `?needwarn` (default OFF)
| Flag | Default | Effect | Code |
|---|---|---|---|
| `?needwarn` / `window.__needWarn` | OFF | missing thing = warning: lid Problem becomes a Caution (generators still avoid it); the Notes drawer gets a first group "Needs not met yet" (heater, filter, lid, cover, substrate, water) and an amber pill; no gate and `feasible` stays true for it; adding such an animal says "Heads up: it needs a heater and a lid. That warning stays in Notes until it is met or the animal is removed."; plan "fits" and report severities follow | `needWarnOn()` and `missingNeedsOf()` in `src/scene/needwarn.ts`; `stockSummary.ts:207`, `verdict.ts:70,82`, `checks.ts:214-227`, `animals.ts` (`addSpecies`), `report.ts:81`, `plan.ts:196` |
| `?fitpick` | ON (new) | picker ignores missing things; `=0` off | `src/scene/fitgearFlag.ts` |
| `?fitstart`, `?fitgear` | OFF (unchanged) | door starter gear (B) | unchanged |
Flag off is identical to today: parity test below, and every marker is only written when the flag is on.

## Tests (`npx vitest run`, my files plus the neighbours)
`test/qa34-needwarn.test.ts`: 15 tests, pass. Flag defaults; neon in an empty 20 gal tank shows Add (held back with `?fitpick=0`); betta with an open top shows Add; cover; a 5 gal tank still holds back an oscar with a size reason; an oscar in the stock still holds neons back; explicit "no filter" keeps its summary and life-support text; flag-off parity (betta is still Problem, a gate, no group, no `need` marker anywhere in the summary); flag-on Caution not Problem, Notes group first, amber, no gate; heater clears when added, lid clears when added; clears when the animal is removed; generators still avoid the lid; the add message.
Updated: `test/pickerStrict.test.ts` (the agreement test now excludes the missing-thing lines), `test/qa30-fitgear-split.test.ts` (A is on by default; the "off" case uses `__fitPick:false`).
Neighbour files run: hvLifeSupport, hvNoRedAudit, lidNeed, lw1-lid-temp, shellChecks, habitatNotes, stockSummary, hvAvoid, ev4Verdict, infeasible, startMode, fm1-heldback, s4-animals, suggest, p10-experience, at1-animals, dq9, qa7-fitgear.
`npm run build`: passes (gallery manifest, tsc, vite build, size budget 1292 of 1350 KB).
One neighbour failed after my first edit (`test/hvNoRedAudit.test.ts` pins the exact source line of every red emitter in `stockSummary.ts`); fixed by keeping the lid line verbatim and adding the capping on the next line; passes now.

## Pictures (`research/screens/QA34/`, betta in an empty tank: add, see the warning, add a heater)
Script: `scripts/qa34-shots.mjs` (headless Chrome on a local production build, browser lock held; `ONLY=412` for the phone run); log `research/screens/QA34/log.json` and `log-412.json`. Fresh profile, Blank tank, Freshwater, add one betta from the Animals picker, open Notes, open Habitat and press the heater fix ("Add a ... heater", one undo step), open Notes again.
| | flag OFF | flag ON (`?needwarn`) |
|---|---|---|
| desktop, betta added | `off-desktop-1-betta-notes.jpg`: Habitat **Problem**, Notes 5; lid under "Welfare and physical limits"; heater and filter under Advice | `on-desktop-1-betta-notes.jpg`: Habitat **Caution**, Notes 4; heater, filter, lid together under "Needs not met yet" (amber pill) |
| desktop, heater added | `off-desktop-2-heater-added-notes.jpg`: still **Problem** (lid), Notes 3 | `on-desktop-2-heater-added-notes.jpg`: **Caution**, Notes 2, the heater line is gone, filter and lid stay |
| desktop, Habitat card | `off-desktop-3-habitat.jpg` | `on-desktop-3-habitat.jpg` |
| 412 px, betta added | `off-412-1-betta-notes.jpg` | `on-412-1-betta-notes.jpg` |
| 412 px, heater added | `off-412-2-heater-added-notes.jpg`: Problem, Notes 3 | `on-412-2-heater-added-notes.jpg`: Caution, Notes 2, "Needs not met yet": filter, lid with its "Fix this: Add a glass top (about $30)" button |
| 412 px, Habitat card | `off-412-3-habitat.jpg` | `on-412-3-habitat.jpg` |
All in `research/screens/QA34/`. With the flag on the Advice group still carries the older "Water temperature: ... add a heater" note (`temp:` ids from `lidTemp.ts`); it clears when the heater is added but is not in the needs group, so before the heater the same need is said twice (once in each group). Not merged into one line.
The flag-off pictures are today's behaviour (with the default picker the betta is addable; the lid Problem is the old reading).

## NOT validated
- Not run on live; local production build only. Marine, land and mixed tanks were not photographed (the audit covers them by reading).
- Dragging an animal onto the tank (`dropSpecies`) does not show the "Heads up" message; the Notes group still holds the warning.
- The Plan sheet's red temperature line when there is no heater (audit row 9) is not changed.
- Guided Discover still drops candidates for the substrate need (row 6) and with a lid gate (generators): deliberate, a generator should not propose a design that lacks what its animals need.
- Fix buttons: the Notes lid Fix works as before; heater / filter have their Fix on the Habitat card, not in Notes (as today).
- No full vitest suite (house rule).

## Open question for Nathan: what should "Problem" (red) still mean?
Proposal: red only for something that cannot be fixed by buying or adding a thing: a tank that is too small or too full, animals that eat or fight each other, fresh with salt, a shared temperature range that does not exist. Everything that a purchase fixes (filter, heater, lid, plants, caves, substrate) is a Caution forever. Then Caution is "do something", Problem is "this combination is wrong". Yes / no? (Also: should "Caution" be renamed "Warning" in the Habitat pill to match his word? Not done.)

## Status
Queue entry: see the commit and the final report. Built from `ready/` branch of this worktree.
