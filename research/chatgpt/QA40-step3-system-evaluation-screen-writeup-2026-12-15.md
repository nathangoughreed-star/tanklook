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


## Update 12-15: redesigned after Nathan's first look (decisions.md 12-15)
Now a large popup (94% x 92% of the window, full screen under 640 px) with tabs per area (count badge each) plus Gauges, short one-line cards, a **Fix** button per card, **Fix all in <area>** per tab and **Fix all (n)** in the header. Every fix opens a confirm screen: what it will do (the fix's own description), the cost (setup, monthly upkeep, minutes per week, from a dry run on a copy through the same demand engine as the Cost drawer; prices are guesses) and a Confirm that applies it as one undo step; fix-all lists each fix with a tick box and the total. Verified in the real app: badis tank, Fix all (3) in Equipment = +$90 to buy, +$8/month, +3 min/week. Tests: `test/qa40-system-view.test.ts` (6). Pictures `research/screens/QA40/*-{1-system,2-confirm,3-after-fix,4-fixall}.jpg`.

## Update 12-15 (evening): tab icons, R367 coverage
Nathan: "looks good!" (icons from the left menu on every tab and card badge, friendlier cards, short plain lines like "Needs a lid: the top is open"). Added R367 coverage: every yellow card has a Fix button or a one-line reason why not (`noFix`: e.g. sex ratio and plant gear point to Animals / the Plants card; plant eaters and nitrate are choices or maintenance); `test/qa40-system-view.test.ts` checks it over the 11 example scenes plus the two tanks. 71/71 on the QA40 files. Still not switched over: Notes, Habitat, report, picker (steps 5-6), the "Why" lines, "or..." alternatives, grey-tip wording from the ChatGPT research (RR-CN-1 pending).

## Update 12-15 (night): one pill, Why lines
Under `?checkmgr` the check bar now shows ONE "System Evaluation" pill in place of Habitat and Notes (decision Q1; both drawers remain reachable from their old deep links, and with the flag off nothing changes). Each card has a collapsed "Why" (the full line and "what would change it" from the Habitat row). Not done: "or..." alternatives (the app has one fix per issue except on the Plants card), steps 6 (heads-up, picker, plan sheet, report read the list), 8 (dogfood package, default flip) and 9 (delete old paths). The grey-tip dismiss (old step 7) is dropped by Nathan's decision. Tests 71/71 (QA40 files).

## Step 6 (Nathan 12-15 "keep wiring"): report and heads-up read the list, behind `?checkmgr`
- `ui/report.ts`: with the flag on, "Warnings and cautions" is the System Evaluation list in list order (red = Problem, yellow = Caution, grey tip = Check), so the printed report cannot disagree with the screen. On the badis tank the report drops from the old duplicated list to the merged one, with no Problem for a missing thing or an unchecked care line. Flag off = today's output (parity test).
- Add-time heads-up says "stays in System Evaluation" instead of "stays in Notes" under the flag.
- The species picker needed no change: it already reads the strict (red-only) view and ignores missing things since QA34; the parity test pins that.
- Evaluation takes `skipReport` so the report is not read back into its own source. Tests: `test/qa40-views.test.ts`; 82/82 across the QA40, qa34 and qa39 files.
- To try it: add `?checkmgr=1` to the address; Print / Full report show the new list. Everything else (Habitat, Notes drawers, deep links) still works as before.

## Hardening pass over all 11 example scenes (12-15)
Ran the merged list on every example scene and fixed what looked wrong: "Predation not researched" was one grey line per species (7 on the planted tank), now ONE issue naming the animals; the terrarium said "too dim" twice (once with an "Environment:" prefix) and filed it under Animals, now once, in **Climate** (enclosures without water use Climate in place of Water; dim/UVB/humidity/basking lines go there); the paludarium group line was filed under Tank, now Animals / group. Tests: 76/76 across the four QA40 files; every example scene evaluates with unique ids. Not changed: the old surfaces (parity test still green). Deleting the old `ui/` warning modules (inventory row 33) is NOT safe yet: `checksStrip`, `fullnessTile`, `panels`, `stockPlan` are still imported by tests, `calib/v4.ts`, `ui/ab/screen.ts` and `sideOverlays.ts`; that waits for the default flip.
