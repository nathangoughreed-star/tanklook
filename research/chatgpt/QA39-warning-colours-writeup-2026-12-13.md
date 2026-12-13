# QA39: yellow = something is missing, red = your own choices clash, 2026-12-13

## Asked vs done
Asked (Nathan 12-13, R371, extending R360): "yellow should mean 'you need something to complete this properly' whereas red should be 'you have personally made decisions that are incompatible'". Rule applied:
- YELLOW (Caution): a heater, filter, lid, cover, water, plants, hiding places, substrate, air, too few of a group species, water out of range only because a heater is missing.
- RED (Problem): predation or aggression between chosen animals, fresh with salt, no shared temperature range, overstocked or tank too small, wrong group / sex rules (two fighting males), a target the user typed that is outside the range, the user's own limits (budget, care level).
- Grey / info: "not researched" notes and tips. Generators (Discover, proposals, Make-it-fit) stay strict (`avoid:true`); not touched.
Done: QA35's items 1 and 5 fixed, the rest of the code audited; three ambiguous kinds listed below, not changed.

## What changed
- `src/scene/temprange.ts`: `TempCheck` has `lack?: 'heater'`. Set when the water is outside the range only because no heater is chosen (modelled-from-the-room water below the range, `operatingCheck`; holding a target above the room with no heater, `holdCheck`; a measured cold reading with no heater, `measuredCheck`). `checkLevel` returns `warn` (was `bad`) for those. A target the user typed outside the range, a too-warm reading, and a present heater that is wrong stay `bad`. So `plan.ts:100` (`hardTruths`) no longer paints it red, and `planOf` no longer says "does not fit" because of it (QA35 item 1).
- `src/scene/animalfit.ts:145` (`setupTemp`): the same lack makes the species-card / picker reason a concern (animal stays selectable, no gray-out) instead of a blocker.
- `src/ui/planSheet.ts:42-49`: the Plan sheet's "not chosen" lines (`plan.missing`: heater / filter) and S3 "care needs the tool cannot check" read yellow (`!` / `?`), not red, unless `?needwarn=0`.
- `src/ui/report.ts:86` (QA35 item 5): non-lid S3 care needs are Caution (were Problem); `?needwarn=0` keeps the old reading.
- Tests: `test/qa39-warning-colours.test.ts` (new: the lack classification, what stays red, Plan sheet / report for a heaterless tank, predator with prey, no shared range); `test/temprange.test.ts` (three tests that pinned the old red reading of a missing heater now pin yellow / concern).
- Wording: the line still reads "...add a heater set to 70-77 F" (the Fix text QA38's buttons use); only the colour and the "does not fit" changed. Not reworded to "needs a heater" to avoid breaking the Fix-button text match.

## Every warning kind, its colour under the rule, where it is decided
| Kind | Colour now | Decided at | Change |
|---|---|---|---|
| Heater missing (list / tech) | Caution | `plan.ts:182` (`missing`), `lifeSupport.ts`, `stockSummary.ts:234` | Plan sheet row was red: now yellow (`planSheet.ts:48`) |
| Water cold because no heater (Plan sheet line) | Caution | `temprange.ts:132-134,161,174`, `plan.ts:100` | was red + "does not fit": fixed |
| Target typed outside the shared range | Problem | `temprange.ts:174` (no `lack`) | none (user's own choice) |
| Species-card / picker temperature, no heater | Caution (concern) | `animalfit.ts:145` | was a blocker: fixed |
| Filter missing | Caution | `lifeSupport.ts`, `plan.ts:183`, `stockSummary.ts:234` | Plan sheet row yellow |
| Filtration over 100% of the filter chosen | Problem | `plan.ts:~190`, `verdict.ts:62` | none: ambiguous (see below) |
| Lid missing | Caution (capped) | `stockSummary.ts:207-209`, `verdict.ts:74` | none (QA34); generators still gate |
| Cover / plants / hiding places | Caution | `stockSummary.ts:205,224`, `verdict.ts:74` | none |
| Water missing in an enclosure | Caution | `verdict.ts:82` | none (QA34); generators still gate |
| Bottom dweller's substrate | Caution | `substrateCheck.ts:69`, `verdict.ts` substrate block | none; guided Discover drops it on purpose |
| Care needs "the tool cannot check" (S3) | Caution | `report.ts:86`, `planSheet.ts:49`, `stockSummary.ts:210` (unknown) | report was Problem, Plan sheet red: fixed |
| Too few of a group species | Caution | `stockSummary.ts:157` | none |
| Lone shoaler / below its own `harmBelow` | Problem (picker, Discover planner) | `groups.ts:110` | none: ambiguous (see below) |
| Two males that fight, solo species with >1 | Problem | `stockSummary.ts:186`, `herpcheck.ts:63-64` | none (correct) |
| Predation / aggression / fins / too aggressive | Problem; "may eat" estimates Caution | `animalfit.ts` `whysAnimal`, `stockSummary.ts:175` | none (correct) |
| Fresh with salt | Problem | `stockSummary.ts:163` | none |
| No shared temperature / air range / humidity | Problem | `stockSummary.ts:118,123,201`, `temprange.ts:166` | none |
| Overstocked, tank too small, too deep, too short | Problem | `stockSummary.ts:149,250`, `plan.ts:93`, `verdict.ts` room gate | none |
| Care level above the user's | Problem | `animalfit.ts` `whysAnimal` (expertise) | none (user's own limit) |
| Budget / monthly / time limits | Problem (hard) / Preference (flexible) | `verdict.ts` limits block | none |
| Not researched (predation, group data) | Grey | `stockSummary.ts:183`, `groups.ts` | none |

## Ambiguous, not changed (for Nathan)
1. `groups.ts:110` `groupTone`: a lone shoaler or a count below the species' own `harmBelow` reads Problem (red) in the picker and the Discover planner (DA3's deliberate rule, pinned by `test/da3Warnings.test.ts`). Under R371 "too few of a group species" is yellow; "harmful" counts could be argued red. Not touched without a ruling.
2. Filtration over 100% (`plan.ts` verdict row, `verdict.ts:62` `stock:filter` gate, QA35's `st.filtrationPercent > 100` "missing" line): a filter that is too small is both "overstocked for the filter" (red) and "needs a bigger filter" (yellow). Left red.
3. Too warm with no cooling (fan / chiller): the rule names only the heater; a heaterless-style "lack" for cooling was not added, so a too-warm room with a target below it stays red in `holdCheck`. Worth the same treatment if Nathan agrees.
4. Algae-grazer food shortfall (`stockSummary.ts:214`, severe = Problem): a missing food source but also a stocking choice. Left.
5. S1-S3 care needs mixing missing things and wrong choices (e.g. paradise fish "keep one male", pleco adult size): all unchecked, so all Caution; a few of them read like red-class advice.

## Verification
- `npx vitest run` on: qa39-warning-colours, temprange, animalfit, report, buildplan, stockplan, needs, setupNeeds, stockSummary, hvLifeSupport, qa34-needwarn, ev4Verdict, lw1-lid-temp, lidNeed, shellChecks, da3Warnings, qa30-fitgear-split (17 files, 268 tests: 3 old pins failed, updated, green) and pickerStrict, habitatNotes, hvNoRedAudit, hvAvoid, discovery, s10-discover, suggest, infeasible, qa7-fitgear plus the picker / gate files (11 files, 113 tests green). Full suite not run (house rule).
- `npm run build`: passed (size budget 1296 of 1350 KB).

## Pictures (`research/screens/QA39/`, scripted headless Chrome on static pages rendered from the real `planHtml` / `reportHtml`; lock held; generator `test/qa39-shots-gen.test.ts`, script `scripts/qa39-shots.mjs`)
Tank: 6 neon tetras, no heater, a filter, glass lid, 61 F room entered. `heater-missing-{plan,report}-{desktop,412}-{before,after}.jpg`. Contrast, red case: an oscar with 6 neons `predator-prey-{plan,report}-{desktop,412}-after.jpg` (also before; identical, it was already red).
Note: these are the sheets rendered standalone (not inside the app shell), because driving the app to the sheets is not scriptable cheaply; the HTML is the same function the app calls. The app itself was not re-photographed.

## NOT validated
- Not seen live; not checked in the app shell, only the sheet HTML.
- A cooling lack (too warm, no chiller) not covered (ambiguous item 3).
- `?needwarn=0` only affects the Plan sheet rows and report; the temperature colour is not flag-gated.

## Queue
See the final report (branch `worktree-agent-ad65b63fc8a97a15f`).
