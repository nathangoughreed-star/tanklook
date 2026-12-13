# QA35: `?needwarn` is now the default, 2026-12-12

## Asked vs done
Asked (Nathan 12-12, R360 / R364, on QA34's behaviour): "yes this is the intended behavior". So a missing thing is a warning in Notes (never a hold-back or red Problem), and it clears itself when met or the animal is removed. Do: (1) default ON, keep an off override; (2) close QA34's two gaps (drag-and-drop message, duplicated heater note); (3) photos with no URL flag; (4) say what Problem still means and list the remaining red cases (list only; the question is still Nathan's).
Done: all four.

## Changes
- `src/scene/needwarn.ts`: `needWarnOn()` is ON unless `?needwarn=0|off|false` or `window.__needWarn = false`.
- `src/shell/logic/animals.ts`: the "Heads up: it needs ... That warning stays in Notes until it is met or the animal is removed." text is one helper used by `addSpecies` and now by `dropSpecies` (drag onto the tank). List reads "a heater, a filter and a lid".
- `src/shell/logic/checks.ts` (`notesView`): the older "Water temperature ... add a heater" note (`temp:hold:noheater` / `temp:target` that mention a heater) replaces the plain "Heater not chosen" need in the "Needs not met yet" group, so the heater is said once and keeps its Fix text.
- Tests: `test/qa34-needwarn.test.ts` (default-on flag test; explicit "?needwarn=0 equals the old reading" test; new drop-message and said-once test), `test/lidNeed.test.ts` and `test/qa7-fitgear.test.ts` (their old-red-reading tests now set `__needWarn:false`).

## Verification
`npx vitest run` on: qa34-needwarn, pickerStrict, qa30-fitgear-split, hvLifeSupport, hvNoRedAudit, lidNeed, lw1-lid-temp, shellChecks, habitatNotes, stockSummary, hvAvoid, ev4Verdict, infeasible, s4-animals, at1-animals, qa7-fitgear, fm1-heldback, suggest: the first run had 3 failures (two tests pinning the old default, my new test); all fixed and re-run green (qa34, qa7, lidNeed, lw1, shellChecks, habitatNotes re-run after the last edit). `npm run build` passes (1294 of 1350 KB).

## Pictures (`research/screens/QA35/`, no URL flag, headless Chrome on a local production build, browser lock held; script `scripts/qa35-shots.mjs`, log `log.json`)
- Betta, empty fresh tank, desktop and 412 px: `betta-desktop-0-headsup.jpg` / `betta-412-0-headsup.jpg` (after add: the Heads up line), `betta-*-1-added-notes.jpg` (Notes: one "Needs not met yet" group: filter, lid with Fix, and the water-temperature heater note once), `betta-*-2-heater-added-notes.jpg` (heater gone; filter and lid stay), `betta-*-3-habitat.jpg` (Caution, not Problem).
- Marine, clownfish (2) in an empty saltwater tank, no skimmer or heater: `clown-desktop-*` and `clown-412-*` (0-headsup, 1-added-notes, 3-habitat). Habitat Caution; Notes needs group holds the filter and the heater temperature note; no skimmer need is raised (the tool has no skimmer rule for clownfish).
- Pictures were taken before the list wording was tidied: they read "a heater and a filter and a lid"; the code now says "a heater, a filter and a lid".

## What Problem still means, and the remaining missing-thing cases that block or read red (default settings now)
Problem = the combination is wrong (too small or full, animals that fight or eat each other, fresh with salt, no shared temperature range, group and sex rules, the owner's care level and the user's own limits). A missing heater, filter, lid, cover or water is a Caution in Notes. Remaining cases where a missing thing still blocks or reads red (not decided, listed for Nathan's open question):
1. `src/scene/plan.ts:97-100` (`rangeVerdict` / `checkLevel`): on the Plan sheet, water outside the range because there is no heater reads `bad`, and `plan.ts:197` then says "does not fit".
2. `src/scene/verdict.ts:70,74,75` with `avoid:true` (generators: Discover, Make-it-fit, suggest): a lid need still gates (`stockSummary.ts:208-209` caps it, `avoidedLine` re-gates it; `src/scene/discover.ts:246`).
3. `src/scene/verdict.ts:82` with `avoid:true`: water missing from a land / amphibian enclosure still gates generators (`herpcheck.ts:72`).
4. `src/scene/substrateCheck.ts:69-70` -> `src/scene/rules.ts:18` (`isNeedsIssue`): guided Discover still drops a candidate whose bottom dweller lacks its substrate.
5. `src/ui/report.ts:83`: non-lid S3 care needs from `planNeeds` (`src/ui/planSheet.ts:22`) are still printed as PROBLEM in the report (only the lid lines were made Caution).
Count: 5. Items 2-4 are deliberate (a generator should not propose a design lacking what its animals need); 1 and 5 are plain red readings.

## NOT validated
- No land or terrarium tank: the Blank tank door only offers fresh and salt, building one needs the archetype path; not photographed. Land / water-in-enclosure is covered by the QA34 unit tests only.
- Drag-and-drop was unit-tested (`dropSpecies` note), not photographed (headless drag is not reliable here).
- Not run on live. Marine photo shows clownfish with no skimmer or heater; a reef tank with corals was not tried.
- Full vitest suite not run (house rule); the Plan sheet red temperature line (item 1) is unchanged.

## Queue
Branch `worktree-agent-adf70277b3207fd61`; entry name in the final report below.
