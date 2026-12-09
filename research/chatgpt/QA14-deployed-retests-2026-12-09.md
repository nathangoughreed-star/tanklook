# QA14: deployed retests R344, R345, R346 and repeats R347, R348 (2026-12-09)

Executor: lane QA14 (test only; harness scripts are the only edits). Coordinator C38.

## Measurement record
1. Build tested: https://tanklook.com/ served **Build 5307 (b7a96b7e, 2026-12-09)** (footer title and /version.json captured by the harness; `node scripts/live-status.mjs`: live 5307 = origin/main 5307). Harness checkout base 0ba24ce5a.
2. Configuration: headless Edge 158.0.4370.61 over CDP, real mouse/key events, fresh disposable profile per run, 1400x1000, BelowNormal priority via `scripts/lowprio.ps1` / `scripts/dqa-lowprio.ps1`, one browser job at a time, profiles deleted after each run.
3. Single run per case except R347 (3 runs). No A/A noise measurement.
4. Reproduce: see "Scripts" at the end. Raw per-step output: `log.json` in each evidence folder.

## Results
| Request / case | PASS | FAIL | BLOCKED | Evidence |
|---|---|---|---|---|
| R346 retest (QA13, owned filter + heater cost) | 9 | 0 | 0 | research/qa/QA14/R346-R348/ |
| R344 retest (QA10, per-component gear lines) | 4 | 0 | 0 (owned/Must-use status labels not seen live, see below) | research/qa/QA14/R344/ |
| R345 retest (QA11, injected delete faults) | 3 | 0 | 0 | research/qa/QA14/R345/ |
| R347 repeat (03B 8b) | 0 | 3 (3/3 reproduce) | 0 | research/qa/QA14/R347/run1-3/ |
| R348 repro (a, b) | n/a: both reproduced, classified below | | | research/qa/QA14/R346-R348/ |
| First harness 04C run (superseded, see note) | 6 | 1 | 0 | research/qa/QA14/R346-04C-harness-run/ |

### R346 PASS (9)
New 20 gal (Marineland 20 long, 18 gal), Equipment, headers read 2.5 s after each click.
- Filter: Use Tetra Whisper IQ 20 -> header $97 / $4 mo, cost panel "Filtration: Hang-on-back filter $23" under costs most to set up. "I own it" -> **$72 / $4 mo**, filter line gone, row "Owned - $0". PASS x3 (drop, line gone, monthly unchanged). "Not mine" -> $97 again, "I own it" -> $72 again (PASS).
- Heater (AQUANEAT 100 W): Use -> $87 / $8 mo, "Heating: One heater $14" line; "I own it" -> $72, line gone; Not mine $87; own again $72 (PASS x2).
- Accept (Discover whole tank, first card), Undo, Redo: stored gear keeps `filters[0].owned=true`, `heaters[0].owned=true`, brief owned lists; header $285 -> $865 -> undo $285 -> redo $865; no filter/heater purchase line at any stage (PASS x2). Reload: header and stored design equal pre-reload (PASS).
- Note: the header drop ($25, $15) is larger than the panel line ($23, $14); same cause as R348b below.
- Why the first harness run (research/qa/QA14/R346-04C-harness-run) showed a FAIL: the old 04C check reads the header 0.9 s after "Use", before the header has settled ($72 stale), then compares with the owned value ($72). With a 2.5 s settle the sequence is $72 (no filter) -> $97 (Use) -> $72 (own). So that FAIL is a harness timing artifact, not a product defect; dqa-case-04C.mjs should wait longer (not changed here). The QA12 defect itself (owned filter still priced) is **not reproduced on 5307**.

