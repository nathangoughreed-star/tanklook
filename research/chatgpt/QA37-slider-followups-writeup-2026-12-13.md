# QA37 (R366): Fish stand out and Water level, typed values (2026-12-13)

Asked (Nathan 12-13: "Yes, do the Fish stand out and water Level follow-ups"): the two sliders QA36 (R365) left alone.
Based on QA36's branch ready/worktree-agent-a0383747ee6544f91-43f2e3f4f (its files were not on main yet; merged it into this lane's branch).

## What changed
- `src/shell/pctEdit.tsx`: generalized. `parseNum` (parsePct delegates, unchanged behavior; also drops a typed unit mark or word: ", the inch sign, in, inches, cm, high). `PctEdit` takes `unit` (default `%`) and `unitWord` (default "percent"). Percent callers untouched.
- `src/shell/settings.tsx`: Fish stand out now reads "15%" and is typable (0-100, step 5, same as the slider).
- `src/shell/logic/animals.ts`: `waterLevelEdit` (value in inches to a tenth, min = 10% of tank depth, max = full, step 0.1 in, way back to the 0.1-1 level; cm tanks get cm). `src/shell/tank.tsx`: the Level number is typable; unit mark stays; "Full" shown at full.
- `test/pct-edit.test.ts`: parseNum and waterLevelEdit cases (8 tests pass).

Behavior: click the number, type, Enter or leaving commits, Esc cancels. Values clamp (typing 999 inches gives Full) and snap to the step.

## Verification
`npx vitest run test/pct-edit.test.ts` (8 pass); `npm run build` ok. Scripted headless Edge (`scripts/qa37-shots.mjs`, against vite preview of a before build and an after build): Fish 15% -> typed 60 -> 60 (slider 60); 999 -> 100; Esc keeps value. Level typed 7.5 -> "7.5 in high", slider 0.68; 999 -> Full; Esc keeps. Pictures in `research/screens/QA37/` (before/after/editing/committed, fish and level, desktop and 412 px).

## Not validated
Centimeter tanks (logic tested only, not on screen); phone keyboard feel; the 412 px "after" fish picture shows 100% because the preference persisted from the desktop pass in the same browser profile.
