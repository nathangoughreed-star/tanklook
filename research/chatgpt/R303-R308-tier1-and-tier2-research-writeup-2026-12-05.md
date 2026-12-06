# R303-R308: Tier 1 save safety live; Tier 2 matrix and research landed (2026-12-05, Coordinator 34)

## What was asked vs done
**Asked:**
- Nathan approved Tier 1 of `research/sprint-2026-12-04/BACKLOG.md` ("Approve Tier 1").
- He took all four owner-decision recommendations ("I take your rec on those 4 open quetsions").
- He authorized B-10, B-15, B-21 and B-20 (research and schema only) as parallel lanes ("Treat the sprint backlog tiers as priorities rather than strict sequential barriers").
- He then approved three rule changes (R309-R311; "Approve all three").

All of it is recorded in `research/decisions.md`.

**Done and live (build 4566):**

| R | Lane | What |
|---|---|---|
| R303 | SG1 | B-1 guarded storage, B-2 quarantine plus resume warnings, B-3 honest save status plus image sweep, B-4 stale-tab protection (camera in its own `tanklook.scene.cam` record keyed by a design hash), B-7, B-9 |
| R303 | SG2 | B-6: the parser reads every written field. The generic test also found `hoodLed`, `tapNitrate`, `StandSettings.generic`/`need` and the salt tech rows, all fixed. Without `bundled`, a reload raised a deal's set-up cost by up to $184.89. B-8: replace-guard holes closed. |
| R304 | SG3 | B-5: Keep/Discard/Cancel before Save, Share, Download and Save as while a growth preview is open. Leaving or reload restores the committed design. Undo marks are sequence numbers (works past 200 steps). |
| R305 | RM1 | B-10 regression matrix: 44 fixtures; `baseline.json` (generated) kept separate from `intended.json` (sourced). 18 decided gaps at landing. |
| R306 | TW1 | B-15 reproduction: `research/sprint-2026-12-04/B15-tank-minimum-repro.md`. Size never moved the verdict; axolotl x1 passed in 5.5 gal at 8.1 in depth. |
| R307 | RF1 | B-21 (first entry failed on the method-page mirror, then fixed and re-queued as `ready/rf1-b21-fix-76c95f217`): judgment flag rows 88 -> 41; every numeric `prey.mm` labeled "estimate: size rule"; 10 source contradictions listed. |
| R308 | PT1 | B-20 schema and draft: `research/sprint-2026-12-04/B20-plant-trait-schema.md`, `research/plants/trait-table-draft.json` (24 of 24 rows; 3 full, 21 partial; no PAR source found), and the 216-cell disagreement reproduced exactly. |

**Landed and live (build 4627), update 2026-12-06:**
- R309 (TW1, `71f83fc16`): width floor by body plan, the 0.67x volume Caution, 35 averaged `tankmin.json` rows de-averaged. Two more queue rounds were needed (ruleStatus regenerated; provenance entries for `WIDTH_FLOOR_K` and `VOL_CAUTION`). Bamboo shark 227 -> 200 gal (the lowest figure two counted pages accept; red line 82 x 41 in unchanged). The arowana now fits no stock tank. ruleStatus: bichir and green spotted puffer tankmin researched -> cited, frontosa researched -> derived.
- R310 (RF1, `2444198ef`): the 10 contradicted temper values follow their sources (7 to 0; redclaw 2 -> 1, researched only because its quote is in an unreadable PDF; axolotl 0 -> 2; tailspot blenny 0 -> 1). Judgment flag rows 88 -> 31.
- R311 (RF1): a red "would eat it" line with a sourced flag ends "(eats smaller fish (sourced); size cut-off is our estimate)"; 37 of 40 predation flags are sourced (not: CPO, Cajun dwarf crayfish, pink-toe). 15 provenance quotes that still gave averaged minimums now quote `tankmin.json`; `test/provenanceTankmin.test.ts` fails on any averaged quote.
- Pair sweep over 2,786 pairs (`research/sprint-2026-12-04/B21-rule-sources.md`): 1,003 lines reworded only; "too aggressive" 198 removed, 188 added (84 from the axolotl); "harass long fins" 30 removed, 10 added. No regression-matrix row changed for R310/R311; R309 changed 6 rows (decided gaps 18 -> 15).
- Not checked on screen by C34; bundled into the R296 dogfood row.