### R344 PASS (4), plus observations
Scenario: 20 long, Tetra Whisper IQ 20 and AQUANEAT heater in use (not owned, not locked), default light, 8 neon tetra, Discover > Whole tank > three setups, card 1 (Dutch Garden).
Preview rows (verbatim): `Light: 2 x flat light, 0 W -> led light, 10 W (to buy, about $109)`; `Filter: Tetra Whisper IQ 20 Power Filter (130 GPH) -> Tetra Whisper PF20 Power Filter (to buy, about $28)`; `Heater: AQUANEAT Adjustable Heater G419 100 W -> Tetra HT30 Submersible Heater (to buy, about $18)`; `Plant feed: low -> co2 (to buy, about $230)`. The generic "Changes Equipment and settings that go with it" row is gone.
Accepted export (design-1-accepted.json): light flat x2 -> led x1 10 W; filters -> tetra-whisper-pf20; heaters -> tetra-ht30; grow.feed low -> co2. All four lines match (PASS x4). Card 3 shows a different set (led 8 W, PF20, HT10 50 W) and matches its own rows. Undo returns the header to $168.
- Fixture light still reads **"0 W"** ("2 x flat light, 0 W"): yes, still shown.
- Whole-tank card shows only 3 rows plus "+5 more" (gallery); the full list is in the selected preview.
- With Must-use (locked) or owned filter/heater (run 1: owned $0 filter, Must-use heater, Kessil light): no gear line for those, and the export shows them unchanged. Light line there: `Kessil A80 Tuna Blue -> led light, 10 W (to buy, about $109)`.
- Observation (not a verdict): after Accept the export has `tech.rows.co2 = "none"` and `ferts = "none"` while the preview says "Plant feed: low -> co2 (to buy about $230)"; the cost does rise ($168 -> $914). Also `brief.project.gear.filter.use` still says tetra-whisper-iq-20 after the design filter becomes PF20 (the gear model was not updated by Apply).
- NOT validated: a replaced filter or heater showing the status "you have it" or "Must use" (I could not get an owned-but-unlocked filter replaced in a live run; my owned-variant attempt owned the wrong item and was discarded). Those labels are covered only by QA10's unit tests.

### R345 PASS (3)
Faults injected into the live page by patching Storage.prototype after saving QA-A, QA-B and opening A; real clicks File > Open > Saved tanks > Delete > Delete for good. Matches QA11's "after" column exactly:
- Healthy control: toast "Deleted "QA-A" from this browser."; A gone from list, payload and index; stays gone after reload.
- Payload removeItem throws: toast "Could not delete "QA-A": this browser would not remove it, so it is still saved. Close other TankLook tabs and try again, or use Download to keep a copy."; A still listed and "open now", payload and index intact, current marker kept, unchanged after reload.
- Index write fails after payload removal: toast "Deleted "QA-A", but this browser could not update the saved list. The tank is gone and will not be offered..."; A not listed (list 1 entry, also after reload), stale A entry remains in the index bytes (19,029 B, hidden), current cleared, B intact.
Raw: research/qa/QA14/R345/qa007-live-{healthy,payload,index}.json, shots/. Not validated: cross-tab race (QA11 residual), non-Edge browsers, real (non-injected) failures.

