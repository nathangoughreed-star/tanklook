# QA16: deployed retest of QA15 on tanklook.com build 5325 (2026-12-09)

Lane QA16 (coordinator C38). Retest of R349, R348(b), R344 gaps.

## Verdicts
| Fix | Verdict | Evidence |
|---|---|---|
| R349 gear follows Apply / Undo / Redo | **FAIL** when Apply replaces the unit (not-owned variant, 3/3). PASS (3/3) only where the proposal kept the owned units, which does not exercise the fix. | research/qa/QA16/notowned-run1..3, retest-run1..3 |
| R348b line vs header on a price override | PASS 3/3 | research/qa/QA16/retest-run1..3 (cost-4/5 PNG+JSON) |
| R344 "no light (room light only)" | PASS 3/3 (retest and 04C) | preview-card*.png, retest-run*.txt |
| 04C SETTLE 2.6 s | PASS 3/3, header $72 -> $97 -> $72, all 7 checks pass | research/qa/QA16/04C/deployed-qa16-run1..3 |

## R349 failure (repro and cause)
20 gal Marineland 20 long, Equipment: Use Tetra Whisper IQ 20 and AQUANEAT heater, not owned. Discover > Whole tank > Show me three setups > card 1 (Dutch Garden) > Apply. Export:
- tech.filters[0].product = tetra-whisper-pf20, tech.heaters[0].product = tetra-ht30 (changed)
- brief.project.gear.filter.use = tetra-whisper-iq-20, gear.heater.use = aquaneat-100 (stale)
- Undo restores both together; Redo brings back the new units with the stale `use` ids again.
Cause (read from source, not yet fixed): the Discover Apply button calls `applyCard` in `src/ui/discover/logic.ts` (called from `src/shell/discover.tsx`), which stores `c.after` directly. QA15 put `reconcileGearAfterApply` only in `applyProposal` (`src/scene/proposal.ts`), so this path never runs it. QA15's tests covered the store-level applyProposal only (its writeup said Apply through a real Discover card was not validated). Fix: call `reconcileGearAfterApply(store.tank, c.after)` in `applyCard` before `s.tanks[i] = A`, and add a test through applyCard.
With owned filter and heater (the QA15 step 1 setup) the proposal left both units alone (light and plant feed changed), so use/owned stayed consistent: PASS, but trivially.

## Measurement record
1. SHA tested: live build 5325 (810477aa, QA15 merge); origin/main was 5327 at start (2 commits not live, docs/other). Harness checkout 1ffd97f02.
2. Config: https://tanklook.com/, system Edge headless over CDP (version in each record-header.json for 04C), fresh disposable profile per run, default viewport of the harness, real clicks, 20 gal Marineland 20 long, 8 neon tetra.
3. Raw data: research/qa/QA16/ (log.json, design-*.json, cost-*.json/png, preview PNGs per run; 04C/ has results-summary.json and exports).
4. Reproduce: `powershell -File scripts/run-qa16.ps1` (retest x3, 04C x3) and `scripts/run-qa16b.ps1` (not-owned variant x3), or `node scripts/qa16-retest.mjs https://tanklook.com/ <outDir> [notowned]`.
5. Limits: single machine, single browser; runs are deterministic so 3/3 mostly shows repeatability, not variance.

## Per-run table
| Run | Variant | d no-light label | a Apply gear | b Undo/Redo | c line = header delta | 04C |
|---|---|---|---|---|---|---|
| 1-3 | owned filter+heater | PASS | PASS (units unchanged) | PASS | PASS (-$73 header, -$74 line) | 7/7 PASS each |
| 1-3 | not owned | PASS | FAIL | FAIL (redo stale) | PASS | n/a |

## Not validated
Own-a-different-unit case (QA15 step 2, owned PF20 not in use); custom "own:" brand and hood branches; a proposal that adopts an owned item; Apply via other paths (This or that / Make It Yours use applyProposal and should be fine, untested here). Preview-vs-accepted header (R348a) was QA14's scope, not rerun.

## Housekeeping
Harness files: scripts/qa16-retest.mjs, run-qa16.ps1, run-qa16b.ps1. Rows R344, R348, R349, R296 updated in research/requests.md. R349 stays open.
