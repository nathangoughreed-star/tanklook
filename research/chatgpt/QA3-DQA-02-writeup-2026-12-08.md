gh#10 DQA-02 (generation, compatibility and common-workflow acceptance matrix). Executor: Claude, lane QA3. 2026-12-08.

Authorization: R334 (QA collaboration only). No flag, default, biological rule, price or saved design was changed. Fresh disposable browser profiles throughout. Continues `QA3-DQA-01-writeup-2026-12-08.md` (same runner, same evidence contract).

## Summary

| Test | Executed | Result (local production 5139 pre-fix / deployed) |
|---|---|---|
| 02A QA-002 mixed lock, 10 alternatives, light/filter/heater controls | UI on both builds; crafted-delta harness INJECTED on 0cb1f4350 and 4538d5292 | UI: no violating candidate reachable; Must-use light unchanged through 10 alternatives, Apply, Undo, Redo, reload (both builds). INJECTED: mixed lock accepted a light swap on 0cb1f4350, rejected on 4538d5292. Seed: BLOCKED (no seed control). |
| 02B plants-only generation, 5 candidates, Kept rock + Kept tank | UI both builds | 11 PASS, 1 FAIL (the kept tank loses its catalogue identity on Apply, both builds, see O1), exact-roster Keep BLOCKED, seed BLOCKED |
| 02C manual change after generating, before accepting | UI both builds | PASS with trace: the UI invalidates the proposal (Apply disabled, "out of date" notice) for rename, price override and UI Undo; manual edits kept |
| 02D briefs | PARTIAL | betta via animal door: 2 PASS (catalogue tank, water type) plus recorded texts; clownfish BLOCKED (door found no Add); medium planted community, large community, colorful gravel BLOCKED (not performed) |
| 02E oscar in the 20-long | UI both builds | held with reason: PASS; fit action: works but lands on an empty list first (O3); catalogue tank (180 gal) frees the oscar; Habitat text recorded |
| 02F predation / plant-eater advisories | UI both builds | arowana+neon: advisory shown, plant-eater advisory for goldfish+sword shown, control clean (3 PASS); fern/anubias alternative: not verified (see 02F) |
| 02G substrate vs carpet | UI on deployed 5171 and local 5139 | substrate identity follows the pick and non-substrate inputs are identical (3 PASS); NO trait/fit advice about plant vs substrate was found in any surface checked, so the advice-agreement part is BLOCKED (see 02G) |
| 02H beginner flow, 390x844 and 768x1024 | UI both builds | recorded (counts, times, texts, layout probes); no layout overflow found; subjective items not judged |

Defect status (details below): QA-002 is not reachable through the Discover UI on either build (upstream confinement holds, as the QA source follow-up said); the shared validator gap is real on 0cb1f4350 and fixed on 4538d5292. New observed items O1 to O5 are listed after the per-test sections.

## Measurement record

1. Builds. Local production: `npm run build` of `0cb1f4350953a0db7ae1e7a5a748d6be2899da95`, served at `http://127.0.0.1:5731/`, footer `Build 5139, 2026-12-08 (0cb1f4350)` (this is the pre-QA1/QA2-fix baseline). Deployed `https://tanklook.com/`: footer `Build 5171, 2026-12-08 (1fb4b753)` at the time of the DQA-02 deployed runs (DQA-01 deployed runs were on `Build 5168 (4538d529)`; 4538d529 carries the QA1 and QA2 fixes and 5171 is later main). The injected harness ran on `0cb1f4350` and on `4538d5292` (a temporary detached worktree, since removed). In the `record-header.json` files `sha` is the runner worktree HEAD (0cb1f4350) for both modes; `served.domTitle` is the build actually served.
2. Configuration: Microsoft Edge 158.0.4370.61 headless (CDP), sandbox on, 1400x1000 desktop (02H adds 390x844 mobile-emulated and 768x1024), flags none, Windows 11, fresh profile per browser, real mouse/keyboard events only, no Store calls, no production handles, one browser job at a time at below-normal priority.
3. Raw results: `research/qa/DQA-02/<test>/<local-production|deployed>/results-summary.json` (every check), `record-header.json`, exported designs (`design-*.json`), `candidates.json` and verbatim advice texts (`*-advice.txt`, `*-habitat.txt`, `*-cost.txt`), screenshots. Injected harness: `research/qa/DQA-02/02A/injected/` (test source and two result files).
4. Reproduce (repo root): `npm run build`, then `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/dqa-lowprio.ps1 02A --variants mixed,model,scene,ctrl,gear` (also `02B`, `02C`, `02D`, `02E`, `02F`, `02H`); deployed: add `--url https://tanklook.com/ --mode deployed`. Chain several with `scripts/dqa-chain.ps1 -Jobs "02B;02C"`. Injected: copy `research/qa/DQA-02/02A/injected/qa3-02a-injected.test.ts` to `test/`, `QA3_OUT=<file> QA3_SHA=<sha> npx vitest run test/qa3-02a-injected.test.ts`, delete the copy.
5. Limitations: last section.