### R347: 3/3 reproduce
03B step 8b (`node scripts/dqa-run.mjs 03B --only 8b`, three fresh runs, build 5307). Each run: setup (B's edit parked in `tanklook.scene.other-tab`), C opens, fault on, "Open them" fails (Not saved: storage is full), fault off, edit in C (River stone), wait 2.5 s.
- Edit persisted: PASS in 3/3 (Saved; slot holds anubias,crypt,river).
- Original other-tab copy STAYS: **FAIL 3/3**, storage key ABSENT already 2.5 s after the edit.
- Fresh tab D after closing C shows the recovery notice: **FAIL 3/3**, notice empty.
No data is lost in these runs (the slot holds the recovered Anubias plus the edit), so the visible difference is against QA1's documented expectation ("the copy stays and is offered again, conservative by design") rather than a lost design: either the code now clears the copy after the edited retry (docs stale) or the clearing is a regression of the conservative rule. Not decided here; no fix attempted. Evidence: research/qa/QA14/R347/run{1,2,3}/results-summary.json (+ jpg 8b-after-edit, 8b-reopened).

### R348 (a): preview header vs accepted header (reproduced, labelling gap)
Header while Discover previews a proposal = cost of the design on file, unchanged: run 1 `$285 / $13/mo / 35 min/wk` before, `$285` with the preview shown (and still `$285` 3 s later), `$865 / $19/mo / 1 h 10 min/wk` after Apply. Second scenario: $168 before and during preview, $914 after Apply, $168 after Undo. (QA12: $325 vs $904.) The 3D view and the rows already show the proposal, but the header carries no "current design" label and no estimated new total; the only dollar figures in the preview are per-gear "to buy, about $N" amounts. Verdict: not an arithmetic defect (the header does move to the right total on Accept and returns on Undo); it is a **labelling/disclosure gap**: the visible tank is the proposal while the cost is the old design, so the jump of $580 / $746 on Accept is unannounced. Suggest either label the header "current design" while previewing or show the previewed total.
Evidence: research/qa/QA14/R346-R348/log.json, preview.jpg, accepted.jpg; research/qa/QA14/R344/log.json.

### R348 (b): $41 override, header delta vs line delta (reproduced, labelling difference)
Light line before "Light (10 W) / $108" in costs most to set up, header $865. Typed 41 in "Your price for Light (10 W)": line becomes "Light (10 W) (your figure) / $41" (delta $67), header $792 (delta **$73**; QA12: $74 vs $67). Same gap on the owned tests: filter line $23 vs header drop $25, heater $14 vs $15. Ratio about 1.06 to 1.09 each time.
Reasoning: engine code (`src/demand/engine.ts`: `setupOf` = mean x priceLevel, "except the user's own figure, which is exact") multiplies listed prices by a price-level factor (store, sales and inflation spread) in the header total, and an own figure is not scaled. So header delta = 108 x pl - 41 (about 73 for pl = 1.056) while the panel lines are shown at listed price (108 and 41, delta 67). The panel text has no line saying the header includes that spread (the printed report has one, `spreadUsd`). Verdict: **labelling difference, not a miscalculation**, but a visible inconsistency: a lone line can never be summed to the header. The multiplier is an inference from code plus these measurements, not read from the page. Suggest showing the spread line ("about $N for prices varying between stores") in the cost panel, or scaling the line figures.

## New defects
1. R347: 8b other-tab copy absent and no recovery notice after an edited retry, 3/3 (deviates from QA1's documented expectation; no design lost). research/qa/QA14/R347.
2. (minor, observation) After Discover Apply the gear model `brief.project.gear.*.use` keeps the old filter/heater id while `tech.filters/heaters` change (research/qa/QA14/R344/design-1-accepted.json).
3. (harness) dqa-case-04C.mjs reads the header after 0.9 s; use >= 2.5 s.

## Not validated
Single run per case but R347; Edge only; owned/Must-use status text on replaced gear; hosted-vs-local comparison; mobile.

## Retest instructions
Re-run after a fix: `scripts/lowprio.ps1 node scripts/qa14-retest.mjs https://tanklook.com/ <outDir>` (R346, R348), `scripts/lowprio.ps1 node scripts/qa14-discover-gear.mjs https://tanklook.com/ <outDir>` (R344), `GB_SCRIPTS=<abs scripts dir> scripts/lowprio.ps1 node scripts/qa14-delete.mjs https://tanklook.com/ live <healthy|payload|index> <outDir> <shotsDir>` (R345), `scripts/dqa-lowprio.ps1 03B --url https://tanklook.com/ --mode deployed --tag t --only 8b` (R347).

## Scripts
New: scripts/qa14-retest.mjs, scripts/qa14-discover-gear.mjs, scripts/qa14-delete.mjs (QA11's browser script pointed at a URL). Changed: scripts/dqa-case-03B.mjs (`--only R|8a|8b|T`).
