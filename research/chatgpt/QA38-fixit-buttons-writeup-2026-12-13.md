# QA38: one-click "add it" buttons on warning rows (R367), 2026-12-13

Asked (Nathan 12-13): "for every warning or need, remember we want a button to add it right there. So like clicking the fix it button would add the plants recommended." Plus the colour rule (12-13): "yellow should mean 'you need something to complete this properly' whereas red should be 'you have personally made decisions that are incompatible'". Colours below are the CURRENT colour of each row; QA39 recolours, this lane did not.

## What was built (additive; nothing changes unless clicked)
- `src/shell/logic/needFix.ts` (new): `rowFixesOf(tank, units, price)` returns the fix for a row by its text. Every plan is a `FixPlan`, proved on a dry run copy (offered only if the row's own check no longer fires), applied by the existing `onFix` as ONE undo step (store.editTank).
- Plants and caves go in through `itemEdit.addItem` (the same function the Add buttons call), so price, cost drawer and undo are identical. Group fix uses `stockEdit.applyCount` (the + button) to the count `startGroup` (the normal Add) would start.
- `src/scene/territory.ts`: `coverAdvice` now built on a new `coverNeeds` (same text, plus the numbers); `src/shell/logic/checks.ts`: Habitat rows get `fix` for every kind above, Notes gets `rowFixes` (by row text); `src/shell/drawers.tsx`: Notes draws the row button; `noteFixes.ts`: kinds `plants | cave | group`.
- Test: `test/qa38-fixit.test.ts` (10+ cases: counts, shortfall only, row clears, dry run leaves tank alone, lid, cave, group, no-fix rows, empty tank).

## Audit table
| Row (where) | Colour now | Button | What it adds / why not |
|---|---|---|---|
| Plant densely, N plants (Habitat Environment, Notes needs) | yellow | YES (new) | "Add N plants": the shortfall to the existing DENSE_PLANTS_PER_100L target, up to 6 kinds from a curated order (stem, crypt, sword, anubias, vallisneria, java fern, ...) filtered by the tank's own light and care (`plantfit.fits`), cycled into a mix, placed in open spots. Fresh water only. |
| Add a cave or arch (Habitat, Notes) | yellow | YES (new) | "Add a coconut cave" (stone arch in salt). |
| Heater not chosen (Habitat, Notes) | yellow | YES (Habitat existed; Notes row new) | Sized generic heater, existing plan. Notes: shown on the temperature-note row when no group heater button is there. |
| Filter not chosen (Habitat, Notes) | yellow | YES (Habitat existed; Notes row new) | Generic filter the tank would have got. |
| Needs a lid / open top (Habitat, Notes) | yellow with needwarn (red if ?needwarn=0) | YES (Habitat new; Notes group button existed) | "Add a glass/mesh top (about $)". |
| Group below advised size, "group of 1" (Habitat Social, Notes) | yellow | YES (new) | "Add N more X" up to the normal start group; refused (no button) for sexed, pair, solo, fighting species, or if it would overfill the tank. |
| Sex ratio: "Your mix is short on females" / "has no males" (Habitat Social, Notes) | yellow | YES (R372) | "Add N females" (or "Add 1 male"): the smallest number that clears the ratio line, new animals marked by sex (`gender`, and `sex` for species with a female row); refused if the tank would overfill. |
| Sex ratio: "Your mix has males / has females" (species kept all one sex); an unpaired pair of a pair species | yellow | no | adding cannot decide it: the cure is removing the wrong sex, or the keeper saying who is paired (an add would be a guess). |
| Substrate too shallow (Notes) | yellow | yes, existing "Fix" | raises the bed (a change, not an add). |
| Plant light / CO2 / fertiliser short (Environment, "Xs: ...") | yellow | YES (R372) | the Plants card's own plan (CO2 system + fertiliser, fertiliser, or a stronger light, with the price in the label), tried on a copy and offered only if it reduces that plant's missing needs. A too-bright plant and a coral's dosing have no add. |
| Needs water in the enclosure (Notes) | yellow | no | switching water on redesigns the tank. Not done. |
| Plants will be eaten / uprooted | yellow | no | would remove or swap, not add. |
| Nitrate / high water-change | yellow | no | maintenance, nothing to add. |
| Too many of a fighter (crowd) | yellow | no | fix is removal. FLAG: user decision, rule says red. |
| Only one shared temperature value; narrow humidity margin | yellow | no | combination chosen by the user. FLAG: rule says red-ish decision. |
| Fullness 75-100% "over full" and soft tank-minimum cautions | yellow | no | user's stocking decision. FLAG. |
| No shared temperature; fresh with salt; too many for room/filter; tank minimum Problem; blocking predation/aggression; male pairs; Your limits | red | no | user decisions incompatible; correct colour. |
| Predation not researched, "cannot check", Feeding/Cover/Tankmates/Group topic rows | grey | no | information only. |
| Add-time "Heads up: it needs a lid..." | n/a | no | a transient message; the fix button lives on the Notes row it creates. |
| Cost drawer "Not chosen yet", plan sheet basics | n/a | no | not in this lane's files; the heater/filter fixes are one click away in Habitat/Notes. |

## Judgement calls (open questions for Nathan)
1. Which plants: a fixed mixed set of easy plants that suit the tank's light; no species-specific preference (plant-eaters are not considered; a goldfish tank gets the same list).
2. Count: exactly the shortfall (6 plants in a 15 gallon), all one click; they are priced like any added plant.
3. Group fix adds up to the normal start group (e.g. 6 for a school), refused when it would overfill the tank.
4. (Answered yes, R372, built.) Nathan approved the plant mix, the plant count, and the group fix "for now, to be revisited".
5. Three yellow rows break the colour rule (see FLAG); left for QA39.

## Pictures (scripted headless Chrome, lock held, production build, `scripts/qa38-shots.mjs`)
`research/screens/QA38/`: `badis-desktop-1-habitat-before.jpg` / `-2-habitat-after.jpg` / `-3-notes-after.jpg`, same for `badis-412-*`; `betta-desktop-1-notes.jpg` (filter, lid, heater buttons), `betta-desktop-2-notes-filter-added.jpg`, `betta-412-*`. Cost rose $108 to $168 on the plant click, Notes 6 to 3. Raw text in `log.json`.

## Not verified
Plant placement look in the 3D view (no picture of the planted tank); salt tanks (no plant fix by design, untested in browser); `?needwarn=0` path; full vitest suite not run (related tests: qa38, qa34, nf1, territory, qa8). Reproduce: `npm run build`, `npx vite preview --port 4438`, `node scripts/qa38-shots.mjs`.

## R372 continuation: sex-ratio and plant-gear buttons
Built in `src/shell/logic/needFix.ts` (pure, no UI imports: `sexNeeds`, `sexPlan`, `plantGearPlans`, all behind `rowFixesOf`), so it moves into QA40's evaluation manager unchanged. Habitat rows and Notes rows (`cat:social:caution`, `cat:environment:caution`) pick them up through the same lookup. Tests added to `test/qa38-fixit.test.ts` (6 males + 1 female cherry barbs: row text, count, females marked, row gone, balanced mix has none; a CO2-needing plant: row carries a Plants-card action and it lowers that plant's issues). Pictures: `research/screens/QA38/sex-*` and `gear-*` (the gear pictures were taken before a label fix: they show "Add CO2 system (+$-122)"; the committed code now drops a negative price from the label; not re-shot, browser lock was held by another lane) (before/after, desktop and 412 px), raw text in `log-b.json`; script `scripts/qa38b-shots.mjs` with scenes made from the same test setup.
Not verified: a species with a separate female row (`sp.female`) in the browser (unit path only through the shared code), coral dosing rows (no button by design).

## R372 follow-up: sex-ratio button gating (Nathan: "only if the species is commonly sexed")
The sex button uses the row's own DA4 gate and is stricter: only `SOLD_BY[species].by === 'sexed'` (a species missing from SOLD_BY gets no button) and never a DA3 breeding-only ratio (a grey tip). Size limit: no button when N is more than the normal start group, or when it would more than double the school (6 males + 1 female cherry barbs needs 8: no button, the row text stands). Tests: skewed cpd and boesemani (sold unsexed): no row verdict, no button; 6m+1f: no button; 4m+4f: "Add 2 females". Pictures of the sex and gear cases are being re-shot (4m+4f scene) once the browser lock is free; until then `sex-*` shows the old 6m+1f case and `gear-*` the pre-label-fix text.

Pictures re-shot (final build, lock held, looked at): `sex-*` (4 males + 4 females: "Add 2 females", after = 10 barbs, row gone), `gear_co2-*` ("Add CO2 system", no price shown, after: row gone), `gear_ferts-*` ("Add fertilizer"; desktop label "(+$0, +$6/mo)"), desktop and 412 px. The stale `gear-*` pictures were removed. The stronger-light row has no browser picture (unit path only).
