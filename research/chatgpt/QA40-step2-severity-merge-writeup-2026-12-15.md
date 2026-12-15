# QA40 step 2: severity table and same-need merge (R373), 2026-12-15

Adds, on top of step 1 (queued earlier), a **new** list; every old surface and the step-1 parity test are untouched. Nothing reads it yet.
- `src/scene/issues/severity.ts` `severityOf`: the R371 table in one place. Unchecked / "not researched" = grey; a missing thing = yellow; Habitat placement wins over the report, then Notes (fixes C6: room 100-125% is yellow, not a red-group item); your own limits and welfare gates with no Habitat placement stay red.
- `src/scene/issues/merge.ts` `systemEvaluation`: severity from the table, `cleanMessage` (C11 "Betta bettas" -> "Bettas", trailing period dropped, C15), the category prefix stripped, same-need issues (lid, heater, filter, cover) merged with a unioned `who`, duplicate unchecked lines said once, stable order, unique ids.
- Tests `test/qa40-severity-merge.test.ts` (9) + step 1 parity (55): 64/64; `tsc` clean.

## Result on the two proposal tanks (real run, provisional wording and areas)
- New betta tank: 8 step-1 issues -> **2** (lid, heater), 0 red.
- Badis + croaking + sparkling gourami: 24 -> **11** (4 yellow: group, cover x1 naming all three species, lid, heater; 7 grey, 0 red). The cover need is one issue, not seven lines.

## Known gaps (step 3+)
- The group line is still worded by the old engine ("Kept 1 male to 3 females: ..."); area/topic classification is still keyword-based and provisional.
- Duplicate-looking grey lines remain only where wording differs (Habitat vs plan sheet); a grey line is shown once per distinct text.
- No fix actions yet (step 4); "who" is read from species names in the text.

Queue status: queued, not merged or live.