## Evidence
- **Tests:**
  - SG1: `test/saveSafety.test.ts` (27 tests through a real `bootShell()`, covering forced quota, the quarantine-quota case and two editing tabs with pending debounce/pagehide writes; a mutation check fails the two-tab tests).
  - SG2: `test/parser-roundtrip.test.ts` and `test/sg2-guard.test.ts`.
  - SG3: `test/sg3-preview.test.ts`, 20 tests.
  - RM1: `test/regressionMatrix.test.ts`.
- **Merge train:** full suite and build passed on every landed entry. SG1's first entry failed on `test/sl2.test.ts` (an intended shape change), then was fixed and re-queued. RF1's first entry failed on `test/hvMethodPage.test.ts` (the method page was not regenerated).
- **On-screen check by C34 on tanklook.com, build 4566:**
  - The header shows "Autosaved. Save puts it in your saved tanks."
  - Planted community -> Make it mine -> Plants -> Growth over time at 50 %, then Save, shows "Keep the grown tank?" with Cancel / Discard / Keep.
  - Cancel stays in the preview (50 %, 153 plants), and nothing is saved.
  - After a reload, the committed design comes back ($1,525, not the preview's $2,485), with no console errors.

## What was NOT validated
- The storage-full and blocked-site-data states, and a real two-browser-tab run, were not exercised on live. They are bundled into the R296 dogfood row.
- The B-1 blocked-storage boot was not checked in a browser (it needs a browser setting change).
- PT1 found no PAR source for any plant; Tropica was bot-blocked. KH rests on one source.
- RF1's own target ("at most 15 judgment rows") was not met: 41 remain, with reasons per row.

## Open questions for ChatGPT
1. R309 de-averaged 35 rows to "the lowest figure two counted pages accept" (the recorded red-line rule). Three minimums went **down**: frontosa 210 -> 125 gal, flame angel and snowflake moray 60 breeder -> 30 breeder. Is that the right reading of "never average" for the red line, or should de-averaging pick the strictest credible figure?
2. B-4 stores the camera globally (`tanklook.scene.cam`, keyed by a hash of the design) instead of per tab. Does that create any lost-camera case we missed?
3. R310 raised the axolotl to temper 2 on one page's wording ("quite aggressive with fish and other animals"), adding 84 "too aggressive" warnings. Is one page enough for a change that large, or should a temper raise need two pages?
4. Which Tier 2 item should land next on the matrix: B-11 (explicit "not researched" predation, both directions), B-12 (plant eaters) or B-13 (substrate identity)?

## Raw data
- `test/fixtures/matrix/baseline.json`, `test/fixtures/matrix/intended.json`, `research/sprint-2026-12-04/data/B15/`, `research/plants/disagreements-216.json`, and `research/plants/pt1-scripts/` (parsed page data).
- Not saved: PT1's roughly 32 MB of raw HTML pages, RF1's research-subagent transcripts, and the lanes' local test logs.

## Queue and status
- Landed and live (build 4566): SG1, SG2 (both entries), SG3, RM1, TW1's B-15 report, PT1.
- Landed and live (build 4627): RF1's fixed R307 entry (`f216ff06c`), R309 (`71f83fc16`), R310/R311 (`2444198ef`).
- Open failed entries: only `failed/rf1-rule-sources-da8a73-3176784e1`, superseded by the landed fix (deletion left to Nathan). TW1's two failed entries are deleted.
- Housekeeping: R303/R304 verification is bundled into R296, per the one-dogfood-row rule.