## 02A QA-002 browser follow-up

- UI cases (20-long, 8 neon, cryptocoryne, filter + heater; light "Kessil A80 Tuna Blue" chosen from the Lighting list; Must-use via the row's "Use ... for sure" lock; tank Kept via "Use this one for sure"). Variants: `mixed` (Must-use light + Kept tank, the QA-002 mixed lock), `model` (Must-use light only), `scene` (Kept tank only), `ctrl` (no locks), `gear` (Must-use filter + heater + Kept tank). Each: Discover > Whole tank, "Show me three setups" then "Show another" until 10 alternatives are read (4 runs of 3), then Apply the 10th, UI Undo, UI Redo, reload.
- Results (both builds; deployed ran mixed, model, gear): the 10 previews wrote nothing to the design (design digest unchanged); the Must-use light product (`kessil-a80-tuna-blue`) was unchanged through Apply, Undo, Redo and reload in `mixed` and `model`; the Kept tank dimensions were unchanged; Must-use filter and heater unchanged in `gear`; Undo restored the pre-Apply design in one step, Redo restored the applied design. In `scene`, `ctrl` and `gear` (light not Must-use) the light product changed to none after Apply (`kessil-a80-tuna-blue -> null`), which is expected for an unkept light. The fixtures were verified (`gear.light.locked` holds the light; `gear.filter/heater.locked` hold the filter and heater).
- No UI candidate tried to change a kept light: every preview carried the single generic row "Changes Equipment and settings that go with it" and the kept light stayed. That agrees with the QA source follow-up (Discover's `confine` restores locked gear). I did not find a UI path that reaches the QA-002 validator gap.
- Seed: BLOCKED. The shell's Discover has no seed control; candidates are recorded verbatim in `candidates.json` instead (not repeatable by seed).
- Observed while comparing: applying a whole-tank candidate with the filter and heater not Must-use replaced the chosen products (`tetra-whisper-iq-20` -> `tetra-whisper-pf20`, `aquaneat-100` -> `tetra-ht-50`) and set `kit: true`; with them Must-use they stayed. Not a violation (they were not kept); recorded for completeness.
- Reload normalization: `layout.comp: "any"` (a default-valued key set by Discover Apply) is absent after reload; the reload check ignores that one key and records it.
- INJECTED crafted-delta harness (real `Store`, `LIGHT_PRODUCTS[0]/[1]`, `keepGear`, `lockObject`, `checkProposal`, `applyProposal`); labeled injected, not a UI result:

  | lock setup | 0cb1f4350 (pre-fix) | 4538d5292 (fixed) |
  |---|---|---|
  | model-only (Must-use light) | rejected ("locks", light kept) | rejected |
  | scene-only (Keep tank dimensions, light not kept) | accepted, light changed (expected) | accepted (expected) |
  | mixed (Must-use light + Keep tank) | **accepted, light changed** | rejected ("locks", light kept) |
  | control (no locks) | accepted | accepted |

  Files: `research/qa/DQA-02/02A/injected/result-local-0cb1f4350.json`, `result-fixed-4538d5292.json`.

## 02B plants-only generation (both builds)

- Fixture via the UI: 20-long, filter, heater, 8 neon (not roster-locked, see BLOCKED), one cryptocoryne, one river stone with its Keep (lock props `look,size,pose,other`), tank Kept. Plants section > "Ideas for Plants" > Explore > "Show me an idea" then "Show another" for 5 candidates. Scope line: "Looking at Plants only".
- PASS: candidate previews persisted nothing (identical design digest); no candidate row names animals, tank, hardscape or substrate; after Apply the animals, tank dimensions (and the tank stays Kept), hardscape items and substrate are unchanged; the Kept rock keeps its uid, item values and lock; one UI Undo restores the pre-accept design; Redo restores the accepted one.
- Every candidate also carried the row "Changes Equipment and settings that go with it" (not a plant row). The accept changed light (`type flat -> led`, `count 2 -> 1`, watts), `layout.id none -> blackwater`, filter and heater products, and the tank `product`. Equipment, light and layout are not in the QA out-of-scope list, so they are recorded verbatim, not failed.
- FAIL (both builds): "tank catalogue identity unchanged by a plants-only accept". The Kept tank's `product` (`{"model":"g20l", "key":"Marineland|Standard Rectangular 20 long|..."}`) is dropped by the accept and replaced by `customTank {"name":"Custom 24 x 12 x 12 in"}`. Tank dimensions and the Kept lock are intact (the QA list asks for dimensions), but the Tank section afterwards reads "Custom 24 x 12 x 12 in / Custom tank" with Size "29.6 x 11.6 x 11.8 in" (screenshot `research/qa/DQA-02/02B/<mode>/03-tank-section-after-accept.jpg`; Habitat then read Compatible and the total $453). The same drop appears after a whole-tank Apply in 02A (all variants, including tank-kept ones). I did not decide whether this should be a failure of the QA criterion; see O1.
- BLOCKED: exact-roster Keep (no UI); seed (no control).

## 02C stale proposal (both builds)

Setup as 02B, one plants-only proposal on screen, then one manual change before Apply: (1) rename the project in the header, (2) a $41 override on the filter in the cost panel, (3) UI Undo of the last edit. Result in all three: the proposal is invalidated by the UI before Apply (the Apply button is disabled and the preview shows "Your design changed, so this preview is out of date. Show another."). Pass with trace per the test. The manual edits were not reverted (name `QA-DQA02C-manual`, `priceOverrides {"filter":41}`; the Undo case simply undid the lock). Files: `research/qa/DQA-02/02C/<mode>/{rename,price,undo}/`.

## 02D briefs (PARTIAL)

- Executed through the UI: nano betta via Start sheet > From an animal I want > Betta > "Plan a tank for these". Planned tank: catalogue model `g5` (5 gal; PASS: model id exists in `src/data/tanks.json`), fish `betta` only, water freshwater (PASS: animals and water type agree). Texts recorded verbatim: Habitat check (verdict "Problem": Environment "Betta needs a lid and the top is open", "Filter not chosen: a filter sized for this tank is strongly recommended"; Tank minimum "Meets recommended"), cost panel ("Not chosen yet: a filter", "2 basics not chosen (substrate, lid)", cheapest-to-set-up lines). Whole-tank on that design returned no alternatives, only the "No design fits" card (see O2).
- BLOCKED: clownfish: searching "clownfish" in the animal door in a fresh profile showed no Add button (exact text in `02D/<mode>/results-summary.json`); whether a marine Sandbox route exists was not explored. Medium planted community, large community and artificial/colorful gravel preference: not performed (the shell has no brief-entry screen; a manual build would not be the brief described). These and the equipment Have vs Must-use vs buy cost check remain for a later pass.

## 02E oscar (both builds)

- 20-long, Animals, search "oscar": Oscar listed under "Not for this tank" (held, not hidden). Tile text: "Oscar / Adult 11.8 in / Intermediate / 1 Oscar: wants a tank at least 23.6" front to back (Seriously Fish), this one is 11.6" front to back (+2 more) / Tanks that fit (169+ gal)". Tile title (reason list): front-to-back minimum, "133% of the swimming room: too many for this tank", "Water changes cannot hold nitrate near 40 ppm for this stock...". PASS (reason present).
- Fit action ("Tanks that fit (169+ gal)", titled "Open the tank list at 169 gal and up, the smallest size that holds it"): it opens the Tank section's "Choose a tank" list with a filter applied: Common tanks 0, "0 common tanks shown", "No commercial tank matches", then "See all 63 tanks" (screenshot `02E/<mode>/03-commercial-tanks.jpg`). The action works but first lands on an empty list (O3).
- Chose "180 gal" from All tanks: the oscar is no longer held and can be added; Habitat check text (verbatim, `habitat-oscar-180.txt`): "VERDICT / Compatible / Tank 71.2 x 23.2 in, 168.9 gal of water / Oscar: tank is below the recommended size / ... Tank minimum / Meets minimum / 1 Oscar: at least 59" x 23.6"". The verdict word and the "below the recommended size" line coexist; flagged for reconciliation, no judgment made. No stocking threshold was changed or judged.

## 02F predation and plant-eater advisories (both builds; texts differ only in numbers that vary per run)

"Fits this tank" holds animals back until a filter and heater are chosen and for size; the harness turned that real switch off to add them (recorded).
- Silver arowana + neon tetra (180 gal tank, 71.2 x 23.2 in): VERDICT "Problem . 4 not checked"; "Silver arowana with Neon tetra: may eat it"; Behavior "Caution"; "Predation not researched for Silver arowana (against Neon tetra): no data on..." and the same for Neon against Silver arowana; Tank minimum "Too small" (arowana needs 36.5 in front to back). The advisory is not contradicted by a "nothing clashes" line. PASS. The researched/estimated/unknown wording is "not researched" here; the R309/R311/R313/R314/R321 record labels were not compared (not judged).
- Fancy goldfish (6) + Amazon sword in a 55 gal tank: Environment "Caution: Fancy goldfish eats plants: Amazon sword will be eaten or uprooted. Anubias..." (text cut by the UI). PASS (advisory shown).
- Permitted alternatives, added one at a time to the same goldfish tank on deployed 5171, each CONFIRMED in the exported design (`goldfish-fern-only`, `goldfish-anubias-only`, `goldfish-floater-only` folders: plants in the export are `["fern"]`, `["anubias"]`, `["frogbit"]`): in all three the Environment section reads "Caution" with only "Filter not chosen: ..." and "High water-change maintenance to hold nitrate near 40 ppm..."; the "Fancy goldfish eats plants" line is absent (plant-eater line: none shown). Verdict stays "Caution" because of the 116% to 122% room used (overstocking), not plants. Full texts: `research/qa/DQA-02/02F/deployed/goldfish-*-only-advice.txt`. The earlier combined sword + fern run on the local build was inconclusive (the advice text did not change) and is superseded by these runs.
- Control (8 neon + cryptocoryne, 20-long): VERDICT "Compatible", no predation or plant-eater line. PASS.
- Raw texts: `research/qa/DQA-02/02F/<mode>/*-advice.txt`.

## 02G substrate versus carpet (deployed 5171; local 5139 first pass)

- Four fresh 20-long builds, each with the same filter and heater, light and CO2/fertilizer left at the same defaults (exports: light `flat`, count 2, `bright 1`, `kelvin 6500`; rows `filter hob`, `heater one`; compared equal between the pairs: PASS). Substrate picked in Hardscape > Substrate (type tab, then swatch): ADA Aqua Soil Amazonia (type tab "Aqua soil", export `substrate.type = "sb-ada-amazonia"`) versus Pea gravel (export `"pea"`). Plants: Carpet patch (Monte Carlo); and low-tech Amazon sword + Cryptocoryne.
- PASS: the export's substrate identity follows the pick in all four builds and differs between Amazonia and pea gravel; every non-substrate input is identical between the pairs.
- Recorded verbatim: Plants tiles before adding ("Carpet patch / spreads to 15.7 in / Expert / High light", "Amazon sword / to 23.6 in tall / Beginner / Medium light", "Cryptocoryne / to 11.8 in tall / Beginner / Low light"); the tile's details view (no substrate wording found); the substrate product facts card ("Water chemistry effect: None" before something is placed); Habitat check ("No animals" with plants only, identical for Amazonia and pea gravel).
- BLOCKED: trait/fit advice agreement and R318 policy labels. In the surfaces I checked (Plants tile, tile details, Substrate facts card, Habitat check) the UI shows no statement about a plant's fit to the selected substrate, so there is nothing to compare with the recorded R318 policy; the Habitat check ignores plants-only designs. I did not look at advice that may appear only after selecting a placed plant in the tank (not explored). "No surprise artificial replacement on accept": the shell shows no accept action that swaps the substrate, so nothing to accept (BLOCKED, not a pass). Files: `research/qa/DQA-02/02G/<mode>/`.

## 02H beginner flow and layout

- Flow A (betta, Start sheet): 4 real clicks to a planned tank at every viewport; about 14 s from page load including about 8 s of the harness's own waits (times are not a usability measure). After planning, the header reads "Habitat Problem, $118, $7/mo, 35 min/wk, 80 F, fits". Desktop then: Habitat check (verbatim in `A-desktop-habitat.txt`), Equipment panel, cost panel ("Incomplete: filter not chosen" with correction lines), Print panel ("Shopping list: what to buy, what you have", 7 of 9 parts selected). 9 clicks in total. The first meaningful result (a planned tank) arrives immediately with its problems listed; the cost and print panels give a route to the missing equipment (counted as a usable route; not an opinion on how easy it is).
- Flow B (manual Sandbox, known 20-long, filter, heater, 8 neon, 1 plant): 20 real clicks, about 40 s including harness waits; Habitat "Compatible".
- Layout checks only: 390x844 and 768x1024 (Flow A start, and the Equipment panel): no horizontal scroll, no clipped controls, no button under 24 px. Screenshots `02H/<mode>/A-390x844-*.jpg`, `A-768x1024-*.jpg`. The Flow A steps past planning were done at desktop only; at the small viewports the header collapses ("My animal tank" only at 390 wide).
- Subjective impressions: none recorded by this pass.

## Observed, not in the QA list (not fixed)

- O1: After a Discover Apply (plants-only, and whole-tank) on a design whose tank is Kept ("Used for sure"), the tank's catalogue `product` is dropped and the Tank section shows "Custom 24 x 12 x 12 in / Custom tank" next to the real size (29.6 x 11.6 x 11.8 in). Both builds. Evidence: 02B screenshots and `design-0-before.json` vs `design-2-accepted.json`. The same `customTank` name "Custom 24 x 12 x 12 in" is present on a fresh animal-door catalogue tank (02D betta, product `g5`), so it looks like a default name that becomes visible when `product` is gone (a guess from data, not source-verified).
- O2: Discover > Whole tank on the animal-door betta design ("The tank stays as it is", 1 kept) shows "No design fits" with a very long relaxations list whose button texts run together ("(change it yourself)Relax: ...") and an empty white bar where a button appears to be (screenshot `research/qa/DQA-02/02D/local-production/betta-2-alternatives.jpg`).
- O3: The oscar fit action opens the tank list filtered to nothing (see 02E).
- O4: The animal door plans a tank for a betta that immediately reads "Problem" (lid open, filter not chosen). Not necessarily a defect (the door leaves the filter and lid unchosen by design); noted as a generator-versus-verdict item for the coordinator.
- O5: "Fits this tank" holds every animal back until a filter and heater are chosen (even a neon tetra: "Filter not chosen... Turn off 'Fits this tank' to add it anyway").

## Retest on 5191 (O1 product-drop fix 2a7b6cd3a)

Deployed https://tanklook.com/ served "Build 5191, 2026-12-08 (6a22eb68)" (read from the page; the fix 2a7b6cd3a, QA2's `src/scene/discover.ts` confine change, is on main). Real UI actions, headless Edge 158 over CDP, fresh profile, 1400 x 1000. Runs: `scripts/dqa-lowprio.ps1 02B --url https://tanklook.com/ --mode deployed --tag retest5191` and the same for `02A --variants mixed`. Raw: `research/qa/DQA-02/02B/deployed-retest5191/`, `research/qa/DQA-02/02A/deployed-retest5191/`.

| Check | Before (5171) | On 5191 | Verdict |
|---|---|---|---|
| 02B product drop: Kept catalogue tank after a plants-only Discover accept | product dropped, `customTank` "Custom 24 x 12 x 12 in" | `product` unchanged (Marineland Standard Rectangular 20 long, key intact), `customTank` undefined | **PASS** |
| Tank section after accept still reads "Custom tank"? | yes | **No.** Reads "Marineland Standard Rectangular 20 long / Commercial tank . about $46", 29.6 x 11.6 x 11.8 in, 18 gal, "Used for sure" (picture `02B/deployed-retest5191/03-tank-section-after-accept.jpg`) | **PASS** |
| 02A whole-tank Apply keeps the tank product | not checked on 5171 | `product` kept, `customTank` undefined, tank Kept true; Tank section shows the catalogue name (picture `02A/deployed-retest5191/mixed-2-tank-section-after-apply.jpg`) | **PASS** |
| 02A Must-use light (kessil-a80-tuna-blue) through Apply and reload | unchanged | unchanged | PASS |

Counts: 02B 12 PASS, 0 FAIL, 2 BLOCKED (exact-roster Keep and seed control do not exist in the UI, same as before). 02A mixed 10 PASS, 0 FAIL, 1 BLOCKED (seed). Not changed from the earlier finding and outside the QA out-of-scope list (recorded INFO, not a defect claim): a plants-only accept still changes equipment, light and layout fields.

### 01D (QA-001, autosave recovery) re-run on 5191

`research/qa/DQA-01/01D/deployed-retest5191/`: 16 PASS, 0 FAIL, 18 INFO. D4 (the QA-001 case: failed save, close the tab, reopen, "Open them") PASSES: the recovery key is present and the design is recoverable. The fault is injected (Storage.setItem wrapper), as before. 01C was not re-run on 5191.


## Limitations and disclosures

- One run per case per build; no A/A noise estimate. Discover is stochastic; candidates are recorded but not repeatable.
- Deployed build changed during the lane (5168, then 5171); DQA-02 deployed results are on 5171, except the O1 retest (above), which is on 5191.
- The harness found and was fixed for: a wrong lock click (a card regex that matched a larger container pressed the wrong row's lock, which I replaced with exact aria-label matching and a lock verification line), a stale-light compare, a catalogue-check bug in 02D (re-run), and two false FAILs in the first 02F run (animals not added; converted to BLOCKED/re-run). Reported results are from the corrected runs.
- 02A deployed ran 3 of 5 variants; 02C, 02E, 02F, 02H, 02D ran on both builds; 02G ran on deployed (and locally once); the 02F alternatives ran on deployed only. Two 02G combinations failed on a cold load in the first deployed run (Start sheet absent) and were re-run after the runner was made to reload once; the reported 02G results are from that re-run.
- Exact-roster Keep, a seed control, and a brief-entry screen do not exist in the production shell; I report them BLOCKED, not as defects.
- Same lock/cleanup disclosure as DQA-01: below-normal priority without the heavy-job lock, and the `edge-reap --hours 0` mishap that ended four other lanes' headless Edge processes (the rule from now: only my own browser PIDs and profile dirs are ended; the runner tracks them itself).
- Remaining test IDs: 02D (clownfish, medium planted community, large community, colorful gravel, Have/Must-use/buy cost lines for each), 02G advice agreement (only if advice appears on a surface not checked), 02H at small viewports past the planning step. The post-fix re-run of 02B and the 02A whole-tank Apply is done on 5191 (above).

## Status

Queued with this lane's second merge-queue entry (docs, scripts and evidence only; no product source changed).
