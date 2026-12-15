# QA40 step 3: the System Evaluation screen, behind `?checkmgr` (R373), 2026-12-15

Open `?checkmgr=1`: a **System Evaluation** pill (red / yellow counts, or "all clear") appears first in the check bar and opens a drawer. Habitat, Cost, Water and Notes are untouched beside it (flag off = no `system` on the model, so no DOM change; tested). Nothing becomes default here.

## What the screen does
- Verdict sentence, red and yellow chips, grey tips shown only as "N tips (not counted)" (decisions 12-13: tips never counted, non-removable, no dismiss field exists).
- Area buttons with a count badge (or "ok"); areas ordered worst first; "All" shows every area.
- One card per issue: colour edge and word, the message, who it concerns, and a full-width 44 px fix button where the app already has one (the same `FixPlan`s the Habitat/Notes rows use, one undo step each).
- The **Tank gauges** (Room used, Floor, Tank minimum, Filtration, "Who fills it?") live inside the screen under the Tank area, as Nathan asked.
- Files: `src/shell/systemEval.tsx`, `src/shell/logic/systemEval.ts`, small additions to `drawers.tsx`, `App.tsx`, `checks.ts`, `compare.ts`, `shell.css`; script `scripts/qa40-shots.mjs` (headless Chrome, honours the browser lock).

## Verified (real app, headless)
- Badis + croaking + sparkling gourami in a new tank: one yellow "plant densely" card naming all three species; its **Add 6 plants** button added the plants and the card cleared (counts 4 yellow -> 3 yellow, cost drawer $110 -> $169); lid and heater cards each one card.
- New betta tank: 3 yellow (lid, heater, filter), 0 red; fix buttons: glass top, 100 W heater, hang-on-back filter.
- Pictures: `research/screens/QA40/{badis,betta}-{desktop,412}-{1-system,2-after-fix}.jpg`.
- `tsc` clean; tests 101/101 across the QA40 files, qa38, qa34 and habitatNotes. Full suite not run (house rule).

## Not done yet (next steps)
- No "Why" lines, no "or..." alternatives, no guess prices on buttons except where the old label has one, no fix-all sheet (steps 4 and 9 of the plan).
- The lid and group messages are still the old engines' long wording; the wording clean-up and area/topic table are keyword-based and provisional.
- Compare (split) view and the print/report/picker are unchanged.

Queue status: queued, not merged or live.
