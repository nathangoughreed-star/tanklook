# QA40 step 1: the pure issue module and parity test (R373), 2026-12-15

Design approved by Nathan 12-13 (decisions.md: System Evaluation tab, gauges inside it, yellow/red not dismissible, grey = tips only and non-removable, never counted, fix-all as a confirm sheet, cheapest fix is the main button). Step 1 changes **no behaviour and no screen**.

## Built
- `src/scene/issues/model.ts`: `Issue`, `Severity`, `Area`, `Placement` (where each old surface put the issue), `Evaluation`.
- `src/scene/issues/evaluate.ts`: `evaluateTank(scene, active, {units, P, now})`: calls today's engines (`checksModel`, `reportOf`, `lifeSupportOf`, `missingNeedsOf`), normalises into issues, merges identical text across surfaces, stable order (red, yellow, grey, area, source order), unique ids. Six projections rebuild each old surface from the list.
- `src/scene/issues/checkmgr.ts`: `?checkmgr` flag (default off; nothing reads it yet).
- `test/qa40-issues-parity.test.ts`: 55 tests. Corpus: the 11 example scenes + a new betta tank + the badis/croaking/sparkling tank, each with needwarn on and off. Asserts habitat topics (text + tone), habitat warnings, Notes groups (id + text), report warnings, `lifeSupportOf`, `missingNeedsOf`, habitat pill and Notes count all equal today's output; determinism; unique ids; flag; two pinned contradictions (C1 cover repeated per species, C11 "Betta bettas").
- Severity and area are **provisional** (read off the old placement). Step 2 puts R371 in one table and merges same-need issues.

## Verified
`tsc --noEmit` clean; the new test 55/55. Not run: the full suite (house rule), the build (no app file imports the module, so size is unchanged).

## New finding
C15: the lid need appears twice in the Notes list with and without a final period (Habitat's text vs the verdict's), so exact-text merging misses it. Step 2's merge rule keys on need, not text.

Queue: see the commit; status queued, not merged or live.
