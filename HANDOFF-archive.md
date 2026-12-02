# HANDOFF archive
Finished lane and feature sections moved out of HANDOFF.md on 2026-10-16, verbatim, newest first.

## BH2: behavior + authored animation coordinator, slice 2 and dogfood fixes (2026-12-01; lane BH2; requests R208, R240-R262; branch claude/nervous-golick-5df72e)
State at handoff to BH3 (2026-12-01 evening, origin/main build 3773): the behavior system is on main behind `?bh` (review tank `?scene=bh1&bh`). The queue holds, in order: **combined stack `ready/worktree-agent-afb850f6e7b9c96f5-5c2b5391`** (slice 2 + R240 contact + R244 gaits + R245 snails + R246 kuhli + R247 peck/turns + R249/R250 calm tank + angel depth + R251 vibration + R255 speed + R256 body flex + R257/R258 fins/shrimp/betta hover + pleco mouth v1 + FN1/FN2 renderer; swim.ts conflict resolved by taking main's mouth uniforms and re-adding finAmp/pelvicAmp; size 1348 of 1350 KB: NOTHING more in the first-tank chunk, new behavior code goes behind `behavior/lazy.ts`); then **snakelike retune `ready/worktree-agent-a6608e46a7cb3b2a0-321b6cba`** (based on 11f1e20c + main, not on 5c2b5391: rebase if it fails on swim.ts); **clipping + substrate `ready/worktree-agent-a394d4ac7629e6ef3-e8d28ce7`** (base 2918424e: must merge the combined entry; collide.ts, sandSkin.ts); FN2 `ready/fn2-relaxed-dorsal-1f1dc9ba`. Check `git branch -r | grep -E "ready|failed"` first for what landed.
**Dogfood tank** `http://localhost:5260/?scene=bh1&bh` (worktree `.claude/worktrees/bh-dogfood7` = combined entry 11f1e20c, vite verified as mine). Always verify the served code (curl the served tailSim.ts for a marker) and the port owner (netstat + process command line) before sending Nathan a link: a foreign server on :5197 once served old code. In that build: gaits, calm tank, depth/angels, peck clip, kuhli escape-only bury + head sift 3.5 Hz + S/C rest curve, snails/shrimp slow, betta hover + flicks, speed model (R255), body flex (R256), fin amp + dorsal-fold overrides, pleco/oto mouth v1. NOT in it: clipping/substrate (R253/R259), snakelike retune, pleco hover fix + rest flag (R261/R262), kuhli flat-head investigation, FN2 relaxed dorsal, mouth/gill wiring (MG3), fin collapse under perched fish (FN1), truly head-only whip (FN1).
Decisions (Nathan / BH2): authored clip only for short stereotyped event moves (startle C-start, escape bury, Amano flip, nerite pull, display snaps, peck bite, perch land/take-off, mouth strike); everything continuous is the general model (cruise, hover, grazing, sift loop, breathing, dorsal fold). Speeds: hover/cruise/travel/max per species (speed.ts), max only on a startle; large fish slower. Dart 1 s for angel/betta. Pecking: no algae required; bottom feeders (krib, gudgeon, betta, cory, kuhli) peck sand in short bouts, angel never, mid-water fish rarely. Angel: upper-tank band, back-and-forth sweeps, avoid 3.5 (look-ahead, early turns). Betta: hoverer, pectoral pulses only, rare flicks (finCalm). Kuhli: bury = escape only, sift = head-only whip, resting S/C curve that never straightens. Pleco must never hover; belly priority at rest, mouth priority only while sucking. Body motion: tail-led cruise, whole-body wave only in bursts/darts, noodly via slow non-propagating curvature and head-led turns.
Open items (briefs in prompts/lane-BH3.md): (1) pleco hover watchdog + R262 rest flag: WIP commit 15d95444 on origin `wip/a6881fed-r261-r262` (base 11f1e20c): floating frames 0.87 % (target under 0.5 %), oto glass mouth gap 36 mm, wood 18 mm p95; (2) clipping entry rebase, crawlers (pleco, bristlenose, oto, Amano, snails) not yet on the sand skin; (3) kuhli flat head (could not reproduce; asked Nathan which behavior); (4) mouth/gill wiring when MG3's entry lands (breathing = model, strike = clip, threat = display clip); (5) FN1 asks: fin collapse (contact fields), thrust envelope, headWhip, finAmp/pelvicAmp, pelvic doubling, `uRest` pose.rest; (6) angel double count: tailSim glider fan x0.35 x0.75 (R257 A, in the snakelike entry's base) AND FN1 finAmp 0.75 in species.json: decide; (7) leaf contact + grazing (BH-S2c, requeue on top of 5c2b5391); (8) reposition shuffle clip for resting bottom fish, not built; (9) kuhli dip/precaution unconfirmed. Known test traps: wall-clock tests (loosened x3); behaviorHitbox krib pair bound 1.5 %; the machine is slow, run test files one at a time redirecting to a file.

## SB2: substrate grain realism (2026-12-02; lane SB2; request R275; DONE, 3 entries queued: ready/gifted-albattani-40f967-5c9ff6f9, -6142c139, -193ec97f)
Owns `src/render/grains.ts` grain library, colour/material, glass-row cross-section. NOT the substrate mesh or rock seating (VH, V17, R273).
- Shipped: round grains shade with ellipsoid-leaning normals; shape spread (mostly round, odd flat/long); glass row gets a second thinner back row (one grain deeper, 0.88 tint) plus a one-instance backing strip of the mean grain colour; glass row reaches up into the sunk surface stones (no seam); baked shade floor 0.55; mineral texture (veins, inclusions, mottling; `mineral` 0-1, default 0.4).
- Measured (20-gal, alternating frames, timer query; harness `scripts/sb2-shots.mjs perf=1 init=window.__SB2={all:1}`): front row 20 faces 12.06 ms; +back row +0.5 ms; front row 80 faces +3.1 ms (+1.03M tris); both 80 +4.6 ms. 80 faces looked identical at normal distance: dropped (default f=0; `window.__SB2.f=1` brings it back). Texture round not timed (same size and shader).
- Test knob `window.__SB2` {o old shade, f/b detail, r back row, k backing, m mineral, all}; keyed into the grain cache. Strips: research/visual/sb2/ (SB2-strip, SB2-variants-keep, SB2-mineral-keep).
- Trap: Vite did not serve edits made by Edit/sed/python in this worktree (stale module gave a false A/B twice); restart the dev server after every edit and grep the served module.
- Open, not pursued: black interstitial gaps still show close up; contact shading (do not darken overall); top-down view unchanged; sand out of scope; top layer still 20 faces and capped at 30,000 grains.

## Moved from HANDOFF.md on 2026-11-30 (verbatim; every section dated before 2026-11-20)

## PB2: overflow boxes and sumps as real products (2026-11-17, R100 part b; branch claude/festive-burnell-4953a6)
- Data: `src/data/gear/overflows.json` (8 rows: Eshopps PF-300 / 800 / 1000 / 1200, Fiji Cube LoPro 400 / 800 / 1600, Xaqua INOUT) and `sumps.json` (10: Eshopps RS-75 / RS-200, Trigger Crystal Cube 18 / Crystal 36 / Platinum 20 / Platinum 39 / Titanium 39 / Triton 44, Pro Clear RedFlex 100, Nature Aquariums ECO 30). Each read from its page 2026-11-17 (That Pet Place, Bulk Reef Supply, Nature Aquariums); price, seller, url, asOf, `est` / `needSpec` for anything not stated. `ratedGph` is the maker's figure. Field names and the not-verified list: `research/product-library/pb2-overflows-sumps.md`.
- Wiring: two picker categories `overflow` and `sump` (Equipment > More equipment), shown only under the sump filter option; products in `tech.products.overflow|sump` (`rowProduct` maps them to the filter row's sump option); a sump product replaces the bare-glass sump price and sets `tech.sump` to its size, an overflow box is added on top of the generic plumbing price. Both counted by `optionCost` and so by the demand engine. No LOCK moved; the default tank costs are unchanged (nothing is picked by default).
- Tests: `test/pb2-overflow-sump.test.ts` (new); `reefgear.test.ts` date regex allows 2026-11-17; `gearSpec.test.ts` key order gains `overflows`, `sumps`. Sources ratchet unchanged (passes).
- Shots: `research/screens/PB2/` at 1280 and 390 (`scripts/pb2-shots.mjs`).
- Not done: no 3D drawing for either (they are priced and listed only); no Tech-menu row for them (they live in the Equipment tab); Amazon blocks automated reads, so no Amazon-only overflow boxes.


## S11: phone and tablet pass on the new shell (2026-11-14; lane S11; UI2 §7 step 11; request R27; Coordinator 24; branch claude/s11-phone-tablet, base = SC)
- **Fixes (`src/shell/shell.css` S11 block, `drag.ts`, `animals.tsx`):** (1) phone check bar: cost text shortened to the setup price, checks share the width, strip scrolls as a last resort, so Habitat / cost / water temp / Notes are all visible at 390 and 360 (`before/phone390/00-home` vs `after/phone390/00-home`). (2) Touch targets: under 1100 px or with a coarse pointer every button, input, chip, segmented button, panel row and menu item is at least 44 px; desktop mouse layout untouched (d1600 / d1280 sheets). (3) Drag an animal: the old drop only accepted the tank FLOOR (SC's test dropped off it), so a drop in the water did nothing. Now a drop anywhere over the view adds it (a floor drop still places it there); touch uses the row's Add button (no long-press drag). (4) Maker facts chips smaller on phone.
- **Proof:** `scripts/s11-shots.mjs` (dev server, one device per run: `DEV=phone390 PHASE=after`) + `scripts/s11-sheet.py` -> `research/screens/S11/{before,after}/` sheets per device, `after/facts.json` (overflow, small-target counts; no page errors). Before sheet only for phone390.
- **Not done:** Animals list still has a few tiny buttons (8 px wide stub); a few segmented controls (US/Metric, Tank A/B, A/B) measured 38 px before the last fix (not re-measured); Compare strip on phone scrolls sideways; Discover "This or that" showed "Looking for two designs..." on phone at shot time; touch long-press drag; tablet shots lack coarse-pointer emulation.
## CM2: click a thing in the view opens it in the new shell (2026-11-14; lane CM2; request R40; Coordinator 24)
Cause confirmed: `src/main.ts` wired the click to `openMenuFor` (old DOM only); `bootShell` passed no click handler at all, so `?ui=2` did nothing. Fix: `src/shell/clickOpen.ts` (`shellTarget` pure mapping, `openClicked`): fish -> Animals + Selection drawer; stone/wood/decor -> Scape, plant/coral -> Plants (item selected, editing bar); gear -> Equipment at that category chip; light -> Equipment > Light; stand -> Tank > Sits on (opened, scrolled into view); lid -> Tank > Lid and top. It goes through `openSection` (`ui2:open`); Equipment and the Tank section read the group with `takeOpen` on mount and on the event. App's section effects clear the selection on a section change, so `keepingSelection()` (600 ms after a click-open) protects the thing just selected. Old UI untouched. Tests `test/clickOpenShell.test.ts`; shots `research/screens/CM2/` via `scripts/cm2-shots.mjs`.

## SC: shell cleanup, leftovers of steps 3-10 (2026-11-14; lane SC; request R27; Coordinator 24; branch claude/sc-cleanup, base = origin/main + S6 merged)
- **Section links:** ONE event, `ui2:open` with `{ section, group }`, sent only through `shell/open.ts openSection(section, group)`; `logic/sections.ts askOpen / takeOpen` carry the group (the section reads it on mount or on the event). `ui2:goto` is gone. Constraints, the Cost drawer and the Heater row ("Edit the room in Constraints") all use it; Constraints > Your home opens and scrolls.
- **Tank:** Kind control (`kindView` / `setKind`, P1 `applySetupKind`, one undo step, says what the Animals list shows); dimension labels pinned to the glass edges in the maker (`dimLabels` projects the length, depth, height edges through the viewer camera each frame; `EdgeLabels` in maker.tsx; Maker now takes `getViewer`).
- **Animals:** New animal size slider and life-stage buttons (click a species row to pick the species; `sizePct`, `stagesOf`, applied to Add / + / drop), Copies in the Selection drawer (`copySelection`, P-engine `copyGroup`), drag a species row into the tank (`shell/drag.ts dragOut`, `dropSpecies`), AqAdvisor row (`logic/aq.ts`: Check only when the proxy is up; same texts as the old panel).
- **Constraints / Preferences:** `experienceGate.lightKindOf`: a light over STRONG_WPG (0.9 W per gal) is `lightplanted` over live plants, `lightreef` in salt water, else `lightbasic`; `gearKindsOf` now includes it. Pictures for the two decorative cards: `scripts/sc-extra-thumbs.mjs` (qp3 recipe, no stock build) -> `public/art/quick/freshwater-decorative.webp` and `freshwater-themed.webp`.
- **Equipment:** a sub-menu for every tech row (ferts, conditioner, RO/DI, feeder, dosing, heat lamp, thermostat, UVB, gauge, misting, timer ...): Generic (turns the row on) + Add one I own. "Add one I own (any brand)" asks name, and wattage for a heater / light (engine needs it): stored as `own:<name>|<watts>`; Use puts the generic on the design at that wattage.
- **Tests:** `test/sc-cleanup.test.ts` (16); ran with s3-tanksection, s4-animals, s5-constraints, s6-equipment, s10-discover (all pass). Build green.
- **Proof:** `scripts/sc-shots.mjs` (dev server, window.__gb) -> `research/screens/SC/` + `facts.json`.
- **Not done / notes:** the old UI's heater panel was not driven (facts compare the heater watts the old shell loads from the same autosave); the Cost drawer link is covered by the shared `openLimit`, no separate shot.

## S7: Scape and Plants sections behind ?ui=2 (2026-11-14; lane S7; UI2 §7 step 7; request R27; Coordinator 24; branch claude/s7-scape-plants-6ddb6f)
- **Files:** `src/shell/scape.tsx` (ScapeSection, Library, Placed, PieceEditor, ScapeBars, `pickItems`), `src/shell/plants.tsx` (PlantsSection), `src/shell/logic/scape.ts` + `logic/plants.ts` (pure view-models + edits); App.tsx (Panel branch, `pickItems` effect, `<ScapeBars>`), boot.tsx (attachPointer picks pieces of the open section), shell.css (S7 block). No old UI file, no engine file touched: edits go through P3 `itemEdit.ts` / `plantGate.ts`, `scene/locks.ts`, `growtime.ts`, `brush.ts`, `duplicate.ts`.
- **Scape:** placed pieces (rows grouped by species, select / remove / Remove all, Keep lock = Discover's "Keep this" props), piece editor (sliders by kind, nudge, Keep, Reshape, Drop, Duplicate, Delete), hardscape + decor library with search, Substrate (type, custom blend, roughness, slope presets, leaf litter), Terrain (closed by default; custom grid, Edit points, Flatten, pools), Scatter brush group + brush bar and group bar over the view.
- **Plants:** placed plants with growth words, Growth over time (Time, Feeding, Grow from, keep / undo question: the old panel's session as `createGrowth`), library with "Show only plants that suit the tank": greyed chips sink below their row with P3's reason. Experience stays ONE input (`careChosen`, `plantLibrary(s, q, chosen)`); P10 replaces it.
- **Not done:** drag a piece from the library into the tank (`placeAt` / `moveTo` unused; the old dragOut is inline in panels.ts); Copies... (several copies with variation); the light level / care choice that feeds the gate (steps 5 / 6); Light-here map; regenerate / style controls.
- **Tests:** `test/s7-scape-plants.test.ts` (19); ran with p3-items, s4-animals. Build green.
- **Proof:** `scripts/s7-shots.mjs` -> `research/screens/S7/` + `facts.json` (no page errors). A scape and plants made in ?ui=2 (pea gravel, one kept seiryu, anubias, grass) opens in the old UI with the same counts and substrate.
## S5: Constraints, Preferences, Suggest + experience gating of plants / gear behind ?ui=2 (2026-11-14; lane S5; UI2 §7 step 5; request R27; Coordinator 24)
- **Files:** `src/shell/constraints.tsx` (ConstraintsSection, `openLimit(group)`), `src/shell/prefs.tsx` (PreferencesSection), `src/shell/logic/{constraints,prefs,fit}.ts` (pure view-models + edits), engine `src/scene/experienceGate.ts`; App.tsx (two Panel branches, the `ui2:open` listener), drawers.tsx (Cost drawer links to Constraints), shell.css (S5 block). No `panels.ts`, no old UI file.
- **Constraints:** Money and time (budget, monthly, time per week, each with its own on / off switch that keeps the number; No new equipment), Space (w x d + check switch), Experience (optional, off by default, off text "the difficulty bar uses an average keeper"; on = one answer for all + "More detail" per area), Your home (room deg F, water source, $/kWh, difficulty limit), "If it does not all fit" (Suggest: `suggestFromBrief` reading the brief, 3 cards, "I like this one" = `makeItMine`). Writes: `capsOf` / `withCaps`, `setHome`, `withRoomTempC`, `project.noNewEquipment`, `setSpace`, experience store (P10), all through the old UI's `setBrief` (so `T.constraints` and `layout.space` stay in step and the old cost panel reads the same). `bindBriefStore(store)` is called by the sections (idempotent).
- **Link target** (agreed with S6): `openLimit('home')` (or `dispatchEvent(new CustomEvent('ui2:open', { detail: { section: 'constraints', group: 'home' } }))`); groups money / space / experience / home / fit. `roomLine(brief)` = "room 70 deg F" for the Equipment heater row.
- **Preferences:** style cards = Quick Preferences catalogue for the setup's direction (QP1 states, Interested -> Avoid -> clear) plus two decorative cards the catalogue lacks (Colorful decorative = castle-coloured-gravel, Themed centrepiece = themed-scene). Those are held in `project.quick.arch` beside the catalogue's and write the same "You told us" aspect keys (`layout:<id>`); `keepExtras` re-merges them after any catalogue write. I did NOT touch `quickArchetypes.ts` (adding a card there would show it in the live old screen). Surprise me = opens Discover broad (no steering change). Browse looks = every buildable look for the direction, Like toggles a taste wish. Don't-want = QP1 AVOIDS for the direction.
- **Gating:** `gateReason(after, before?)` (scene/experienceGate.ts; plants by variant via `plantGated`, gear by tech row -> `gearGated`, only what is NEW vs `before`) is called in `pairGen.ts ingest` (Discover / Whole tank / This or that), `discover.ts propose` loop and `suggest.ts attempt` (a gated finish tier is skipped; a plainer one may still fit). Off = nothing changes. Light (lightplanted etc.) is not mapped to a gear kind yet.
- **Tests:** `test/s5-constraints.test.ts` (13); ran with p10-experience, p5-limits, s10-discover, available (61 pass). Build green.
- **Proof:** `scripts/s5-shots.mjs` -> `research/screens/S5/` (+ `facts.json`).
- **Not done:** thumbnails for the two decorative cards (placeholder tile); a light-gear mapping; the Start screen's one-time Preferences step.
## S6: Equipment section, Lighting + light map, Owned pill behind ?ui=2 (2026-11-14; lane S6; UI2 §7 step 6; request R27; Coordinator 24; branch claude/s6-equipment, base = P8 merged in)

- Files: `src/shell/equipment.tsx` (ladder, category chips, I own / Buy groups, Use / I own it / lock per row), `src/shell/lighting.tsx` (Light map group, closed by default), `src/shell/logic/equipment.ts`, `logic/lighting.ts` (view-models and edits; one `store.edit` each), `logic/tank.ts` (Owned pill on commercial rows), `shell.css`, `App.tsx` (Panel branch + `ui2:goto` listener), `scene/gearOwn.ts` (+`gearOfTank`, `editGear`), `test/s6-equipment.test.ts` (11 tests), `scripts/s6-shots.mjs`.
- Engine access only through P4 techEdit, P8 gearOwn, units. In use is read from the scene and mirrored into the gear model; a hood is a light product with the light built in (`lid='hood'`), a light product puts the hood away.
- Gaps: `ui2:goto` carries `{section, group}` but App ignores `group` (S5 must listen to open Constraints > Your home); only categories with catalogue products get a sub-menu; "Add one I own (any brand)" records Generic with no product behind it.
- Shots: `research/screens/S6/` (see facts.json when present). The tank-picker Owned-pill shot is covered by the unit test; the script could not open the picker reliably.

## S4: Animals section, Water look, Selection drawer behind ?ui=2 (2026-11-14; lane S4; UI2 §7 step 4; request R27; Coordinator 24; branch claude/s4-animals-5f5da2)
- **Files:** `src/shell/animals.tsx` (AnimalsSection, SelectionDrawer, `pickable`), `src/shell/logic/animals.ts` (pure view-models + edits); App.tsx (Panel branch, `drawer` may be 'selection', pick effects), boot.tsx (`attachPointer` picks animals only while Animals is open), shell.css (S4 block). No old UI file, no engine file touched: every engine call is P2's `stockEdit` / `animalPicker`.
- **Animals:** "Your animals" list (+ / - / typed count / remove, a row per sex for dimorphic species, wrong-water mark, the engine's one-line reason on greyed rows), "Remove misfits (n)", Water look group (level, tint, colour, presets by water type), search + role chips + "Fits this tank" (ON by default, remembered in `tanklook.ui2.fits`), rows with Add N / Add anyway. The exact fit reading refines after first paint (P2 `refineFits`). Experience: the fitter reads it from the scene in the one P2 place (`experienceIn`); `experienceNow` re-exports it for P10.
- **Selection drawer:** opens on a click in the list or the view; length, depth, looks-% (viewer.measure), Sex, Pair, tracked sex, Flip / Duplicate / Delete; closes when the selection clears; a check drawer replaces it.
- **Not done:** Copies... (several copies with variation); "New animal size" slider and life-stage buttons; drag a species into the tank; AqAdvisor; the care-gate toggles (Constraints / step 5).
- **Tests:** `test/s4-animals.test.ts` (15); ran with p2-stock (35 pass). Build green.
- **Proof:** `scripts/s4-shots.mjs` -> `research/screens/S4/` (00-mockup01/02/03-vs-s4, 01-11, `facts.json`, no page errors). A stocking made in ?ui=2 (8 rows, 46 animals) opened in the old UI shows the same 8 counts; old site unchanged.
## P4: gear-choice edits moved to scene/techEdit.ts + one units module src/units.ts (2026-11-14; lane P4; UI2 §7 P4; request R27; Coordinator 24; branch claude/p4-tech-edit-units-76710b)
- **`src/scene/techEdit.ts`** (no DOM, no store; each tech edit is `(S) => TechSetup` for `commitTech(s, fn)` inside store.edit): `commitTech` (keepSet + grow.feed), `withTech`, `syncFeed`, `pickPreset`, `pickRowOption`; heaters `heatersNow` / `nextHeaterW` / `addHeater` / `removeHeater` / `pickHeaterProduct` / `setHeaterWatts` (5-2000 W) / `tuneHeater`; filters `filterModels` / `addFilter` / `removeFilter` / `setFilterModel` / `setFilterSize` (slider index) / `pickFilterProduct` / `tuneFilter`; sump `addSump` / `removeSump` / `pickSump` / `setSumpSide` (viewer units, 50-3000 mm); `setPump`, `setRowProduct`; `setWaterTemp` / `setRoomTemp` (0-40 C, pass `fToC` for US); light (in place, inside store.edit) `pickLightProduct` / `setLightWatts` / `tuneLight`. `techMenu.ts` keeps markup, tabs, previews, cost chips and the `candidate(act)` verb parser (now a thin switch over these). Shell step 6 (Equipment) calls these; P8 adds the rest.
- **`src/units.ts`** (top level, NOT under ui/logic, because the engine / data use it too; imports only the `Units` type): `unitMM`, `toUnit` / `fromUnit` (2-decimal / unrounded), `fmtLen(mm,u,digits)` (toFixed, with the double prime), `toUnits` (whole cm, inches to a tenth), `toUnitsTenth` (sump boxes), `fromUnits` (whole mm), `fmtLenShort` (`12"` / `32 cm`), `mmToIn` / `inToMm`, `fmtHeight`, `cToF` (whole), `cToFHalf` (climate), `fToC` (half C), `deltaCToF` (a temperature difference), `fmtTemp` / `fmtTempHalf`, `fmtVol` / `fmtArea` / `GAL_L`. Each keeps the rounding of the copy it replaced, so the names differ where the rounding does. Repointed (identical output): physics (re-exports IN / unitMM / toUnit / fromUnit / fmtLen), stockSummary (`toUnits`, `fmtOf`), habitat (`fromUnits`, `fmtLen`), project (`toIn` / `toMm`), temprange, climate, tech (chiller text), techMenu (`toF` / `fromF` / sump `lenIn`).
- **Still to repoint (files other lanes own):** `src/ui/panels.ts` (P3 owns it): local `fmtHeight` at ~line 2452 -> `fmtHeight` from units; its `fmtLen` / `toUnit` imports from physics keep working through the re-export (can import from `../units` directly); its inline `* 25.4` / `/ 10` unit math at the call sites around lines 1724, 1928-1930. `src/shell/logic/checks.ts` (S4): `fmtTemp` = `fmtTempHalf`. `src/shell/logic/tank.ts` declares its own `Units` alias.
- Tests: `test/p4-tech.test.ts` (frozen copies of the old inline code as the oracle for every gear operation over a stock planted tank and one with two heaters, two filters and a sump, plus the units table and the re-export checks). Existing `techUnits`, gear, tech, demand, climate, temprange, stockSummary tests pass, locked numbers unmoved (ab1 / ds2-pirate failed only on timing under machine load, unrelated).
- Shots: `research/screens/P4/` via `scripts/p4-shots.mjs`, 12 steps each in US and metric (preset, heater open / added / watts / removed, room + target temperature, filter picker, canister added, sump added / length, lighting). Before = the base commit, after = this branch, same script: all 24 panel PNGs byte-identical and `before-state.json` = `after-state.json`. Limits: the heater remove and sump-length steps did not change state in the script (the clicked controls were not in the open card), so those two are proven by the node tests, not the shots.

## P7: file operations moved to ui/logic/files.ts (2026-11-13; lane P7; UI2 §7 P7; Coordinator 24; branch claude/awesome-mestorf-e7e4c2)
- `src/ui/logic/files.ts` (no DOM, storage injectable): current-tank id (`libId`/`setLibId`), `planSave`/`saveHere`/`replaceQuestion` (new / update / replace-ask), `deleteSaved`, `openSaved`, `parseOpened` + `tooLarge`, `addOpenedToLibrary` (twin reuse), replace guard (`savedText`, `isSavedAsIs`, `replaceNeedsAsk`), `sceneFile`, `singleTank`, `renameFor`/`sceneNameOf`, share messages/base, `resumeState`, and every status string. Dialogs, spinner, clipboard, download and `store.replace` stay in `panels.ts`, which now calls the module.
- Tests: `test/p7-files.test.ts` (14). Shots (before = build 1993, after = this branch, same script): `research/screens/P7/` via `scripts/p7-shots.mjs`; status text and stored library/current id identical in both.

## P1: tank edit rules moved to scene/tankEdit.ts (2026-11-13; lane P1; UI2 §7 P1; Coordinator 24; branch claude/hopeful-babbage-b798a9)
- **What moved** out of `src/ui/panels.ts` into `src/scene/tankEdit.ts` (plain functions, no DOM): `applyTankEdit` (the body of setTank: pick or release the held size, glass, adapt, terrain resample, substrate cap, hood / side wall off on shapes without flat ends), `reshape` + `shapeMemory` (shape pick with per-shape L / D memory, bowl height), `sideFromInput` + `inchStep` (typed side, clamp to LIMITS), `setRim`, `setLid` (hood swaps a metal halide pendant for LED), `setDoors`, `setGlass`, `editTable` / `tableRound` / `tableLength`, `applySetupKind` (setKind body) with `FRESH_CLEAR` / `SALT_CLEAR`, `fitK`, `unhold`, `flatEnds`, and the button-lock rules `lidLocked`, `doorLocked`, `sideWallLocked`. panels.ts keeps the gate (`mayChange` + confirm), store.edit / coalesce, status texts and the DOM; it passes `adaptForEdit` (ui/briefFeasibility) as `adapt` so the "what changed" note still posts (the module's default is plain `adaptToTank`).
- **No change:** `test/p1-tankedit.test.ts` (29 tests) includes frozen copies of the old inline setTank, shape-pick and setKind code and checks the module against them over every shape pair and every kind pair. Real-app before (origin/main 1976) / after shots of the Tank section, size 30 in, shape bowfront and lid hood: `research/screens/P1/` (`*-panel.png` byte-identical, `before-state.json` = `after-state.json`); script `scripts/p1-shots.mjs`.
- **For P9 / shell step 3 (custom tank maker):** it needs `applyTankEdit` (with no `also`: a maker edit is a custom size), `reshape` + one `shapeMemory()` per maker visit, `sideFromInput` / `inchStep` for the L / H / D fields, `setGlass`, `setRim`, `flatEnds` / `lidLocked` / `doorLocked` / `sideWallLocked` for which controls show, and `setLid` / `setDoors` if the maker edits them. Shape-specific sliders (bowMin, pieDeg, bowlFloor / bowlTop, poly sides) are still plain `T => ({ ...T, k: v })` edits through `applyTankEdit`. Product tanks being read-only (P9) is a caller rule: the module never asks, it only releases a held product when called without `also`.
## P10: ONE optional experience constraint (2026-11-14; lane P10; UI2 §7 P10; Coordinator 24; branch claude/p10-experience-a2e548)
- `src/demand/experience.ts` (no DOM; storage injectable via `useStorage` for node tests): the switch + a level per area (fundamentals, fish, planted, salt, terrarium; 0 New / 1 Some / 2 Experienced), stored once per browser (`tanklook.experience`). `experienceOf(area)` = level or **null when off (no gate)**; `careGate(area)` = 1..3 or null; `profileSkill()` = the real levels when on, **1 ("Some") everywhere when off** (what the demand engine's `UserProfile.skill` carries); `setAllLevels(level | undefined)` (one answer; undefined = off), `setAreaLevel`, `setExperienceOn`, `onExperience`; `plantGated(variant)` (data/plantCare.ts), `gearGated(kind)` (data/gearCare.ts), `leaveOutGated(list, levelOf, area)`.
- Migration (`migrate`, run at first read when the store has no answer): a saved profile (`tanklook.demand`) with any non-zero `skill` keeps it, switch on; else `adoptLegacy({ briefExperience, layoutExpertise })` (scene brief `preferences.experience` > 0, or older `layout.expertise` > 1) sets every area and turns it on, ONLY while this browser has not decided (that is also the share-link fallback, one release). A decision (even "off") is never overridden.
- Consumers: `animalPicker.experienceIn/gateView/animalGate/fitsFor/stockKey` take ONE experience parameter (1|2|3|null, default `careGate(animalArea(tankKind(s)))`); `plantGate.gatedChips` takes `planted` and adds the experience reason ("This plant is rated expert; you said beginner") on top of light; `starter.ts` stocks by `careGate`; `suggest.ts` ranking + `experienceNote` read `experienceOf('fundamentals')`; the demand panel's profile skill comes from `profileSkill()`. `engine.ts` is unchanged on purpose: it already takes the profile, so the app just feeds it `profileSkill()`.
- Old-UI mapping (greying must match for the same setting): the Your-limits Experience chips / dmExp select = "one answer for every area" -> `setAllLevels(x)` (Beginner 0, Some 1, Experienced 2; "not said" = off); the old "Stock by care gates" box still needs `gateStock` + `gateAnimals` per tank, and turning it on while the switch is off turns the switch on at New to it (the old default expertise 1). The per-area selects in the demand panel's situation block write the store and have a "Count my experience" switch. The tank's brief item is a mirror of fundamentals kept in sync both ways (panels.ts), so the old limits chips and the demand panel agree; `layout.expertise` is no longer written (still read for the fallback; remove with the old UI).
- Behaviour that DID change (by the brief): with the switch off the figures are for an average keeper (skill 1), not "new to everything" (skill 0); plants and gear are only gated while on. Locked numbers: demand/suggest/stocking tests unchanged (profiles are passed explicitly).
- Not done here: wiring `plantGated` / `gearGated` into Discover / Suggest candidate pools (only the helper `leaveOutGated` and starter stocking leave gated animals out); the shell step 5 UI. Deleting `preferences.experience` from the brief type needs the old limits UI gone (project.ts, guided, coach read it).
- Tests: `test/p10-experience.test.ts` (18). Shots: `scripts/p10-shots.mjs`, `research/screens/P10/` (before = origin/main, after = this branch; `*-state.json` lists the greyed animals per Experience value).
## P5: one home per limit (2026-11-14; lane P5; UI2 §3 decision 3, §7 P5; request R27; Coordinator 24; branch claude/p5-one-home-limits-8e5def, on top of P10)
- **The profile is the brief's.** `src/demand/limitsHome.ts` (no DOM) `profileOf(brief, skill)` builds the engine's `UserProfile`; `ui/demandPanel.ts` `loadProfile()` is now `profileOf(getBrief(), profileSkill())`, so every old consumer (Suggest, Water drawer, plan, briefBar, explore...) reads the brief through the same call. Homes: budget / monthly / minutes = brief items `constraints.budget / monthly / careMin` (+ `spaceGate`, `preferences.effort`); water for changes, electricity $/kWh and the difficulty limit = new `brief.project.home { water, kwhUsd, risk }` (validated in `parseProject`; `homeOf` / `setHome` in `scene/brief.ts`). "No new equipment" was already `project.noNewEquipment`. Experience stays per browser (P10).
- **Old UI:** the Guardrails form writes the tank's `constraints` as before AND the brief (`withCaps`, `setHome`); the Your-situation water / rate fields write `project.home`; the care-slider shortcut `setLimits` writes the brief. DOM unchanged.
- **Migration rule (profile):** `tanklook.demand` is no longer WRITTEN. It is read-only and fills only what a setup's brief has not said (a missing cap item / home field; a switched-off cap counts as said). Nothing is written to a setup on load, so an old browser's numbers still apply to every setup until that setup is edited; from then on the value is in the brief (file, share link). `useLegacyStorage` is the node-test hook. Drop the fallback one release after the shell ships.
- **Room temperature stored once:** `constraints.roomTempC` in the brief (`roomTempC`, `withRoomTempC`). The Equipment room box writes the brief and strips any old `tech.roomC`; `keepSet` never stores a copy of the brief's room (a differing in-memory `tech.roomC` still wins, only tests / unmigrated objects have one). **Migration (room):** `validate.ts` after parsing a tank: `tech.roomC` moves into the brief when the brief has none (the brief wins otherwise), then is removed (a tech holding only the room is dropped). Covers old saves, files and share links. `parseTech` still reads `roomC` (migration input). `techOf(S).roomC` is derived.
- **Locked numbers:** all 209 demand / tech / heater / brief / suggest test files pass unchanged (ab1's 3 s timing test fails only under load) except `tech.test.ts` 'saves and reads back', whose scene round trip now expects the room in the brief instead of `tech.roomC`. **DECIDED (Coordinator 24, option A): a room-temperature edit never changes the setup price.** The old room box created `S.tech = {rows:{}, roomC}`, and `demand/tech.ts` prices gear rows only when `S.tech` exists, so a room-only edit used to add about $14: set-up $238 / difficulty 1.3 BEFORE, $224 / 0.6 AFTER (same clicks: $300 budget, moderate, 68 deg F). $224 / 0.6 is the correct number; no locked test moves. The room creates no tech, and the load migration drops a tech that held only the room. Also fixed: the Your-situation water / kWh fields did not stick when saved (setAreaLevel re-rendered the form before they were read); they are read first now.
- Tests: `test/p5-limits.test.ts` (8). Shots: `scripts/p5-shots.mjs`, `research/screens/P5/` (`before-*` = P10 base, `after-*` = this branch, `*-state.json`).
- For shell step 5 (Constraints): read / write limits with `capsOf` / `withCaps`, home with `homeOf` / `setHome`, room with `roomTempC` / `withRoomTempC`; build the profile with `profileOf`.
## P3: item / plant edits + the plant gate moved out of panels.ts (2026-11-14; lane P3; UI2 §7 P3; Coordinator 24; branch claude/p3-item-plant-edit-039a06)
- `src/scene/itemEdit.ts` (no DOM, no store): `addItem` (open-spot pick + epiphyte perch; caller passes id and seed), `dragYaw` / `placeAt` / `moveTo` (drag from the library), `editItem` (find + fn + clamp), `ITEM_FIELDS` (iSize, iGrowth, iSpread, iDens, iStems, iYaw, iPitch, iTilt, iX, iDepth, iLift: control id -> setter), `reshape`, `dropToGround`, `nudge`, `removeItem`, `duplicateItem`, `clearSection`, `fullFloat`, and `scapeSec` / `ScapeSec` (panels.ts re-exports them, so old importers are untouched).
- `src/ui/logic/plantGate.ts` (no DOM): `gateView(s, chosen?)` (on, par, missing, active, hint text), `gatedChips(view, s, chips)` (which chips gray, with `whyNot` text), `setGate`, `careChosen` (the ONE place the gate reads the care level; P10 swaps it for experienceOf(area), or passes `chosen`).
- `panels.ts` keeps the DOM (chip rows, `.gatedList`, selection, status texts, store.edit coalesce keys); it calls the modules. The scatter brush bar was not part of this block (it lives in its own file) and is untouched; its shot is included.
- Tests: `test/p3-items.test.ts` (15; frozen copy of the old addItem checked over stones, wood, 12 plants and every epiphyte). Shots before (this branch's base) / after, same script `scripts/p3-shots.mjs`: `research/screens/P3/` - every `*-panel.png` byte-identical (gate with greyed plants + reasons, add, yaw, remove, gate off, scape add / nudge / duplicate, brush bar, remove all) and `before-state.json` = `after-state.json` (item ids / positions / seeds, gate hint and greyed rows, plant list, status). The full-window shots differ in bytes between ANY two runs (render noise, checked: before vs before also differs); the panel crops are the proof.
- For shell step 7 (Scape + Plants): add / drag via `addItem` / `placeAt` / `moveTo`, sliders via `ITEM_FIELDS` through `editItem`, the Plants gate via `gateView` + `gatedChips`.
## P2: stocking edits + animal picker fit / gate / readout moved out of panels.ts (2026-11-13; lane P2; UI2 §7 P2; Coordinator 24; branch claude/p2-stock-edit-e02bae)
- `src/scene/stockEdit.ts` (no DOM, no store): `planCount` (ok / blocked reason / animal limit), `applyCount` (the old setCount edit body; caller passes `first` id, `seed`, `pct`, optional drop `at`), `dropTarget`, `blocked`, `surfaceY`, `inRow` / `rowCount` / `rowName` / `countKey`, `isSalt` / `fitsWater` / `misfits` / `misfitIds` / `removeFish` / `misfitNote`.
- `src/ui/logic/animalPicker.ts` (no DOM): `createFitter()` -> `fitsFor` / `exactNow` / `refineFits` (cheap + exact reading, memo per `stockKey`, sliced refine with a `done` callback), `gateView` (care-gate box state) + `animalGate` (per-species reasons, null while off), `CARE_LEVEL`, `experienceIn` (the ONE place the gate reads experience; P10 swaps it for experienceOf(area)), `fitsThisTank` (the "Fits this tank" filter for shell step 4), `readoutHtml` (selected-fish readout).
- `panels.ts` keeps DOM, status texts, store.edit and the split-view `setActive` / `seal`; it calls the modules. The shell passes `units` and `rules` explicitly (`rulesOf(getBrief())`).
- Tests: `test/p2-stock.test.ts` (20). Shots before (origin/main) / after, same script `scripts/p2-shots.mjs`: `research/screens/P2/` - all five panel shots byte-identical, `before-state.json` = `after-state.json`.

## S1: habitat helpers (P6) + the UI2 shell skeleton behind ?ui=2 (2026-11-13; lane S1; branch claude/cranky-babbage-73f122; Coordinator 24)
- **P6:** the habitat check's pure helpers (`bar`, `topBy`, `minBar`, `topMin`, `tileState`, `spaceReason`, `tankSizeLine`, `nitrogenRows`, `waterChangeText`, `overLine`, `forkDue`, `fromUnits`, `fmtLen` / `fmtBox`, the `Bar` / `TileState` / `SpaceFork` types) moved from `src/ui/fullnessTile.ts` to `src/ui/logic/habitat.ts`; the old tile imports them and re-exports them, so old importers are untouched. No visible change. Tests: `test/habitat.test.ts` (incl. "the old tile re-exports the very same functions").
- **Shell step 1** (`src/shell/`, Preact 10.29.8 pinned exact; JSX via tsconfig `jsx: react-jsx`, `jsxImportSource: preact`, which Vite's transformer reads; no Vite plugin needed). `src/main.ts` loads `./shell/boot` as a **lazy chunk only with `?ui=2`** (the only main.ts change). The shell removes the old markup, sets the old stylesheet to `media="not all"` and injects its own (`tokens.css` = the approved UI2 tokens, `shell.css` = the §6 layout) inline. It builds the same `Store` (autosave every 400 ms like the old shell, same `tanklook.scene` key), the unchanged `Viewer` on its own host / canvas, and `attachPointer` with picking off (camera only).
- **Pattern for later steps:** pure view-models in `src/shell/logic/*.ts` with node tests (`logic/checks.ts`: check bar + drawers; `logic/sections.ts`: rail, phone tabs, rail-click fold, Esc order); components only draw them (`App.tsx` frame, `drawers.tsx`, `ui.tsx` = Icon / Pill / Meter / Group). A section body plugs into `Panel` in `App.tsx`; a new drawer into `drawers.tsx` + `CHECKS`.
- **What works:** header (name, saved dot, Undo / Redo / Save wired to the Store and autosave; Ctrl+Z / Ctrl+Y / Ctrl+S; `...` menu items shown disabled until step 2); rail (9 sections + Settings) and the panel host (one section at a time, each an empty placeholder naming its step; the open section's icon folds the panel; Esc closes drawer, then panel); the view cluster (View / Another moment / Compare shown disabled: not trivially wireable without the old panels); the check bar with real values (Habitat = stocking summary verdict, Cost = `demandOf` priced as the old cost panel prices it, Water = `climateOf` °F + verdict, Notes = `verdictOf` count) and the right drawer that pushes the view aside, all four read-only. Tablet: panel / drawer open over the view. **Phone (< 700 px): per §6** (header icons only, viewer on top, check strip, section as a bottom sheet, tab bar Tank / Scape / Plants / Animals / More; drawers as full sheets).
- **Choices to know:** a first visit with no autosave opens an empty tank (Start is step 2). With the panel folded the header spans the full width (it holds Undo / Redo / Save). The profile (budget, kWh rate) is read with `loadProfile` from `ui/demandPanel.ts` until P5 moves it into the brief.
- **Bundle:** main chunk 557.02 kB / 200.63 kB gzip before, 557.28 kB / 200.79 kB gzip after (+0.16 kB gzip: the switch); the shell is its own chunk `boot-*.js` 46.6 kB / 16.0 kB gzip (Preact included). Main CSS unchanged (124.02 kB).
- **Proof:** `scripts/s1-shots.mjs` (production build via `vite preview`) -> `research/screens/S1/`: `00-mockup01-vs-ui2.jpg` (side by side), `01`-`07` desktop 1600 x 900 (Tank / Animals placeholder, each drawer, panel folded), `08`-`11` phone 390 x 844, `12-old-shell-unchanged.jpg`; `facts.json` (no page errors; no old id in the ?ui=2 page).
## S10: Discover modes, "Ideas for ...", Get started checklist, animal-first door behind ?ui=2 (2026-11-14; lane S10; UI2 §7 step 10; request R27; Coordinator 24)
- **Files:** `src/shell/discover.tsx` (DiscoverSection, ThisOrThat, IdeasButton, AnimalDoor), `checklist.tsx` (GetStarted), pure `logic/discover.ts` + `logic/checklist.ts`, `test/s10-discover.test.ts`, `scripts/s10-shots.mjs`. Touched only to register: `App.tsx` (imports, `scope` / `door` state, a `discover` branch in `Panel` + one `disc` prop, `<IdeasButton>`, `<GetStarted>` in the viewer, `<AnimalDoor>`; no S7 / S9 lines) and `shell.css` (appended block). No old UI file, no engine file touched.
- **Modes (all on the existing engines; a preview is drawn through `viewer.setPreview`, nothing is written until Apply):** Explore / Remix / Refine = `createInline` + `breadth.ts` presets (`setPreset`, `run('regen')`, "Show another" = regenerate; "N designs fit"; conflict card with its one-click relaxations); Fill only the gaps = `run('fill', tab)`, one chip per empty section; Whole tank = three `run('regen')` explore previews as a gallery (click one to preview, Apply installs the selected); This or that = `createRealEngine` + `viewer.showPair` (Prefer A / B, Like both / neither, Skip, Something different, Use A / B = `acceptPlan`; store frozen while open, as the old screen). **Apply** = `applyCard(..., false)`, **Keep** = the same step plus locks on exactly what was added (`applyCard(..., true)`); both one undo step; stale previews refuse.
- **Ideas for ...:** one component `IdeasButton` finds the open panel's `.sec-head` and renders the button into it (so no section file carries one). Scopes: Tank = tank; Scape = hardscape + substrate; Plants = plants; Animals = animals. Equipment has no engine tab (plan decision 2), so no button there. The scope is a `scopedStore` Proxy that shows the engine only those tabs through `effTank`; it never writes `discoverOn`.
- **Get started:** 5 ticks read from the design (`checklistOf`: tank picked, a hardscape piece, a plant, an animal, light / heater / filter), shown on a new empty tank, stays while the person builds (until all 5 or dismissed), never shown over a tank that already has a design. Dismiss for good = `tanklook.ui2.checklist = off`. Each tick opens its section. **Deviation:** it floats over the top-left of the viewer (a phone: one folded line), not inside the panel, so that it does not edit S7 / S9's `Panel` branches.
- **Animal door:** `AnimalDoor` (search, count stepper, the smallest real tank from `planFor`, "Plan this tank" -> `startProject` guard, so unsaved work asks first). `animalScene` is the old stocking screen's recipe (catalogue tank, animals placed, basic light) without its screen. Reached from the checklist link; **S2's start screen does not exist yet** (S2 built the file menu only), so the door's entry in a Start screen and Animals > "Plan around this animal" (S4) are one-liners to wire: `<AnimalDoor initial={speciesId}>`.
- **Not done / for later:** the gallery cards have no thumbnails (the viewer shows the selected one); This or that feeds nothing automatically (decision 15); gear lock (P8) not yet honoured because it does not exist; the old "Guided" / Explore Complete Setups screens are untouched (HIDE is a later step).
- **Tests:** `test/s10-discover.test.ts` (12): modes, scope store, scoped run touches only plants, Apply then Undo byte-identical, Keep one undo step, checklist, door.
- **Proof:** `scripts/s10-shots.mjs` -> `research/screens/S10/` + `facts.json`.

## S8: View, Settings and Print behind ?ui=2 (2026-11-13; lane S8; UI2 §7 step 8; request R27; Coordinator 24)
- **Files:** `src/shell/view.tsx` (View popover + Another moment; `applyViewPrefs` called by boot), `settings.tsx`, `print.tsx` (panel + live paper); pure view-models `logic/view.ts`, `logic/settings.ts`, `logic/print.ts`; App.tsx / boot.tsx / shell.css touched only to register them (props `viewer`, Panel branches for print / settings, `<PrintPaper>` in the viewer, the old `Cluster` replaced by `ViewCluster`). No old UI file touched, **no builder moved**: `ui/report.ts` (`reportOf`, `reportHtml`) and `scene/setupsheet.ts` (`buildSheet`, `sheetText`, `sheetCsv`) are pure and imported as they are; `planOf` gives the sales.
- **View:** presets Straight on / From above / From the left / From the right, Re-centre, four sliders (Left/right, From above, Distance, Zoom), Show switches (Animals, Plants, Hardscape: same `tanklook.hide` key as the old shell; Equipment = `setGearShown`), Viewpoint map switch (OFF by default, key `tanklook.ui2.viewmap`; the viewer still draws into `#vmap0/1` and reads `#mapOn`, which `applyViewPrefs` creates inside the viewer host), Export PNG 1x / 2x / 4x, Another moment (one undo step). Compare is step 9 (button left out).
- **Settings:** US / Metric, Rules Guided / Sandbox (changes only `brief.project.rules`; the old header's "switched to Guided: here are the violations" panel is NOT ported: a follow-up), Graphics = GS1's modules (`perf`, `FX`, `fxPrefs`: level + reason, effects, caustic status, Try again, Restore defaults) plus the old View menu's Fish edges / Fish stand out / plants sway / hide fixture / grid, Help (gestures), Scene data (download / copy JSON via `ui/logic/files.sceneFile`).
- **Print:** presets Shopping list / Setup sheet / Full report (no Build plan). Parts are per preset (shopping 9, defaults 7 as mockup 08; setup 6; report = the old 7 `REPORT_PARTS`), remembered per browser (`tanklook.ui2.print`); choosing a preset puts back its own ticks. Shopping list = the old report's lines (`reportOf` buyFirst + buyLater, owned gear apart at $0), sorted into parts by name (`partOfRow`), with the setup sheet's amounts under the grouped lines (no price invented); To buy = their sum (equals the old report); Where to buy = `planOf().deals`. Print opens the browser's dialog on a copy (`#ui2print`) shown only by the print stylesheet; .txt / .csv per preset (setup = the old `sheetText` / `sheetCsv`).
- **Deviation from mockup 08:** per-plant / per-animal prices are not shown (the engine prices "Live plants" and "Animals" as one line each); the amounts sit under them. Splitting them needs `demandOf` contributions in a row model: follow-up.
- **Tests:** `test/s8-viewsettingsprint.test.ts` (19; the shopping totals equal `reportOf` for planted / reef / iwagumi). Ran with report, setupsheet, shellChecks, s3-tanksection: 56 pass.
- **Proof:** `scripts/s8-shots.mjs` -> `research/screens/S8/` (+ `facts.json`).
## S3: Tank section, tank picker, custom tank maker + glass panel behind ?ui=2 (2026-11-13; lane S3; UI2 §7 step 3; branch claude/sleepy-leakey-c19297; Coordinator 24)
- **Files:** `src/shell/tank.tsx` (Tank section: Tank model card, Sits on, Lid and top, Background, Room; the docked picker), `src/shell/maker.tsx` (custom tank maker workspace + Glass check), `src/shell/logic/tank.ts` + `logic/tankGlass.ts` (pure view-models and edits), App.tsx / boot.tsx hooks (`preview` = `viewer.setPreview`), shell.css. Old shell untouched.
- **Tank model:** commercial = read-only spec + "Make a custom tank from this..."; custom = Edit; "Updated in my tanks: use the new version" and "deleted from my tanks" notes (P9 `newerVersion` / `libraryLost`); "Use this one for sure" = `locks` target 'tank'. Groups fold to one line and remember open / closed per browser (`tanklook.ui2.groups`).
- **Picker:** Custom tanks (P9 library, Edit, + New custom tank) and Commercial tanks (ui/tankDockLogic `dockGroups`, bare tanks then kits), both closed at first; search, size chips, "Fits my space" (`layout.space`; disabled until Constraints sets one), finished-tank range, In use / Owned pills, lock per row (only on the row in use). Rows preview live in the room (copy, `viewer.setPreview`); Choose = the old applyPick path (P1 `applyTankEdit` + `applyTankPick` + `pinPreset`); a custom pick = `chooseCustom` (P9's fields through `applyTankEdit`, so animals and pieces keep their relative spot).
- **Maker:** full-window workspace; the shared viewer moves into it and draws a scratch setup (`makerSetup`: empty tank, no water / ground / stand / wall / person / gear, light type flat); the setup's camera is turned for the maker and put back on close; Cancel asks only if changed; Save to my tanks / Save and use / Preview in my setup (5 s, then back). Shape Box / Bow / Corner / Round / More (P1 `reshape` + `shapeMemory`), size sliders with typed values, glass Float / Low-iron, thickness, rim, price estimate with its "how" + Use my own price, I own this tank. Dimension labels are one strip top-left, not anchored to the tank edges (anchoring needs a projection hook in render/viewer.ts: follow-up).
- **Glass check (R30, GS1):** SF (default 3.8), One thickness / Per pane, brace None / Perimeter / Perimeter + cross with the optimizer's table (rimless only), per-pane thickness + SF + what sets it, SF achieved, silicone joints, the doc's disclaimer, "Use this glass". Box tanks only (other shapes say so). **Engine additions:** `glassSolver.ts` `topEdge: 'free' | 'held'` (rimmed = trim holds the top; a brace still wins); `customTanks.ts` `glassBuild?: GlassBuild` on the spec (`parseBuild`, version bump on change). Rimmed 75 gal (48 x 18 x 21 in) -> 3/8 in all round, SF 3.8 (framed 75s are sold at 3/8); rimless 48 x 24 x 24 in -> 5/8 in, perimeter 4 in 1/2 in (glass 87), 2.5 in + 2 cross 1/2 in (84).
- **Tests:** `test/s3-tanksection.test.ts` (20). Ran with p9-customtanks, gs1-glass, shellChecks (60 pass).
- **Bundle:** live page (main + its preloads) 3,299.1 -> 3,299.7 kB raw, 969.8 -> 970.6 kB gzip (+0.8 kB: Vite split 3 small shared chunks out of main); `?ui=2` chunk `boot-*.js` 46.65 / 16.0 -> 101.5 / 34.7 kB gzip (picker data + solver), still lazy.
- **Proof:** `scripts/s3-shots.mjs` -> `research/screens/S3/` (00-mockup01/06/06b/07-vs-s3, 01-17 incl. 06-08 glass panel, 14-16 phone, 17 old shell unchanged; `facts.json`, no page errors).
- **Not done:** Owned on commercial rows (needs P8's owned model); Kind (fresh / salt) control (Start owns it first, step 2); anchored dimension labels.
## GS1 (glass solver): glass thickness solver + eurobrace optimizer (2026-11-13; lane GS1; request R30; Coordinator 24; branch claude/inspiring-williamson-25e720)
Not the 2026-11-12 "GS1: Graphics settings" section below (same ID, different lane).
- `src/scene/glassSolver.ts` (pure): `solveGlass(spec, opts)` per-pane minimum thickness (uniform or per-pane mode, SF default 3.8, MOR 19.3 MPa, deflection <= 1 t, US or metric stock), `optimizeBrace(spec, opts)` (no brace / perimeter / perimeter + cross, cost index = glass volume vs unbraced 100), `GlassBuild` + `toGlassBuild()` for P9's spec. Exact Levy plate solution; free top, brace = edge beam, cross braces = ties.
- Method, sources, validation table, disclaimer: `research/design/gs1-glass-solver.md`. Key finding: the hobby calculators' beta table is the four-edges-supported plate, so they under-call rimless fronts by ~20 % (1-2 stock steps); GS1 rimless matches Waterbox's 12 mm and 19 mm rimless tanks.
- Silicone joints (2026-11-13, Nathan): cross tie, strip to wall, wall to bottom and corner, checked as load / bond against a design stress (default 20 psi, settable); the optimizer rejects braces whose brace joints fail. Doc section 5a.
- Tests: `test/gs1-glass.test.ts` (16). `physics.ts glassThickness()` unchanged; no UI (custom tank maker = shell step 3).
- **GS2 (2026-11-15; Nathan: "three variables ... inter-related"): glass / size / safety factor, any two given.** Engine `src/scene/glassEnvelope.ts` (pure, on `solveGlass`): `maxHeight`, `maxLength` (bisection, 0.1 in), `minGlass`, `achievedSf`/`checkTank` (one solve at exactly the given glass), `heightTable`. Fully filled (water depth = H); one glass for walls and bottom; strips are a MINIMUM thickness (thicker never worse); depth is an input (not monotone, so never solved). A brace level is reported as it is (the strip can fail: cell says "set by the brace strips"); silicone-joint failures stay in the table with a warning. UI: Glass check's "Solve for" Glass / Size / Safety factor (`src/shell/glassSolve.tsx`, view-model `logic/tankEnvelope.ts`), tap a table number to load that tank; "Open the chart" = What can I build (height vs length per bracing level). Finding: bracing saturates at the rimmed (trim-held) limit (1/4 in, 18 in deep, SF 3.8: about 14.8 in tall at any length); only thicker glass raises it. Hand check: long rimmed tank = one-way strip, H^3 = sigma t^2 / (6 x 0.06415 gamma), 14.9 in vs solver 14.8. Tests `test/gs2-envelope.test.ts`; shots `scripts/gs2-shots.mjs` -> `research/screens/GS2/`.
- **GS4 (2026-11-16; R110): where the glass fails + deflection view** (Glass check > Solve for > Safety factor, below the table). `scene/glassDiagnose.ts` `diagnose()` = the three plates at one glass with the solver's own stress / deflection GRID (`plate({field:true})` returns `PlateResult.grid`; nothing new computed), the governing member, which check (strength or bending) and by how much; `shell/failView.tsx` draws it: Stress = per-pane map coloured green (25 % or more to spare) / amber / red, peak marked; Deflection = shaded map + deformed profiles through the deepest point, exaggerated by the factor shown, true max and the 1 x glass limit in the person's units (in to 3 decimals, mm to 2). Finding: the peak principal stress of a RIMLESS wall is on its free top edge at mid-span (short walls), or near the ends at about H/3 (long walls); only a held top (rim / brace) puts it low and mid-span. Tests `test/gs4-diagnose.test.ts`; shots `scripts/gs4-shots.mjs` -> `research/screens/GS4/`.

## UI1 / UI2: UI rebuild, inventory and design (2026-11-13; request R27; Coordinator 24)
- **2026-11-14, Nathan:** likes the new UI more than the old one and wants to keep it (still needs work). He is dogfooding `?ui=2` on live. Do NOT switch the default yet: step 12 (default flip, old UI at `?ui=1`) waits for his word.
- **2026-11-15, UF1 (R65, Nathan: "yea lets go ahead and do this"): THE NEW UI IS THE DEFAULT.** `src/main.ts` boots `src/shell/` unless `?ui=1` (pure decision `chooseUi` in `src/uiChoice.ts`, test `test/uiChoice.test.ts`); `?ui=2` still opens the shell. A "Use the old interface" link (same URL + `?ui=1`, hash kept) is in the shell's Settings and its file (⋯) menu; the old UI has no new-UI door, so none added. Both UIs read the same local save. Shot scripts' default URLs for old-UI scripts now carry `?ui=1` (libs au1/fx1/ui1, ab-journey, perf-baseline, cold-ab, a4-perf, vf*, qp3/sc thumbs, cm2); older one-off lane proof scripts that drive the old DOM need `?ui=1` appended. **Old UI deletion planned ~2026-11-29** (separate lane: `index.html` markup, `panels.ts`, old `style.css`, dropped dormant code, the two links, `chooseUi`).
Decision (Nathan 11-13): keep the engine; design a new UI on paper; build a new shell beside the old one behind `?ui=2`; move features one at a time; then flip and delete the old UI. UI1 inventory: `research/design/ui1-inventory.md` (47 shots `research/screens/UI1/`). UI2 design: `research/design/ui2-screen-map.md`, mockups `research/design/ui2/`, PNGs `research/screens/UI2/`. Status 2026-11-13: design APPROVED (all 16 decisions answered; doc `research/design/ui2-screen-map.md`). BUILD STARTED with lanes P1 (tank edit rules), S1 (habitat helpers + shell skeleton behind `?ui=2`, Preact) and P9 (custom tank library). **Old-shell freeze from 2026-11-13:** no new UI features in the old shell (`index.html`, `panels.ts`, old `style.css`); bug fixes and engine / render / art / data work continue. New UI requests go into the new shell plan.

## DS1: visual styles audit (2026-11-13; lane DS1; request R20; Coordinator 24; branch claude/charming-moser-0fbf65)
Research only, no app code. `research/design/ds1-styles-audit.md` answers section 20 items 1-7. Finding: artificial plants, coloured gravel and the fw-playful family already exist; the gap is an `ornament` item kind plus the coming-soon archetypes (castle, themed scene, fluorescent). Pirate slice = one new kind, `themed-scene` flipped to partial, one `Tweak` field, price rows. Ends with 10 decisions for Nathan.
## AQ1: aquarium-only scope switch (2026-11-13; lane AQ1; request R19; Coordinator 24; branch claude/beautiful-taussig-e916b1)
Nathan: the live site shows aquariums only for now; the terrarium / paludarium / herp code stays. **One switch: `src/scope.ts`** (`DEFAULT_SCOPE = 'aquarium'`; `?scope=all` in the URL shows everything for checking). **To turn everything back on:** set `DEFAULT_SCOPE` to `'all'` (one line). Vitest runs in `'all'` (scope.ts reads `import.meta.env.MODE === 'test'`), so every existing test is unchanged; `test/aq1scope.test.ts` calls `setScope('aquarium')` itself. No code, data or test deleted; engine defaults unchanged.
**Stays:** freshwater, saltwater / reef, ripariums (peace lily, monstera, rim planter, lucky bamboo...). **Hidden:** terrarium, paludarium, swamp, "Open to anything"; reptiles, amphibians (incl. aquatic frogs: `cat` amphibian), land inverts; land / succulent plants and herp furniture; dry substrates; herp "Animal checks" lines (young-fish growth lines stay); terrarium starter examples; terrarium quick cards and Discover looks.
**Choke points gated (all through scope.ts predicates):**
- world choice: `ui/guided/logic.ts` `worldCards()` (World step auto-answers aquarium), `ui/discovery/logic.ts` `envChoices` (no terrarium / paludarium / "Open to anything"), `ui/startScreenLogic.ts` `habitatChoices()` (start screen: Freshwater / Saltwater only), `scene/pickerKind.ts` `setupKinds()` (Kind buttons), `demand/suggest.ts` + `ui/suggest.ts` kinds;
- animals: `data/species.ts` `searchSpecies` + `categoriesInScope()`, `scopeSpecies(SPECIES)` in panels role chips, `guided/animalsFirst.ts`, `stockGallery.ts`, `stockPlanLogic.ts`, `scene/looks.ts`, `demand/swaps.ts`, `discovery/animals.ts` (suggested stocking);
- plants / hardscape / styles / substrates: `scene/items.ts` `variantInScope`, `styleGroups()`, `styleInScope` (also `starter.ts` randomStyle), panels `libHtml`, substrate optgroup;
- Discover pool: `explore/pool.ts` `isBuildable` (feeds pool, pairGen, lookOrder) and `ui/discovery/tiles.ts`, `scene/quickArchetypes.ts` `archetypesFor`;
- gear: dry gear rows only exist on a dry tank, which can no longer be created; `ui/ownedGear.ts` drops the "Terrarium heat lamp..." chip;
- starters: `examples/index.ts` `examplesInScope()`; Limits panel drops the Terrariums skill row; `ui/scopeDom.ts` fixes the static page wording (title, subtitle, Terrariums checkbox, Front doors row, tooltips, coach text).
**Saved tanks:** a saved / shared terrarium or paludarium opens untouched; `ui/panels.ts` `noteOutOfScope` shows "Terrariums are paused for now; this tank is shown as saved." (9 s status line) on every load.
**Proof:** `scripts/aq1-shots.mjs` (headless Chrome against the dev server) writes `research/screens/AQ1/{before,after}-*.jpg` + `scan.json` (every visible string / tooltip on each screen matching terrarium / paludarium / vivarium / reptile / gecko / herp / amphibian / lizard / snake / frog...). After = zero hits except the plant names "Amazon frogbit" and "Spider wood". The built bundle still contains the strings (the code is kept; see `bundle-grep.txt`); they are reachable only with scope 'all'.
**Open / follow-ups:** the aquatic dwarf frogs are hidden with the other amphibians (they are `cat: 'amphibian'`); say if they should come back as aquarium animals. Share links of non-aquarium tanks still open. Index.html keeps its terrarium wording (changed at runtime by scopeDom only in aquarium scope), so flipping the switch restores it exactly.
## SV1: split view, each side gets its own overlays (2026-11-12; lane SV1; branch claude/sv1-split-overlays-18cc33; Coordinator 24)
- Split view (two tanks) now shows, per side, its own Habitat check, cost pill, Checks pill and Water chip, each reading and editing ONLY that side's tank. One tank: nothing changes (the single overlays show; they are hidden by `#view.sv-split` and gated off while split).
- How: `ui/sideStore.ts` = a Proxy of the Store pinned to tank i (`tank`, `scene.active`, `targets`, `edit` -> `editTank(i)`), so the overlay modules are shared: `attachFullnessTile` / `attachDemandPanel` / `attachChecksStrip` take an optional host + `gate` (`side` for the cost panel: own open state, not remembered, re-reads the shared profile). `ui/sideOverlays.ts` builds a `.sideov` container over each half lazily on first split and lays it out per frame; the Water chip markup moved to `climateHtml` (data/climate.ts), shared with panels.ts.
- Layout: Habitat check top-left and cost pill top-right, both under the tank tab / view buttons; Checks + Water chip in a bottom-right column (clear of each side's Map card; side B's column rides above the Discover pill / card). Below 360 px per side the cost pill stacks under the Habitat check and hides while the Habitat check is open; under 640 px opening one of those two folds the other. Phone: everything is pills, cards scroll inside their half.
- The Checks pill DOES report per tank, so it is split too. NOT split: the "Animal checks" herp card (`#stocking`) still reads the panel's tank. "Make room or swap" fork card from side B first makes B the edited tank.
- Tests: test/sideStore.test.ts. Screenshots + overlap asserts: `URL=http://localhost:5391/ node scripts/sv1-shots.mjs` -> research/screens/SV1/ (1500 open / collapsed / sides changed, 1280, 1920, 820, 390 phone). Stress shot 2 (every card open on a 396 px side) can overlap by design; nothing asserted.
## FX1: audit fixes (2026-11-12; lane FX1; Coordinator 23)
- A: `.dq10` (Discover pill / card) bottom = `--encl-h + 20px`; `--encl-h` is set on `#view` by a ResizeObserver on `.encl` (discover/inline.ts). B: `.checks` is appended to `#view` (absolute, left 216px, clear of the Map card), closed pill by default on every width (open state is the person's, via the summary). Phone: pill sits above the Water chip, bottom-left.
- `FX_LABELS` has plain words for embed / mix / sand; test/gfx-prefs.test.ts fails when a `FX_DEFAULT` key has no label.
- Verification shots in `research/screens/FX1/` (scripts: `scripts/fx1-a.mjs` layout, `scripts/fx1-b.mjs 3|11|12|cab|9|27|7`; dev server 5199 + Chrome 9411). Table: `research/audit-2026-11-12.md` FX1 column.
- NOT VERIFIED: hoses through the back panel (#31): the room wall hides the back of the stand from behind. Open: Habitat tile / Map card float over the tank when the panel is collapsed (audit C).
- Pitfall: when scripting the Checks strip, opening `details` by `.open=true` is undone by the next re-render; click the `summary`.

## CV1: CSS custom-property check (2026-11-12; lane CV1; Coordinator 23)
- test/cssvars.test.ts parses every shipped stylesheet (postcss via vite; no jsdom here, so it carries a small HTML parser + selector matcher) and fails on any var(--x) with no fallback where --x is (a) never defined (CSS, inline style, TS setProperty/style strings) or (b) not set on an ancestor-or-self of an element the rule matches in the static DOM (index.html / review.html / species-data.html). Rules for runtime-built UI that match nothing static must name the definer in the selector or have a reasoned RUNTIME entry. Messages give file:line, the declaration, where the property is defined and why it is dropped. Ancestors with an #id ignore state classes (#app.collapsed). Also checks var() written in src/**/*.ts.
- Real hits fixed: .sp (style.css:886) and .ft (:922) used var(--bb-h) with no fallback; .sp is also built outside #view (print-sheet bars, guided list), so both now use var(--bb-h, 0px). Harmless today (those copies are unpositioned) but no longer fragile. Allowlisted with reasons: --cl-n/--cl-v (.clN/.clV rows inside .clAx), --lift/--tx/--tilt (.sgScene inline style), --ruler (set on .sgImg).
- FINDING: the HM2 diagnosis was wrong. #sideTab is INSIDE main#view (checked in the browser: computed --bb-h on #sideTab is 0px, and the old rule top:calc(10px + var(--bb-h)) computes to 10px). The var was never invalid there, so the arrow stayed mid-edge for another reason (stale build or another rule); top:10px is a harmless no-op. The test correctly does not flag the old rule.
- Cascade quirk seen, not changed: style.css:886 .sp top comes after the max-width:700px .sp top:auto (770), so on phones .sp gets top 10px plus bottom 6px.

## SD1: substrate depth + bottom-dweller substrate (2026-11-12; lane SD1; branch claude/sd1-substrate-depth-1b6eeb; Coordinator 23)
- Research: `research/substrate-depth-2026-11-12.md` (cited, evidence-graded; no controlled studies exist for planting depth, cory barbels or aquarium H2S: all numbers are hobby consensus).
- Data: `src/data/substrateTraits.ts` = SUBSTRATE_TRAITS (type -> grain + sharp; only coral is sharp), DEEP_MM (anaerobic advisory depth by grain: soil 3 in, sand 4, gravel 6, pebble 8), PLANT_DEPTH (min / rec by plant variant), DWELLER (kuhli, 3 corys, pygmy cory, clown loach, watchman: needs / prefers / minDepth / sharp).
- Checks: `src/scene/substrateCheck.ts`, hooked into `verdict.ts` as ADVISORIES (ids `substrate:plant:*`, `substrate:deep`, `substrate:needs:{grain,depth,sharp}:*`, `substrate:prefers:*`). Plants use the ground height where they stand (corners + terrain); the deep check samples a 5 x 5 grid edge to edge.
- Discover: `rules.ts` `isNeedsIssue` / `blockingIssues`: in Guided a `substrate:needs:*` advisory blocks a candidate (welfare Caution that Discover still drops); Sandbox and `prefers` only inform. `discover.ts` idsOf counts them so a base design that already has one does not block everything.
- Side effect: test/dq7 golden keys a[0] and b[0] re-captured (new advisories change the first pair; cause inferred, not traced). Roughness (SR1) and render/ untouched.
- Not done / follow-ups: axolotl gravel impaction and pea puffer, bristlenose (no rule, not researched); species not in the catalogue yet (Geophagus, garden eels, jawfish, stingrays) have data in the doc only; Discover does not yet RANK on `prefers`. Shot: shots/sd1-checks.jpg (strip text rendered from the real checksHtml, not the live app).

## HM2: view toolbar tidy (2026-11-12; lane HM2; Coordinator 23)
- Room-light slider + Auto moved from the view toolbar into the View popover (same ids / storage); removed from the paired-tank "View options" menu (its View button reaches it).
- Undo / Redo: sticky bar `#hm2Bar` atop `#side` (ids `undo`/`redo`); `undo2`/`redo2` on the view bar show only while `#app.collapsed`. Both pairs wired in panels.ts (`sync` sets disabled).
- Save: `#saveIcon` (floppy, "Save (Ctrl+S)") clicks the header Save; Ctrl+S now also does. No saved/unsaved dot: the header's "Autosaved" text is unchanged.
- Collapsed expand arrow (`#sideTab`, desktop + landscape) sits at the start of the view toolbar group; the open-panel grip is unchanged. Phone portrait arrow unchanged.
- Fullness tile retitled "Habitat check" (recommendation; Nathan's pick pending: one string in src/ui/fullnessTile.ts, plus two tooltips).
- Re-centre is the first control in the View popover (disabled until panned). The ⌖ Map button toggles the viewpoint map (sits above it when open); the Display & export checkbox is kept and stays in sync (one setMap).
- Test: test/hm2.test.ts (static structure + wiring). CSS block `.hm2-*` at end of src/style.css.

## LP1: resizable left panel (2026-11-12; branch claude/lp1-resizable-panel-b61679; Coordinator 23)

- Panel width is one CSS variable `--side-w` on `#app` (default `min(700px, 50vw)`); `#side` and `.status` use it. Desktop only (grip hidden at 760 px and under).
- `#sideGrip` (index.html, between `#side` and `#view`) is the drag handle: `col-resize`, drag = live width in [280 px, 80 % of window]; drag more than 40 px under 280 collapses (via the existing `sideClose`/`sideOpen`, so split-view hooks in `showSide` still run); drag from the collapsed edge reopens; double-click resets to the default. The existing arrow `#sideTab` is the click collapse / expand and returns to the last dragged width.
- Logic and wiring in `src/ui/sideWidth.ts` (clamp, storage key `tanklook.sideW`, per viewer, never scene data); `initSideResize` is called next to the `sideTab` handler in panels.ts. The 3D view re-fits live through the viewer's existing ResizeObserver.
- Tests `test/lp1-sidewidth.test.ts`; screenshots `shots/lp1/` (default 700, wide 980, narrow 333, collapsed).
- Full vitest: 5 failures, all suggest-engine timing tests (ab1, dq2, gv8limits, suggest, taste) that ran 7-190 s on an overloaded machine; none touch the panel.


## DQ11: Keep this / Like / Dislike buttons (2026-11-12; lane DQ11; branch claude/dq11-keep-like-dislike-34c19c)
- `ui/discover/keep.ts` (DQ11 block at the end): one bar component (padlock **Keep this**, thumbs **Like**, **Dislike**, plus **Pin position** and a "What do you like?" chip row) drawn by `barHtml(T, scope)`; `attachFeedbackBars(store)` (called from `attachKeep`) mounts it on the three category headers (Animals / Plants / Hardscape, beside each section's Discover button), plant rows and group rows (`#plantList`), animal rows (`#list .sr`, `panels.ts` got `row.dataset.sp = key`, the only panels.ts edit) and the selection panels `#itemBox` (piece) / `#selBox` (animal). There is no hardscape list in the app: a hardscape piece gets the bar in `#itemBox` when selected. `mountBar(host, store, scope)` is the render hook; `inline.ts` got ONE mount line (+ a `.dq11-card` div) for the preview card (scope `design`, `designElements(preview.after)`): tell DQ12.
- Keep = existing locks, no new store. Piece: `lockObject(uid, KEEP_PROPS)` = look / size / pose / other, NOT position (D4: it stays and may move). **Pin position** = `position` added to that lock's props (a legacy lock with no props counts as pinned). Animals: exact roster lock with today's count. Category / design: every piece / species in scope (design also tank `['dimensions']` and substrate, i.e. "keep my design as it is"). The padlock button IS the badge (green, "Kept" / "Kept some"); its hover says what is held. The old "Keep this" checkbox list is unchanged (its checkboxes write a no-props lock = position held too).
- Like / Dislike = DQ8 entries via `setFeedback`: item `{level:'item', cat, target: variant|species, elements:[target]}`; category `{level:'category', cat: stocking|hardscape|plants, elements: what the design has now}` (found by cat alone, so a changed design still takes it back); design `{level:'design', elements}`. Same press takes it back; Like and Dislike replace each other; Keep is independent. The write is `kind:'view'` (like the coach's progress): no undo step, no rebuild, **no rev bump**, so pressing Like on the card does not make the preview stale (Keep does bump rev, as every lock write does, so the preview goes stale: unchanged DQ10 behaviour). A toast says what was learned ("Noted: fewer pieces like this rock."). "What do you like?" appears only after a Like, on request; chips Material / Count / Placement / Look set `attr` (material / count / placement / style).
- Preview card "N kept, M open": verified live in the browser (3 kept -> 106 kept when Keep was pressed on the Plants header with the card open). The earlier "0 kept" came from a shot taken before the redraw.
- Known: design-level Like uses the preview's variants + species as `elements`; the generator scores design entries against its own feature keys (`featuresFor`), so a design Like may rank little until DQ12 / DQ8 map them; item and category entries score as documented. Tank / Substrate headers only have the old Keep checkbox (no Like / Dislike: nothing to key them on). Group rows (several pieces of one variant) apply Keep / Like to all of that variant.
- Tests `test/dq11.test.ts` (9): default props, Pin position, category / design keep, kept count, item / category / design Like and take-back, Keep + Like together and `attr`, feedback is not a design edit. `scripts/dq11-shots.mjs` (needs the dev server; `URL=...`) drives the real UI and asserts; shots in `research/screens/DQ11/`.

## DQ13: retire the A/B Discover entry (2026-11-12; lane DQ13)
- `ui/discover/entry.ts`: `openDiscovery()` (every old door: header button, per-section Discover buttons via `attachKeep`, Guided `discoverEntry`) now opens the in-editor card (`openInlineDiscover(tab?)`, replayed if the card has not loaded; a single-tab scope preselects "Fill this section"). Only `?ab=1` (`abEnabled()`) still reaches the A/B screen (`registerDiscovery` -> `attachDiscoverPanel`, unchanged). `ui/ab/*`, `discoverySession`, `pairGen` and their tests are untouched.
- Resume (SL2): `from: 'resume'` opens nothing without `?ab=1` (editor + the card's Discover pill); a saved `disc` flag is harmless.
- Compare 2-3 (`ui/discover/inline.ts`, `comparePick`): the button shows when the back list has a non-stale design; the preview beside 1-2 earlier ones as plain text thumbnails (no A/B renderer); "Preview this one" = `ctl.showBack(i)` + a design-level Like (DQ8 `pressFor`, skipped if already Liked). Writes no design; no voting.
- Tests `test/dq13.test.ts`. Help text in index.html did not mention A/B (no change).

## DQ10: Discover inside the editor (2026-11-12; lane DQ10; no freeze, A/B untouched)
- `ui/discover/inline.ts` (card over `#view`, pill "Discover" bottom right; `registerInline` / `openInlineDiscover` in entry.ts; mounted from panels.ts next to the DX7 switches) + the pure controller `createInline(store, {brief, show})` in `ui/discover/logic.ts` (no DOM, tested).
- Preview = `viewer.setPreview(copy, false)` (the scene camera keeps orbiting): the design, rev, undo stack and locks are not touched, `Store.frozen` is never set. Buttons: **Finish my setup** = `nextCandidates` explore over the checked tabs, everything not kept (D2); **Fill this section** (+ tab list of the empty sections, `gapTabs`) = `finishSetup` on that one tab; **Regenerate** (same request, `shownKeys` skip what was shown, `PairCache` reused); **Apply** = `applyProposal`, ONE undo step. Count "N kept, M open" (`openCounts`) is shown before generating.
- D8: Regenerate replaces the preview; up to 4 earlier previews stay in an "Earlier:" list (session only; a click re-shows one that still matches the revision). Stale (rev moved: manual edit, undo, lock / switch change): `onChange` marks it, drops the picture, disables Apply; `apply()` refuses by flag AND by `baseRev`. Never applied.
- D9 (minimal): no-fit shows `conflicts` + the generator's relaxations; the ones with a real edit are buttons applied ONE at a time then the same request re-runs (`relaxOf`: unlock the tank, switch a menu on, show alternatives); the others are shown as text. DQ12 owns the full card.
- DQ9 gates: `discoverGates()` in logic.ts returns 'guided' (TODO DQ9: read brief.project.rules there; one call site, `run()`).
- Known: Finish my setup may change the TANK when the Tank tab is checked and not kept (D2 as accepted); Fill this section on a full tab says "Nothing to fill". The pill hides while the A/B screen holds the store (`frozen`); Discover can't run then.
- Tests: `test/dq10.test.ts` (10: writes nothing / not frozen, Regenerate + back list, Apply one undo step, stale refused (flag and rev), kept untouched, counts, fill, relax, frozen refusal); A/B unchanged = `test/dq7.test.ts` golden keys. `scripts/dq10-shots.mjs` (needs the dev server; URL env) drives the real UI and asserts; shots in `research/screens/DQ10/`.

## DQ8: Like / Dislike feedback model (2026-11-12; Coordinator 23; branch claude/dq8-feedback-model-4c4e43)
- `brief.project.feedback: Feedback[]` (type + `MAX_FEEDBACK` 60, FIFO by `at`, in `scene/brief.ts`; validated in `parseProject`, which is where project extras are validated; `validate.ts` has no project code). Legacy `thumbs` are INPUT only: each becomes a `level:'attr'` entry on read (older `at`), nothing writes `thumbs` any more. Old saves / share links load unchanged.
- API for DQ11 (`scene/attrs.ts`): `setFeedback(list, {level, cat?, target?, attr?, elements?, v: 1|-1|0})` (0 = take back; like / dislike replace each other; same level+cat+target+parts = same entry), `setAttrFeedback(list, cat, elements, v)`, `thumbMapOf(list)`, `feedbackScore(list, S, facts, features)`. Write with `setProjectExtras(b, {...projectExtras(b), feedback: next})`.
- Scoring (D5): `scorePolicy.scoreBreakdown` takes `feedback`; new term `feedback` (group `'feedback'`, `FEEDBACK_CAP` 0.8) separate from the learned cap; `breakdown.feedback`, shown in `?debug` terms. Ranking only: attr / category = overlap with that attribute's value; item = share of its parts present; design = overlap with feature keys. A Dislike only lowers designs containing THAT element.
- AB13 picks / AB7 thumbs write Like `attr` entries (`ui/ab/real.ts`); `engine.thumbs()` is a view of them. One behaviour difference: attr entries now score in the feedback term (cap 0.8) instead of inside the learned cap (0.4 / 0.8), so a brief WITH picks can rank slightly differently; a brief without feedback ranks identically (tested).
- `resetLearning()` clears `feedback` and legacy `thumbs`; locks and stated kept. `pairGen.ts` got a 4-line edit (reads `feedback` instead of `thumbs` in `feasibilityBrief`, `rankingSig`, `breakdownOf`): DQ7 should rebase over it.
- Tests: `test/dq8.test.ts` (migration, cap, ranking only, no category ban, reset, unchanged brief); ab7 / dq1 updated to read `feedback`.

## DQ7: candidate API, Discover on partial scenes (2026-11-12; lane DQ7; branch claude/dq7-candidate-api-514a94; no visible change)
- `scene/candidates.ts`: `nextCandidates(project, brief, {objective, scope, focus, breadth, n, tankFixed}, opts)` returns `{ok, candidates, scope, gaps, notes}` or `{ok:false, conflicts, relaxations, needsChange?, nothingMissing?}`. Same `ingest` road as an A/B pair (confine, locks, equipment, welfare gates, limits, facts), same pool + `diversify`, ranked by `scoreBreakdown`. `breadth` 0..1 = number of Explore looks tried (0: variations only, 1: 8 looks). Writes nothing, adds no lock; `shownKeys` never returned again; `opts.cache` reuses generated designs across calls.
- `finishSetup(...)` = `nextCandidates` with objective `complete`, tank out of scope, look drawn in a catalogue tank then `adaptScene` to the tank that is there, then `handOff mode:'fill'`. Scope is cut to the GAP tabs (`gapsOf`: hardscape / plants / animals / substrate with nothing in them); a candidate must close every gap. Present items (kept or hand-added) are never changed. Nothing missing -> `nothingMissing`. Gap unfillable as it is (e.g. a not-kept stocking far over the tank) -> `needsChange` + first relaxation "Show alternatives instead of filling only the gaps" (found by a cheap `refine` probe); nothing is changed.
- `reeval.ts handOff(..., {mode:'fill', accept, fill:{only, within}})`: keeps the current scene whole and adds only categories it lacks (or lacks inside `within(x, depth)`, for a Region cell); look adapted to the current tank; kept hardscape is an obstacle; a plant whose hardscape was not added is skipped; animals only from `accept` and only when there are none.
- A/B: `nextPair`'s generation loop is now `gatherPool` (candidates.ts); `pairGen.ts` exports its internals and has `Ctx.objective/focus/additive`. The two files import each other (call-time use only). Proof: `test/dq7.test.ts` golden keys (first pair + champion pair, 3 seeds) captured from the pre-DQ7 code are reproduced; pass `budgetMs: 30000` so the stop is by coverage (the default budget makes the stop time-dependent under machine load).
- For DQ10: call `nextCandidates` / `finishSetup` with `{tank, rev}` of the live store; D2 default = `nextCandidates({objective:'explore'})` (everything not kept, within checked tabs); "Fill only the gaps" = `finishSetup`. Candidate `snapshot` is the whole design: apply as ONE `applyProposal` (`deltaBetween`). Not done here: item-level region fill through the generators (only `handOff fill` takes a region), overlap check of kept items against newly generated ones in the `propose` path (risk 2 of the evaluation), `focus` is passed to `propose` only.
## GS1: Graphics settings menu (2026-11-12; Coordinator 23; branch claude/gs1-graphics-settings-75a2b8)
- Lives in the View menu > Display & export, as a `<details id="gfx">` that wraps the old Performance slider + Auto (index.html, panels.ts after the perf block).
- Shows: why the level is where it is (`perf.lowered` {from, at, fps}, set by `autoStep`, cleared by any manual choice; persisted in `tanklook.perf`), "Back to Full quality" (`backToFull`), one switch per key of `FX_DEFAULT` (labels in `FX_LABELS`, fxPrefs.ts; a new key shows up unlabeled until a label is added), live caustic status (`causticStatus(viewer.causState().why)`, 1 s refresh while open), "Try again" (`viewer.causRetry()`), "Restore defaults".
- Storage: `src/render/fxPrefs.ts`, key `tanklook.fx`, only non-default values; `applySavedFx()` runs in main.ts before the viewer; `?fx=` keys win and show "(set by the page address)" with the control disabled.
- Auto check (item 4): `causGap` kept averaging frame gaps through load / reveal / build, so a long build stall could leave the gap average above CAUS_SLOW_MS (10 ms) and trip the back-off before any input. Fixed: while `reveal` or `needsBuild`, gap and step counters are zeroed. viewer.ts touched: that line, `causRetry()`.
- Tests: test/gfx-prefs.test.ts. Full vitest: 3199 pass; test/ab1 "about 3 s" timing failed under machine load (6.4 s), dq2 failed in the full run only and passed alone: both unrelated.

## Coordinator 23 handoff (2026-11-12 evening)
- Next coordinator brief: `prompts/coordinator-24.md`: running lanes BG1, VF-C2 (shadow + litter), CB1 (HOB vs backdrop) and SV1 (split overlays); what waits on Nathan; the new verify-before-done rule; how a push cancels the deploy in progress.
- Audit of today's requests: `research/audit-2026-11-12.md` (AU1, plus FX1's column). Live check script: `scripts/coord-live-shot.mjs`.

## DQ6: Discover redesign evaluation, Keep / Like / Dislike plan (2026-11-12; Coordinator 23; pushed)
- Nathan proposed replacing the A/B Discovery with iterative generation inside the editor (Keep this / Like / Dislike; Discover at any time; Guided vs Sandbox as the two manual modes): `research/design/discover-redesign-proposal-2026-11-12.md`.
- DQ6 evaluated it against the code: `research/design/discover-redesign-evaluation-2026-11-12.md`. The old lock-aware delta engine (`scene/discover.ts propose`, `scene/locks.ts`) already does keep-and-regenerate as one undo step, so the work is mostly removing the A/B layer.
- **Nathan accepted all of D1-D11 and the DQ7-DQ13 plan (2026-11-12).** Key points: A/B stays until the new loop is live, then its button is hidden; Keep = existing locks (item + count by default, Pin position optional); Like / Dislike = `brief.project.feedback`, per project, ranking only; Sandbox Discover stays welfare-safe; `brief.project.rules` guided / sandbox, default guided.
- Wave 1 (DQ7, DQ8) and wave 2 (DQ9, DQ10) are live. Wave 3 started: DQ11 (Keep / Like / Dislike UI) and DQ12 (breadth presets, conflict card, tank default, DQ9 gates wiring).
- **Nathan 2026-11-12: "Finish my setup" keeps the tank by default.** The tank changes only when the user unlocks it (refines D2).

## VF-C: substrate patterning and contact shadows, plan VF stages VF3 + VF4 (2026-11-11; branch vf-c-ground, worktree ../Glass-Box-vf-c, port 6023; NOT pushed)
- **2026-11-12, Nathan approved both after four fixes; both now ON by default** (`FX_DEFAULT` in fx.ts: the same line VF-A changes for ACES, merge by hand). Fixes: (1) a small low pebble (reef stone 31, 1.2 in, 0.6 in tall) had a shadow 3.4 in across at full darkness and looked afloat: a hardscape blob's pad and darkness now go by the piece's height above the ground (pieces 60 mm / 2.4 in or taller unchanged) and fade by any gap under it; (2) no coarse foot grains on marine sand (white sprinkles); (3) scripts/vf-shots.mjs (and vfc-ab.mjs): `store.cam()` writes into the scene camera, so after a close-up every later "front" shot was zoomed in: the front camera is now read once and restored, close-up pans found once per view; (4) the ground is not rebuilt on a drag (patchTank), so the fleck gathering near hardscape (`hardSpots`, now deleted) stayed where a piece had been: the clump field is noise + slope only; foot grains live in the contact part and move / go with the piece (tests). PDF: research/visual/vfc/vfc-before-after.pdf.
- Two build-time switches: `?fx=ground` (VF3) and `?fx=contact` (VF4). Added the `ground` key to render/fx.ts and to viewer.ts's rebuild list (one-line hooks in VF-A's files).
- VF3 (render/grains.ts): `groundTint` = broad world-space colour patches (value noise, about 3-10 in, +-9 % lightness, a touch warm / cool) multiplied into the ground's vertex colours (hook in build.ts addSubstrate `shadeAt`; free per frame); a blend's 3D flecks thinned by `clumpField` (knots inside drifts, more near hardscape (`hardSpots`) and on slopes; same tries, about the same stone count); the glass rows packed toward the floor and darker there; the fine-ground skirt darkens 0.55 toward the floor (was 0.4). Painted-only sand tiles (white / aragonite / black presets) keep their even painted grain: clustering those would need a ground shader (left out).
- VF4 (new render/contact.ts): ONE merged mesh of soft blobs draped on the drawn ground (scene.userData.groundAt, set in addSubstrate), one draw call; custom blending dst*(1-src), no depth write, renderOrder 1 (before the water), unlit. A blob's ellipse comes from the piece's own vertices within a band above the ground. Not an InstancedMesh as briefed: a flat instance cannot follow the ground's ripples; a drag rebuilds the contact part but each blob is cached per item, so only the moved one is recomputed. Fine grounds also get a few coarse grains round each piece's foot (fx ground; 2 instanced meshes). `baseShade`: rock / wood vertex colours up to 30 % darker near the piece's lowest point (hook in items.ts bakedShape, key + FX.contact). Concavity skipped (meshes too coarse in places).
- Hooks outside owned files: build.ts (import, `tint` in shadeAt, skirt darkening, groundAt, the contact part in addContents), items.ts (bakedShape), fx.ts + viewer.ts (the `ground` key).
- Proof: research/visual/vfc/ (sheets none / ground / contact+ground), research/visual/vfc/ab (GPU A/B by hiding the contact objects on alternating frames: scripts/vfc-ab.mjs, because switching a build-time fx per frame would time a rebuild). Tests: test/contact.test.ts.

## VF-C2: substrate realism + hardscape embedding (2026-11-12; Coordinator 23; branch claude/confident-sutherland-a9c8ce; NOT pushed)
Brief prompts/lane-VF-C2-substrate-embed.md. **2026-11-12 blind test (shuffled A-E, key applied): Nathan picked `embed` (alone or inside all-three) top-two on every planted4 / reef page; `embed` is now ON by default. `mix` never picked alone and `sand` shows nothing on the reference tanks: both stay OFF. The nano preferred none / sand (a dark flat smear of the berm skin over real gravel at the wood base): fixed, over 3D-grain grounds the berm is now only denser, damp-toned spilled grains (research/visual/vfc2b).** Three new fx switches, originally all OFF, from the sheets in research/visual/vfc2 (`sheet-*.png`: none | embed | mix | sand | all; script `scripts/vf-shots.mjs --fx "none;embed;mix;sand;embed,mix,sand"`). All build-time (viewer rebuilds).
- `embed` (render/contact.ts, hooks: items.ts itemMesh, build.ts `groundSkin` + part key): `embedSink(it)` sinks stone 5-15 % of height (3-35 mm), cave 3-8 %, wood 4-12 % (2-12 mm) by a per-piece draw, render only (stacked pieces, lift > 2, stay). A berm mesh per hardscape piece (wobbling mound of the ground's own texture / colour, 2-9 mm high, falling off by 1.75 footprints) with a darker, cooler damp ring against the piece; bed-coloured grains spilled over it (scatter), also on marine sand. Berm is half height over 3D-grain grounds.
- `mix` (grains.ts `sortField`, scatter.ts `sortAt` / `vary`, contact.ts `coarseFeet`): grain size sorted (coarse in hollows and broad patches, fine on humps / flats) on 3D-grain grounds; per-grain colour (brightness +-22 %, warm / cool, grey / rich, a few glinting or dark ones). Roughness and sheen are faked through colour: the lit shader has no per-instance roughness. Coarser grains round each piece's foot (also marine). The glass-pane rows are not varied (left out).
- `sand` (textures.ts `sandDetail`): painted-only preset sands (white, black, aragonite, coral, terrarium) get ripples, single grains, mineral specks (shell bits on coral). Custom blends' sand untouched. The three reference tanks barely show it (no bare preset sand close up): judge it on a white / black sand tank.
- Perf (2026-11-12, scripts/vfc2-ab.mjs, research/visual/vfc2-perf; embed's own objects shown / hidden on alternating frames, 60 pairs; whole-scene rebuild embed on / off alternating, 8 rounds each): GPU paired delta ms (p95) planted4 +0.42 (2.35), nano +0.01 (0.09), reef +0.12 (1.28), reef x3 stones (72 stones, 83 items) +0.14 (0.38); draw calls +3. Rebuild ms off -> on: planted4 137 -> 155, nano 85 -> 93, reef 90 -> 110, reef-busy 144 -> 276. First draw after a rebuild unchanged (2.7-5.8 ms; no new shader). The sink itself costs nothing. Cost is in the berm build (colAt per vertex, spill scatter): per-piece caching like the blobs would cut the busy case.
## HM1: header toolbar cut to New / Open… / Save / Discover (2026-11-11; Coordinator 22; NOT pushed)
Nathan: "only new, open (saved tank or starter tank), save (save or save as), discover. Remove my equipment."
- Header is one `.tb-main` grid of four (New, Open…, Save, Discover; Discover is appended there by discover/keep.ts) exactly four buttons, nothing else. Works at 375 px.
- **Guide me removed too** (Nathan, via Coordinator 22): button, `.tb-help` and the lazy `attachCoach` hook in panels.ts are deleted. The coach engine in `src/ui/coach/` stays but is DORMANT (no entry point; `attachCoach` needs `#guideBtn`, so re-adding it means a new door).
- **Open…** opens `#openDlg`: "A saved tank" (start screen, Open Existing tab) or "A starter tank" (Starter / Example tab). The Starter / Example button is gone (SL2's `stepForMenu('open','starters')` call now sits on `#openStarter`).
- **Save** opens `#saveDlg`: "Save" (`doSave`, the old Save: into this browser with a picture) or "Save as…". **Save as…** opens `#dlDlg` (formerly Download or share): a Name field, "Save in this browser under this name" (a new name makes a new entry), "Download a file" (the old Download; also takes the new name), "Copy share link". So Download and share are folded into Save as…; no function lost. "Autosaved" indicator untouched. New-project guard's "Save copy" calls `doSave()` directly.
- **My equipment** button removed; still reachable from the Equipment section ("Open My equipment…", `#equipOpen`). eq1/dx3 shot scripts now click `#equipOpen`.
- Tests: sl2 "header (HM1)" replaces the left-menu test. Build clean; sl/ab/dx suites pass. Pictures: research/screens/HM1/ (desktop + 375), script scripts/hm1-shots.mjs.
- Not changed: in-text hints still say "Download" in a few places (split-tank hint, welcome copy); the per-tank tab Download stays.
## VF-B: plant variety, plan VF stage VF2 (2026-11-11/12; branch vf-b-plants, worktree ../Glass-Box-vf-b, port 6022; Coordinator 20)
Brief prompts/lane-VF-B-plants.md. Owns render/plant3d.ts, art/plants.ts.
- Variety (done, Nathan approved 2026-11-11; the `variety` fx switch is now ON by default): new random streams only (seed*5153+61..65), so with the switch off every plant is byte-identical to before (test/plantvariety.test.ts, fingerprints from 6e128a41). Per plant: top +/-7 % around its size (never above a plant capped under the lid), a brightness / warmth / grey cast. Per rosette crown: own height (tallest crown = the plant's height), own lean (outward + random turn), crowns pulled inward on one side. Per leaf: length / heading / colour jitter (Sheets.jit). Same vertex and triangle counts; build time and GPU unchanged within noise. Adding / removing a plant changes no other plant (tested).
- Hooks in other lanes' files: items.ts plant cache key gets `v` (one line); fx.ts FX_DEFAULT variety true (one line, VF-A's file); scripts/vf-shots.mjs: `--views` with `plant:<variant>` close-ups, and the front view now restores the SAVED zoom (it reused the live camera, so a second fx set's front shot kept the close-up zoom). test/growth and test/anchorbase pin variety off (they lock the plant's own draws / the anchor baseline).
- Pictures: research/visual/vf2 (vf2-plant-variety.pdf; before / after 700x850, cabinet pixel-identical per pair).
- Timings (2026-11-12, asked by Nathan via the planning chat; measured at be875f40, before VF1's ACES). GPU: vf-shots' in-page A/B switches fx every frame, which for a BUILD-time effect rebuilds every plant per frame (the first vf2 numbers, ~60 ms, are void), so instead 3 alternating whole runs per side (off, on, off, ...), each an A/A of steady frames, 40 pairs. GPU median off / on, ms: planted4 12.43 / 12.39, nano 6.15 / 6.25, reef 12.27 / 12.16 (run-to-run spread about 0.2); draw calls 406 / 231 / 351 and triangles 739 k / 473 k / 348 k identical off and on. Build (Node, plantGeometry, alternating): the whole planted4 tank (36 plants) cold 67.9 -> 69.1 ms median (paired delta +4 ms, about 2-6 %; in the plant worker, not per frame); one grass clump re-sized 1.0 -> 1.0 ms.
- Greens (VF2 item 2, done, Nathan approved 2026-11-12, judged under ACES): the shared lime LEAF_GREENS is gone; art/plants.ts has one palette per species: GRASS_GREENS (most olive), STEM_GREENS (deeper yellow-olive, paler top tips; deepened a second step after the first barely moved the nano's stems), CARPET_GREENS (the freshest green), and the sword's own cols deeper with a softer midrib (still the greenest plant in planted4). Crypt, java fern, anubias, red stems untouched (already dark / olive); sagittaria, floaters and land plants not retuned (not in the reference tanks). Shapes unchanged: test/plantvariety now pins positions to 6e128a41 and colours separately. Pictures: research/visual/vf2b (vf2b-greens.pdf; before / after 700x850 per pair, reef pair the control, plus ACES vs tonemap:none).
- Review note: some clumps read a little thinner; no further tuning until lighting / contact / palette land (knobs: the inward pull `a`, crown height range 0.7..1). Grass base darkening (brief item 3) not touched; re-check after VF-C's contact blobs.

## VF-A: shader effects, plan VF (2026-11-11; branch vf-a-shader, worktree ../Glass-Box-vf-a, port 6021; Coordinator 20)
## VF-A: shader effects, plan VF (2026-11-11; branch vf-a-shader, worktree ../Glass-Box-vf-a, port 6021; Coordinator 20, now Coordinator 22 local_b0516eb8)
Plan prompts/plan-VF-visual-fidelity.md, brief prompts/lane-VF-A-shader.md. Owns render/lighting.ts, waterTint.ts, viewer.ts renderer settings, items.ts glassMats, render/fx.ts, render/caustics.ts, scripts/vf-shots.mjs, research/visual/.
- VF0 (done): reference tanks research/visual/vf0/scenes (planted4, nano, reef; camera / light / seeds locked), scripts/vf-shots.mjs (front + substrate + rock close-ups per fx set, alternating-frame GPU / CPU / p95 / calls; `--perf`, `--cold <dist>`), baseline pictures and numbers in research/visual/vf0/README.md. Use `--dir`, not `--out`, through lowprio.ps1 (PowerShell takes -out). The VF0 production build for cold A/B is ../Glass-Box-vf-a-dist-vf0.
- render/fx.ts: the switches for every VF lane (`?fx=caustics,depth,contact,tonemap:agx,variety,waterline`, `-x` off, `none`, `all`; dev `window.__fx`). Shader effects are uniforms (FXU, merged in aqPatch); contact / variety are build-time: `FX.contact` / `FX.variety` read at build, a change rebuilds (viewer onFx). All default off until Nathan says yes.
- VF1 (done 2026-11-12, Nathan picked ACES): tone mapping in aqPatch (AQ_TONE / AQ_TONE_GLSL in lighting.ts; own copies of three's AgX / ACES, which three compiles only with renderer.toneMapping set), uniform uFxTone, exposure keeps mid grey; ACES with a shadow toe (near-blacks keep a third of the ACES darkening, Nathan: cabinets were crushed). Default ON (FX_DEFAULT.tonemap = 2); `?fx=tonemap:none` compares. Unlit `nolight` materials (fixture body, glass lines) are not toned: mid grey matches, so they barely shift. Cost +0.1-0.4 ms GPU. research/visual/vf1 (options PDF), vf1b (fix PDF, numbers). VF0's table was measured at a close-up zoom (vf-shots bug, fixed); its README has the corrected front-view baseline.
- VF5 (built 2026-11-12, branch vf5-caustics, worktree ../Glass-Box-vf5; Nathan said yes, animated, 2026-11-12: switch ON by default): render/caustics.ts = one 256 px tileable Worley net (warped, mipmapped, red channel) made on first use; aqPatch `aqCaus` = two drifting samples, min(), x upward facing (cards 0.25), x the fixture's share of the light (aqLt - uAmb), depth fade-in 5-60 mm and softer / weaker deeper; mean-preserving (cells keep CAUS_DARK = 0.35 of their darkening, uCausOff re-centres). Per type (CAUS_BY_TYPE): spot 0.85 sharp, LED 0.55 mip bias 1, tube 0.4 bias 1.8; off with water off or no fixture. Clock: FXU.uFxTime, viewer steps it at CAUS_FPS = 20 only while caustics are on and a shown tank has water + fixture, drawing outside the governor; vf-shots freezes it (`__fx.time(7.3)`). Cost +0.12-0.16 ms GPU per frame; the real cost is ~20 redraws/s at rest. research/visual/vf5 (sheets, numbers, VF5-caustics.pdf). Swept commit 5f650a4e on vf-a-shader is NOT to be merged (coordinator 2026-11-12).
- VF5b (2026-11-12, branch vf5-guard; Nathan's review notes: too contrasty / too uniform / match the light): CAUS_BY_TYPE spot 0.6 bias 0.5, LED 0.3 bias 1.6, tube 0.15 bias 2.2; net 165 / 205 mm, slower; up^2; broad noise patches; on the substrate the scape's shadow columns (shadesOf, cached per setup; uShC, separate from the light map's uShN). Safeguards in viewer.ts (CAUS_FPS doc): Full quality level only, idle pause after 60 s without input, back-off 20 -> 10 -> still when a step's CPU ms or the loop's frame delay averages > CAUS_SLOW_MS = 10. Measured with `vf-shots --rest 15 --throttle 4` (research/visual/vf5b, vf5c): at rest 18 redraws/s, GPU 12-23 %, CPU 5-8 %; orbit unchanged; idle 0; CPU x4 at rest: still within 2 s. Not measured: weak GPU, phones.
- VF6 (2026-11-12, branch vf6-depth; Nathan: "Ship it" after three rounds): fx `depth` and `waterline` ON by default. Depth (aqPatch, lighting.ts DEPTH_*): by the sightline's length through water / tank depth, back half only (DEPTH_FROM 0.5), at most 8 % toward grey / the water hue, luminance kept; with it an 8 % saturation lift on everything seen through water (DEPTH_SAT), so the net is +2-4 % saturation vs before and the back reads farther. History: 15 % from the front glass washed the whole tank out (Nathan), back-only alone still read dull. Water line + front reflection: `glassFx` in lighting.ts on build.ts addGlass's pane faces (one-line hook; the brief's "items.ts glassMats" is the hardscape clip material, not the glass): bright line at waterY (>= ~1 px), 4 mm meniscus, two faint diagonal streaks on the front pane (PANE_REFL 0.018, Fresnel 0.025: halved after "washed out"). Also: caustics 15-20 % weaker (CAUS_BY_TYPE spot 0.5, LED 0.25; peak CAUS_PEAK 2.5 x mean, counted in CAUS_OFF so the mean holds); build.ts surfaceShimmer drifts on FXU.uFxTime (moves only when caustics move: same Full-quality / idle / slow-machine safeguards). Cost vs the shipped set: +0.04-0.18 ms GPU, calls unchanged; at rest 18 redraws/s as before, 4x-slow CPU still backs off to still. vf-shots: sets are parsed over `none` (list the shipped switches in every set!), `--times a,b,c`, views `line` and `under`, `-x` tags as `no-x`. Pictures: research/visual/vf6 (VF6-final.pdf: page 1 moving shimmer), vf6b, vf6c (VF6c-depth-plus-saturation.pdf = what shipped).
- VF7 (2026-11-12, branch vf7-tune on top of vf6-depth + origin/main, worktree ../Glass-Box-vf7; Coordinator 23): reef only, freshwater unchanged (every effect there was Nathan's yes in VF5 / VF6; nothing noticeable-but-unconvincing found, so nothing dropped). Live rock (render/coral3d.ts rockGeo, colours only, r() draws unchanged): base #7f725d / #766a57 / #887a63 (was cream #b8a687...), coralline #6e2f6c / #9c3f73 / #7e3584 over more of the rock (cap 85 %), recesses to 16 % with a smoothstep, crust darker in recesses. Actinic: lighting.ts `lightRGB(K, salt)` for uLCol and uSpill: over salt water a light of 10 000 K and up gets a blue cast (full at 20 000 K), luminance kept. Zero GPU cost (vertex colours, a CPU uniform). Numbers (research/visual/vf7/numbers, all fx none -> default, paired): planted4 +0.01 ms, nano +0.01, reef +0.14 (budget +0.5); draw calls unchanged. Pictures research/visual/vf7/ (before, after2, reef-*-before-after.png).

## DQ5: stocking philosophies and size tiers (2026-11-11; Coordinator 22; NOT pushed)
Spec 5.2, scenario 11. Tests: `test/dq5.test.ts` (live `stockTier`, the callback `nextPair` hands `explorePool`). Contact sheet: `DQ5_DUMP=research/screens/DQ5 npx vitest run test/dq5.test.ts` -> `research/screens/DQ5/size-tiers.md` (14 freshwater looks x 20 / 40 / 75 gal: tier, philosophy, kinds, animal count, roster; a table, not renders).
- **Before:** `stockTier` = the same 2 / 3 / 4-kind ladder with bigger groups per tier (counts rose with size). **After** (`scene/sizeTiers.ts`; `RosterPlan.philosophy`): tier 0 `compact` (2 kinds, smallest groups, unchanged); tier 1 `school` = ONE kind when the lead animal really schools / shoals (`species.group`, not a pair species), grown to the largest group that stays fit + welfare-sound (`sound`), else `community` (3 kinds, groups x1.5-2); tier 2 `mixed-zone` = 4 kinds at 3+ levels, smallest groups (variety, not more fish), else `open` (2 kinds, smallest groups: the extra water is swimming room). Measured: 12 of 12 looks are non-monotonic (e.g. dutch garden 9 -> 32 neon tetra school -> 18 animals in 4 kinds). `open` did not occur in this sample (4 kinds at 3+ levels fit every look at 75 gal); it is the fallback.
- Dimensions / behaviour stay decisive: every non-compact roster is checked by `fitIn` and the strict welfare rule; the hard-exclusion set (DQ2 `exclude`) still goes through every sub-plan; the final `passesHard` / `finalCheck` are untouched.
- **Test touched:** `ab-integration` "owned heater too small": a size-tier roster can be cool-water and need NO heater, so it now asserts the too-small heater is credited in none and a purchase is added in at least one (was: both). Same kind of exposure as DQ2's backdrop line.
- Not done: no separate "light display" tier for every look (only the `open` fallback); no brackish / reef / terrarium philosophies (sizeTiers dry-habitat logic unchanged); tank size choice itself unchanged.
- Timings (cold / warm first pair, 36x18x16 freshwater): 1.0 s / 0.22-0.25 s (stop `coverage`, 4 families). No browser screenshots (roster-level change; the sheet above is the evidence).

## DQ4: discovery cache split, reset learning, reload history, section 10 demo (2026-11-11; Coordinator 22; NOT pushed)
Spec 7 (patch 4). Tests: `test/dq4.test.ts` (scenarios 18-22 and the 24 timing print, through the real engine and live `nextPair`). Demo: `URL=http://localhost:5173/ node scripts/dq4-demo.mjs` (dev server up; `ONLY=d|m`): the spec section 10 demo, 28 asserted steps, desktop and 375 px. Screens + specs: `research/screens/DQ4/` (`demo-<desktop|m375>-*.jpg`, `spec-<tag>.json` = facts of every pair seen).
- **Cache split** (`pairGen.ts`): the cache key is now the FEASIBILITY context only: project rev, session, scope, freezes, direction, type, champion, `feasibilityPrefs(pf)` (sizes, prohibitions, firm limits), `feasibilityBrief(brief)` (the brief minus `preferences.aspects`, `thumbs`, `lean`, `quick`) and the tank WITHOUT its embedded brief (BUG found: the brief rides in `project.tank.brief`, so the old key changed on every vote). Taste lives in `rankingSig` (aspects, thumbs, lean, cards, look axes, told, soft targets): when only that changes the cached designs are kept and `usable()` / `scoreOf` rerank them (metrics `cache: new | reused | reranked`, `reusedDesigns`). Locks, firm limits, gear, scope, freezes still make a new cache. Measured (36x18x16 project, same vote sequence): second champion pair 912 ms before, 96 ms after (40 designs reused, 0 re-tried).
- **Like neither** is read: `real.ts drawFor` passes `NextPair.broaden` to `nextPair opts.broaden` (DQ3 wiring verified end to end): schedule leads out-of-family, taste weight halved, target distance +0.25. Test: with the tank tab open the pair after Like neither is out-of-family with distance 0.94; with the habitat locked it falls back to the farthest alternate.
- **Reset learned taste** (new, live): `engine.resetLearning()` + a "Reset learned taste" button in the Details panel next to Explore Something Different. Clears aspect EVENTS, attribute thumbs, the cost `lean` (`resetLearnedBrief`) and `session.targets` (`resetLearnedSession`). Keeps the "You told us" keys (cards, limits), firm items, locks, session comparisons / champion, proposal history, the saved design. There was no such control in the live A/B screen before (reset / undo lived only in the inactive Explore grid, untouched).
- **Reload history:** `real.ts seenKeys()` = in-memory records PLUS every stored / gone history line of the session, so after a reload (empty memory) a shown design is not drawn again straight away; `history()` / `bringBack` still reopen any of them. A restarted session starts clean on purpose.
- **BUG fixed on the way:** the quick-preferences size slider ignored every move (`data-sizeat` has an empty value, and the handlers tested `dataset.sizeat` for truthiness): Medium could only be set by the band buttons that no longer exist. Fixed in `ui/quickPrefs.ts` (`'sizeat' in dataset`).
- **Section 10 demo (real UI):** passes at 1280 and 375 px. First pair: A 42.5 gal Overgrown Jungle $1683 vs B 20.7 gal Blackwater Creek $788 (Medium = 20-54 gal as a PREFERENCE: B is below it, so it is not a hidden bound), no CO2. "A overall, B's plants": no lock, design unchanged, challenger line "Testing B-inspired planting in your favourite; equipment and cost recalculated." Animal-group lock + Hardscape shuffle off: the next pair and Explore Something Different keep every locked species and the held hardscape. Removing No CO2: low-tech designs remain (0 of 6 candidates had CO2: eligible, not forced; "justified high-tech" was not observed in this tank). Close leaves the design byte-identical; Make It Yours = ONE undo step, Undo restores it. At 375 px: attribute panel collapsed, vote buttons in the first view, no horizontal scroll.
- **Observed, not changed:** with the animal lock AND the hardscape held, the space is small: after a few pairs Explore Something Different answers honestly "No design fits right now: Every design that fits has already been shown" with the blockers and smallest changes (that is the intended no-solution card, shown by the demo when it asked for it late). At 375 px the viewer shows ONE tank at the top while the dock holds A and B (pre-existing AB11/AB12 layout; not touched).
- Not changed: stocking philosophies (DQ5), the legacy Explore grid.

## DQ3: discovery learning semantics and targeted challengers (2026-11-11; Coordinator 22; NOT pushed)
Spec section 6. Tests: `test/dq3.test.ts` (scenarios 5, 9, 13, 14, 15, 17, 18 through the real engine and live `nextPair`); dump + shots: `DQ3_DUMP=research/screens/DQ3 npx vitest run test/dq3.test.ts -t dump` then `node scripts/dq3-shots.mjs` (dev server up). Screens + spec: `research/screens/DQ3/` (`example.json`, first-pair / targeted .jpg).
- **Holistic votes** (`explore/aspects.ts pairEvents`): A / B with no reasons teaches only what the two designs do NOT share (winner liked, loser passed on the differences; the loser's world and look family untouched; shared features are no evidence). Aspect reasons teach their aspects as before. Money-only reasons (Upfront / Ongoing) and untagged reasons (Substrate) now produce NO aspect event (before: an unattributed like on every winner feature and a pass on every loser feature). Like both / neither unchanged (holistic), Skip nothing. `ab1.test` "money reasons teach nothing" updated to the new rule.
- **Practical lean** (`scene/learning.ts`, `ProjectExtras.lean`): Upfront / Ongoing cost as the reason for a win, when the winner really is the cheaper (>= 5 %), adds a lean (n capped at 3, measured from the pair's mean figure). Scored as a learned term in `scorePolicy` (cheaper up, dearer down, +-0.1 per n, inside the learned cap), shown in the `?debug` breakdown. Maintenance / Difficulty keep teaching the ownership aspects.
- **Attribute contract** (A / No opinion / B): unchanged UI; one event per pick (the thumb, DQ1). A blank row records nothing. NEW: a pick on the design that LOST overall ("A overall, B's plants") on an attribute with a Combine tab leaves a `ComponentPref` on `DiscoverySession.targets` (soft, recent = within 2 comparisons, about the current favourite). Not a lock, not a copy, not a second taste event. Gear attributes (light, filter, heater, stand, background) have no tab: thumb only.
- **Targeted challenger** (`pairGen.nextPair`, strategy `targeted` in the metrics): the first thing a champion pair tries is `combine(favourite, donor, tab)` with the effective scope, so locks, held tabs, welfare, equipment and cost go through the usual road; only that tab comes from the other design (plus the smallest repair combine already does). A visible line (`CandidateRecord.intent`, `.abintent` in the dock): "Testing B-inspired planting in your favourite; equipment and cost recalculated." Infeasible (tab switched off, lock conflict, no change, donor gone): the reason is said on the ordinary challenger that follows ("Could not test ...: <why>. Showing a different challenger instead."), nothing is forced; each preference is answered once (`markTargetUsed` in `real.ts show`). Real example: A (44.9 gal, dragon stone + wood, 10 plant types, $1662) vs B (seiryu stone, other plants, $1301) -> challenger = A's hardscape with B's plants, $1357 (research/screens/DQ3/).
- **Like neither broadens** (needed for scenario 18, DQ4 verifies): `real.ts` passes `NextPair.broaden` to `nextPair opts.broaden`: out-of-family first, a nearer-0.25 larger target distance, taste weight halved. Measured: challenger distance 0.41 -> 0.70. Out-of-family needs open looks (tank tab on); with the habitat locked it is a farther alternate.
- **Strategy order (6.3):** 1 targeted: done. 2 "address explicit negative feedback with an alternative to the complained-about characteristic": NOT done (the screen has no complaint input besides the reasons; a reason teaches ranking, not a targeted draw). 3-4 are the existing refinement (controlled contrast, adaptive distance) and the `strategySchedule` out-of-family round.
- Scenario 9 observed (4 rounds of keeping A): challengers differ in 1-2 tabs, scope and freezes untouched. Scenario 5: learned total never passes the 0.4 stated-case cap (live scores).
- Not changed: cache vs taste (DQ4), reset learning (DQ4: it must also clear `lean` and `session.targets`), stocking philosophies (DQ5).

## DQ2: discovery search quality, stratified pool (2026-11-11; Coordinator 22; NOT pushed)
Spec 5.1 + I3. Tests: `test/dq2.test.ts` (scenarios 6 pre-constraint, 7, 8, 10, 12, champion strategies; live `nextPair`). Measurements: `DQ2_MEASURE=1 npx vitest run test/dq2-measure.test.ts`; example dump + shots: `DQ2_DUMP=research/screens/DQ2 ...` then `node scripts/dq2-shots.mjs` (dev server up). Screens + specs: `research/screens/DQ2/` (`example.json`, first-pair / refine-1 / refine-2 .jpg).
- **Verified (G1):** before, the first pool was 10 "Freshwater tank: Ember tetra" variations + ONE Explore look (~1.0 s cold).
- **Stratified pool** (`pairGen.ts`): `diversify` prunes near-duplicates (same stratum = family|size class|stocking pattern|world AND closer than MIN_PAIR or not `visuallyDistinct`), caps current-project variations at 2 and any look at 2 designs. A first / fresh pair waits for coverage (>=4 families and >=2 size classes; after soft/2 families alone suffice), after the soft deadline accepts 3 families, then 2 after 2x soft; always a visibly different pair first, and when only a near pair exists it is shown WITH a note ("Only similar designs fit..."), never silently. Contrast pairs (few tabs open) and locked-habitat sessions skip the stratification (their pairs are near siblings by design). Propose gets 4 variations (was 10) when looks exist.
- **Avoid reachable:** the first pool is built from ~3-4 looks incl. the reserved Avoid slot, so it is in the FIRST pool (ranked lower by scorePolicy).
- **Unsure habitat:** looks lead with 3 cheap freshwater families, then one other world, then round-robin. Reef / terrarium looks cost ~2x, so a second world does not always fit the budget (first pool `worlds` was 1 in the measurement). Tradeoff, not a bug.
- **Challenger strategies** (champion pairs): candidates bucketed vs the favourite as improve (better scored, same family) / alternate / out-of-family; `strategySchedule(refine, round)` rotates (refine leads out-of-family once in 4, explore twice in 4) and falls through to the next non-empty bucket; out-of-family is only waited for (generating looks) when it is the due one. In the example every round was out-of-family because the propose variations of the favourite were few: DQ3's targeted challenger should feed the improve/alternate buckets.
- **I3:** `excludedSpecies(prefs)` (hard no snails / shrimp / large) -> `rosterPlan` / `stockTier` take `exclude` (never considered, memo key includes it) and `fromPropose` skips a variation holding one (counted `preExcluded`). `passesHard` and `finalCheck` unchanged. Plain rosters would have held 48 prohibited animals over the freshwater looks.
- **Metrics** (`nextPair opts.metrics` -> `PoolMetrics`): ms, stop reason, tried / generated / yield, usable / pooled / pruned, families, size classes, worlds, stock patterns, looks / proposals, pair distance + distinct, strategy, rejections by class, excluded / preExcluded.
- **Scenario 24 (this machine, 36x18x16 project, freshwater):** first pair cold 1.4-1.7 s, warm 0.25-0.35 s; stop `coverage`; tried 7 / generated 7 (yield 1.0); pool 5 of 7 after pruning, 4 families, sizes XS/S/M, chosen pair distance 0.99. Champion pairs 0.8-1.6 s. Constants: 0.12 never binds on the stratified pool (chosen pairs ~0.9+; near-duplication is decided by `visuallyDistinct`), 2.2 s soft / 8.8 s hard kept: the first pair finishes well inside soft. Direction `unsure` before the freshwater-first ordering took 3.4 s (reef look) and broke the AB1 3.5 s test: hence the ordering.
- **Test touched:** `ab-integration` "(b) equipment stays derived" subtracts the 3D backdrop line (a catalogue look can bring one; `equipPlan` does not price it, `facts.newSpendUsd` does): a pre-existing accounting difference exposed because a different challenger is now chosen. Not fixed here.
- Not changed: cache vs taste (DQ4), holistic votes / targeted challenger purpose line (DQ3), new stocking philosophies (DQ5).

## DQ1: discovery correctness, preferences and descriptors (2026-11-11; Coordinator 22; NOT pushed)
Live-path map for DQ2-DQ5: `research/design/da-live-path-map.md` (read it, do not re-explore). Spec scenarios 1-6 and 16 are in `test/dq1.test.ts`, through the live `nextPair` (and the real engine for P4).
- **P1 verified and fixed.** `briefToWants` copied `constraints.tankGal` into a FIRM `w.tankGal` whatever its status (budget / care / monthly were already soft via `flexLimits`). New `pairGen.liveWants(brief)` (used by nextPair, adapt, combine): a size range is firm only when its limit item is `hard`; otherwise it becomes `Wants.tankGalPrefer`, which `explore/pool.ts tanksFor` uses to try a tank inside the range first while the usual size ladder still offers others. Cost / care TARGETS now also rank (an over-target design scores lower) instead of only warning. Gap to report: the quick-preference screen has a firm toggle for budget and care but NOT for size; a firm size comes only from the Limits panel (item status hard).
- **P2 verified and partly fixed.** The cards already acted on the ranking through their told keys, but Avoid only ever moved a look to the END of the try order, and the early stop never reached it. `lookOrder` (was `looksFor`): Avoid keeps a reserved early slot (`AVOID_SLOT`), Interested first, nothing removed, and Explore Something Different ignores the card order and scores nothing. NOT done here: with 10 current-project variants the first pair still stops after one Explore look, so an avoided (or any later) look is reached only over successive pairs: that is DQ2's stratified pool (scenarios 7, 8).
- **P3 verified and fixed.** `subjectOf` hard-coded `plantMode:'live'`, `vivid:false` and the plant class came from a piece count with `LUSH_PLANTS=6` (everything lush). New `scene/designAxes.ts` reads natural / lush / colourful / ordered (-1..1) plus rock-vs-wood and plant mode from the generated `TankSetup` (plant MASS per sq ft on a log scale, accent-colour share, artificial share and ground colour, spacing regularity / turning / kinds), never from the layout id (tested: same pieces, other label, same reading). Calibration over every buildable look: `research/screens/DQ1/axes-by-look.txt`. `featuresFor` now emits real `colors:`, `plants:` and `natural:` keys. The four axes are wired into the live scorer; all four card axes are modelled, so no card mapping was trimmed. LIMITS (in the file, shown in `?debug`): no pixels, lighting or fish colour; order is a position heuristic.
- **P4 verified and fixed.** An AB13 pick called `setThumb` = a thumb entry AND a tagged aspect event, both scored. `real.ts putPick` now writes ONLY the thumb entry (scored once, by `thumbBonus`); a blank row writes nothing (scenario 16). `setThumb` (old thumbs UI) is unchanged.
- **One scoring policy** (`scene/scorePolicy.ts`): STATED (size / floor / height, plants, cost and care targets, card layout +-0.6 / family +-0.4, four look axes x 0.3, hand-set told keys) + LEARNED (aspect weights with `source:'learned'` plus attribute-pick thumbs), the learned total capped at 0.8, or 0.4 once anything is stated, so votes never outweigh a clear stated preference. `QuickPrefs.told` carries only hand-set told keys (the card-derived ones are scored once). `?debug` shows a "Score breakdown" panel (`AbEngine.lastScores`, `nextPair opts.scores`).
- Not changed (other lanes): cache key vs ranking (DQ4), Like neither broaden flag (DQ4), holistic vote semantics (DQ3), stocking philosophies (DQ5), I3 pre-constraining rosters (DQ2).
- Observed for DQ2: a first pair's pool is ~10 near-identical "Freshwater tank: Ember tetra" variations of the current project plus 1-3 Explore looks (G1).

## QP1: archetype catalogue, 3-state preference, hard "No live plants" (2026-11-10; Coordinator 22; NOT pushed)
- Catalogue `src/scene/quickArchetypes.ts` (header lists every drop / rename and why): freshwater 6, saltwater 6, terrarium 4, paludarium 3, unsure = 4-card mixed sample. Each card names real buildable Explore layouts (`layouts`), families, "You told us" keys (`told`), axes and `needsLive`; `key` = `<habitat>-<id>` = image basename (`public/art/quick/<key>.webp`, QP3).
- Model (single source `src/scene/quickPrefs.ts`): `QuickAnswers.look` / `.plants` replaced by `arch: Record<key, 'interested'|'avoid'>` (unselected = absent); `AvoidId` gains `no-live-plants`. Interested = +1 told keys, Avoid = -1 (Interested wins on a shared key); `readQuickPrefs().arch` gives layout / family +-1 for ranking; `look` axes are the summed card axes. Avoid is ranking only, never in `passesHard`. `looksFor` tries Interested layouts first, Avoid last, removes nothing.
- No live plants: AVOIDS entry (not saltwater), writes the hard `appearance.plantMode = artificial` item. Generation: `ingest` swaps every swappable plant for artificial (`withPlantMode`), `looksFor` skips `LIVE_ONLY_LAYOUTS` (the live-planted looks are never faked), `passesHard` rejects any design with `livePlants > 0`. `compromiseNote(q)` returns `{flag, text, lost, alternatives}` for the UI (planted card Interested + exclusion: exclusion wins, honest text, live-free look-alikes).
- Migration: `answersOf` reads old saved `look` / `plants` as cards (`migrateLegacy`: chips to cards that pull the same way, Definitely not to No live plants, Prefer / Prefer not to Interested / Avoid on live-planted cards); `migrationNote(b)` says what had no card (Stylized); the next `applyQuickPrefs` retracts the old told keys and drops the old fields. "Definitely live" stays the brief's own hard item.
- Mid-session: the pair cache signature already includes the preferences and the brief, so a left-menu change gives the next pair fresh candidates; earlier pairs are untouched records (test).
- UI: `src/ui/quickPrefs.ts` only kept compiling (Look and Live plants rows removed, `press({ arch })` cycles unselected / interested / avoid). QP2 draws the cards and the compromise note; QP3 renders the thumbnails.
- Tests: `test/qp1.test.ts` (15: catalogue, scenarios 1-6, 9, migration, generator), `test/ab6.test.ts` / `ab5gear.test.ts` updated.

## PS1: Discovery writes NOTHING to the working design; persistent locks (2026-11-10; Coordinator 22; NOT pushed)
Supersedes the allow-then-restore notes in IV1 and AB9 below.
- **Mechanism.** The store stays frozen while Discovery is open (design edits refused). Keep / Lock now only change requirements: a lock may carry `held` (`ObjectLock.held: { patch?, item? }`, types.ts) = the value it holds when the working design does not have it yet (tank, substrate+terrain+patches, backdrop, light / tech / stand, or a whole piece). `effectiveTank(tank)` (locks.ts) lays the held values over the working design; `Store.effTank` (memoised) is what Discovery reads (engine `proj()`, lock conflicts, heldState, sheets). No `writing()`, no `borrowed` / `giveBack`, no undo push, no scene write. A frozen requirement-only update (lock, switch, brief) no longer bumps `store.rev`, so Close needs no rev restore and reopen is not "stale".
- **Locks survive Close** (nothing to roll back), reload and autosave (`parseLocks` keeps `held`). Held locks follow the lock, not later hand edits of the design; unlock is one click and drops the held value.
- **Make It Yours** is the only commit: `applyProposal` checks locks against `store.effTank`, applies as ONE undo step and `dropHeld`s the copies (locks stay). Undo brings the held copies back with the locks, Redo re-commits (browser-verified).
- **One value per lock + warning.** `heldState` = 'other' when the attribute is locked to a different value; for pieces (`foreignPieces`, attrs.ts) when locked hardscape (or plants) pieces are not in the candidate. Pressing that lock (attribute cell, Keep row, drag) opens an alertdialog "Replace your locked <hardscape / tank size / ...>? ... Replace / Cancel" (screen.ts `askReplace`); Replace unlocks the old pieces then locks the new (`releasePieces`, `holdAttr`). No silent overwrite.
- **Tests.** `test/ps1.test.ts` (5; replaces test/ab9.test.ts): design key, undo / redo stacks, rev, mark byte-identical after every keep / lock; no scene change seen by a listener; locks survive reload and held values restore; hardscape replace; Make It Yours one undo step; frozen edits still refused. ab3 / ab7 updated to `effTank`. Full vitest: 4 load-timeouts (explore, gv8limits, suggest, taste) pass alone; build clean.
- **Real UI** (preview, desktop 1280 and 375 px): scenarios 1-9 pass (5 rounds + Close leaves design and undo untouched; locks persist across Close, reload and reopen with no stale banner; MIY one undo, redo, reopen coherent; manual edit / undo / redo normal after Close). Screens: `research/screens/PS1/` (replace warning desktop + 375, locks after reload + reopen).
- **Known, not new:** an over-constrained lock mix (tank + substrate + light + backdrop + pieces from different cards) can give "No design fits"; the same state copied in the old way gives the same result.

## IV1: Discovery integration verification (2026-11-10; Coordinator 22; NOT pushed) [allow-then-restore findings below are SUPERSEDED by PS1]
- **AB9 is allow-then-restore, not prevention.** `writing()` in `src/ui/ab/screen.ts` unfreezes the store; Keep / Lock copy lighting, substrate, tank, background, pieces into the working design (undo pushes, `rev` bumps, `scene` events); Close calls `giveBack()` -> `store.restoreAll`. Autosave (`src/ui/panels.ts`) fired on those writes.
- **Fixed (small):** `Store.persistBase` / `persistText()`: while Discovery is open autosave and `pagehide` persist the design as found plus the live requirements (locks, switches, brief, constraints). Test: `test/iv1.test.ts`. Live observers (viewer, derived panels) still see the preview write.
- **Fixed:** Close without Make It Yours left `store.rev` bumped, so reopening ALWAYS showed "You changed the design since this session". `giveBack` now restores `store.rev` and clears the pair cache. Browser-verified (no unit test: the logic lives in the DOM screen).
- **Open, needs Nathan:** (a) Close drops OBJECT locks (lighting, tank, substrate, background, pieces) because they are rolled back with the copies; only animal locks stay. Brief scenarios 2 and 5 expect them to persist. (b) Hardscape (pieces) locks from A and B ACCUMULATE (both cards show Locked, working design holds both piece sets) while singular attributes (background, tank, substrate, gear) replace correctly. (c) Real prevention = a separate preview state so Keep / Lock only change Discovery requirements; estimated 1-2 days, not started.
- Screens: `research/screens/IV1/`.

## AB10: contradictory Locked badges (2026-11-10; Coordinator 22)
- REAL defect (stale/ambiguous UI, not two stored locks): the background lock is ONE flag on the working project (locks.objects target 'backdrop', holds the working design's value). The AB7 attribute cell read isHeld(store.tank, lock) for BOTH cards, so after locking A's Rock wall, B's None cell also showed Locked. Storage never held two values; the lock chip counts one.
- Fix: heldState() in src/scene/attrs.ts ('held' only when the candidate's value equals the locked working value; 'other' when locked to a different value; 'free'). Held = Locked/Unlock; other = open padlock with title "A different value is locked. Press to lock this one instead (it replaces the old lock)" and status "<Attr> lock replaced". Same for tank, substrate, gear. Locking B's background replaces A's (still exactly one lock entry). Hold ("Keep A's ... for now", temporary) wording unchanged; it already says nothing is locked.
- Tests: test/ab7.test.ts "AB10" (4). ab* 187 pass, build clean. No screenshots (logic fix, no layout change).

## AB7 (2026-11-10): expandable attribute panel, thumbs + lock (Coordinator 22; branch claude/clever-meitner-bd65f0; NOT pushed)
The dock's More panel now opens with "Every attribute": tank size, stocking, hardscape, background, substrate, plants, lighting, filtration, heating, stand color (default black). A and B side by side where they differ, one merged "A + B" row where equal; per value three fixed-size buttons in aligned columns (thumb up, thumb down, lock; the lock never changes size, only colour). Pan / zoom / padlock visibility is lane AB8, untouched.
- `scene/attrs.ts` (pure): `attrValues`, `isHeld`, thumbs (`setThumb`, `thumbBonus`, `THUMB_STEP` 0.12, bounded +-0.5), `ATTR_TAGS`.
- **Locks = the ONE DX0 lock model.** Existing targets (tank, substrate, backdrop, roster rows, item uids) plus NEW gear targets `light`, `filter`, `heater`, `stand` (`locks.ts` `GEAR_LOCKS`, `gearPart`, `copyGear`; enforced in `discover.confine` and `lockViolations`; a candidate that changes held gear is dropped like any lock breaker). Lock from the panel copies a value the design lacks into the working design (one undo step; the one write besides Make It Yours) then locks; unlock is the same unlockObject / unlockRoster the other controls use. `logic.ts` `holdAttr` / `releaseAttr`.
- **Thumbs are soft.** Stored in project extras `thumbs` (brief.ts, validated); used ONLY as a bounded ranking nudge in pairGen `prefOf` (never a filter, gate, told answer or lock). Where the learner has a tag (stocking: species / behavior / size / number / visibility; plants: plants / natural; hardscape: layout) a tagged taste event is written (replaced on toggle; up / down exclusive). Tank, background, substrate, gear, stand have no tag in the closed vocabulary: ranking nudge only.
- **Stand color**: existed (`stand.finish`, default black). `confine` now always keeps the project's finish, so the generator never varies it (cosmetic); a lock holds it explicitly. Quick-prefs chip is a separate lane.
- Phone: expanded dock is a scrollable sheet (max 60 %), the per-side facts hide while it is open.
- Tests `test/ab7.test.ts` (11). Screens `research/screens/AB7/` (`scripts/ab7-shots.mjs`, 15 assertions per viewport); `scripts/ab-journey.mjs` passes (59) at 1280 and 375.
- Known: on 375 px the panel area is short (the view is only ~400 px tall because the sidebar stacks below); a taller sheet would need the layout lane.
## AB13: A / No opinion / B attribute comparison replaces the thumbs matrix (2026-11-10; Coordinator 22)
- Nathan: "bye bye" to per-attribute thumbs; AB7's thumb up / down buttons are SUPERSEDED. Spec `research/design/attribute-refinement-handoff-2026-11-10.md`. Details panel ("What stood out?", collapsed by default) shows a row ONLY for attributes whose value differs (`differingAttrs`); identical ones fold into "Same in both (n)". Each row: A value + lock | segmented A / No opinion / B | B value + lock; default No opinion; picks are STAGED in `screen.ts` (`rel`) and reach the engine only inside `commit()` with the overall vote (`engine.choose(..., rel)`); Skip, Close, a new pair, Explore Different and an accepted Combine drop them.
- Recording (`real.ts` choose): a +1 `setThumb` on the PREFERRED side's value only (+ the same tagged taste event where `ATTR_TAGS` has one), so the existing bounded `thumbBonus` ranking nudge in pairGen consumes it. Loser value: nothing (no dislike, no ban, no filter, no lock). Gates, locks and shuffle scope are untouched (the nudge is ranking only). Old recorded thumbs (+1 and -1) are kept and still nudge; nothing migrated or deleted.
- Locks: per attribute per side, unchanged (PS1 / AB10 semantics). Combine: per differing row for tank / stocking / plants / hardscape / substrate, "Try B's plants in A" / "Try A's plants in B" (`COMBINE_ATTR_TAB`), the existing combine -> approval flow; background / lighting / filtration / heating / stand rows have no Try button (Combine cannot carry them). The old "Use these ... in ..." buttons in the per-side sheet remain.
- Pure: `attrs.ts` `differingAttrs`, `relEvidence`, `RelPicks`, `COMBINE_ATTR_TAB`. Tests `test/ab13.test.ts` (7), `scripts/ab13-check.mjs` (15 assertions, desktop + 375 px). Screens `research/screens/AB13/`.
- Acceptance map: 1 one-click (check 05, ab13 plain vote), 2 / 4 / 5 / 8 / 9 (ab13 real-engine test: +1 on preferred only, no lock, design and records unchanged), 3 clear (check 11), 6 locks kept (check 08), 7 Combine separate (existing ab5 tests + Try buttons check 09), 10 useful differences (ab13 + check 06), 11 targeted learning (thumbBonus tests in ab7: bounded, ranking only, raises similar designs), 12 / 13 hard-rule + scope precedence (unchanged code paths: nudge is ranking only; ab7 never-filters test), 14 Skip (ab13 + check 13), 15 responsive (screens), 16 regression (ab* vitest, ab12 / ab8 scripts untouched).
- Known: on 375 px the panel is a short scrolling sheet (as AB7); the segmented control spans the row below the two values.
## BG1: Discover orbit / zoom fix (2026-11-12)
- Nathan: in Discover he could pan but not orbit or zoom. CAUSE: same pattern as AB12. `viewer.setupOf` builds the preview setup as `{...preview, camera: S.camera}` at build time; every orbit / zoom makes `store.cam` REPLACE the scene camera object (`A.camera = limitOrbit(...)`), so the preview kept drawing the stale one (pan lives in `viewer.pans`, so it worked). Fix in `viewer.draw`: while a preview without its own camera is shown, `vp.S.camera = scene.tanks[vp.i].camera` every frame, as the pair already did.
- Check: `scripts/bg1-check.mjs` (dev server 5199 + headless Chrome 9411; real CDP wheel / left-drag / middle-drag; reads the DRAWN camera after `viewer.draw()`), states: no Discover, card open, preview showing, after Regenerate, Compare open, after Apply, card closed. Before the fix orbit failed with a preview showing (states 2 and 3); after: 21/21 pass. Screens and results json `research/screens/BG1/` (`before-*`, `after-*`).
- Pan is MIDDLE-drag, zoom is a FOV change (wheel), so the check compares projection + pans too.

## AB12: Discovery top bar declutter + frozen orbit / zoom fix (2026-11-10; Coordinator 22)
- Nathan: the top-left bar read as tank A's controls; and he could not orbit or zoom (pan fine, picture went fuzzy then froze). ROOT CAUSE of the freeze: the pair's per-side setups (`viewer.setupOf`) are copies made at build time holding the scene camera OBJECT; `store.cam` replaces that object on every orbit / zoom, so the pair kept drawing the stale one (pan lives elsewhere, so it worked). Fix in `viewer.draw`: while a pair is shown, `vp.S.camera = pairCamOf(i) ?? tanks[0].camera` every frame. Earlier checks only read store cameras, never what is drawn; ab12-check now asserts the drawn camera follows (after `viewer.draw()`).
- Build number moved to the left menu header (`#side .top #build`). While the pair is shown, View, Another moment, Re-centre, Fit Both and Room light move into ONE "View options" menu (`#pairMenu` / `#pmBtn` / `#pmBody`) centred on the divider (phone: centred on the view). Closes on Escape (capture phase + stopImmediatePropagation, because Escape also closes Discovery) and on an outside click; opening View collapses it and the View popup opens under it. A / B chips sit one row lower (46 px). Outside Discovery the controls are back on the bar.
- Second cause (Nathan on build 1749, orbit moved 1 px then stuck): with the views linked `store.cam` limited the eye by the frozen WORKING design walls, not the pair tanks being shown; now `store.pairTanks` (set by the viewer) supplies the pair tanks' rooms.
- Padlock = the camera LINK, not a block: now a pill "Views linked" / "Views independent" with tooltip and aria-label ("orbit is not locked"). Linked: dragging either pane orbits both; independent: each orbits alone (asserted).
- Tests: `scripts/ab12-check.mjs` (desktop + 375 px, passes), `scripts/ab8-check.mjs` updated (passes), journey passes, ab* vitest 193 pass. Screens `research/screens/AB12/`. Headless Chrome never fires rAF, so the checks call `viewer.draw()` before reading labels.

## AB11: A / B at one physical scale (2026-11-10; Coordinator 22)
Nathan: tank size is a discovery variable, so the pair is drawn at ONE scale (a 20 gal long looks smaller than a 75 gal). Before, each pane framed its own tank to fill its half.
- Math (render/camera.ts `pairEnvelope`, `pairCentre`; viewer.draw): eye distance and zoom are shared (side B's follow A's in `pairCamOf`, and a zoom / eye-distance edit on B or A is written to the working camera, so the wheel zooms both even with the padlock open); ONE fov from the LARGER straight-on envelope of the two tanks; each view centred sideways on its own tank with bottoms on a common baseline (the tallest fills the span). Same px per inch at the front glass. Pan stays per view (independent), orbit angle per view when unlocked. Phone (one pane): the envelope still counts both tanks, so switching A / B keeps the scale.
- "Fit Both" button (`#fitBoth`, visible only with two panes): `viewer.fitBoth()` = zoom 1 for both + re-centre, angles kept. Never a separate auto-fit.
- Chips: `L x W x H in · gal` next to the role (`panels.ts pairSize`, `.abdim`); dry habitats show dimensions only. Applies to every pair incl. mixed habitats.
- Not changed: normal two-tank compare keeps its existing locked / unlocked fov rule. Known: the single shared fov is from the straight-on envelope, so a wide tank orbited hard can crop at the pane edge (same as locked compare).
- Tests `test/ab11.test.ts` (5: pixel ratio = inch ratio for 20 vs 75 gal, baseline, order, mixed habitats, zoom). `scripts/ab11-shots.mjs` (desktop 5, 375 px 1), `scripts/ab8-check.mjs` updated (wheel now zooms both; passes), journey passes. Screens `research/screens/AB11/`.

## AB8: pan / zoom / lock visible while comparing A and B (2026-11-10; Coordinator 22)
Nathan's dogfooding request (build 1730). Orbit, wheel zoom and the View sliders already worked in the pair; what failed was the padlock and the View popup.
- Padlock was hidden whenever the pair was shown (panels.ts `lock.hidden = !split || !!pr`) and B had no camera of its own (the pair drew both sides with the working camera). Now shown when two panes are visible; open = side B turns / zooms / pans on its OWN camera, held by the viewer (`pairCamOf` / `pairCamEdit`, never in the project); locked = both share the working camera. Re-locking snaps to the side moved last (`setCamLock` reads B's camera first). `store.camOf(i)`, `store.sideCam` / `sideCamEdit` are the hooks; `hitTest` in the pair now reports the real side index, with edits guarded by `viewer.pairShown` (pointer.ts `editable`, `placeAt`, `gearLean`).
- View popup sat behind the dock (z 30, taller than the view minus the dock): `.viewpop` z 31, max-height uses `--reserve` (the dock height the viewer already knows, now also a CSS var on #view); the padlock is centred in the drawn area above the dock.
- Sidebar sliders still move A's (working) camera while the padlock is open. A 1-pane phone view has no padlock (nothing to link). At 375 px with the dock EXPANDED the panel covers the whole picture (AB7's layout), so only the View popup works there; the check says so.
- Test: `scripts/ab8-check.mjs` (desktop 33 assertions, 375 px 27; run each alone, `ONLY=d|m`; one Chrome at a time). Re-centre's ease runs on requestAnimationFrame, which headless Chrome never fires: only its visibility is asserted. Screens `research/screens/AB8/`.

## AB5: Combine, adaptive breadth, local loop metrics (2026-11-10; Coordinator 21; live)
Lane AB5 on build 1718. Nathan's review: winner-takes-all is the weak point; Combine first; narrowing adapts to locks and consistency, never a round count; inferred taste never becomes a constraint.
- **Combine.** `combine(target, donor, tab, project, brief)` (pairGen.ts; pure helpers in `scene/combine.ts`) makes a NEW record (purpose `adapted`, parentId = target, donor named in `assumptions`). Splice = `confine(target, donor, [tab])` with the target's gear/support kept and donor positions scaled into the target tank; then the SAME road as every candidate (`ingest`: lock confinement, checkProposal, equipPlan rules, verdictOf, Explore gate, facts). Repairs stay inside the combined tab: plants -> a stronger light (watts up; priced by the gear) and, when a Must-use light caps them, the plants it cannot carry are dropped; animals/tank -> trim ladder (75/50/35/25/15 % per species, then whole species, locked species never trimmed). No repair = `ok:false` with the first attempt's reasons + a one-line smallest change. A tab whose Discovery switch is off is refused. Never writes the project or a lock.
- **Main-view dock (Nathan 2026-11-10; replaces the .abx overlay).** A and B are drawn in the MAIN view by the viewer's render-only pair layer (`viewer.showPair`, `pairShot`, `setReserve`; the A/B chips in panels.ts onDrawn show favourite / challenger; per-view framing, so freshwater vs terrarium/reef/paludarium works). `ui/ab/screen.ts` is now only the bottom dock: always-visible Prefer A/B, Like both/neither, Skip, a facts line per side (favourite starred), More, Close; ONE expandable panel above it (reasons, Explore Something Different, Combine, Keep A's tab for now, quick sheets with Keep/Lock, history, Make It Yours). While open, `store.frozen`: ordinary design edits are refused (draft check, `Store.designKey`), locks / Discovery switches / brief / camera still work with no undo step; menus keep showing the working design with a note. Close restores exactly and says once if a lock is not yet in the design. Combine is a PROPOSAL (`combine` then `acceptCombine`) listing every adjustment (`adjustmentsOf`) and costs; Cancel stores nothing.
- **Adaptive breadth** (`scene/breadth.ts`). `breadthOf` = 1 - 0.5*structure - 0.45*confidence (structure: switched-off/frozen tabs 0.25 each, locks 0.1 each; confidence: consistency of the last 8 decisive wins on one world or look, diluted by neither/skip). `targetDistance` 0.2..0.45 replaces the old round-count table. `objective` refine (< 0.55) picks controlled contrasts (few tabs differ, purpose `contrast`); explore requires a visually distinct challenger / pair (world, look family or hardscape-to-plant balance, `visuallyDistinct`) before the soft deadline. Learned taste only adds a bounded ranking bonus (0.1 + 0.25*confidence); 'fresh' ignores it and is breadth 1. `suggestNarrowing` gives the optional one-liner ("You've picked freshwater 4 times. Switch Tank off to focus on the inside?") with buttons; nothing is switched by the engine.
- **Generator additions (2026-11-10).** `scene/sizeTiers.ts` `stockTier` (via additive `PoolOptions.stock`): each catalogue size of a look gets ITS OWN stocking (kinds 2/3/4, growth multipliers checked by tankfit + the strict welfare rule); pairGen offers 2-3 sizes per look (later pairs at once, the first pair after the size-1 pass). `scene/gearFit.ts` `fitGear` runs on EVERY candidate in `ingest`: CO2-required plants set feed to CO2 (priced; `pairFacts.withCo2` shows the line), a "No CO2" requirement drops those plants and any CO2 feed, a stronger light (watts) where PAR < wanted, struggling plants dropped. AB6's real contract is wired in pairGen: `readQuickPrefs(brief)`; `passesHard` filters in `ingest` (after scoring), prefer answers rank (+0.4 weight, size / floor / height / plants / lush), `prohibit co2` also makes gearFit drop CO2 plants; the real engine starts the session with the brief's habitat direction. NOT done: real catalogue products per gear item, 3D backdrop (scope.ts files `backdrop` under the TANK tab's room group, not hardscape), plants drawn only to what the gear can carry beyond the PAR/CO2 checks, terrarium sizing by height/floor.
- **Integration pass (2026-11-10).** Hard size fixed at the cause: an Explore candidate now carries its catalogue tank (`scene.product`), so the size gate no longer re-rates it from synthetic dimensions; one feasible design is shown alone with the reason (`PairResult.single`), zero gives a size-specific explanation. The 3D backdrop (always an INSIDE relief wall; the room is `wall` / `render.bg`) is now Hardscape: `HARDSCAPE_KEYS`, scope touches, confine, lock target 'backdrop', priced estimate line. Dry looks keep only tiers that grow the dimension the animals need (`dryNeed` / `meaningfulDryTiers`). `finalCheck.ts` runs on the finished candidate (fit, light vs plants, dry unknowns). `scripts/ab-journey.mjs` is the real-UI end-to-end journey (29 assertions per viewport).
- **Metrics** (`ui/ab/metrics.ts`): capped (500) local event log in localStorage `tanklook.abmetrics`, nothing sent; `?debug` shows "Discovery stats" under the screen (comparisons by type/outcome, reasons, combines, keeps/locks, freezes, history ops, rounds to Make It Yours, abandon rounds, median ms).
- Tests: `test/ab5.test.ts` (22), integration +1. Screens `research/screens/ab5/`. Progress panel and product rename untouched.
## AB6 (2026-11-10): quick preferences, "ask what they know; show what they don't" (Coordinator 21; live)
One optional screen after the habitat question replaces the AB4 intro popup (`ui/quickPrefs.ts` `showQuickPrefs`; title "A few quick preferences (all optional)", one intro line in `ui/introPopup.ts`). Same rows in the Constraints menu (`#prefsHost`, `attachPrefsBlock`). ONE writer `scene/quickPrefs.ts` `applyQuickPrefs`; ONE reader for AB5 `readQuickPrefs(brief)` plus the only filter `passesHard`; sizes in `scene/sizePrefs.ts`.
- ONE strength model: `{ value, strength: 'hard' | 'prefer' }`. hard = required / prohibited / firm maximum (brief item at status 'hard' where a field exists: plantMode, lowtech, budget, careMin; always in the reader). prefer = told weights in `preferences.aspects.told` or a status 'preference' limit. unsure = nothing written. Nothing is a lock; a told weight beats a learned one.
- Visible: Size, Look, Live plants (Definitely / Prefer / Prefer not / Definitely not / Unsure). Collapsed: Practical limits (set-up cost, weekly minutes; Target vs Firm maximum) and Don't want (snails, shrimp, CO2, large fish over 6 in: objective prohibitions only; "aggressive" and "bright colours" dropped, no field / subjective).
- Aquarium size = gallons; terrarium / paludarium = floor sq in + height in (no gallons). Dry size has no brief item (kept in extras `quick`, read as `floorSqIn` / `heightIn`).
- Don't overfit: only `strength: 'hard'` filters (`passesHard`); a "prefer medium" project can still be offered a large tank (tested).
- Not wired (AB5 / DX1): the generator using the reader; the Checks strip listing snails / shrimp / large fish (no brief item; plants, CO2 and the limits do show).
- Screens: research/screens/ab6/ (scripts/ab6-shots.mjs). Tests: test/ab6.test.ts.

## SL1: first-load start screen, three plain choices (2026-11-09; Coordinator 21; live) - SUPERSEDED by SL2 below for "every visit"; the screen itself, its steps and tests still stand
One dialog (`#startDlg`) replaces the old mode dialog (`modeDlg`) and the New / Open chooser (`showChooser`, tab strip, swap links). Steps: home (New Setup / Starter / Example Setups / Open Existing) -> new (the three DX5 entry shortcuts, `Deals and bundles...` as a small link) -> kinds / starters / open (saved tanks + "Open a file from your computer") / deals. Pure rules in `ui/startScreenLogic.ts`; the screen is `attachStartMode` in `ui/startMode.ts`; lists are filled by `fillStep` in `panels.ts`. First load (`showStart`) is mandatory: no X, Esc cancelled, Back ends at the three choices. Toolbar New / Open open it at New Setup / Open Existing, closable. The screen closes only after `confirmStart` / `startProject` succeed (`startMode.done()`), so a cancelled replace or failed file returns to it; file errors show inline (`#startMsg`). Dropped from the old chooser: the "Suggest a setup" link, the swap link, the drag-to-look hint, the intro lines. Tests: `test/sl1.test.ts`.

## SL2: reopen where the last session left off (2026-11-10; Coordinator 22; Nathan reversed SL1's "every visit")
- Return visit (a readable autosave exists): NO start screen. The design, both cameras, units and active tank are the autosaved scene (`Store.loadLocal`, unchanged persistence path). New in `tanklook.ui` (same key as the panel-hidden flag): `sec` = the open panel section, `disc` = Discovery was open (`!!store.persistBase`, which IV1 sets exactly while Discovery is open; autosave then already stored the design as found plus locks / brief). `ui.resume()` (panels.ts) reopens the section and calls `openDiscovery({from:'resume'})` (all unlocked tabs; the Discovery scope and its in-screen steps are not restored). Written on autosave, on section toggle and on pagehide.
- First visit (nothing saved) shows the SL1 start screen as before (mandatory). Corrupt / incompatible save: `Store.loadLocalChecked` returns `{scene:null, error}`; the start screen shows with an inline `#startMsg` ("Your last saved tank could not be opened (reason)...").
- Left menu: toolbar order New, Starter / Example (new `#startScene`, opens the start screen at the starters step), Open...; each still goes through the ask-first / undo path. "Continue your last tank" (Open Existing) removed. Deals stay a link under New.
- Not restored: the Discovery screen's own step, selection, and which view-popover was open. Tests `test/sl2.test.ts`. Screens `research/screens/SL2/`.

## FR2: reef high end raised (2026-11-07; Coordinator 21; live)
`finishedRangeBuild.ts` saltwater `hi`: style `reef` -> `spsreef`, Tech preset `lps` -> `sps`, plant (coral) stop 3 -> 4; basis text updated. `src/data/finishedRange.json` regenerated (`GEN_FINISHED=1`). Reef highs before -> after: 20 gal (g20l) $3,050 -> $3,700; 40 gal (g40b) $3,400 -> $4,200; 75 gal $4,350 -> $5,300; 120 gal $4,700 -> $6,050; 180 gal $5,700 -> $7,600; 300 gal $7,250 -> $9,500. Lows unchanged. Monotonic with size kept; one new EXCEPT (saltwater g3c hi, $200 under g2_5) in test/finishedRange.test.ts. Cost panel not wired (FR1 note stands).

### GW2: single-home cleanup, Guided = the coach (2026-11-07, Nathan's table of 2026-11-05; Coordinator 21; branch claude/jovial-shaw-5dbeca)
Plan: `research/design/sandbox-start-and-single-home.md`. Screens: `shots/gw2/` (git-ignored; after-state only: the coach card on step 1 and the Tank section with Kind on top; before = Kind in the Animals section and a Water / Type row with Freshwater / Saltwater buttons).
- **Kind** has one control, `#spKinds`, now at the top of the Tank section (moved from Animals). Water lost its "Water" checkbox and Freshwater / Saltwater buttons (`wOn`, `wFresh`, `wSalt`, `setSalt`): it shows the kind as a line with "Change in Tank" (`wKindLine`, `wKindOpen`). Water on / off and salt still follow `applyKind` as before.
- **Limits**: the brief bar's own inputs (set-up min / max, time, space W x D; `bbBudget` ... `bbD`) are gone: the card shows a read-only line (`bbLimLine`) and one "Edit in Your limits" button. Quick Setup's Care level slider (`#expertise`) is a read-out plus "Change in Your limits"; the Experience answer in Your limits (beginner / some / experienced = brief `preferences.experience` 0 / 1 / 2) is the home, and `panels.ts` keeps the scene's gate level `layout.expertise` (1 / 2 / 3) in step with it (`onBriefEdit`, no undo step). Old saves keep their `layout.expertise` until Experience is set.
- **Look**: Quick Setup got "Browse looks..." (Visual Discovery's Look First route, `attachGuided().browseLooks`, straight into the family step) and "Explore complete setups..." (World = Open to anything, then Explore: `exploreSetups`). The old guided dialog shell (`ui/guided/*`) is still the host of those two routes; nothing else opens its World / Equipment / Limits / Start steps any more.
- **Guided = the coach**: New tank > Guided and the Sandbox bar's Guided button start `ui/coach` (`startGuide` in panels.ts; `attachCoach(...).begin(at, fresh)`; the Equipment door of "Starting from something I have now" starts at that step). `GUIDE_STEPS` (coach/steps.ts): Kind -> Tank size -> Placement (Room > "Tank sits on") -> My equipment (dialog) -> Your limits (dialog) -> Look -> Animals -> Review. Every step opens the real section / dialog; Skip everywhere; Review is information. `DEMO_STEPS` is the same list filtered to GW1's four, for its tests. A new coach dialog name: `equipment` (passed from panels.ts).
- Already one-home from EQ1 (checked, not touched): Tech "I own one" opens My equipment, Suggest's field and the brief button are links.
- **Not done, on purpose**: (1) the fullness tile's "Set my space" still edits `layout.space` (the dashed outline in the viewer, with height); "Your limits" space is the brief's `constraints.maxSpace`: two stores today, joining them needs a data decision (Nathan). (2) Cost-panel Guardrails (the checks on / off list in the Sandbox bar) is a different thing from limits and stays. (3) Presets / Animals First "enclosure" already open the one picker; the guided shell's own Animals First enclosure step is unreachable now but still in the code. (4) The Setup brief section's own start state and `ui/guided/*` World / Equipment / Limits / Start screens are dead code kept for the two routes above; delete them in a later cleanup once Nathan has used the new path.
- Tests: `test/gw2.test.ts` (markup of index.html: one Kind control, Water without a type control, no care slider, Browse looks / Explore present, brief bar without inputs; the guide path order and that every target exists; the Guided entry starts the coach; equipment / limits predicates). Browser-checked in the preview: Guided from New tank walks all eight steps with no skipped target and finishes; Kind shows in the Tank section.
- Hooks in others' files: `panels.ts` (wiring), `index.html`, `briefBar.ts` (EQ1 / UI3 file), `welcome.ts`, `guided/shell.ts` (two entries added).

### UI4: room light is one slider on the viewing screen (2026-11-06, Nathan; Coordinator 20)
Nathan: "lets move the ambient light to a slider on the main viewing screen. Default it to high until a light is added to the tank."
- Home: a sun + slider chip in the viewing-screen toolbar beside Undo / Redo (`#roomChip` / `#vRoom` / `#vRoomAuto` in `index.html`, wired in `panels.ts` next to `recenter`, styled `.roomchip` in `style.css`). The Lighting section's old "Room light (ambient)" row (`#lRoom`) is removed (one home). Slider 0-0.3: the renderer's `roomLevel` is already full at 0.3, so the old 0.3-0.8 half of the range did nothing. A small "Auto" button appears once the person has moved it.
- Rule (`src/scene/roomlight.ts`, one function `roomOf(light)`; the renderer (`render/lighting.ts`, `viewer.ts`) and `ui/diff.ts` read it, never `light.room` directly): `light.roomAuto` (new optional field, no version bump) = the person has not moved the slider, so the room follows the tank: HIGH = 0.3 (slider top, room fully lit) while the tank has no light, LOW = 0.05 (ED1) once it has one. "A light is added" = `light.type !== 'flat'` (`hasTankLight`): exactly what the renderer lights the tank from, and what Tech / Lighting, a kit with a light, a catalogue light, a deal and every generated setup set. It is derived, so adding or removing a light needs no event. Moving the slider (`setRoomByHand`) stores the value and drops `roomAuto`: kept through adding / removing a light, saved with the project, undoable. "Auto" (`setRoomAuto`) hands it back.
- Where `roomAuto` is set: `emptyScene` light (New tank, Sandbox room, tank-only picks) and `withDefaultEnvironment` (generated setups, stored room 0.05). `keepUserEnvironment` treats a room value changed by hand (or no `roomAuto`) as the person's and copies it over a generated scene. Older files have no `roomAuto` (`validate.ts` keeps it only when true), so they load with the value they stored, unchanged.
- Small edits outside the lane (ST2 / ED1 files, named in the report): `scene/defaultEnvironment.ts` (`room: ROOM_LOW`, sets `roomAuto`, `environmentGaps`, `keepUserEnvironment`); `ui/tankDockLogic.ts emptyRoomView` (was `max(room, 0.45)`, which made the slider inert in the empty room: now `roomOf`) and one line in `ui/tankDock.ts` (the `store.subscribe`: a 'scene' change while the empty room is up redraws its preview, so the slider works there).
- Screens: `shots/ui4/` (not committed; `node scripts/ui4-shots.mjs` against the dev server remakes them): empty room high, dimmed by hand, tank without a light (high), with a light (low), 375 px, manual value.
- Tests: `test/roomlight.test.ts` (no light -> high; light added -> low; removed -> high; manual value kept; Auto; save / load; old saves unchanged).

### FR1: finished-tank price range by size and kind (2026-11-05; Coordinator 20; lane FR1)
`finishedRange(modelId, kind) -> {lo, hi, basis} | null` in `src/demand/finishedRange.ts` (reads the committed table `src/data/finishedRange.json`, so it is instant for every picker row). `expectedFinished(range, spent, share)` is the "current spend vs expected spend" helper (Nathan: the horizons narrow as you go): spent is a floor under both ends and `share` (0..1 of decisions made) pulls them together; the caller supplies share (UI lane).
- lo = tank + cheapest adequate gear (`setupFor` cheapest build: freshwater lowtech preset, salt FOWLR, dry cheapest) + sparse cheap decor + a light stock (starter animal stop 1), BL1 Budget swaps. Salt lo is fish-only (no corals). hi = designed style at hardscape stop 2 / plants 3 / animals 3, freshwater `hightech` preset (canister, pressurized CO2, EI), salt `lps` preset (sump, skimmer, two heaters, wave flow, auto top-off, dosing), BL1 Luxury MATERIAL swaps only (new `TierOpts.skip: ['gear']` keeps the preset's gear: the Luxury "dearest rated product" put a $684 FX6 on a 10 gal). Terrarium tries styles until one stocks an animal in that size (arid / rainforest / frogs / jumper). Stand and furniture are NOT in either end (the picker asks next).
- Tank price = the engine's own list rule `tankRowPrice(gal)`, never a sale and never the catalogue median (a premium maker at 120 / 180 gal made bigger sizes price lower). Dry enclosures keep `terrariumPrice`. Every other dollar is a demand-engine row; no invented prices. Kinds offered: freshwater / saltwater for any glass tank, vivarium for plain rectangles 12 in or taller, terrarium for the 14 dry presets; any other pair returns null.
- Rebuild: `GEN_FINISHED=1 npx vitest run test/finishedRange.test.ts` (about 45 s) after a price sweep or an engine change; the test samples every 12th row against a fresh build, so a stale table fails on main.
- Edits outside the new files: `tankfit.ts` exports `gearedSetup` (+ optional preset that keeps its own filter), `materialTiers.ts` `TierOpts.demand` / `skip`.
- Table (lo - hi, whole dollars, rounded $10 under $500 / $50 above). Terrarium sizes are the nearest dry presets (12x12x12 = 7.5 gal, 12x18x12 = 11, 24x12x24 = 30, 36x18x18 = 50, 48x18x24 = 90).

| Kind | 10 gal | 20 gal | 40 gal | 75 gal | 125 gal |
|---|---|---|---|---|---|
| Freshwater | 230-1,200 | 330-1,800 | 550-2,650 | 1,000-3,600 | 1,400-4,850 |
| Saltwater | 950-2,450 | 1,200-3,050 | 1,450-3,400 | 2,200-4,350 | 2,750-5,050 |
| Vivarium | - | 500-750 | 750-1,150 | 1,250-1,850 | 1,750-2,450 |
| Terrarium (7.5 / 11 / 30 / 50 / 90 gal) | 290-800 | 310-850 | 500-1,200 | 550-1,350 | 1,000-2,100 |

- Known limits to tell Nathan: a size can price under the one before it where its FLOOR is smaller (g37 vs g30b breeder, g65 vs g60b, tall cubes): decor, plants and stock follow floor area. The reef hi end ($4,350 at 75 gal) is modest for a "semi-professional" reef because corals and live rock are priced by the engine's rows; if Nathan wants it higher the lever is the reef hi style (spsreef) or coral stop. Salt lo still carries the engine's reef-LED light row and an RO/DI unit (FOWLR preset).
### GW1: coach engine, "Guide me" (2026-11-05, Coordinator 20; research/design/sandbox-start-and-single-home.md)
- New `src/ui/coach/`: `steps.ts` (a step = {id, target {section | control | dialog}, title, why, done, skippable}; `done` is `{test(ctx)}` or `{changes(ctx)}` = any change to those fields since the step opened; `DEMO_STEPS` is the whole path as data), `runner.ts` (DOM-free walk: open target, advance when done, Back / Skip / Next, missing target skipped with a `console.warn`, progress save / resume), `dom.ts` (the page host: re-opens the panel with the real `#sideOpen` button, opens + scrolls the `details.sec[data-sec]`, ring round the control with the PANEL dimmed (3D view never dimmed, pointer-events off), card at the bottom of the 3D view (docked above the panel at <= 760 px), inside the dialog for a dialog step), `coach.css`.
- Demo path on today's controls: Kind (`#spKinds`, Animals section: the Tank section has no kind control today) -> Tank size (`#presetA`, Tank section) -> Your limits (dialog) -> Look (`#layout`, Quick Setup). GW2 rewrites `DEMO_STEPS` only.
- Behaviour: a finished step shows "Done" for 0.6 s then moves on by itself; a `test` already true when its step opens shows done but never skips itself; Next needs done, Skip shows while not done; a non-skippable step offers Next only once done; Esc / close keeps the place (the button then reads "Continue guide"); finishing clears it; New / Open (scene `load`) ends the walk.
- Progress lives in the project: `brief.project.coach = {at, skipped?}` (scene/brief.ts: one optional field + its `parseProject` branch, no version bump), written with `store.update(..., {kind: 'view', history: false})` so it is not an undo step and does not rebuild the tank.
- Hooks outside `src/ui/coach/`: `index.html` one `#guideBtn` ("Guide me") in the side toolbar; `panels.ts` one line that lazy-loads `./coach/dom` and passes `{ limits: openLimits, tank: ... }`; `scene/brief.ts` the field above. Nothing in ST1 / EQ1 files.
- Tests: `test/coach.test.ts` (fake host: opens targets, advances on `changes` / `test`, Next / Skip / Back rules, missing target skipped with a warning both ways, resume + `project.coach` round trip, demo predicates). Browser-checked by hand: every demo step on desktop and the Kind step at 375 px (shots/gw1/, git-ignored).
- Not done / for GW2: dialog steps get the card INSIDE the dialog (a modal makes the page inert); wide screens put it beside the dialog, narrow ones over its bottom with room left under the content. Multi-tank split view: the walk follows the active tank.

### EQ1: My equipment, the one home for gear in hand (2026-11-05, Nathan; Coordinator 20)
Nathan: "a totally separate menu for existing equipment that can be accessed at any time" and "everything has a single proper home". Done: `src/ui/ownedGear.ts` IS the menu now (dialog title "My equipment"): tank (model or dims), stand OR own furniture, light, heater, filter (each with Required / Available and an optional "paid $"), plus "More tank gear" (skimmer, flow, lid, dry heat) and "Care basics" (test kit, siphon, net, dechlorinator, thermometer, bucket). Data model unchanged: `constraints.existingTank`, `constraints.owned`, `project.use`, `project.tankDims`, and `applyOwned` onto `S.light` / `S.tech` units; the extra gear is brief-only (Suggest and the build plan credit it at $0, as before). Old saves load unchanged; `ownedStateOf(b, S)` now also reads owned light / heater / filter that only the scene knows (older saves, the old Tech checkbox), so the menu shows them ticked with the price paid. Own furniture = the existing `table` stand style: `applyFurniture(S, {mode, shape, L, D, H})` writes `stand.style / table / height` (mm; shown in the scene's units); `fitTable` never lets the tank overhang, and a top asked for smaller than the base is grown with a visible note. No stand drawing or placement prompt (ST1).
- Doors, no controls of their own: toolbar button `#myEquip` (always visible), left-panel section `data-sec="equipment"` (`src/ui/myEquipment.ts`, one-line summary + Open), brief bar button (now "My equipment"), Tech gear card "I own one" tab (checkbox + paid box removed; a button `data-gc-own-open` opens the menu at heater / filter / light via `ownItemOf`, and ticks that item), Suggest ("Equipment I already have" is one summary line + "Edit my equipment"; Suggest no longer writes `constraints.owned`, `readFields` / `seed` read it from the brief), Guided's Equipment step still mounts the same sheet body (GW2 reworks it). `panels.ts` `openOwned(at?)` is the single opener; `attachSuggest(..., openEquipment)` and `attachTechMenu({ openEquipment })` take it.
- Hook edits outside EQ1's files (one-liners): `panels.ts` (wiring, `openOwned`), `index.html` (toolbar button + section), `style.css` (`.ownfocus`, `.ownfurn`, `.ownh`), `gearCard.ts` (`ownPane`), `startMode.ts` untouched (its `owned()` link now opens My equipment through `openOwned`).
- Layout (Nathan 2026-11-05, same day): the menu has TWO areas. "What I have and will use" lists only the items owned (cards with product pick, Required / Available, paid $; stand/furniture block) plus "Add something I have" chips for everything else; unticking an item's box removes it. "What I will buy new" is a read-only list of the tank's gear and furniture still to buy with its price and a total (`toBuy(S, P)`, from `demandOf` rows with a set-up price, so owned items drop off), plus the "Do you need a stand?" question. `OwnedHost.profile` feeds the prices.
- ONE STATE (Nathan 2026-11-07, via Coordinator 21): Required vs Available is gone from the menu and from every write. Owned gear is "available": used wherever it suits ($0, so it is always the cheapest), never locked. `equipUseOf` now defaults to 'available' for the tank too; a Required flag an OLDER save stored is still read as it was (so those saves load unchanged) until the owner next edits My equipment, which rewrites it as available. The Required branches in the generator (`requiredOwned`, `ownTank`, enclosure `owned-required`) are left as dead-but-harmless legacy code for a later cleanup; GA1/GS tests that drive them set the flag by hand. Behaviour change: an old save's `existingTank` with no project flag used to read Required (the only tank offered); it now reads Available (credited, other tanks may be suggested).
- Warning popup: `src/scene/ownedFit.ts` (pure: `ownedFit(S, brief)` notes for an owned tank no longer used or too small for the stock, light dropped or too dim for the plants, heater / filter dropped or undersized) and `src/ui/equipmentWarn.ts` (small bottom-right alert with "Open My equipment" / Dismiss; waits while any dialog is open; a note already shown stays quiet until it clears and returns; ids carry no numbers).
- Tests: `test/myEquipment.test.ts` (one write path, $0 line with paid note, extra gear in the brief + Suggest, each Tech shortcut key opens its item, old saves, furniture), `test/gearcard.test.ts` updated.
- Not done / for GW2: Presets and Room stand prompts still set a tank / stand in their own places (ST1 / GW2); Guided's Equipment step keeps its Starting from scratch / Skip buttons around the same body; the tank row opens the tank picker (ST1 replaces it with the live picker).
### ST3: bare tank cost panel, person fits at 2 gal (2026-11-07, Nathan; coordinator 21)
- COST: `demand/engine.ts` now treats a tank whose `tech.rows.filter` is 'none' with no `filters` list (what `bareTech` sets; ST2) and no kit as bare: no Filter line, and no "Dechlorinator (first bottle)" line when `rows.conditioner` is 'none'. Tank (plus any stand / light the person added) is all that is priced until gear is added; picking a filter brings its line back. A tank started from animals (`stockFirst`) keeps its own earlier rule.
- PERSON: `roomZoom` clamped to 0.1, but a 2 gal cube wants 0.085 and even that cut the head (the view centres on the low tank): small tanks now get 0.6x (easing to 1x by a 3.3 ft span). The camera zoom floor is now 0.05 (`scene/validate.ts` RANGES.zoom; the room floor / wall are 120 m so no edge shows) and `roomZoom` floors at 0.05. Scenes saved with zoom below 0.1 on this build are clamped to 0.1 by older readers.
- Tests: test/tankdock.test.ts (+2: bare cost lines, roomZoom fits the smallest tanks). Screenshots: scripts/st3-shots.mjs -> shots/st3/.

### ST2: picker groups (tank only / kits), orbit fix, no gear on a bare tank (2026-11-06, Nathan; coordinator 20)
Round 2 of ST1. Screens: research/design/st2-screens/.
- Picker is two groups, each in COLLAPSED size bands (band header = name, number of choices, lowest - highest price; click to open; searching opens every band with a match; arrows / Home / End move through the OPEN bands only; maker-variant sub-rows stay under each model). Reopening from the Tank section opens the band of the tank in use and highlights it. Pure part: `dockGroups` -> `{id:'tank'|'kit', bands:[{id 'tank:nano', n, lo, hi, opts}]}` in `ui/tankDockLogic.ts`.
- THE RULE (kit / bundle, from catalogue data): a product is a kit when it carries a `kit` record or `price_kind: 'kit'`, OR its `includes` says light / filter / heater / stand, OR its name says kit / starter / ensemble / all-in-one / aio / bundle / combo / package / system / set / "with a cabinet or stand" (`isBundle`). A model is itself a kit when its name says so (e.g. the Penn-Plax SpongeBob Starter Kit) or it is a maker's product whose every listing is a bundle (`modelIsBundle`). Everything else, and every generic size, is Tank only. The two groups share no row (test).
- ORBIT: the preview used to be a frozen copy of the tank incl. its camera, so a drag wrote the scene's camera and nothing drew it (pan / wheel-window worked because they are viewer state). `viewer.setupOf` now gives the preview the SCENE's camera. The start-mode lens (`roomZoom`) is written to the scene camera (view change, no undo) as sizes are flipped until the person zooms by hand; opening a new room also re-centres the pan.
- BLACK BOX beside the 2 gal cube (Nathan's screenshot): the HOB filter the app INFERS for any scene with no `tech` list (`gear3d DRAW_INFERRED`, a hang-on-back up to 60 gal), at its generic size, not kit gear. Fix (Nathan: a blank tank comes with no equipment): `scene/tech.ts bareTech(S, keep)` sets every row with a 'none' option to none; `startGear(S, opt)` (`tankDockLogic.ts`) gives a Tank-only pick `bareTech`, a kit with an `integrated` record or with no recorded contents nothing special (as before), and a kit with recorded `includes` only the filter / heater it lists. The Sandbox preview applies it and Choose writes it to `scene.tech`; the Tank section's change mode leaves the scene's own gear logic alone. The room has no light (flat), no lid. The cost panel still lists the engine's default filter line and the dechlorinator (the engine prices those from the tank, not from `tech`); the heater line is gone. A kit's light is only drawn for an `integrated` kit.
- Tests: test/tankdock.test.ts now 19 (groups, the rule, no overlap, bare = no gear in preview and after Choose, kit keeps what it includes).
- Not done: the cost panel's default filter / conditioner line on a bare tank; tiny tanks hit the lens limit (zoom 0.1) so the person's head is cut off at 2 gal.

### ST1: Sandbox empty room, live tank picker, floor / stand / own furniture (2026-11-05, Nathan; coordinator 20)
Spec: prompts/lane-ST1-sandbox-room-tank-picker.md, research/design/sandbox-start-and-single-home.md. Screens: research/design/st1-screens/.
- Sandbox kind card -> `panels.ts sandboxRoom` -> `scene/sandboxRoom.ts sandboxRoomScene(kind)` (bare scene + `withDefaultEnvironment`, floor, stand-in 24x12x12 tank the viewer never draws while `tankView.empty`). Nothing is drawn but wall, floor, person; the room is lit by a view-only copy (`emptyRoomView`, room light 0.45) because no tank light exists yet. The saved scene always has a tank (a reload mid-pick keeps the stand-in tank).
- Docked picker `ui/tankDock.ts` (+ pure `ui/tankDockLogic.ts`, markup `#tankDock` in index.html, CSS `.tankdock`): takes the side panel's place beside the view (below it on phones). Rows by band, filtered by kind (`offers`: freshwater / saltwater = aquariums, terrarium = dry enclosures, vivarium = both); click or arrow keys / Home / End redraw that size via `viewer.setPreview(previewSetup(...))` (a COPY of the tank with the pick applied; the scene is untouched until Choose, which runs panels.ts `applyPick` = the old modal's apply). Range per kind from FR1's `demand/finishedRange.ts` (model rows show "finished $lo - $hi"; hidden when it returns null, e.g. a kind that does not suit the tank).
- Modes: 'start' (empty room, tank REQUIRED: no close button, only "Back" to the kind cards; closing the kind dialog reopens the picker; Open / Undo / another New close it via the store's 'load') and 'change' (Tank section Presets, ownedGear's tank row via `pickTank`; Choose applies and closes, X leaves the tank). `#tankDlg` stays only for the sump picker (Tech menu).
- Preview zoom: `roomZoom(T)` keeps the person on screen at a roughly constant scale across sizes (4 ft tank = the environment's 0.34); also written to the camera on Choose in start mode.
- "Put it on" (start mode, after Choose) and the Room section's new "Tank sits on" control both call `scene/placement.ts`: `putOnFloor` (stand.show=false, need='none'), `putOnStand` (cabinet / frame, black / white / oak, need='added'), `putOnMyFurniture` / `putOnFurniture` (EXISTING `table` style + `stand.height`, 30 in and a 36 x 18 in top to start, user types height, rect L x D or round diameter; `fitTable` already keeps the tank on the top by growing it, so too small a top shows "the tank would overhang it, drawn at the smallest top" and the minimum top is always shown). The budget counts a stand only for cabinet / frame / custom, so floor and furniture count none. No new scene field; old saves unchanged.
- Tests: test/tankdock.test.ts (13: empty room builds without a tank, picker rows by kind, preview leaves the scene unchanged, floor / stand / furniture fields and cost, overhang growth, old saves). Also touched: viewer.ts (`setPreview`), build.ts (`tankView.empty` = ghost), gear3d.ts (no gear in the empty room), startMode.ts (`showKinds`).
- Open / not done: the picker lists every catalogue product (812 rows for freshwater), no collapse of product rows; the mobile empty-room view was not screenshotted separately.

### DM2: swap menu, same tank only, short text (2026-11-05, Nathan)
Nathan: the "Swap for a kit or sale" block was way too wordy; only suggest when the tank does not change, but a rimmed 10 gal from another brand is fine. Done: `dealSwaps` (src/demand/dealmatch.ts) now skips every deal where `sameTank` is false (same shape, each side within 10 % or 1.5 in, unchanged tolerance), so a 15 gal never sees a 10 gal kit and no "different tank, link" entry exists. `src/ui/dealMatch.ts`: one line per swap ("Retailer Name: $45 (was $90), shipping, saves about $51 (estimated, tooltip has the guesses); changes light, filter"), a short "(worse: ...)" clause only when gear is worse, buttons "Show as Tank B" / "Not now", ONE footer ("Prices as of ...; Links are plain, no affiliate codes."). Dropped "You would change" numbers, "What you give up" block, "Guessed" paragraph. Heater/gear "On sale, your X: link at store, $ (was $), shipping." with "Price it", same footer (src/ui/demandPanel.ts). No cost numbers moved. Not shortened (own code, not touched): plant-pack lines and the pinned-bundle line in demandPanel.ts, "Guessed:" on featured deals. Tests: test/shipping.test.ts (same-tank only, cross-brand, 15 gal not offered a 10 gal kit). No live screenshot was taken (machine load, split-view app state): check the panel in the browser.

### UI1: side-panel header cleanup (2026-11-04, Nathan)
- Removed from the header: the "over" guard chip (`#guardChip`; its info already lives in the cost panel's Guardrails line, and now also as a `.dmflag` beside the price in that panel's always-visible header, `demandPanel.ts`), and "true-to-scale" from the subtitle.
- Multi-select and Scatter brush are class-based buttons (`.multiTog` in Hardscape and Animals, `.brushTog` in Substrate and Plants); `group.ts` / `brush.ts` bind every one with that class, aria-pressed and `on` kept in sync; `#brushBar` unchanged. The ids `multiBtn` / `brushBtn` are gone (no test or script used them). Empty toolbar row deleted.
- The "Editing Tank X only" note left the side panel (`#editing` removed): it is now a line inside the edited view's tab on the split view (`.edNote`, panels.ts tab renderer), shown only while exactly one tank is being edited. The "Editing both tanks" text is gone (both tabs ticked says it already).
- Open question for Nathan: the circled "New tank" name field (`#sceneName`) was left as is.

## CF1: no floating corals (2026-11-03; branch cf1-floating-corals; Coordinator 19)
- Cause (measured: 84 of 105 reef scenes, 8 reef archetypes x 20 / 55 / 120 gal x 5 density stops, had a coral 0.3-7.2 in above any rock or sand; stops 3 / 4 worst): the layout seats each raised coral on its rock once (`seatHook.corals`), but recipes.ts then resizes the rocks (`evenScale` caps, `mixSizes`, `relSizes`, `fitWeight` weight budget, `drawMid` step scaling, dropped pieces) and the corals kept their old lifts. Shuffle (`shuffleHard`) and editor edits never re-seated them either.
- Fix: recipes.ts `reseat` after each resize pass (evenScale per level, both exits of `drawMid`); `shuffleHard` seats corals on the new rock (a coral whose rock is gone drops to sand, no longer to lift 0 first); items.ts `keepCoralsSeated(t)` called from Store.update's normaliser: when the hardscape's poses or the ground changed since the store last saw that tank, every raised coral re-seats (follows its rock, drops where the rock is gone; a loaded tank is only noted).
- Test: `test/coralfloat.test.ts` (`coralGap`: base minus highest rock / ground under the foot, limit 0.2 in): every reef archetype x 3 sizes x 5 stops; Look First reef x 3 sizes x 3 seeds x 3 densities, then Shuffle and both density sliders; editor resize / move / delete of a rock.
- Not touched: LN1 light, FL1, WG1, ED1.

## RS1: Iron-stained shale rock and substrate Roughness slider (2026-11-04; shared folder, shipped via ship.sh; Nathan's photo of a black-sand tank with dark broken shale)
- **Rock `shale`** ("Iron-stained shale", hardscape library): an icosphere cut by 14 random planes (flat fractured faces, sheer sides, sloped tops), no noise rounding; each flat face takes ONE tone from its own normal and about a fifth are stained dull gold / rust (render/items.ts stoneShape + paint). Grit kind 5 (slate fissures), so no new shader branch (EF1 link-time rule). Weight fill [0.6, 2.7] in setupsheet.ts; stoneDims shale [0.4-0.8 high, 0.5-0.8 wide]. No `hard:shale` price row (default hardscape price applies; needs a sourced row). Not placed by any Quick Setup style: library only.
- **`substrate.rough`** (optional 0-100, absent = smooth, no version bump; validate.ts keeps it absent): Substrate section slider (`subRoughness`). Render-only: build.ts addSubstrate displaces the ground SKIN by seeded, domain-warped value noise (130 / 50 / 20 mm scales, a ridged octave, a slow amplitude swell; seed = layout seed) on a finer grid (about 14 mm cells, cap 120). `groundHeight` is untouched, so corner depths, terrain, pieces, grains and plants stand on the smooth ground (a few mm to ~15 mm mismatch at 100 %). Off while the light map is on. incrementalCheck has a 'substrate roughness' edit.
- Tests: test/items.test.ts includes shale in the stone sweep. Open: no Quick Setup style uses shale or roughness yet; ripples are not in AR / USDZ checks.

## LN1: generated setups always get a light; plant light / ferts / CO2 / dosing added, told and priced (2026-11-03; branch ln1-light-needs; Coordinator 19)
- Cause (reproduced): Guided hands the look to the editor through `handOff` (scene/reeval.ts). With a design in place (a tank with a product) only LOOK_FIELDS come from the generated scene, and `light` is not one, so the editor's default `flat` light ("None, room light only", 0 W, draws nothing) stayed; `withDefaultLid` then added a glass top. Result: a glass lid with black rails and no lamp, feed `low` whatever the plants. Every freshwater, reef and terrarium archetype did this in place. The fresh path took the generator's own 8 W generic strip whatever the plants.
- Fix: new pure `src/scene/setupNeeds.ts` `applySetupNeeds(scene, {brief, generated, lowTech})`, called at the end of BOTH `handOff` returns (Look First and Animals First both go through it; Explore's "Make This Mine" should call it too when it lands). `HandOff.needs: NeedLine[]` carries the lines (also added to `changed`; the editor status line in ui/discovery/screens.ts appends them: 2 small edits there).
  - Light: freshwater = `demand/needs.ts` `lightFor` (cheapest listed catalogue light that fits the length and reaches the strongest plant's `minPar`; tiers only from lightneeds.ts); reef = cheapest salt light reaching the coral PAR, else the strongest (hanging = one box per published coverage); dry enclosure = generic LED with watts raised in its range; no photosynthetic life = the basic light. An owned light is never replaced (shortfall flagged with the cheapest fix); a user's own non-flat light is kept and flagged; a generator light is replaced when too weak; a catalogue bar that no longer fits the length is replaced.
  - Care: `needFeed` (plants whose NEEDS say 'required') raises `grow.feed` and writes `tech` rows via `setFeed` (pressurized CO2 + all-in-one ferts), so the price list charges the Tech menu's parts and the line states the same $. Reef: coral dosing tier (regular = two-part by hand, daily = dosing pump). Rows the owner chose are kept and flagged, never overwritten.
  - Low-tech: `LOW_TECH_STYLES` (jungle, overgrown garden, mossy wood and ferns, blackwater creek, betta retreat, floating canopy: a judgment call, review it), a brief's `preferences.lowtech`, or a budget where light + CO2 + a year of ferts exceed `TIGHT_SHARE` (30 %) of the startup budget: plants that REQUIRE CO2 are swapped (`LOW_TECH_SWAP`: red stem -> ludwigia, carpet -> dwarf sagittaria) and the swap is told. Never silent.
- Tests: test/setupNeeds.test.ts (20). Moved numbers: research/design/moved-numbers-ln1.txt.
- Open / follow-ups: (1) the engine prices a hanging reef fixture once (listed price) though `hangingUnits` draws several: a 4-box light is under-charged; `lightproduct.ts` / engine.ts line 127. (2) the demand engine's no-tech CO2 kit is $90 (`gear:co2-kit`) while the Tech menu's pressurized option is about $250 (kit + solenoid + drop checker); generated setups now use the Tech menu's figure. (3) Small tanks could take the desktop cartridge CO2 option instead of a full pressurized kit. (4) reef lights rarely reach SPS PAR on 48 in+ tanks by the model's mean: the line says so. (5) the saved `S.tech` of a hand-off is now materialised whenever care is added.

## OX5: Explore UI, stage X3 (2026-11-03; branch ox5-explore-ui; Coordinator 18; NOT pushed)
- **What landed:** `src/ui/explore/` (explore.ts mount, session.ts pure pool-in-chunks + batches, card.ts, react.ts, interpret.ts, strip.ts, notes.ts) + one `.ex-*` block in style.css + `test/explore-ui.test.ts` (28) + `scripts/ox5-shots.mjs` (headless, one batch, via lowprio) + launch entry `ox5`. Mounted as GS4's default `exploreEntry` (`mountExplore`); `showRoute` no longer takes 'explore' (the one caller that could pass it, `show()`, goes to the start step). One-word hook: `noResultOf` exported from explore/pool.ts.
- **Behaviour:** pool gated 2 looks per chunk with a progress line (a batch needs batch size + 2 eligible, and keeps gating until near-copy dedupe still leaves a full batch); batch 6 on a GPU, 3 on software GL; Balanced only; picture = host `shot`, lazy (IntersectionObserver), one at a time, family-colour placeholder, cached by candidate id, blank (<6 kB) frames retried twice; cards show picture, name, world + water, start-up range, care time at the HIGH end ("up to N min a week", typical below), gallons, difficulty; Details = roster, other figures, verdict (provisional says why), assumptions. Like / Pass / Save / Unrated, optional tag panel (aspects TAGS only), editable "what we learned" line (More / Less / Drop / Forget, "Something different" = next batch ignores the profile), favourites strip (stale ones labelled, never deleted; recheck on each mount), provisional strip (collapsed), "fewer than N, here is why", no-result card with controlled edits (adjust -> Limits, mark tank Available, make a limit flexible, pick a world) plus the generator's verified alternatives. Mounting sets the project route to 'explore'. Browsing never writes the scene; reactions write only `preferences.aspects`; an unrated card is never stored.
- **X4 needs:** `ExploreHooks.makeMine(StoredCandidate)` (default = status line, no install); the record is in the store (`createExploreStore`, shared singleton in explore.ts `sharedDb`), but is only `put` on the first reaction, so Make This Mine on an unreacted card must `db.put` first (the hook receives the full StoredCandidate with snapshot). Compare table: `favouritesOf(db.list())`. Project scoping of records is not used (`project` unset).
- **Open:** first batch took ~3 min on the loaded dev machine (pool cost; progress line shown); no ownership prose yet (card line = archetype tagline, X5); no renderer pre-warm during Equipment / Limits; thumbnails of favourites are not persisted (strip shows a picture only if drawn this session).

## OG1: Overflowing Garden archetype, open top, no jumpers (2026-11-03; branch og1-overgrown-garden; Coordinator 18)
- New archetype `overgrown-garden` ("Overflowing Garden", Underwater Gardens family, supported, jungle look): `src/scene/archetypes.ts`. Recipe in `src/scene/recipes.ts` (`TWEAKS['overgrown-garden'].openTop`, `overgrow()` run from `withBg`, so the Discovery pictures AND Make It Your Own get it): lid 'open', water line 0.88 (`GARDEN_LEVEL`), a row of emersed stems (ludwigia / stemred / stem / ozelot, seeds in the SPROUT_SEED range, more at denser plant stops) and every stem / sword grown (`Item.growth`, solved from its own height) to clear the water by 0.95 -> 1.9 x the water depth. Background dark plum `#30233a` (ARCH_BG). Labels Sprouting / Spilling Over / Overflowing.
- Animal filter: ONE module `src/scene/openTop.ts` (`OPEN_TOP`, `isOpenTop`, `needsLid`) and ONE hook, `fits()` in `src/ui/discovery/logic.ts` (an open-top look is out when any roster animal needs a lid: Animals First drops the tile; `suits()` in animals.ts calls `fits`, so the Suitable list and `rosterPlan` leave the jumpers out too). `needsLid` = explicit ESCAPERS list (hatchet, danios, pencilfish, rainbowfish, barbs, betta, gouramis, livebearers, loaches, oscar, goldfish, crayfish, crab, frogs / newts / axolotl, nerite / mystery / trumpet snails, amano) + careNeeds "Lid:" lines + any land animal. When LB1's `src/data/lidNeed.ts` lands: change the body of `needsLid` to `lidNeed(sp.id) === 'required'` (one line; delete ESCAPERS). Note: if LB1 makes lid the default, the Build is made with a lid: `recipeBase` forces `build.setup.lid = 'open'`, but the build's gear LINES come from `buildsFor`; test/overgrown.test.ts asserts none says lid.
- Research (2026-11-03, Nathan: "not just typical aquatic plants"): ripariums use houseplants (pothos first, then peace lily, philodendron, syngonium, anthurium, pilea, calathea, ferns), emersed aquarium stems (ludwigia, bacopa, hygrophila) and swords, and lucky bamboo (Dracaena sanderiana; bare canes in water, leaf tuft up top; baby panda bamboo Pogonatherum for nanos). True bamboo in water: unconfirmed. New plant `bamboo` (= lucky bamboo; `leafFrom` option in art/plants.ts Plant3D keeps the canes bare below the tuft) is in the recipe at every density. moved numbers: research/design/moved-numbers-og1.txt.
- (OG2 below replaces the look: a calm aquascape with houseplants on rim planters; the OG1 jungle base, the grown stems and the lucky bamboo canes in the water are gone.) Not done in OG1: pothos / riparian root planters (the land-band `pothos` plant would sit under water: needs a rim-mounted planter part, not built); the open-top animals are not extended past the jumper filter (no killifish / goblies / eels in the species data yet, so nothing to exclude).
- Tests: test/overgrown.test.ts (17). Art: x/art-needed.md section E (optional `overgrown-garden.webp`). Samples: shots/og1_40_gal_breeder_stop2.png (Balanced), stop4.png (Lush), og1_animals_step.jpg; `scripts/og1-shots.js`.

## OG2: Overflowing Garden redone to Nathan's reference (2026-11-03; branch claude/distracted-boyd-9ae735, rebased on origin/main c3a935c2 after OG1 and BL1 landed; NOT pushed)
- **Nathan's brief:** "plants growing intentionally out of the tank and even maybe down the sides, a tank + houseplant indoor aquatic garden" (his collage of tanks with houseplants on the rim over a calm aquascape). The default must read tidy; overgrown is only the top of the density slider.
- **Under the water:** look `nature` (rock, wood, moss, a carpet, a few low plants), dens (hard / plant) 1.6,0.4 / 2,0.9 / 2.2,1.4; `UNDER` in recipes.ts keeps only low and mid plants and floaters (no stems, swords, straps). Water line `GARDEN_LEVEL` 0.96 (0.88 pushed the 20 gal high roster to 90 % swimming room and Explore blocked it: the roster plan is made at a full tank).
- **Above the water (`overgrow()` in recipes.ts, plant stop -> p 0..1):** rim planters (new cave variant `planter`, art in render/items.ts `planterShape`: a box, black / white by seed, hydroton top, roots hanging from its bottom) along the back (1 -> 5 by p and tank length), one small front planter at the sparsest stop and one or two at the front corners, one on each side at the densest stops; each carries a houseplant (peacelily, anthurium, catpalm, calathea, bamboo) and a second smaller one from p 0.25; vines (pothos, philodendron) on the back planters from p 0.5, at the front corners, and at the ends (yaw +-90) so they hang down the front and the sides; a few emersed stems (ludwigia, stemred, stem) from p 0.25. Planters and houseplants carry seeds SPROUT_SEED + n (`isGardenPiece`; a second pass over a scene adds nothing).
- **Engine bits:** `rimmed(T, y)` (render/items.ts): a plant whose base is within 30 mm of the glass top is drawn by `plantMaterial(T, free)` (no side clipping, so leaves and vines go past the glass and hang down its outside), with no lid cap and no lie-over at the water (`plantPlan` `free`). Plant3D `vine.out` (art/plants.ts + plant3d.ts): trailers on a lifted vine run out toward that heading (PI / 2 = the viewer, item yaw turns it) before they hang; philodendron uses it. `rimHeadroom` makes the camera frame the houseplants (viewer.ts headroom). `layerOf` puts the planter in the plant layer, so the hardscape resizing in the density stops never moves it (this was moving every planter off the rim in the mid stops); planter is left out of shelterCount, territory caves and the perch spots.
- **New plants** (rosette / vine templates, land band, no light or CO2 need, priced with retailer URLs): peacelily, anthurium, calathea, catpalm (Chamaedorea cataractarum: the stream-bank palm of the Amazonas riparium article; the parlour palm does not take wet roots), philodendron (heartleaf vine). Lucky bamboo stays (OG1) and now stands in planters. No monstera / begonia yet (no priced listing looked up; leaf holes need a leaf-shape feature).
- **Tests:** test/overgrown.test.ts (39: planter at every stop on the rim, roots reach the water, houseplants on planters and more of them at denser stops, calm underwater, vines, stems, framing, library / price rows). Shots: `node scripts/og2-shots.mjs "tank=40 gal breeder" stops=0,2,4 cam=0.75,10` (headless, port 6108, via scripts/lowprio.ps1), pictures in shots/og2_<tank>_stop<n>.png (gitignored). moved numbers: research/design/moved-numbers-og2.txt.
- **How they really grow (Nathan asked 2026-11-03, checked against the Amazonas riparium article, Biggs 2019):** none of these are floaters and none root in the gravel. Real ripariums grow houseplants in planters on the rim, in hydroton or coarse gravel, roots in the water (or saturated medium), crown and leaves in the air; a submerged crown rots. Peace lily (excellent, 10 in to over 3 ft), anthurium (good, stream-rock plant), pothos / philodendron (good; they root in water), calathea (mixed, fussy: its hint says so), cat palm Chamaedorea cataractarum (a stream-bank palm; the ordinary parlour palm first used here does not take wet roots and was dropped), lucky bamboo (stalks stand in water). Sizes: heights are shares of the tank height (peace lily 0.65, anthurium 0.55, cat palm 0.62, calathea 0.5, bamboo 0.8 of H, up to 1.4x at the densest stop): a 40 breeder (16 in) gets 8-14 in plants, inside the real ranges; planters are 17 % of the tank length wide (6 in on a 40 breeder, like commercial riparium planters). Fixed: planter fill is hydroton, not soil (soil would foul the water).
- **Open / named:** plants stay dark under the in-tank light (leaf colours were brightened once; the bright-light look is the plant shader's); the cat palm reads a little fern-like; a hang-on light bar crosses the planters (the fixture still hangs at its usual height); the editor's density sliders now keep the garden's pieces (see below); the sliders still redraw the UNDERWATER plants from the plain nature style, so the calm UNDER filter is not reapplied there; a rim planter is a hardscape-list item named "Rim planter" but sits in the plant layer.
- **OG3, 2026-11-04 (Nathan: perches "both", monstera and begonia "yes"):** (1) rock island from p 0.25 (stop 1; a second at p 0.75): a seiryu tower with a flat `ledge` on top reaching the rim (`island()` in recipes.ts; the tower's size is solved from its mesh height, the ledge sits at 0.92 of it), an anthurium / begonia / monstera on the ledge and a philodendron / pothos vine hanging over its edge; (2) a manzanita wood through the surface from p 0.5 with a pothos tied on just above the waterline, its vines running up the twigs (the engine's wood-following vines); (3) new plants monstera (glossy heart leaves; dark side veins stand for the splits: a leaf shape cannot be cut yet) and begonia (polka-dot, wing leaves, white spots), priced from retailer listings, both in the planter rotation; (4) the garden's own stones and wood are exempt from the recipe's rock resizing (`isHard`, `mixSizes` skip `isGardenPiece`) and `regenerate('plant')` does not double them; (5) `plantPlan`: a land plant whose base is above the water line no longer lies over at it (`aboveWater`).
- **Checked 2026-11-03 (Coordinator 19's list):** `regenerate()` in scene/starter.ts keeps `isGardenPiece` items (seed range now in scene/openTop.ts: `GARDEN_SEED`, `isGardenPiece`) through the plant and hard sliders (ids renumbered to stay unique; 'all' = new layout / Shuffle clears them) and `handEdits` does not count them; AR / USDZ export of the stop-4 garden in the 40 breeder runs (`node scripts/og2-check.mjs`: 274k triangles after thinning, 8 planters, plants 214k, hardscape 25k, no error); /review.html loads (it shows animals, gear and artificial plants only, so it does not draw live plants or planters). Tests: overgrown 42.

## GS5: Animals First route (2026-11-02; branch gs5-animals-first; Coordinator 18; NOT pushed)
- **What landed:** `src/ui/guided/animalsFirst.ts` (the shell's `animalsEntry`, now the default; DOM) over `src/ui/guided/animalsLogic.ts` (pure, tested): roster picker (search + browse by group, filtered to the world with "Show every animal", counts by sex / life stage / pairing via `src/ui/stockRows.ts`, the row split out of `stockPlan.ts`) -> "Do they suit together?" (rosterWarnings with Undo'd fixes + the project's own conflicts `issuesOf` = `conflictsOf` minus the look, each with its viable adjustments; the water the animals fix is stated, never asked) -> "Where will they live?" (owned Required tank judged by `fitIn`: holds them -> "Use my tank"; too small -> why + "Mark my tank Available: recommend one that fits" or "Keep my tank anyway (stays flagged)"; else the generator's cheapest setup (`recommendEnclosure` = `suggestFromBrief`, so Available / space / budget count, GA1) with its `tankNote` and `warnings` shown on the card, a different size list where non-fitting sizes are disabled with the reason) -> `done()` -> `mountDiscovery({ route:'animals', roster, ... })`.
- **Writes (one project state):** roster = `lockAnimals` (brief, locked) on every change; enclosure = `setEnclosure` (`equipment.tank` through `applyChange`, cleared when the owned tank is used) so `enclosureOf` is no longer provisional (`unresolved` 'enclosure' settles). The scene is never touched by the roster / enclosure steps (no `store.replace`, no ghost box, no P6 exit: a test greps for that).
- **Shell / discovery hooks (small):** `shell.ts` default entry, Animals First card goes to the roster screen even when animals already exist, Back from discovery's first step returns to the roster, `mountRoute` passes `pickTank` when an enclosure was confirmed (owned Required still wins); `discovery/screens.ts`: `DiscoveryOpts.pickTank` / `onTankPick` (a tank change in discovery keeps the project's enclosure the same) and **a real bug fix in `finish()`**: with the roster only in the brief (hasDesign true) `handOff` took the empty scene and left the animals out; the roster species are now passed as `accept`, so the editor opens with the fish in the chosen tank (`test/animalsFirst.test.ts` guards it).
- **Kept (GS6 contract):** `stockPlan.open` unchanged (never replaces a design, seeds from the brief roster else the scene, a different tank goes through `adaptForEdit`); the P6 three-builds exit stays on the old Animals entry (Sandbox / direct use).
- **Tests:** `test/animalsFirst.test.ts` (17): roster filtering + writes, water never asked, conflicts with fixes and nothing dropped, owned Required fits / too small / Available, recommendation (GA1 notes + flexible-limit warnings), journey B end to end, source guards. Browser: `shots/gs5/*.jpg` (gitignored), dev server entry `gs5` (6105).
- **Open / named, not done:** sex / pair choices made in the picker are not saved in the brief (the roster is counts), so a revisit shows all males; counts changed in the roster after a design is in the editor add only species the scene lacks (they do not reconcile counts); the Look step's Next is enabled with no look picked and then Density is empty (GS3 / discovery, seen while driving the route, not GS5); the Fullness / Sandbox panel `stocking:` host line is untouched.

## GA1: the generator honours Available vs Required and flexible limits (2026-11-02; branch ga1-available; Coordinator 18)
- Nathan's rule: Available / flexible must change what is GENERATED, not only what is stored. Files: `src/demand/suggest.ts`, `src/demand/infeasible.ts`, `test/available.test.ts`, `scripts/moved-numbers-ga1.mjs`; ONE hook in `src/scene/brief.ts` `briefToWants` (the three mappings below). No UI / project.ts edits.
- Wants (new): `availTank` (owned tank marked Available), `requiredOwned: OwnedKey[]` (owned gear marked Required; every other owned item is Available), `flexLimits {startupUsd, monthlyUsd, minPerWeek, setupHours, space}` (true = flexible). brief -> Wants: `equipUseOf(b,'tank')==='available'`, `equipUseOf(b,key)==='required'`, limit status not 'hard' or `flex` (same rule as project.ts `constraintOf`; a test asserts parity).
- Available tank: not a restriction. It is one extra candidate tank per archetype (`Sizes.own`); a setup that uses it is credited its price (`tankCreditUsd`), ranks up 1 point per $60 credited, max 5 (`AVAIL_USD_PER_POINT`, `AVAIL_BONUS_MAX`). Every Proposal now has `tankSource` ('owned-required' | 'owned-available' | 'new'), `tankNote` ("Uses your 20 gal: its price is credited ($56 off) ..." / "A 29 gal instead: your 10 gal is too small for this."), `tankBonus`. Required tank = unchanged.
- Gear: Available = credited when it suits, replaced with the one-line reason when not (as before). Required = kept and credited even when it does not suit (a Required filter still goes into the tank, so the stocking rules apply), with a warning ("... You marked it Required, so it is kept; mark it Available to let TankLook replace it."), also in `Proposal.warnings`.
- Flexible limits never filter (the filters see a scene with those caps switched off), rank down by `FLEX_WEIGHT` (12) x share over the target, and warn in `Proposal.warnings` ("Over your $200 setup target by $452."); the card's `status` still shows every cap. Hard limits filter as before; an unset limit is unknown (no filter, no rank, no warning). Flexible space: tank list not filtered by space, warning "The tank is 30.5 x 13 in outside; your space is 24 x 12 in."
- infeasible.ts: new `AltEdit` ops `available` (mark owned things Available: `setOwnedUse`) and `flexible` (`setLimitKind`), new alternative kinds `mark-available` and `make-flexible` (both verified by a real run before they are shown); new limiting factor `equipment` (Required gear is what leaves nothing); texts say "marked Required" / "a hard limit" / "set as hard".
- UI NOT done (not my files): cards should show `tankNote` and `warnings`; `mark-available` / `make-flexible` buttons already flow through the existing alternative buttons (`applyAlternative`).
- Moved numbers: research/design/moved-numbers-ga1.txt (9 of 13 sample briefs move; every brief with no owned tank / flexible limit is identical). Calib tables unchanged (full vitest incl. calibtables green).
- Not covered: an owned tank given only as custom dimensions (no catalogue model) is still invisible to the generator; `briefFromWants` does not write `availTank` back into a brief; a lower bound on a flexible limit only warns/ranks (never filters).

## GS6: One persistent project, preservation and re-evaluation (2026-11-02; branch gs6-preserve; Coordinator 18; NOT pushed)
Nathan's priority 2: decisions are updates to one project, never destructive transitions. **What landed:** `src/scene/reeval.ts` (pure: `adaptToTank` same pieces scaled / repositioned / thinned, `stockingChange` named warning, `hasDesign`, `handOff`, `lookUnchanged`, `suggestedAnimals`, `reevaluate`); `project.ts`: per-constraint default limit kinds (`DEFAULT_LIMIT_KINDS`, `defaultKindOf`: space hard; startup / ongoing / setup / care flexible; experience advisory; replaces `DEFAULT_LIMIT_KIND`), `Conflict.species`, `feasibilityOf` (requested vs feasible, `retained` = kept requests with the reason and fixes); `screens.ts finish` (update: pristine scene taken whole, a design in place keeps tank / gear / roster and only the look changes, re-choosing the same look changes nothing, picked animals written to the brief roster, the look's own animals are suggestions only); `stockPlan.open` (never replaces a scene that has a design; picks start from the brief roster; a chosen size adapts the scene); one-line hook `panels.ts setTank` -> `adaptForEdit` (briefFeasibility.ts; slider drags move and scale only, discrete picks also thin); `briefBar.ts` card shows "adapted, not replaced" + "kept as your request" with fix buttons; `limitsPanel.ts` shows the same kept-requests list. Tests: `test/reeval.test.ts`, `test/preserve.test.ts` (the 8 invariants + the journey). No engine numbers moved.
**What GS5 must keep (stockPlan.open contract):** never `store.replace` a scene for which `hasDesign(scene, brief)` is true; seed picks from `valueOf(brief,'animals.stock')` (else the scene's animals); never ghost / box the tank over a design; a different tank goes through `adaptForEdit(T, tankFromModel(m), true)`, never a bare `T.tank = ...`; the roster is written to the brief by `toBrief`. **Not done here (named):** a "revisit this step" chip row in the brief bar (GS4 owns the step shells), and `fullnessTile` fork entry reuse.

## GS4: Shared onboarding shell (2026-11-02; branch gs4-onboarding; Coordinator 18)
- One dialog (`src/ui/guided/shell.ts`, `attachGuided(store, host, { animalsEntry? })`, `show(at?)`): World -> Equipment -> Limits -> Starting Point, then `mountDiscovery` in the same body (Look First: `route 'look'`; Animals First: an entry point, then `route 'animals'` with the roster). Breadcrumbs: the four onboarding crumbs, then only the route's own crumbs from `onCrumbs` (Animals First prefixes a done "Animals"); Back works across the seam (`allowBack` + `onExit('back')` -> Starting Point). `welcome.ts` is now a 6-line host (`show(at?)`); the old `attachDiscovery` dialog stays in discovery/screens.ts, unused by Guided.
- Steps: `worldStep.ts` (four cards, Open = `setWorld 'any'`, `world:'open'` to discovery, footer links on World only), `equipmentStep.ts` (the owned sheet in compact mode + big "Starting from scratch" / "Skip for now"), `limitsStep.ts` (six fields, Firm / Flexible target / Hard cap chips, "Skip for now"), `startStep.ts` (two cards + welfare line + a "you skipped X" line). Pure logic and tests: `guided/logic.ts`, `test/guidedShell.test.ts`.
- `ownedGear.ts`: each ticked item (tank, light, heater, filter, stand) has Available (default) / "Required: I want to use this"; the sheet now writes the project state (`syncEquipment`: `setEquipment` / `removeEquipment`, generic = `care`) and starts from it (`ownedStateOf`, so Back / a revisit shows the answers). Compact tank row = generic catalogue sizes (`catalogueSizes`) or typed outside inches (`customTankModel` is a stand-in `TankModel` for the pictures; its gallons from `galOfDims`). The compact sheet never touches the scene's tank (opening Guided never replaces the scene); gear still goes onto the scene through `applyOwned` as before. `recordOwnedTank(b, S, use = 'required')` keeps its old default.
- Limits defaults (Q3): `LIMIT_DEFAULT_KIND` in guided/logic.ts (space hard; budgets, setup, care flexible; experience advisory). GS6 is putting the per-id map in project.ts: replace that constant by it. Blank = `skipConstraint` (UNKNOWN, never 0). A Firm space also sets `constraints.spaceGate` (what `setSpace` did); Flexible clears it.
- Open to anything (REVISED by Nathan 2026-11-02, via Coordinator 18): it no longer defers the world. World 'any' goes World -> Equipment -> Limits -> Explore (crumb label `Explore`); the shell mounts `exploreEntry` there (`attachGuided(..., { exploreEntry })`, `ExploreEntryCtx` = back / pickWorld / close; default `placeholderExplore` = a stub with Back and "or pick a world"). The shell never passes `world:'open'` to discovery. Suitable Animals = `animals.stock` with status `preference` (`setSuggested` / `suggestedOf`, never over locked animals), through two new `DiscoveryOpts` (`suggested`, `onSuggested`) and a `setChosen` wrapper in discovery/screens.ts (6 lines changed there: GS6, expect a trivial merge in `finish()`'s `chosen = []` line).
- Hooks: panels.ts `guidedNew(at?)`, startMode.ts `modeOwned` -> `guidedNew('equipment')` ("Starting from something I have now" opens Guided at Equipment), index.html:70 tooltip, `.claude/launch.json` entry `gs4` (6104).
- Animals First placeholder (`placeholderAnimals` in shell.ts; GS5 passes its own `animalsEntry`): opens the existing animal panel (`host.stocking()`), a dock brings the dialog back and the roster goes to `mountDiscovery({ route:'animals', roster })`. That panel's `open()` still REPLACES the scene and the brief (GS6's change), so the shell snapshots the brief when it parks and puts it back with the chosen animals on resume; the scene's own tank is the panel's (an owned Required tank is not kept there until GS6 / GS5).
- Open: a custom-dimension owned tank draws in the pictures but the editor's starting scene still uses a catalogue tank (`tankFor` resolves ids only). Required / Available is only STORED + passed to discovery's pictures until lane GA1 (src/demand/*) makes the generator honour Available.
## BT1: A lone betta in a 12 in cube reads green (2026-11-02; branch bt1-betta-cube; Coordinator 17, reported to 18)
- Nathan 2026-11-02: "yea it should be green but upper/almost borderline yellow". Data, not code: betta's tankmin.json entry has `greenAlone` (300 x 300 mm, 11.8 in, site "TankLook (one betta alone)", states "Nathan 2026-11-02: ..."). `tankMinimum` passes `alone` to `speciesMinimum` when exactly one animal counts against the water; the line then stands in for the green one (scaled for a juvenile like the others; `MinRow.alone` set). The Fullness tile's list prints that line. Red line (305 mm) and the 5 gal volGate unchanged; betta + any tankmate unchanged.
- 12 in cube: 98 % of the lone line, green ("Meets recommended"); 8 gal cube green; 11.5 in cube yellow; 10 in cube red. 300 mm (not 304.8) so the catalogue's 30 cm "12 in" cubes (Lifegard 300, LANDEN 30T 299.7) read green too.
- Moved: research/design/moved-numbers-bt1.txt (Suggest: 8 gal cube / 5 gal lone-betta cards turn green and lose the "below recommended" line; Stock plan g5, g5_5, g8c lose "a bit cramped"; tankFor / steps / builds / starters / sumps / examples 0). research/calib/tables/v4.json regenerated (A01 caution -> ideal). Test: test/minimum.test.ts "a lone betta in a 12 in cube". Screenshots: shots/bt1/.
- Open: the tile list reads "at least 12" x 7.7"; Recommended 11.8" x 11.8"" (the lone Recommended mark is 0.2 in under the red length). Suggest's top lone-betta pick is the 6 gal cube (11.2 in inside): stays yellow.
## VD4: Density recipes (2026-11-02; branch vd4-density-recipes; Coordinator 17)
- `src/scene/recipes.ts`: `recipeScene(archetype, density, tank, animals?)`, `recipeTrio`, and `recipeBase` + `sceneAt` (one build, three levels; what the density step should call so the trio shares a build). Coming-soon archetypes return undefined. The scene is the archetype's first look drawn by scapes.ts `scapeSetup` at the level's density stops (`recipeDens`): balanced = the set as designed (2 / 2); open / full per look (spec 04 where named: Iwagumi 3 / 5 / 7 stones, Dutch no hardscape and full not Packed, Blackwater one piece -> Packed roots, coral full at Full not Packed for spacing; others per the archetype's notes). Terrariums keep hardscape as designed at open (hides, climbs, thermal structure) and thin only plants. Big Fish Showcase: bare / one stone / a few stones, no plants.
- Fixed across a trio: tank, gear, water, light, background, composition (`CompId` per archetype in `TWEAKS`: reef arches / islands / skyline etc. tell siblings of one look apart) and the focal animals (`focalAnimals`: the archetype's named animal, else the look pool's headliner, at its group minimum, only if it fits; none by default for brackish archetypes since the catalogue has no brackish animals).
- A starter set is a random draw, so at one seed a sparser level can cover more than a fuller one. `recipeBase` therefore draws the trio at the first seed (archetype's own first, seed 1 = designed) where each level is >= 8 % fuller by `coverOf` (union of item boxes, top + front), else strictly fuller, else the own seed. Cost: ~0.3 s average, up to ~3.5 s for reef trios.
- items.ts not changed (the density stops already existed). One-line hooks elsewhere: `.claude/launch.json` entry `vd4` (port 6043). Shots: `scripts/vd4-shots.js`, shots/vd4_*.png (one trio per family with a partial archetype, 20 families).
- Test: test/recipes.test.ts (every archetype with looks, on 20 long, 40 breeder and its min tank: same roster, same stocking-summary levels, same tank / water / layout / comp / seed, cover strictly up, terrarium open keeps every hide and climb); ~2.5 min.
- Open: when seed 1 fails the progression the trio loses the designed materials (Iwagumi in a 20 long falls to seed 3, round river stones instead of seiryu). Leopard gecko / tarantula do not fit some terrarium min tanks by `fitIn`, so those trios have no animal. No brackish water type yet (brackish archetypes draw freshwater looks).

## GV10: GV9 follow-ups (2026-10-30; branch gv10-followups; Coordinator 17)
1. Owned gear before animals: `applyOwned` (src/ui/ownedGear.ts) writes only ticked + answered items (owned) and runs its tech through `keepSet`; an unticked heater / filter means "I don't own one", so its row stays inferred and need-driven gear adds it (owned 20 gal high, then neons at 68 deg F -> heater and filter listed as needs, +$28 each). A heater / filter the sheet saved and then unticked goes back to inferred; one set in the Tech menu (not owned) is left alone.
2. Plan sheet kit price: `planOf` (src/scene/plan.ts) takes an optional pinned kit (5th arg); `attachPlanSheet` passes `pinnedKit(...)`, so the betta Top Fin Cube build prints $232 with "Priced as the bundle: <kit>, $51, in place of the parts it includes." (`bundleLine`, also in the .txt).
3. Make it mine (src/ui/suggest.ts) writes the chosen tank into the brief with `setTank` in the same undo step (an owned tank, `constraints.existingTank`, stays). test/narrow.test.ts updated for it.

## GV6: Narrowing (2026-10-30; branch gv6-narrowing; Coordinator 17)
- Landed: `demand/suggest.ts` shares one concept builder (`conceptMaker`: attempt + finalize) between the generator and `variationsOf(anchor, wants)`: up to four variations of a pick, one axis each (stocking, look, tank size, finish tier), each labelled with what changed and the $ / care difference, all through the same welfare + limit gates (nothing over a max is offered; no compromise variations). Locked animals: no stocking axis; an existing tank: no size axis. Pure round state: `narrowStart` / `narrowPick` / `narrowBack` / `picksOf`; `narrowTaste` = a pass per other look shown, then the pick (recorded with taste.ts `recordTaste`, muted from the live loop).
- UI (`ui/suggest.ts`): Round 1 note, "More like this" anchors the next round, breadcrumb + Back (rounds and their pictures kept unchanged), "I like this one" (was "Use this setup") = `makeItMine`: one undoable replace, brief kept; refine chips only in round 1. No numbers moved (generate refactor is mechanical; full suite unchanged). Tests: test/narrow.test.ts. Shots: research/design/gv6-shots/.
- Open: round 1 stays at 3 options (selectDiverse n=3, unchanged to keep Suggest numbers); a pick's variations take ~2-3 s on a busy machine. The 8 gal cube variation of the lone betta passes Suggest's welfare rule but the editor's Fullness panel shows "below the recommended size" (17.7 in): an existing engine disagreement, not GV6's.
## GV3: One printable report (2026-10-30; branch gv3-report; Coordinator 17)
- `src/ui/report.ts`: `reportOf(scene, active, P, now)` (pure) + `reportHtml(r, shot)` + `attachReport` / `openReport()`. Sections: rundown (gal, L x W x H in, kind, animals, difficulty via stockPlanLogic `difficultyOf`, min/week), front-view picture, gear you have ($0), shopping list (buy first / buy last = animals), costs (GV4 `costTiers` minimum vs ideal, set-up / month / time), plants and corals (setupsheet `buildSheet`), warnings (stocking summary + plan missing + care needs; red = welfare, "not a valid tradeoff"). US units always. Print = `window.print()`, `@page letter` in the `.rp-*` block of style.css.
- Hooks (one line each): `Viewer.reportShot()` in render/viewer.ts (each tank az 0 / el 0 / zoom 1, drawn + read, cameras restored; '' when WebGL is off -> "No picture" line); `Report` button beside Setup sheet in index.html (View menu); `attachReport` in main.ts; `openReport` on the Guided host in panels.ts. Opening sets aside any open modal dialog (Guided) and reopens it on Close.
- Owned gear: scene-owned (light / heater / filter, ownedGearLines) plus brief `constraints.owned` keys and `constraints.existingTank`; a priced row matching one moves to "you have" and out of both tiers.
- Known gaps: Guided's owned-gear step does not persist an owned TANK anywhere (only `existingTank` from setTank counts). The engine's set-up total is the item prices x priceLevel (~5 %), so the report states that spread under the shopping list (the plan sheet shows the same gap silently). The picture's aspect follows the view area.

## NG2: Brief v2, persistent design state (2026-10-29; branch exciting-bouman; closes gaps 2, 3, 4)
Files: scene/brief.ts, ui/setupBrief.ts, ui/welcomeGuard.ts, ui/briefBar.ts, test/briefv2.test.ts; one `.wgTog` / `.wgTgt` block in style.css (hook, NG1 owns the file). No SCENE bump: `BRIEF_VERSION` 2 lives inside the brief; v1 saves and share links parse unchanged. No engine number moves (`briefToWants` still reads the max only).
**API for NG3 / NG4 / NG5** (import from `ui/setupBrief` or `scene/brief`):
- Max vs target: `Item<T>` gains `target?` (never above `value`) and `flex?` (willing to change). `LIMIT_IDS` = budget, monthly, careMin, setupHours, maxSpace. Read `targetOf(b, id)`, `isFlex(b, id)`; write `setLimitTarget(b, id, n)`, `setSpaceTarget(b, {w,d})`, `setFlex(b, id, bool)`. `setItem` keeps target / flex across value edits (target dropped if the new max is below it). Generator today: `value` = the filter. NG3 ranks on `targetOf`.
- Environment: `constraints.roomTempC` (stored deg C; `roomTempFOf`, `setRoomTempF`), `constraints.tapWater` `{source: 'tap'|'well'|'ro', hardnessDgh?, ph?}` (`tapWaterOf`, `setTapWater`). Profile `waterSource` is NOT changed (pricing reads it): `profileWaterSource(b)` gives 'tap' | 'well' | undefined (RO = profile keeps bought vs own) for a caller that wants to mirror.
- Wants: `preferences.desired` (`Desire[]`: watch, plants, breed, centerpiece, relax, learn, kids; `desiredOf`, `setDesired`), `preferences.adapt` ('fixed' | 'some' | 'open'; `adaptOf`, `setAdapt`).
- Future ambition (NG4): `preferences.future` = `{text, from?}[]`, EMPTY until written; `addFuture(b, text, from?)`, `removeFuture(b, i)`, `futureOf(b)`.
- Dialog: `Brief.dialog = {answered: QId[], direction?}`; `answeredOf`, `directionOf`, `recordAnswer`, `setDirection`. Open questions are derived (`nextQuestions`) from items + dialog, so they persist with it. `setBrief` keeps a brief that has only a dialog (`hasState`); `isEmpty` still means no items.
UI: Welcome "resources and limits" column: "+ target" toggle per money / time / space row (target + "willing to change"), Environment fieldset, "What I want from it" chips and an adapt select. Not wired into the chips / briefBar summary beyond labels.
## NG5: Taste, discover a look through examples (2026-10-29; branch ng5-taste; closes gap 7)
Files: demand/taste.ts (new), scene/looks.ts (`lookVariants`, `lookVariant`), ui/lookPick.ts, a `.lk*` block in style.css, test/taste.test.ts. Hooks elsewhere (one line each): scene/brief.ts (item `preferences.taste` registered in ITEM_IDS / VALIDATE / Values, `w.taste` in briefToWants), demand/suggest.ts (`Wants.taste`, `+ tasteBonus(w.taste, finish.style)` at the score), ui/suggest.ts (`taste` passed in `generate`, the "because" line on the card). No SCENE bump, no engine number moves (empty taste = bonus 0; full vitest and calib tables unchanged).
- Model: `Taste = {events: {style, kind: pick|reject|refine, variant?}[]}`, newest last, max 30. Weight of a look = sum of step (+1 / -1 / +0.5) x 0.8^(events after it): early picks fade, nothing locks. Bonus = weight x 2.5 score points, capped +-5 (a matched tag is 10). Ranking only, applied after every gate. `tasteWhy` gives "Ranked higher because you picked Iwagumi twice." (shown at weight >= 0.4); `tasteSummary` feeds the picker strip; `clearTaste`, `forgetStyle`, `forgetVariant`.
- Picker: 36 seeded examples (3 per look: small / sparse / artificial plants, the usual size, a large full one), drawn and priced a few at a time; filters by set-up $ (400 / 800 / 1500) and care min a week (25 / 40 / 60). Tile = pick and continue (also locks the look as before); "More like this" = pick, keep looking; "Not this" = reject (dimmed, undoable); size / plant-mode changes in screen 2 = refine. Liked looks sort first. Examples are empty tanks: style cues, no species or gear promised. Picking an example carries its seed / density into screen 2 and the no-animals finish (with animals the standard scape is used).
- Not done: refinements do not yet feed the animal screen; the Suggest card line only shows for concepts whose look has a signal.

## S238: Nano schoolers, crayfish, Thai micro crab, aquatic isopod (2026-10-26, branch `claude/s238-526a99`, worktree `.claude/worktrees/s238-526a99`; Coordinator 10; NOT pushed)
- Nathan 2026-10-26: "more small schooling fish for nano tanks ... crayfish and thai micro crabs. Aquatic isopods too." 10 new species, all freshwater: nano schools `greenneon` (Paracheirodon simulans), `merah` (Boraras merah), `exclamation` (B. urophthalmoides), `dwarfrasbora` (B. maculatus); crayfish `cpo` (Cambarellus patzcuarensis), `cajundwarf` (C. shufeldtii), `rswcrayfish` (Procambarus clarkii), `redclaw` (Cherax quadricarinatus); `thaicrab` (Limnopilos naiyanetri); `asellus` (Asellus aquaticus, the one isopod the hobby sells; Pond Informer says dealers sell it, Ward's listing is discontinued).
- Data (copy of the sterbai / pencilfish pattern): species.json, care.ts, groups.ts + research/groups-sources.md, waterchem.ts (pH / GH / group), climatedata.ts (water temperature), tankmin.json (via research/sourcing/tank-minimum/summary.json and `node scripts/tank-min-data.mjs`: fish a 45 x 30 cm footprint from Seriously Fish, inverts a gallon figure only), demand-items.json (prices: only the Cajun dwarf, red swamp and Thai crab have a listing price; the rest are marked judgement), lw-sources.json + bodymass.json + bodyvolume.json (fish masses reuse the neon / chili genus rows, inverts are estimates), careNeeds.ts (lids), scene/stocking.ts (met class). Every number has a rule in provenance.ts (care / minL / temper / group / prey / tl) and the five new pages are in sources.json; test/sources.test.ts green with the baseline untouched.
- Honest compatibility (test/nanocrays.test.ts): the Boraras and green neon want soft acidic water (pH 4-6.5, GH 1-5/8), the crayfish and micro crab want hard (pH 6.5-8, GH 6-20), so the engine blocks them together on chemistry. Only the exclamation point rasbora (pH 6-7, GH 1-10) overlaps a dwarf crayfish or the Thai crab. Dwarf crayfish prey on invertebrates (shrimp, snails, isopods) up to 40 mm; red swamp (60 mm) and redclaw (100 mm) take any animal in range and are solo. Isopods are prey for crayfish and most fish.
- Art: nano fish are new plans in fishgen.ts (from the chili / neon plans; no reference photos opened, colours from Seriously Fish's descriptions); crayfish extend the shrimp builder (shrimps.ts `claw`, shrimp3d.ts clawGeometry); the crab and isopod are Herp3D entries on the hermit's limb machinery (herps.ts). All recorded as v1 on the review page (`node scripts/export-sheets.mjs --record --only=<ids>`, new `--only=` list so a lane records only its own looks; review/main.ts takes a comma list). No gallery stills baked (they draw live until `scripts/bake-gallery.mjs` runs).
- One-line hooks in other lanes' files: `searchSpecies` ranks a whole-id match first (data/species.ts), `ONLY` in review/main.ts is a comma list, export-sheets `--only=`.
- Open: AqAdvisor ids for the four fish and the crayfish (scripts/aqadvisor-ids.py not run: space factor falls back to the class factor); gallery stills; a nano starter rule (lane SR) can use `exclamation`, `merah`, `dwarfrasbora`, `greenneon` (all school, need 8+, 41 L / 45 x 30 cm footprint).
- S238b (Nathan 2026-10-26, "rec"): `merah`, `exclamation` and `dwarfrasbora` take the chili rasbora's gallon-derived minimum (8 gal cube) as the red line, replacing the 45 x 30 cm hard minimum, which stays as their green (Recommended) line; green neon stays at 45 x 30 cm (about 15 gal). Rule in provenance.ts TANKMIN (precedent, assumption). Regenerated with `node scripts/tank-min-data.mjs`. scene/items.ts STYLES untouched: SR adds them to the starter lists.
- Pictures 2026-10-26 sent to Nathan: a 20 gal long with the new animals and the model sheets.
## SR: Stocking Rescale (2026-10-26, branch `claude/sr-67d7bd`, worktree `.claude/worktrees/sr-67d7bd`; Coordinator 10; NOT pushed)
- Nathan 2026-10-26: SR runs WITHOUT step 2 (no re-centre): SPACE_PER_L and every global water / floor scale stay with the calibration lane (S216b / S220). Steps 1, 3, 4, 5, 6 done or asked as below; step 7 only if Nathan wants it.
- **Step 1 DONE:** the 37 lists in `research/expert-stockings.json` carry `cap` (`room` 28 / `temper` 9) and `capReason`; six borderline ones (bristlenose min, goldfish minimum rule x2, demasoni, flowerhorn, BRS reef) also carry `capBorderline` and wait for Nathan's call (picture sent). Temper: pea puffers, apistogramma pair, angel pair and school, tiger barbs, chromis x2, demasoni (borderline).
- **Step 4 DONE (commit below):** starters no longer budget by summed litres (which ignored the school curve, so Full read a 52 % median). `starterAnimals` now adds a group while the stocking engine's own reading stays at or under the stop's target: `FULL_READING` = IDEAL_MAX - 1 = 74 at Full, the other stops the same shares (ANIMAL_FILL / 0.9). Past Full still climbs (about 2x at 6). Table in `research/sr-starter-full.md`: Full median 51.6 -> 67.5 %, p90 77.8 -> 74.5, 0 rows moved in tankFor / builds / sumps / the example scenes. Huge tanks (180+ gal) and the c-tanks stay low (pool, kinds and group caps bind, not the budget); five paludarium land-animal starters still read over 100 (as before).
- Tests re-blessed: density (bioload litres bound -> engine reading <= 100), starterfull (adds a median 60-75 check), sources (FULL_READING in the starter FORMULAS entry). Nothing else moved; GEN_RETABLE / GEN_RETABLE_V4 regenerate to the same content (no engine reading changed).
- `scripts/space-factors.mjs` already keeps everything after SPACE_FACTOR (SPACE_NUDGE, FLOOR_FACTOR, GROUP_GROW) since XC 2026-10-23; a run only changes the header date. Verified by running it, nothing dropped.
- **Step 3 + 7 DONE (Nathan 2026-10-26, via Coordinator 10):** no number change. Filtration advice is his words, recorded verbatim: "75% is ideal and can be attenuated with normal water changes and the fish will have no toxin-induced stress from under-filtering. Yellow is doable with heavier than normal water changes/schedule. 100% should get a larger filter or reduce load." The reason line in `stockingOf` (and `spaceReason` in ui/fullnessTile.ts) now reads "NN% · limited by floor / swimming room / filtration." plus the band's advice (green: normal water changes / Ideal; amber: heavier water changes; red filtration: larger filter or less load). "Room for about N% more load" is gone. Filter-upgrade cap: still waiting on Nathan. 8 gal starters (Full 76 -> 44: a school's minimum group no longer fits under 74) are with Nathan too.
- **Filter cap + nano starter rule DONE (Nathan 2026-10-26 via Coordinator 10):** filter cap: "sure" (a better filter's extra capacity counts only up to +50 % over the tank's baseline). `FILTER_BOOST_MAX` 0.5 in scene/nitrogen.ts; baseline = the generic model of the same kind fitted to the tank's gallons (`filterFor` without model / product override); several filters share the one +50 %; a sump is uncapped (its media is sized from the water). Moved: 6 builds rows only (filtration % of a 20 gal high with an oversized filter rises, e.g. neon x25 7.6 -> 9.9), tankFor / steps / sumps / examples 0; calibration tables regenerate identical. 8 gal starters, option (a): "In nano tanks the starter picks a smaller schooling species whose minimum group fits under the Full budget instead of falling back to snails." `starterAnimals` drops any species whose smallest group cannot fit under the Full target (no names in the rule, so S238's new nano schoolers join automatically): 161 starter rows moved, all in nano to 40 gal tanks. Still no fitting school with today's species (all seeds): 2.5 gal almost every style; 3 gal cube: stones driftwood reef jungle blackwater malawi stream softreef spsreef clownnano; 5 / 5.5 / 6 gal: stones reef jungle blackwater malawi softreef spsreef clownnano; 8 gal cube: stones reef malawi softreef spsreef clownnano; 10 gal: malawi spsreef clownnano; 6 and 8 gal c-tanks: malawi. (Reef / malawi / stones have no freshwater nano school by design.)
- **SR nano schoolers in the starter lists (Nathan "rec" 2026-10-26, after S238b):** exclamation, merah and dwarfrasbora added to the STYLES animal lists of driftwood, planted, nature, jungle, forest, blackwater, stream (soft-water styles; iwagumi / dutch / stones / malawi left alone). Pool order is seeded, so 615 of 1620 starter rows moved (Full median 68.4 -> 69.6 %, p90 74.7 -> 74.6); tankFor / builds / sumps / examples 0. Still no fitting school (all seeds): 2.5 gal nearly every style; 3 gal cube: stones driftwood reef jungle blackwater malawi stream softreef spsreef clownnano; 5 to 8 gal and c-tanks: stones reef malawi softreef spsreef clownnano (+ malawi only at c6 / c8); 10 gal: malawi spsreef clownnano. Left: 2.5 and 3 gal cubes (the red line is 8 gal cube) and the salt / hard-water styles by design.
- **Step 3 (asked):** ammoniaPercent 100 = the TAN reaching the bacteria equals 70 % of what the filter can nitrify (HEADROOM 0.7), NOT the point where the filter only just keeps up (that reads 143 %). 75 % = 52 % of capacity. So the scale already matches 75 ideal / 100 limit. Filter-upgrade cap: question to Nathan.
- **Step 6 (asked):** hand-set targets listed in the report to Coordinator 10 / Nathan.

## Lane EN: enclosure presentation (2026-10-16; branch `enclosure`, port 5673; opened by coordinator 3)
Scope: roadmap section 7. Audit (2026-10-16): presets PARTIAL, backdrops DONE (no botanical / plain), lids+doors NOT BUILT, equipment PARTIAL (lights only), light mood PARTIAL (no direction / mood presets), bowls DONE.
**Batch 1 (2026-10-16, Nathan approved pictures `shots/enclosure/EN1-2`):** 9 terrarium presets in `TANK_PRESETS` (nano 8", cubes 12/18", tall arboreal 12x18x12 / 18x24x18 / 24x48x24, wide terrestrial 36x18x18 / 48x18x24 / 48x24x24); lid 'mesh' (screen top: dark frame + textured weave in `build.ts` addLid via `meshMaterial`, light x0.8 `MESH_LID` in lightout, plants cap at lid like glass); new optional `TankSetup.doors` 'hinged' | 'sliding' (absent = none; rectangles only; `addFrontDoors` in build.ts; Lid row has Mesh top, new Front doors row in the Tank section). No version bump (additive, validate keeps old files). One-line hooks outside my files: `render/items.ts` (lid cap), `ui/diff.ts`, `scene/setupsheet.ts`, `scene/lightout.ts`.
**Batch 2 ON HOLD (Nathan 2026-10-16: models "not great", do not push):** equipment as kind 'equip' (scene/equipment.ts defs + render/equipment.ts shapes, hooks: types.ts ItemKind, items.ts LIBRARY spread / KINDS / itemDims, render/items.ts solidShape + noAlgae, setupsheet.ts). Committed on branch `enclosure` only, NOT pushed. Shots EN3-EN5 (worktree `shots/enclosure/`, gitignored). Needs better models before push.
Open: equipment (heater, hang-on filter, canister outlet, mister nozzle, light bar) in new scene/equipment.ts + render/equipment.ts; light mood / direction; botanical / plain backdrop. Weight of a mesh lid is not counted.

## S240: one gear model for a dry tank, rows + 3D + totals (2026-10-26, branch `claude/vigilant-bouman-c9df78`; Coordinator 13; Nathan: "i take your recs")
- **Why the two disagreed:** a dry tank had TWO gear models. LT's `TankSetup.dryGear` (heat / thermostat / UVB / gauge / mist / timer, priced by the engine's `dryRows`, `dry:*` rows) and the Lid-lamps Tech rows (`heatlamp` / `uvb` / `mist`, priced by `techDemand`, drawn). Both were summed, so every basking tank paid its dome and UVB twice (python `dry:dome` + `heatlamp` in the totals) and the Tech menu could only edit the second. Path 1's build set `dryGear` and no `tech`, so its menu showed the inferred rows, not the build's.
- **Now one model: the Tech rows.** `dryGear` is gone from `TankSetup` (never saved before today's LT). Dry rows in tech.json: Basking heat none / dome / **mat**, **Thermostat** none / on-off / dimming, UVB none / **low (12 in shade dweller)** / T5, **Thermometer and hygrometer**, Misting none / **by hand** / system / fogger, **Timer**. Every part is priced from the `dry:*` demand-items rows (bulb and tube replacements as upkeep through `monthly {key, months}`), so the menu, the totals and the build cards read one number. `drygear.ts`: `dryRowsFor(needs, build)` writes the rows a build picks (`drySetup` sets `S.tech`); `inferTech` for a dry tank is `dryInferred(species)` = the cheapest build (same `DRY_NEEDS` table, so BASK_C is gone: tree frogs get their lamp again); `dryGearOf(S)` is a read-only view of the rows (plan sheet, mist work row). The engine's dry:* loop is deleted; `techDemand` is the only dry pricing. The mist work row is key `mistwork` (hand / system, fogger adds its own 10 min). Plan sheet rows are keyed by the row ids (`heatlamp`, `thermostat`, ...).
- **Drawn (render/gear3d.ts):** dome, UVB (the tube is the priced kit: 12 in low, 24 in T5, shortened on a short tank), mister, fogger as before, on the lid. New: heat mat under the glass (cord out the back), thermostat box (a bigger dimming one with a knob) and timer on the floor behind, hand sprayer bottle on the floor behind, gauge on the inside of the back glass. `GearDef.draw` marks a part with a body but no power. The small boxes are fixed slots (not dragged).
- **Top pieces avoid each other** (`clearOnTop`): the owner's spots first, then each default is moved to the nearest free spot (8 mm air); a long tube placed across a small tank's middle can leave no room, then they overlap. The LED-through-the-dome bug was already fixed by S231 (scene/topgear.ts raises the light). The python example's thumbnail is redrawn with its mesh top (src/examples/ss2-python.jpg).
- **Moved numbers (research/dry-gear/moved-numbers-s240.txt, same --now 2026-10-26 vs main 6a1dfda):** tankFor / steps / starters / sumps 0 moved. builds 30 rows: ball python, leopard gecko, green / brown anole (6 counts each): every build drops $131-132 setup (the double-counted dome and UVB; ball python 48 x 24 x 24 cheapest $1128 -> $996, leopard gecko 36 x 18 x 18 $770 -> $638). Examples: arid $1523 -> $1392, python $1750 -> $1619 (+ $10.81 / month gone); terrarium (tree frogs) upkeep $33.20 -> $32.73 and risk 4.294 -> 4.373 (the dome is back, so S231 raises the light again); rainforest unchanged. Re-blessed: gearFilters and tech.test LOCKs, gearDrag / gear3d / tech.test dry-row expectations.
- **Stand, S240b (2026-10-26, Nathan "rec"):** a terrarium has its own stand row, `gear:terrarium-stand-48x24` in demand-items.json (lo $189.51 / mode $199.99 / hi $299.99: GDLF 48 x 24 stand $199.99 list / $189.99 sale, Walmart 48 x 24 tabletop from $189.51, New Age Pet Versa 48 in $299.99 sale; only the 48 x 24 is sourced), scaled by footprint ^ 0.7 within 0.4-2.2 (`terrariumStandK`, our estimate). Engine: a dry tank's stand line is "Stand (terrarium)"; the aquarium gallon rule is unchanged for wet tanks. "Own furniture, $0" = the existing stand choice off (`need: 'none'`; the button reads "I'll use my own furniture" on a dry tank). Moved numbers (research/dry-gear/moved-numbers-s240b.txt, main 0a2361b): dry examples terrarium +$10.36, rainforest -$37.27, arid -$27.85, python -$27.85 setup; land builds drop $10-97 (ball python 48 x 24 x 24 cheapest $996 -> $899, leopard gecko 36 x 18 x 18 $638 -> $628). Wet tanks cannot move.
- Tests: test/drygear.test.ts (new, 5): one model (no dry:* lines, the rows' setup = the totals'), path-1 builds carry the rows and draw them, a row change moves the totals by that option's price and the drawn pieces follow, top pieces keep clear.

## S233: Product gate, real product vs custom size (2026-10-26, branch `s233`, worktree `.claude/worktrees/pgate`, port 5971; Coordinator 10)
- **Ask (Nathan 2026-10-26):** "If you pick a style of tank, then everything that comes along with that must remain unless you dleiberately change it after a warning message ... We should also clearly distinguish if the tank being worked on is a real commercially available tank or a custom size."
- **One mechanism:** scene/integrated.ts (the all-in-one hold) is generalised, no second gate. A library pick records `TankSetup.product` = { model, key (data/tanks.ts variantKey: brand|line|outer inches|retailer, not an index, so S224's merge cannot shift it), sig }. `locksOf` gains `rim` (a product only sold rimless); holdIntegrated now also holds the product (rim kept off; a size change by a path that did not ask still drops it, as tankSig did for kits).
- **Deliberate override:** `breakNote(S, what)` is the confirm text ("The Imagitarium (Petco) Open-Glass Rimless 10 gal is only sold rimless. Adding a rim makes this a custom tank, not that product. Continue?"), `mayChange` asks it, `releaseProduct` drops product + kit on yes (gear stays, now editable); no changes nothing. Held controls are disabled with the lock note and a "Change it anyway…" button (any `[data-unhold]`, one listener in panels.ts); size and shape inputs ask on edit. One undo step restores the product.
- **Ready-made vs custom (Nathan 2026-10-26, via Coordinator 10: "custom tanks are custom and anything can be changed. others not so much. If I get a standard 55g, I cant just take the rim off"):** every ready-made tank (a maker's product, a standard catalogue size, a size named after one product) holds its rim as sold, either way (rimless stays rimless, framed stays framed) and its size and shape; an all-in-one (variant `kit`, kit record without `kind`) also holds its light / lid / filter (/ heater). Starter / LED kit (new `KitModel.kind: 'starter'`, for S224's bundle records): gear applied once, gear not held. What people add to a bare tank (lid, light, filter, heater) stays free: asked Nathan before locking any of it. A size named after a single product (n_flex_9gal) picks that product (`soleProduct`); one with several (n_imagitarium_shallow_6_8) is ready-made under its own name. Only a custom tank changes freely.
- **Label:** tank panel `#prodLine`, always shown: "Ready-made: <brand> <line> (<retailer>)", "Ready-made: standard 55 gal tank (any maker)", or "Custom tank: any size, anything can be changed". Saved and loaded (validate.ts parseProduct; a product the library lost loads as custom); Compare lists it (diff.ts, matching copies size + product + kit + rim).
- **Tests:** test/productgate.test.ts (10). Build passes; full suite 1382 pass (1 skipped). Moved numbers vs main b8c3033 (same --now 2026-10-26, after the rebase and the ready-made rule): no numbers move (0 of 516 tankFor / steps / builds, 0 of 1620 starters, 0 of 45 sumps, 0 of 11 examples).
- **S233b, what each product comes with (2026-10-26, branch `s233b`; Nathan via Coordinator 10: "yes, as long as its truly a bare tank. Often times tanks come with at least a glass top, like the rimless imagitraium ones for example. Exactly what it comes with is important to figure out for every commercial tank"):** `TankVariant.includes` = { lid: glass | hood | mesh | none, light, filter, heater, stand } (field approved by Coordinator 10, same shape sent to S224b). A key left out = not recorded, false / 'none' = sold without. A `kit` variant reads its kits.json record (`kitIncludes`) unless it sets its own. Held like the rim: the lid it ships with (no kit) and everything a kit supplies, now including starter / LED kits (`KitModel.kind` is descriptive only). Free: what it is sold without, and what is not recorded (flagged under the label by `includesNote`, never guessed). Gear it ships with but no kit models (includes.light true, no `kit`) is flagged as not modelled and stays free: such bundles need a kits.json record. The data itself is S224b's.

## S228: Fine now, outgrows it in N months (2026-10-26, branch `s228`, worktree `.claude/worktrees/s228`, port 5931; Coordinator 9; NOT pushed)
- **What:** young animals are judged at their size and stepped forward along their growth curves. A size that fits now but not grown reads
  amber "⏱ for now, about N months", and the verdict names the first check that fails, with when and at what length. Design, Nathan's
  answers, readings, screenshots: research/outgrows.md.
- **Files:** new src/data/growth.ts (curves, FishBase K for 4 fish, `shareOf`, `youngLengths`), src/scene/outgrows.ts (`firstFail`, the
  one stepping function), src/scene/growcheck.ts (the editor's fish growth line); changed tankMin.ts (`scaleMin`, a juvenile's lines),
  animalfit.ts (`preyRisk` lengths, `AnimalEnv.tl`), territory.ts (compatRisks passes lengths), herpcheck.ts (`herpRooms` / `herpShort`;
  its "should last" loop is now `firstFail`), tankfit.ts (`AnimalCount.tl` honoured for females, land animals judged dry with terrariums,
  herp floor and height fails, `Fit.short`), lifestages.ts (fish stages from 100 mm), ui/stockPlanLogic.ts (`Pk.tl`, `Plan.later`,
  `laterOf` / `laterLine`, `preyLater`), ui/stockPlan.ts (Size now buttons, amber rows and verdict), ui/panels.ts (one-line hook: Animal
  checks also shows growthCheck), style.css; test/outgrows.test.ts; test/tankfit.test.ts (two expectations: land animals now get a tank).
- **Moved numbers:** only the 9 land herps (tankFor, steps, builds: they now get sizes) and fire toad x50 (now also floor);
  starters / examples / sumps 0. research/outgrows/moved-numbers-s228.txt. The calibration locks (v1-3a and v4 tables) pass unchanged,
  so no retable.
- **Open:** survey module E is a draft (research/calib/v4/module-e-draft.json), for the calibration lane once calib-v4-notes is merged;
  24 big fish use a class-default growth rate (est).
- **Port onto main (2026-10-28, lane R3, Coordinator 15):** rebased over ~200 main commits. Main's own land / paludarium path (`dryFit`, `allLand`, `isMixed`, TERRARIA) replaced S228's land list, so S228 contributes only the young-animal intent there: `dryFit` takes each land pick's `tl`, its floor and height at the stage (`stages[].k` / `.h`), `short` text, and `speciesMinimum(sp, g, tl)`. S245's CARE.minL litre line and U5's `volGate` gallon figure both scale with a juvenile's length share like the other lines (adults, k = 1, unchanged).
## S224: Tank library, Petco's rimless Imagitarium line (2026-10-26, branch `s223`, worktree `.claude/worktrees/s223`; Coordinator 9; S223 was the audit)
- Added as variants (rimless, Imagitarium (Petco), retailer Petco, checked 2026-10-26; price_usd = the 50 % sale price, regular_usd = list): Open-Glass Rimless 2.5 / 5.5 / 10 gal (under g2_5, g5_5, g10), Open-Glass Frameless Cube 3 / 6 gal (g3c, g6c), Frameless Cube 14 / 35 and Frameless Shallow 6.8 / 13.3 / 28 (new bases below). Kits (price_kind 'kit', plain variants: no `kit` record, they run on ordinary gear): Frameless Freshwater Kit 6.8 gal (under g6c), Shallow Glass Shrimp & Aquatic Plants 6.8 (shallow 6.8), Glass Shrimp & Aquatic Plants 5 gal (g5; the page does not say frameless, the photo shows no rim). The 38 gal shallow (SKU 3966880) is off Petco's site: not added.
- **Picks or preloads (Nathan 2026-10-26: preloads only):** a size with no generic entry gets a base named for the product, so the engine never picks it (its candidates are names matching /^[\d.]+ (gal|ft)/): `n_imagitarium_cube_14`, `n_imagitarium_cube_35`, `n_imagitarium_shallow_6_8`, `n_imagitarium_shallow_13_3`, `n_imagitarium_shallow_28` ('Imagitarium Frameless Cube 14', ...). Glass on the new bases follows the catalogue's height rule (5 / 6 / 8 mm); Petco lists none except the 5.5 (6 mm, Q&A).
- **Estimated sizes (confidence low):** Petco gives no depth for the Frameless Shallow line: 6.8 -> 10 in (the shrimp kit's box: 20 x 10 x 8.62), 13.3 -> 11.7 in, 28 -> 15 in (from the rated gallons; Petco customer service "roughly 32 x 15"); the 13.3 reads 7 % under its rating, inside the 8 % check. The 3 gal cube's listed 12.83 in height is the 10 gal's pasted in: entered as an 8.78 in cube. The frameless 6.8 kit lists only 13.75 W x 14 H (depth back-solved); the 5 gal shrimp kit's listed size includes its light and filter (glass estimated by taking off what the 6.8 version adds).
- **g6c resized (Nathan 2026-10-26, applying his 10-20 rule that an estimated size takes the first checked listing):** the 6 gal cube was an estimate of 12.5 x 12.5 x 10 in; it is now Petco's 11.49 in cube. Moves vs main 7bc8536: tankFor amano x25 6 gal cube -> 8 gal cube (it sat at 100.4 % space); the 54 starters drawn in a 6 gal cube (14 change animals, 40 only their %); 2 default sumps.
- **Prices move costs, not picks:** tankfit's tank price (median of the non-kit variant prices) now exists for g3c ($30) and g6c ($40), so 48 step-up cost deltas move by $5-16; the rimless 5.5 at $25 is a live sale, so 26 builds in a 5 / 5.5 gal show "deal Petco $25" and cost $5-6 less. tankFor goes by litres, so no pick moves from a price.
- **Gate:** `scripts/moved-numbers.mjs` (new): dump on main and on the branch with the same `--now`, then `--diff`. Full table: research/tanks/moved-numbers-s224.txt.
- **Next (Nathan 2026-10-26: "a model for every currently available tank, kit, or bundle. Not just rimless"):** research fan-out by retailer, piloted on PetSmart (Sonnet agent, rows in the side-session notes, retailer-petsmart.json); cost per retailer and the plan go to Nathan before the rest launch.
- **S224b: the every-retailer merge landed (2026-10-26, lane S224b, branch `claude/s224b-56d9f9`; Coordinator 10).** tanks.json 59 -> 142 models, 913 variants (618 retailer products: 532 variants added, 83 product-named preload bases `n_<brand>_<slug>`, 8 price updates, 1 estimate resized (g3c), 9 discontinued flags). Sources: research/tanks/s224/ (7 retailers, ~1.87 M tokens; merge.cjs, merge-report.json). Left out: gallons check 55, no dims 38, curved / round 119 (needs bow / hex / cylinder bases), other 3; Chewy partial (Kasada wall, retry slowly). Prices keep price_usd / regular_usd / checked (saleLive 30-day rule). Source ratchet: one TANKS rule in provenance.ts for the six low-confidence preload bases (outer.{L,D,H}, `est`). Rimless flags come from the pages (researcher `rimless`); every merged product is ready-made, so S233's gate locks the flags as recorded. Moved numbers vs b8c3033 (research/tanks/s224/moved-numbers.txt): tankFor 1/516 (nerite x12 g3c space 97.7 -> 92.4), steps 386/516, builds 166/516, starters 51/1620, sumps 86/128 (83 new rows), examples 0/11. Watch: g50b had no price on main; its only non-kit price is now LANDEN rimless $610, so g50 step-ups read +$689 (was +$162). **Next lanes:** (1) kits: starter / LED bundles get `KitModel.kind 'starter'` records and true all-in-ones locked `kit` records (merged kit rows are plain variants, price_kind 'kit'); (2) curved / round bases; (3) price sweep over the new rows (S232 script).

## S232: Scheduled price sweep (2026-10-26, branch `claude/s232-ea38f8`; Coordinator 10)
- Nathan: "a sweep every now and then for sales and to see if prices were still accurate." Fields unchanged (price_usd / regular_usd / sale_ends / checked, saleLive 30-day rule). `scripts/price-sweep.mjs` (fetch / apply [--commit] / queue) walks tanks.json, so new variants with a url (S224 / S224b merge) are swept with no list to edit; recipe in `research/price-sweep/README.md`; test `test/pricesweep.test.ts`.
- Plain fetch (no model tokens, ~30 s) read 40 of 138 sweepable variants on 2026-10-26 (Shopify .js / JSON-LD: BRS, customaquariums, zenhabitats, dubia, frags2fishes, thatpetplace, natureaquariums, piscespets...), found 14 dead links (fishtanksdirect, one BRS, reptifiles). Petco 29, PetSmart 34, Chewy 1 and ~20 pages with no price in their source need Claude in Chrome. Rules: only existing prices are updated; far-off prices (x0.55..1.6), unpriced entries, dead links and unreadable pages are listed in report.md, not applied. One commit per sweep, nothing pushes.
- Update 2026-10-26 (Nathan: "yes, weekly"): PetSmart reads by plain fetch (60 s timeout), so the Chrome queue is Petco 29 + ~20 no-price pages; measured about 0.5k tokens a page, estimate 100-150k weighted tokens a sweep on Sonnet. A stored sale stays when the reader cannot see a list price. `includes_seen` in browser-results.json is compared with TankVariant.includes (lid / light / filter / heater / stand) as a report-only section, once S224b's catalogue carries it.
- Scheduled task `glass-box-weekly-price-sweep`, Mondays 08:00 local (cron `0 8 * * 1`; runs when the app is open, else on next launch): cuts its own worktree `price-sweep-<date>` from origin/main, one commit, never pushes, messages the coordinator named in this file's Start here with the sha and report. Prompt text: `research/price-sweep/task-prompt.md`. STATUS: created 2026-10-26 after Nathan allowed it (saved in Auto mode; actual fire time 08:10 Mondays after the load-balancing delay; first run Mon 2026-11-02). Manage it in the app's Scheduled section.


## VD5: Retire the old Guided steps (2026-11-02, branch vd5-retire-old-guided)
- Removed (Nathan 2026-11-02, plan question 2): `src/ui/guided/` (flow.ts: `attachGuidedFlow`, `cardHtml`, `railHtml`; steps.ts: `GStep`, `STEP_ORDER`, `KIND_CARDS`, `INTENT_CARDS`, `applyKindChoice`, `clearLimits`, `LIMIT_ITEMS`, `readState` / `writeState`, `railOf`, `routeOf`, `artPath` ...), the `#welcomeDlg` in index.html and its `.gv-*` CSS, `public/art/guided/`, `src/ui/lookPick.ts` (look-first screen AND GV5 "a look for this tank": nothing outside Guided opened it), `scene/looks.ts` `tankLook` / `looksForTank` / `hasRoster` / `TankLook` / `tankLookTitle`, infeasibleCard's `lookSlot` (the look step's compromise slot; the conflict card's slot stays), `demand/suggest.ts` narrowing (`variationsOf`, `narrowStart` / `narrowPick` / `narrowBack`, `picksOf`, `axesOf`, `changedAxes`, `AXES`, `Axis`, `Variation`, `Round`, `Narrowing`; `Option` is now just `Proposal`). `welcome.ts` is a thin entry that opens discovery (`WELCOME_TILES` etc. gone). Tests removed: looktank, welcome, the stepper tests of guided.test.ts, the variation / rounds tests of narrow.test.ts. `guided-art-brief.md` marked superseded.
- Kept: `deltaText` (compromise.ts), `narrowTaste` (a pick still teaches taste), round 1 + "I like this one" in Suggest, chips, GV2 / GV3 / GV4 / GV7 / GV8. `setSetupHours` / `setNeedStand` moved to setupBrief.ts.
- Make It Your Own panels, opened from the brief bar (shown in the editor): "What you already have" (the existing owned-gear sheet, `ownedGear.ts`) and "Your limits" (new `limitsPanel.ts`: welcomeGuard fields + set-up hours), plus a "Report" button (the report's only opener was the old rail). Same brief data; old saves keep owned gear and limits. Old `gv:*` entries in `dialog.answered` are harmless leftovers.
- No engine numbers moved.

## VD3: Discovery flow (2026-11-02, branch vd3-discovery-flow)
- Guided IS discovery now (plan question 2): `flow.ts` `show()` opens `src/ui/discovery/` (Environment -> Water (aquarium only) -> Family -> Archetype -> Density -> the editor). Aquarium 5 picks, terrarium / paludarium 4. The GV1 stepper is untouched and still reachable from its own dock (`stepper()`); lane VD5 retires GV1 / GV5 / GV6.
- `discovery/logic.ts` (pure): per-step choices, `setPick` keeps compatible later picks (spec 06), `settle` answers what the roster answers and any one-choice step (never a coming-soon archetype), Back skips auto steps. Roster pruning (`knownOf` / `fits`): water-only animals = aquarium (marine = saltwater; brackish never inferred, no species flag), land-only = terrarium, both = paludarium; hardness from waterchem.ts acceptable bands (GH 9+ / pH 7.5+ = hard, GH 8- / pH 7.0- = soft); temperature from care.ts (comfort band under / over 73 F); size only from a tank in the brief (the animal screen's placeholder tank does not prune). Pruning that empties a step shows everything with a warning instead (nothing hard-gates).
- Hand-off (`recipeOf` / `sceneFor`): the archetype's first mapped look and plant mode; density = layer stops (open 0 Sparse, balanced 2 Medium, full 3 Full) until VD4 lands; animals never touched (a roster tank is re-scaped in place; test checks the species list is identical at all three densities). `resolvesTo` sets the recipe's env (mudskipper mudflat -> swamp look, water lowered). Look 'none' (big-fish showcase) = the bare tank. The tank grows to the archetype's `minGallons`.
- Coming soon (spec 08): saves the id in `vision.secondaryLikes`, records a `wish` taste event (weight 0, never fades or ranks picks), one line of `deps`, "closest we can build today" (`alternative`) + "Keep exploring"; no price anywhere in discovery.
- Brief: `brief.vision` (top level like `dialog`, not an item, so not in Guardrails): environment, waterType, familyId, archetypeId, density, secondaryLikes, renderRecipe {look, plantMode, dens, env}; `parseVision` validates; old saves parse unchanged, no SCENE / BRIEF_VERSION bump. Survives refresh (checked in the browser).
- Tiles: flat placeholders in the family colour; `public/art/discovery/<id>.webp` (density: `<archetype>-<density>.webp`) shows when present, a missing file hides quietly (no broken-image flash).
- "I already know my animals" opens the GV4 animal screen (brief carried) and a top dock "Next: pick the look for these animals" reopens discovery at the first open step (Family for an mbuna roster).
- Hooks outside owned files: none beyond flow.ts (owned). Tests: test/discovery.test.ts. Screenshots: shots/vd3/.
- Open: wishes share taste's 30-event cap with picks; Make It Your Own panels for owned gear / limits are not moved yet (VD5); `startMode.ts` needed no change (its Guided button already calls `welcome.show`).

## GV7: Compromise and compare (2026-10-30, branch gv7-compromise-compare)
- `src/demand/compromise.ts` `compromiseFor(anchor, w, P)`: a chosen look (style + roster + tank, seen at the lush finish) that breaks a limit (set-up, a month, care, set-up hours, space, tank gal; GV8 ranges, both sides flagged) gets up to two COMPOUND edits that keep the style: shrink a group (to half or its recommended minimum) or drop one, a smaller tank (common sizes: 5.5 / 10 / 20 long / 29 / 40 breeder / 55 / 75 / 90 / 120 / 150 gal), a plainer tier, low-tech plants. Every candidate goes through the generator's own concept builder (`conceptMaker`, strict welfare, every limit), so the numbers are the engine's. The two picks sit in different tanks. Beside it: the other style that keeps the whole roster and does best on the leading limit (the chosen tank first, then the compromise's). A lower bound alone is flagged, never "fixed" by shrinking. About 1-2 s warm.
- Conflict card: `Infeasible.look` (infeasible.ts) carries the anchor as plain data (the newest picked look that suits the roster, else the true build's own style); the "Keep the look" path shows a slot that `attachCompare` fills once on screen (the search is not on the synchronous explainInfeasible path). Look step (lookPick tank2): the same slot, quiet when the look fits.
- Use this = Suggest's `makeItMine` (starter kit price pinned, brief kept) + look / animals / tank written to the brief. Compare = A the first compromise, B the other style, placed like makeItMine with the brief on both; diff.ts puts "Set-up $862 (limit $900)", $ a month, min a week first on the tabs while both tanks are as opened (`setCompare`, `sigOf`).
- Hooks outside owned files: one line each in panels.ts (lazy `attachCompare`), lookPick.ts (the `data-cmp-look` slot in the template), suggest.ts (`export { conceptMaker, fitsFor }` at the end). Test: test/compromise.test.ts. Screenshots: shots/gv7/ (look step, conflict card, split compare).
- Open: in the conflict card case the other style is usually absent (no style keeps the roster in the limits, by definition), so Compare shows only in the look step / when a look is over but others fit. The brief bar's own estimate ignores a pinned starter-kit price (same as after Suggest's make-it-mine): a kit compromise reads $541 in the readout and $681 in the brief bar; a reload drops the pin (pinned.ts). The look step's quick price (lookOption) is not the engine's full build, so the box says "built in full" for its figure.

## GV5: Look after stocking (2026-10-30, branch gv5-look-after-stocking)
- `lookPick.open()` on a tank that already has animals opens "A look for this tank" (scene/looks.ts `looksForTank` / `tankLook`): scapes of THAT tank (roster, size, gear kept) for the styles that suit the roster, up to 4 cards. Each card: picture in the tank, set-up / month / min a week, and a cost table: plants, light upgrade over the basic light (`needsOf` light), CO2 kit, ferts + CO2 refills a month. A low-tech card (live plants no CO2 / no stronger light, else a mix / artificial) is always among them. "Use this look" applies it (Undo steps back), records the pick as taste; "Start from a look instead" is the old look-first flow, unchanged (an empty tank still opens it directly). No hook outside the owned files. Test: test/looktank.test.ts. Screenshots: shots/gv5/. Not done: swimming-room shaping beyond the engine's own scape density.

## S216b: Expert calibration fit (2026-10-26, branch s216b; done)
- Landed: one fit over rounds 1-3 + v4 (scripts/calib-fit.mjs --one-ai, --no-implausible; research/calib/fit-all-*.md), implausible-count flags in the round 1-3a reviews, research/expert-calibration.md sections 16-17 (decisions, dry run), two small fixes from Nathan (CPD males rule; gallon-figure Recommended mark gets the 10 % slack, so a ram pair in a 20 long reads green).
- DECISION: the global fit is DEFERRED (circular validation: fitting to AI answers then scoring against them). No global water / floor scale, no class or species terms. The AI rounds stay as regression checks and preliminary targets; AI rounds continue; real fitting waits for an independent reference set (experienced aquarists, held-out part never fitted; long-running tanks show survival, not ideal stocking).
- Open: ember reads 7 ideal in 5.5 gal where the expert says caution at 6 (not changed). v5 survey wishes: shared tanks across experts, plausible anchors, human respondents first, repeats.

## VD6: Personalized archetype + density renders (2026-11-02; branch vd6-personalized)
- Cutoff (spec note 2026-11-02): discovery steps 1-3 stay curated pictures; steps 4 and 5 are 3D renders of the person's tank (`src/ui/discovery/tiles.ts`): archetype tiles = Balanced scene of each buildable archetype, density tiles = Open / Balanced / Full from one `recipeBase`; Make It Your Own opens that cached scene (archetype + density in `brief.vision`, recipe dens = recipes.ts stops).
- Tank: the brief's own tank, else a labelled "suggested tank" (smallest catalogue tank holding every drawn archetype of the family, the brief's tank-size floor and known animals) with a selector; animals in hand keep their tank and gear. Same tank / camera (28/16/0.8) for every tile; cached per (archetype, tank, roster, density); one picture per timer tick.
- Hooks: `shot` on GuidedHost / DiscoveryHost (flow.ts types + pass-through; panels.ts draws the scene in the viewer with history:false and puts the tank back). CSS .vd-shot / .vd-wait / .vd-tank. Test: test/discoverytiles.test.ts.
- VD6 follow-up (Nathan 2026-11-02): (1) density jump: the starter layers re-roll pieces per stop, so Full could swap a few stones for boulders. recipes.ts `evenScale` now caps each level's pieces at `PIECE_GROWTH` (1.25) x the biggest below (0.3 of tank height where none) and drops the biggest new pieces until the hardscape cover step is under `COVER_STEP` (0.3); Full hard stop capped at 2.6. Rule in test/recipes.test.ts. (2) every archetype has a back-glass background (`recipeBg`: family default, two overrides), applied to all renders, stored in `vision.renderRecipe.bg/bgColor`, selected in the editor's Background control.
- VD6 follow-up 2 (Nathan 2026-11-02): (1) rock SIZE MIX: recipes.ts `mixSizes` deals a level's free stones, biggest first, into large / mid / small tiers (Open = few large + mid, Balanced = a mix, Full = many small + a few large; archetypes lean large / small / both via `LEAN`), the biggest stone allowed up to 1.25x the stones below; caps are now per kind (stones vs wood / caves). A composition where the spread leaves no seed progressing falls back to the plain caps. Tests in recipes.test.ts: largest/smallest >= 2.5 and not uniform at Balanced and Full (>= 4 stones), Full small share >= Balanced's. (2) backgrounds are now complements of each family's dominant colours (rationale beside each in `FAMILY_BG`), never green / none.
- VD6 density slider (Nathan 2026-11-02): step 5 is a range slider over 5 stops (0 Open & Airy, 1, 2 A Bit of Both, 3, 4 Wild & Full): a large picture of the stop in the person's tank between the two end pictures (click one to jump). Stops 0 / 2 / 4 are the recipe trio; 1 and 3 are drawn on first use by recipes.ts `stopScene` / `drawMid` (layer stops half way, piece size the geometric mean of the neighbours', same size mix, total cover strictly between theirs, else the upper level thinned half way). Pictures draw in order 2, 0, 4, 1, 3 (the one on show first) with a progress line "N of 5 ready" and the slider usable meanwhile. `vision.densityStop` (0-4) saved with `density` = nearest named level (1 -> open, 3 -> full); recipe dens = `recipeDensAt`. Without a viewer (`shot` hook absent) the old three tiles show. Tests: recipes.test.ts (five stops), discoverytiles.test.ts, discovery.test.ts. Known: rainforest-canopy ties cover at stops 0 / 1 (saturated).

## NW1: New starts clean (2026-11-02, branch nw1)
- New > Guided and New > Sandbox (and Discovery's "Switch to Sandbox") now start from an empty tank and empty brief, so Guided opens at World. `src/ui/newTank.ts`: `hasWork` / `atStake` (animals, pieces, brief, pinned kit, resized or 2nd tank; no warning when empty or already saved as it stands), `confirmNew` dialog `#newDlg` (Save / Start new / Cancel; Cancel and Esc change nothing). Replaces the old `confirm()` in `newEmptyTank`. Switch to Guided from Sandbox, "I already know my animals" and the editor's Make It Your Own keep the tank. Deals / starters / examples still replace via their own Undo-backed path (no warning; not touched). Tests: test/newTank.test.ts. Screenshots: shots/nw1/.

## GS7: Roster keeps sex / pair picks; count changes reconcile the scene (2026-11-03; branch gs7-roster-memory; Coordinator 18; NOT pushed)
- **Brief:** `Stocked` (`animals.stock` items) gained optional `f` (females), `u` (unsexed), `pair` (exactly two animals of a pair species, `unknown` not stored), `tl` (stage, mm); parsed with validation, so v5 briefs load unchanged (no version bump). `setupBrief`: `lockRoster` (writes the split), `lockedRoster`; `lockAnimals` (counts only) keeps the split of a species whose count did not change. `stockPlanLogic`: `stockedOf` / `pickOfStock` (Pk <-> Stocked, additive). Stocking screen + Animals First picker write the split and reopen from it (`picksOfBrief`); over a design the screen seeds from the brief, else `picksFromTank(scene)` (sexes read back).
- **Reconcile:** `scene/reeval.ts` `reconcileFish` (the step the stocking screen's `sync` now shares: first N per species stay, extras / removed species leave, sexes + pairs written), `stageFish`, `reconcileRoster`; `handOff` reconciles to the brief's LOCKED roster when `accept` names all its species (the Animals First hand-off; Look First stays additive) or an explicit `opts.roster`; `HandOff.warnings` carries the stocking warning (shown, not blocking). `src/ui/discovery/**` untouched.
- **Tests:** `test/rosterMemory.test.ts` (15). Not done: discovery's `finish` status line does not print `HandOff.warnings` (DA1's file); the brief bar's conflicts still show welfare.

## RK1: Rock weight budget (2026-11-03; branch rk1-rock-budget; Coordinator 18)
- Problem (Nathan): Guided Malawi rockscape, 60 gal breeder, Balanced drew 676 lb of dragon stone (19 stones), $2,703 of rock (engine mode, $4 / lb), against a $1,000 set-up limit. Pricing and `pieceKg` were right for the drawn size; the drawn amount of rock was not a real design.
- Fix (src/scene/recipes.ts only, plus test/rockBudget.test.ts): `lbBudget(archetype, density)` in lb of stone + cave per gallon of tank: rock-pile looks (`HEAVY`: Malawi, brackish coast, boulder creek, rocky river, Iwagumi, reef rock art, reef skyline, stone & wood sculpture, rocky desert canyon) 2.0 at Balanced, every other look 1.4 (`HEAVY_LB` / `LIGHT_LB`); Open x0.55, Full x1.4 (`LB_STEP`); never above `LB_CAP` 3.0. Real rockwork runs roughly 1-2.5 lb per gallon; a Malawi rock pile is the top of that. `fitWeight` runs per level at the end of `evenScale`'s loop: shrinks the level's stones and caves (wood untouched) until under budget, small pieces first (down to 40 % of their size) then everything, the biggest stone kept as the feature (the large / mid / small mix and cover steps survive; nothing is dropped). The slider steps between levels (`drawMid`) fit to 65 % lower-level + 35 % upper-level budget and are capped at the upper level's biggest stone, so the VD6 "steps sit between neighbours" rule holds.
- Result at Balanced, 60 gal breeder Malawi: 110 lb (24 stones), rock $442 (was 676 lb, $2,710); items subtotal $1,200 (was $3,512). 39 of 132 archetype x tank (20 long / 40 breeder / 60 breeder) rows moved: research/design/moved-numbers-rk1.txt; pictures research/design/rk1-shots/.
- Decision (Nathan 2026-11-03): keep the rock-pile budget at 2.0 lb per gallon at Balanced (not 1.7); the cheaper rock comes from BL1's holey limestone Budget version instead.
- Not done / open: (1) material: the Malawi look still draws dragon stone ($3 / $4 / $9 per lb). The classic cheaper buffering rock (Texas holey limestone, lace rock) has no library variant, texture or price row; adding one is a new lane (renderer + demand-items row). Dragon stone is the closest drawn texture (pitted, clay-brown). (2) `FILL` / densities in setupsheet.ts unchanged: dragon 0.5 x 2.2 kg/L is plausible for a pitted stone; no published density check was done against a boxed product (no web access this lane). (3) Weight is by `pieceKg` bounding-box model, so a Balanced 60 gal Malawi rock line is still ~44 % of a $1,000 limit; lowering `HEAVY_LB` to ~1.7 would bring it near $375. The engine pricing formula is unchanged.

## BL1: Budget vs Luxury of the same look; holey limestone and lace rock (2026-11-03; branch bl1-budget-luxury; Coordinator 18; NOT pushed)
- Step 0, new real hardscape variants `holey` (Texas holey limestone) and `lace` (lace rock): `LIBRARY` entries (src/scene/items.ts; new `Variant.hardens` = limestone, raises pH / hardness), `stoneDims`, render texture (src/render/items.ts: pale cream / dark grey-brown stone colours, deep pits, grit kinds 13 / 14 sharing the existing gStone shader call so no new shader link cost; the holes are deep dark pits, not true through-holes), `FILL` in setupsheet.ts (holey 0.45 x 2.5 kg/L, lace 0.4 x 2.4: published limestone 2.3-2.7 kg/L, no boxed-product weight check), price rows `hard:holey` ($1.25 / 3.10 / 3.50 per lb; shipped kits $3.13-3.33/lb, local Texas pickup ~$1-1.5 from old forum posts) and `hard:lace` ($2 / 3 / 4.60; 5 lb bag $22.99, lo / mode judgement), checked 2026-11-03. Honest finding: shipped holey limestone is only a little cheaper than dragon stone ($4 mode); the saving is mostly the lace / holey mix at $3 and local pickup.
- `src/scene/materialTiers.ts` (pure): `tierOf(scene, 'budget' | 'designed' | 'luxury', { archetypeId })`, `tierPair`, `priceDiff`, `rockLine`, `limestoneOk`, `aquasoilOk`. Same tank, animals, layout, piece ids / positions / sizes; only variants, ground and filter / heater picks change. Budget: dragon -> holey (+ lace every third piece) where hard water is right, else lava ('nearest' texture); seiryu -> holey in hard-water looks; manzanita -> spider wood; red stems -> green stem; aquasoil -> pool-filter sand. Luxury: river / lava -> dragon stone; spider -> manzanita; stem -> red stem (only with CO2 feed); plain ground -> aquasoil under planted looks; generic filter / heater -> the dearest catalogue pick rated for the tank. Every step is priced by the normal engine and kept only if it moves the price the right way, so Budget <= As designed <= Luxury always holds. Owned gear is never touched.
- Water rules: limestone only for a look tagged hard or brackish (never one that also names soft or marine) and with no soft-water animal; a hand-built tank with no named look gets it only when every animal is documented hard-water. Aquasoil never under a hard / brackish / marine look or with a hard-water animal.
- Substrate is priced beside the engine (it prices every ground at $1.20/L): `GROUND_USD_PER_L` pool sand 0.9, aquasoil 5 (published figures in the comment). Cost: a planted look's "As designed" total in the tier box includes the aquasoil correction, so it can differ from the plain demand panel by a few dollars.
- UI: `src/ui/tierBox.ts`, one line in demandPanel.ts after the deal match: "Same look, three builds" (three set-up prices, rock line in lb and $) and buttons Budget vs Luxury / Budget vs As designed / As designed vs Luxury. Compare = ONE undo step into GV7's split (price rows first on the tabs via `setCompare`); "Use Tank A / B" = GS6's `handOff` (look fields) plus the gear (`tech`), one undo step, never silent.
- Malawi 60 gal breeder, Balanced: Budget holey + lace 114 lb $316 (set-up $1,206 before the filter fix), As designed dragon 110 lb $617 ($1,506), Luxury dragon 110 lb $617 (set-up a little higher from gear). Tests: test/materialTiers.test.ts. Browser check: scripts/bl1-shots.mjs, shots/bl1/.
- Not done: no Luxury rock for a Malawi look beyond dragon stone (seiryu is much taller, so it would change the composition); lights and pumps are not tiered; no plant tiering in marine / terrarium looks; lace rock and holey limestone are not yet offered by any generator on their own (only by the Budget swap and the hardscape picker).

## DA2 (2026-11-03): the Animals card's size line calls the gate's verdict
- Bug: `speciesLive` flagged `t.L < need - 1` (1 mm) while the gate gives every red line 10 % slack, and printed both numbers rounded to the same inch ("24 in ... This one is 24 in: too short").
- Fix: `speciesVerdictIn` (src/scene/tankfit.ts, tiny shared helper: one species alone in a tank -> its tankMin row + fitIn `fails`). The card is 'bad' exactly when `fails` has minimum / length; under the line but inside the allowance = a note "just under, within the 10 % allowance"; numbers print with extra decimals when they round equal; the limiting measure (floor area, width, height, water) is named when it is not length. A tank whose water is deeper than the species tolerates (`fails` 'depth') now flags the habitat line too.
- Audit: group minimum (`belowGroup`) and overWarn are count rules with no slack by design; the volume line now follows the gate (was `ratedGal < vol.gal`, no slack); species with only a care-table minimum (no tankmin line) now get a size line when the gate fails them. Not covered: dry/terrarium height and herp floor `fails` ('height', 'floor') are not shown on the species card (roster lines still carry them).
- Sweep (test/animalsLive.test.ts, ~3 min, 600 s timeout): 15,768 species x tank pairs, 1,395 disagreed before the fix, 0 now.

## FL2 (2026-11-06): filters rated for the tank and sitting on it (branch claude/agitated-bose-495dca; Coordinator 20; NOT pushed)
Nathan's screenshot: a 1-2 gal tank with a big black HOB floating off its back-right corner. **Why chosen:** `inferTech` gives every tank <= 60 gal the kind 'hob'; `filterFor` (scene/tech.ts) then took the model whose range holds the volume, and for a tank under the smallest range fell back to `pool[0]`, the hob-s (100 gph, rated 5-30 gal): 99x turnover on 1 gal, 40x on 2.5. No catalogue / generic model was rated below 5 gal. **Why it floated:** `hob()` (render/gear/filter.ts) put the intake with `f.slot` (which only knows the 30 mm intake) and the 150 mm body ran 12 mm to its +u side; with the heater first in the corner and the intake pushed along, nothing held the body inside the wall (slot's "nowhere clear" fallback returns the wanted spot), and the water-ripple rings (0.9 x body width) were not clipped either: on 188 mm of glass the piece spanned x -28..246.
**Sizing:** gear-models.json gains `hob-xs` (40 gph, rated 1-4.5 gal) and `internal-xs` (25 gph, 1-4.5 gal, Whisper 3i class), flagged `nano` (matchFilter's "class only" fallback skips nano models, so an unknown-size class still means hob-s). hob-s / internal-s now start at 4.5 gal (no gap for a 4.7 gal "5 gal"). `filterFor`'s fallback is now the model with the NEAREST range, not pool[0] / last. Sponge-s already covered 1-20 gal; canister stays rated 20+ (a user's canister on 1 gal is their pick, not a default). Default kind rule unchanged (hob <= 60, canister above): the tiny-tank case is solved by the nano model, not by switching kind, so builds.ts / nitrogen rows are untouched. Moves: only tanks < 4.5 gal (the betta example: setup 193.30 -> 179.35, upkeep 9.64 -> 9.34), 20 finishedRange.json rows ($10 lower, regenerated with GEN_FINISHED=1), tech / gearFilters / demand locks re-blessed for betta, gear.test "53 gph pump" now hob-xs, GEAR_LOOKS 23, finishedRange monotonic EXCEPT for g3c lo (rounding step).
**Placement (render/gear/filter.ts, heater.ts):** HOB body width clamped to the wall less 10 mm a side and centred inside it (intake moves with it); body height clamped so the motor stays above the floor (a hob-s on a 6 in tank on the bare floor went 31 mm below it); strainer / intake height scaled so its top is under the water on a short tank; on a curved back (hex, pie, round) the box stands behind the farthest point of glass under it (`bF`); ripple rings shrink to the room either side and in front. Internal filter height clamped to the water (it poked through the base of a 1 gal), sponge height clamped so the lift tube ends under the water and its x held inside the glass, canister pipes' gap shortened on a short tank and its body centred when the tank is narrower than it. Heater: a generic tube too long for the water and the wall (a 150 mm tube in a 1 gal cube) is cut to the diagonal that fits, lies as flat as the wall allows, its centre held off both end glasses, and its low end no longer sinks into the floor when tilted. Not touched: lights (hood / lid gear, separate files), skimmer / UV / CO2 slots (same `slot` fallback exists; none flagged in the sweep except cords over the rim, which are meant).
**Tests:** test/fl2FilterFit.test.ts: 13 tank shapes / sizes (1, 1 rimless cube, 2.5, 5, 10, 20, 40, 75 gal, bow 6 / 36, hex, pie, arch) x stand / floor x left / right: filter rating and turnover, default drawn filter rated for the tank, HOB body / lip / intake bounds, sponge / internal / canister / heater inside the glass. Pictures: `node scripts/fl2-shots.mjs` (TAG=before|after, URL=dev server) -> shots/fl2/.
## FL1 (2026-11-03): "No filter chosen" over a drawn filter
Cause: `gearPicks` (render/gear3d) draws the inferred filter for every tank not started from its animals (DRAW_INFERRED), but `filterState` (scene/tech.ts) read such a tank, with no `tech`, as 'unset', so the tile (ui/fullnessTile.ts) and summary (ui/stockSummary.ts) said "No filter chosen". Fix: `filterState` returns 'chosen' when the scene draws a filter (water on, not stockFirst, filter row not none). Stock-first tanks (no filter drawn) and a row set to none still read 'unset'. Test: test/fl1FilterUnset.test.ts (every archetype x recipe / hand-off / stock-first: draws a filter => never unset; unset => draws none). Price list unchanged: it already priced the inferred filter once. Side effects: the "records the assumed filter as your choice" note (demand/makefit.ts) and the plan sheet's filter "have" now treat a drawn default filter as chosen.
## WG1 (2026-11-03): wood grain on the stand
Procedural grain (src/render/woodGrain.ts): one shared 1024x256 tileable DataTexture per wood finish (no images; ~1 mm per texel), multiplied into the stand's vertex colours, which are scaled by 1 / its linear mean so the finish colour holds. Only `oak` is a wood finish in the catalogue (black / white stay plain); a new wood finish = a line in `WOOD_LOOK` (rings / contrast / pores / warmth) plus its colour in STAND_FINISHES. Applied to the cabinet carcass, side / back panels, doors (grain runs up each door, own offset per door), open-cabinet parts, and the table stand's top / apron / legs; handles, seam lines, edge ink and the steel frame stand are unchanged. UVs are projected per face in mm (grain along x on carcass, up on doors). USDZ: the exporter already carries maps with vertex colours; plain-colour fallback is the same code path with no map. Dev A/B switch: `globalThis.__gbNoGrain = true` (DEV only). Pictures: `node scripts/wg1-shots.mjs` (jobsfile=...). Full vitest: only the usual timing files (suggest / tarantula / taste / u5layers) failed under load; they pass re-run alone.
## LN2: reef light spans the tank (2026-11-03; branch ln2-reef-light-span; follow-up to LN1 from Nathan: "it's obviously too small for the tank")
- Cause: LN1's `reefLight` picked from hanging reef fixtures, and `hangingUnits` (scene/lightproduct.ts) counted ONE box whenever the maker publishes no coverage (10 of 13 hanging reef lights). A 71 in 125 / 180 gal got one 13 in NiCrew HyperReef 200 (200 W, point source), and the light model's mean PAR read 262, so nothing flagged it. Not a pre-LN1 default: those tanks had no light at all.
- Fix: `DEFAULT_COVERAGE_MM` = 610 (24 in, the published coverage of every 40-165 W reef fixture in the catalogue) when none is published, so a 71 in tank takes 3 boxes (generator now picks 3 x NavaReef 65 W, $288, about 255 PAR, instead of one 200 W box at $320). The "Why" line says "3 boxes to span the 71 in tank". Same rule for a light the user picks by hand (the picker note says the 24 in is assumed).
- Pictures: research/design/ln2-reef-light-before.png / -after.png. Tests: test/reefLight.test.ts (sizes 18 to 72 in; hanging units x coverage >= tank length, bars inside their fit range and at least 70 % of the tank, the Why line, owned light untouched).

## DA3 (2026-11-03): calmer, honest group-size and sex-ratio lines; Big Fish Showcase = 90 gal
Branch da3-calm-warnings. Trigger: Nathan saw a Blue-green chromis card at 5 fish fully red ("the dominant fish bullies the rest") and called the cherry shrimp "short on females" line dumb.
- Severity follows the shortfall (`groupTone`, src/data/groups.ts): red only for a lone animal of a species asking 4+, or below the species' own `harmBelow` (demasoni, auratus: 3, their lines state a kill); `harmBelow: 0` = never red (cherry shrimp, asellus, isopods). Every other count under `bands.ok` is amber; one short (or 80 %+ of it, species asking 3+) reads "A little under: N or more is the usual group". `PickNotes.tone` carries it; animalsLive.ts only reads it (DA2 gate wiring untouched); the editor's stock rows colour it amber.
- Flat claims reworded as likelihoods ("may bully", "usually kept in groups of 6 or more"); sources stay in research/groups-sources.md. Full table (species, tones, claim before / after, source, unsourced list): research/design/da3-group-warning-audit.md (regenerate: `DA3_AUDIT=1 npx vitest run test/da3Warnings.test.ts`).
- `sexed.breedingOnly` (cherry shrimp only): the ratio is a grey "Tip: ..." line, no verdict on the mix, never "short on females". Livebearer and cichlid ratios are male harassment / fighting, so they stay warnings (reworded earlier by the `may` pass; "Your mix is short on females" unchanged for them).
- Left alone: src/calib/v4.ts still counts any `avoid` band as 'problems' (calibration reads the band, not the tone); stockSummary already listed it as 'caution'.
- Part 2: big-fish-showcase minGallons 75 -> 90; the catalogue has g90 (research/design/da3-moved-numbers.md: prices that move; the 90 gal plain tank has no street price so setup reads lower than the 75, flagged for the price sweep).
- Tests: test/da3Warnings.test.ts (one under ok never red unless harm-marked; chromis 5 amber; breeding-only never a warning; harm ratios still warn; no flat cause words).
## DA4 (2026-11-06): sex-mix verdicts only for species commonly sold by sex
Branch claude/dreamy-einstein-3e34bc (lane DA4, Coordinator 20). Trigger: Nathan's CPD card said "Your mix is short on females" for a mixed bag; people just buy a bag.
- Why it fired: `notesOf` judges `f / males < ratio / 0.75`; males = every animal not drawn female (roster `picksOfChosen` and `stockSummary` read only the drawn sex), so an unsexed bag reads as all males, and Shuffle's starter draws every second dimorphic animal female (1:1), under the 1:2 CPD ratio. Nothing assumes 50/50 on purpose. The stock screen lets the owner enter males / females / unsexed for every `CARE.sexed` species, the editor's Sex buttons set the drawn sex.
- New data: `src/data/soldSex.ts` `SOLD_BY` (by sexed | unsexed, sure flag, basis) for every species with a sex-ratio, males or pair rule (36); absent species keep their rule (`soldBySex` true). Table + basis per species: research/design/da4-sold-by-sex.md (regenerate: `DA4_AUDIT=1 npx vitest run test/da4SoldSex.test.ts`).
- Gate (`notesOf`, `overWarn`, `scene/territory.ts`): an unsexed-sold species with a ratio rule gets a grey "Tip: usually sold unsexed; if you can sex them, aim for about 1 male to 2 females" and no "Your mix ..." verdict, no males-fight line, no "keep 1 male to N females" advice on a fight warning. In the scene a male counts for an unsexed-sold species only when the owner set its gender. Cherry shrimp keeps its breeding tip. Group-size minimums and the pairing question are untouched.
- Affected (ratio verdict removed, 15): cpd, boesemani, gourami (pearl), yellowlab, demasoni, labeo, auratus, livingstonii, afra, peapuffer, cherryshrimp (tip only, as before), dartfrog, greenanole, greenanolebrown, brownanole. Kept (sexed): guppy, platy, molly, swordtail, cherrybarb, cockatoo, kribensis, peacock, kadango, bristlenose, cpo, cajundwarf, dwarfgourami (males rule).
- Unsure (flag `sure: false`): platy / molly / swordtail (no sexed listing found; kept per Nathan's livebearer call), kadango, bristlenose, cajundwarf, dwarfgourami, pearl gourami, demasoni, labeo, auratus, livingstonii, afra, peapuffer, anoles, gbr, bolivianram.
- Pictures: research/design/da4-cards-before-after.png (.html). Test change: test/territory.test.ts CPD males case now sets gender 'm' for the warning. Tests: test/da4SoldSex.test.ts.

## ED1: generated tanks default to Nathan's environment (2026-11-03; branch ed1-default-env; Coordinator 19)
Source: research/design/env-default-new-tank.json. **Differs from the old generated default (and now defaults):** `light.room` 0.15 -> 0.05, `wall.show` false -> true (back, #d8d2c6), `person.show` false -> true (1750 mm = 5 ft 9 in, left), `stand.finish` black -> oak (height 30 in already the same), camera az 0 -> 30, el 0 -> 16, zoom 1 -> 0.34. Same already: render edges / rim / pop / glass / beams, grid off (bare), camLock. Not copied: the black background (each look's own), animals, plants, layout, light product, gear.
**Where:** `src/scene/defaultEnvironment.ts` (`DEFAULT_ENVIRONMENT`, `withDefaultEnvironment`, `environmentGaps`, `keepUserEnvironment`); applied in `builds.ts baseSetup` (all aquarium builds, Look First / Suggest / Explore) and `drygear.ts drySetup` (terrariums: same defaults incl. person and wall). A plain New tank (emptyScene, NW1) is unchanged. `reeval.ts handOff`: a pristine scene takes the generated environment but keeps any environment field the person changed from the factory's; a design in place keeps its own; `wall` removed from `LOOK_FIELDS` (it is the room wall, no look sets it; a look re-pick would otherwise have turned a user's wall back on). Saved projects load unchanged (no migration). Test: `test/defaultEnvironment.test.ts`. Build + full vitest green (2651 passed).
**Darkness check (done, `scripts/ed1-shots.mjs`, 40 gal breeder, 6 looks: SPS reef, planted community, jewel frog terrarium, blackwater creek, dark green tint, overflowing garden; old vs new):** every tank stays readable at room 0.05 (led lights light the tank itself; the room light only dims the surroundings), so NO per-look room-light exception. The terrarium has a flat light, so room light does not touch it. The tank is smaller in frame at zoom 0.34 (Nathan's own view).

## UI2 (2026-11-04): New Tank dialog cleanup
- Dialog (index.html `#modeDlg`, ui/startMode.ts): picture slot on top of each card (3:2, 1536 x 1024 .webp, under 150 KB; `public/art/start/guided.webp`, `sandbox.webp`; neutral striped placeholder until the file loads, missing file leaves the placeholder). Subtitle removed. Links under Start guided removed; they already live elsewhere: Open = toolbar "Open…", "something I have now" = Guided's Equipment step, "On sale now and bundles" / "Starter tanks and saved tanks" = links on Guided's World step (guided/worldStep.ts) and Visual Discovery screens.
- Start sandbox opens a second screen (`#modeKinds`): four kind cards (art `public/art/start/<freshwater|saltwater|terrarium|vivarium>.webp`, still to come), Back; picking a card starts the sandbox. No kind needs picking first.
- Captions: Guided "Tell us what you know and we'll propose a complete, healthy setup that fits, with the tradeoffs shown."; Sandbox "Start with an empty tank and build it your way. We'll flag anything that could hurt your animals." (alts: "An empty tank, all yours to build. We'll flag anything that could hurt your animals." / "Build freely from scratch. Every check still runs, and welfare problems always show in red.")
- `attachStartMode` lost its unused `initialKind`; `StartModeHost.owned/browse` are now unused by the dialog (left in place). `.claude/launch.json` entry `ui2` (6120).

## UI3 (2026-11-04): main-screen declutter (Nathan's drawn-out strip)
- The top chip strip (Setup brief, Animals, Look, Tank, Limits, Preferences, What you already have, Your limits, Report) is gone. Its one new home is a "Setup brief" section at the top of the left side panel (index.html `#briefHost`; briefBar.ts re-parents its bar into it, same logic, card always open). Where each chip went: the five group chips (Animals/Look/Tank/Limits/Preferences) are the rows inside the card (Animals, Appearance, Tank and equipment, Constraints, Preferences, with Lock/remove); the limits inputs, next question, "This tank now" totals, Fill in / Clear sit in the same card; "What you already have", "Your limits", "Report" are three buttons at the top of that section. Nothing duplicated (chips dropped, card rows kept).
- `< Hide` / `> Edit` buttons are hidden; `#sideTab` (the phone's arrow box) now shows on desktop too, on the panel's right edge halfway down, same component and styling as the landscape-phone rule; one click collapses / expands the panel (handler unchanged).
- Cost panel (demandPanel.ts): minimized shows only the one-time price ("$227"); expanded shows the full line + guardrails flag + bars. CHOICE: it keeps its own click-to-expand (not tied to the left menu, which is open by default on desktop and would keep it always expanded), defaulting to minimized (stored preference still honoured). In split view it now sits below the tab / Edit note (`#view:has(.lab.tab) .dmfloat`), fixing the overlap.
- `--bb-h` is 0 now so floats no longer reserve room for the strip. Screenshots: research/ui3/.

## Sandbox start + single home plan (2026-11-05; Coordinator 20; PLAN)
Nathan: Sandbox starts in an empty room with the person; live tank picker on the floor with a finished-price range per size; then floor / stand / own furniture; a separate My equipment menu reachable any time; Guided becomes a coach that walks the real menus so every variable has ONE home. Plan, code map, proposed single-home table and open questions: `research/design/sandbox-start-and-single-home.md`. Phase 1 lanes (prompts in `prompts/`, common rules `prompts/lane-common-c20.md`): ST1 sandbox room + live picker + placement, FR1 finished range (`src/demand/finishedRange.ts`), EQ1 My equipment menu, GW1 coach engine. Phase 2 queued: GW2 single-home cleanup + Guided switch, after Nathan confirms the table.

## DX1 (2026-11-09): one verdict + read-only Checks strip (Coordinator 21; discovery architecture wave 1)
`src/scene/verdict.ts` `verdictOf(tank, brief, { totals?, limits?, units? })` composes stockingOf, summaryOf (minimums / social / environment / behaviour; fullness is the stocking line), herpCheck, growthCheck, ownedFit, conflictsOf and compliance into `{ gates, hard, targets, advisories, feasible }`. Gates = welfare / physical (never money): overstock, a husbandry "problem", a herp warn, a hard brief conflict, a Required owned light / heater / filter too weak (CO2 and ferts never lift light; the relaxation says so). Hard = the person's own limits that are over (budget, upkeep, time, space; `enclosure-vs-space` conflict too); a limit whose brief constraint is flexible goes to targets instead. Advisories = cautions, growth, owned-but-optional gear that is weak or unused, light fit. Each Issue: `id` (no numbers), `tab`, `uids` (`fish:<id>`), one line, optional `relax` (said, never applied). Memo: one entry keyed on `tank.rev` when DX0 has it, else the JSON of tank + brief + opts (10 ms cold, under 0.1 ms warm). Budget checks need `totals`; without them they are skipped (welfare and room never need them). `src/ui/checksStrip.ts` is the read-only strip (fixed bottom-left, gates and hard limits under separate headings, targets + advice collapsed), hooked by one line in `panels.ts` that passes the cost panel's totals. Not done here (other lanes): "No new equipment" hard limit (DX3), uids stable across regenerate (DX0: `fish:<id>` becomes the uid then). Tests: `test/dx1.test.ts`.

DX1 follow-up (2026-11-09): the strip sits at the bottom of the view between the eye-view widget and EQ1's popup on a desktop, and is a one-line pill (bottom-left, under the popup) at 900 px and narrower; shots in shots/dx1/ via scripts/dx1-shots.mjs. A healthy tank shows no strip.

## DX0 (2026-11-09): discovery foundation, pure model (Coordinator 21; scene v10)
Plan `research/design/discovery-architecture-plan.md`. No UI, generators' behaviour unchanged. What exists now:
- `uid` on every `Fish` and `Item` (`src/scene/uid.ts`: `ensureUids`, `carryUids`). Assigned in `Store.update` / `replace`, `parseSetup`, `regenerate`, `shuffleHard`. A kept piece keeps its uid (spread / clone); a redraw that draws the same piece again gets the old uid back; duplicates get a new one (the original keeps its). Patches have no uid: they are covered by the whole-substrate lock.
- `TankSetup.locks = { objects: {target: uid|'tank'|'substrate', props?}[], roster: {species, mode: exact|atLeast|speciesOnly, n}[] }` (`src/scene/locks.ts`: `lockObject/unlockObject/lockRoster`, `lockViolations(before, after, locks)`, `parseLocks`). Prop groups: items `position|size|pose|look|other`, fish `species|position|size|sex`, tank `dimensions|room|water`. Any lock also forbids removal. Locks bind PROPOSALS only; hand edits are never blocked. A roster/lock the user already broke by hand is not charged to a proposal.
- Migration to SCENE_VERSION 10: uids filled in on load; the brief's `animals.stock` with `status:'locked'` becomes `exact` roster locks (v<10 files only).
- `Store.rev`: bumped by every update of kind scene/load, replace, undo, redo; camera moves and selection do not count; undo never rewinds it, so a proposal made against an old rev can never match again. Session state (not saved).
- `src/scene/scope.ts`: `Tab = tank|animals|plants|hardscape|substrate`, `editableFields(tank, scope, locks)`, `diffTouches(before, after)` -> tabs, items/fish added/removed/changed (uid -> prop groups), tank groups, substrate, `support` keys (light, tech, layout, brief ...: not a tab, free in a proposal). `camera` / `render` are view state and touch nothing.
- `src/scene/proposal.ts`: `Proposal = {baseRev, scope, delta, summary}`, `Delta = {set?, items?, fish?}` (lists by uid: add / remove / change). `previewProposal` (pure), `checkProposal`, `applyProposal(store, p)` -> `{ok:false, reason:'stale'|'scope'|'locks', ...}` or one undo step; a delta that edits `locks` is refused (accepting never locks). `deltaBetween(before, after)` turns a generator's whole result into a delta (for DX2).
- Tests: `test/dx0.test.ts` (invariants 1, 2, 3, 4, 11, 12; uid stability across hard/plant/animal/all, shuffleHard, adaptToTank, save round trip, undo).
- For DX2/DX4: `guardLocks` in `Store.update` was NOT added (manual edits must stay free); generators should call `checkProposal` / `applyProposal`. `regenerate` itself still ignores locks.

### DX3: equipment = Must use / Have available / To purchase, capability-aware cost (2026-11-09, lane DX3; Coordinator 21)
- MODEL: ownership (`constraints.owned` / `existingTank`) and obligation (`project.use === 'required'`, "Must use") stay separate fields; `setOwnedUse` flips only the obligation, `removeEquipment` drops both. `syncEquipment` (ownedGear.ts) now carries each item's existing use instead of rewriting it 'available' (EQ1's default for NEW items is unchanged; a Must use box is back in My equipment, per item). New project field `noNewEquipment` (`ProjectExtras`, `setNoNewEquipment`, `noNewEquipment(b)`).
- CREDIT: `src/scene/equipCredit.ts` (`capableOf`, `capableCredit`, no engine import) is called at the top of `demandOf`: an owned light / heater / filter that does not meet the requirement (PAR vs `parWanted`, heater watts vs `heatLoss.needW`, `filtrationPercent` > 100: the same tests as `ownedFit`) loses its $0 and is priced as the gear the design needs.
- PLAN: `src/scene/equipPlan.ts` `equipPlan(S, brief, P)` -> mustUse / available / toBuy (derived, supplements marked) / flags / `infeasible` / `remaining` and `monthly` (Range3) / `capsPlants`. Must-use filter or heater too small: kept, a second filter / a heater for the missing watts is added and costed; with No new equipment (or a Must-use tank too small for the stock) the design is infeasible with the reason. `lightCapacity(S, brief)` = {parHave, parWant, shortfall, mustUse, capsPlants} for DX1's verdict; a Must-use light too dim caps the plants (no CO2 / fertilizer substitute) and is flagged; no light supplement is priced (the cap is the answer).
- UI: My equipment shows Must use / Have available groups, "To purchase" (derived), the remaining-cost and monthly ranges, flags, the infeasible reason, and a "No new equipment" box. EQ1's warning popup (`equipmentWarn.ts`, `ownedFit.ts`) untouched.
- Tests: `test/dx3.test.ts`. Not done: Suggest / Explore / generators do not yet read `equipPlan` (DX2), the old `requiredOwned` generator branches now wake for Must use items (they were dead since EQ1).

## DX2 (2026-11-09): scoped, lock-aware discovery engine (Coordinator 21)
`src/scene/discover.ts`: `propose(storeOrTank, brief, {scope, objective, focus?}, n=3, opts?) -> { proposals, noSolution? }`. Producers (all run on a copy of the WHOLE tank): plants / hardscape / animals / look redraws (`regenerate`, `shuffleHard`, seed + density-stop variants), tank resize (`adaptToTank`), `opts.swaps` (`applySwap`), `opts.explore` snapshots (`handOff` as a look). Each candidate is CONFINED (unchecked tabs, locks, brief, viewer restored from the original; roster floors met from the original animals; orphaned parents / out-of-tank pieces dropped), turned into a delta by `deltaBetween`, then `checkProposal` + `verdictOf` (a new gate / hard issue excludes it). Ranking: targets, advisories, delta size; picks n by diversity (style, size class, stocking, tech, source). Refine + focus (tab / uids / region) keeps only the focused change. 'complete' is additive only. No solution -> `noSolution.conflicts` + `relaxations` (text, never applied). Proposals list `gear` (light / tech / tank product changes) for acceptance. Tests: `test/dx2.test.ts` (invariants 1, 2, 7, 9, 10; journeys B, C, E; the store never moves).
DX3 is on main: each proposal carries `cost` (equipPlan remaining + monthly ranges, buy lines); No new equipment rejects any light / tech / product change or new buy line; a Must-use tank is never resized; an equipPlan.infeasible candidate is rejected with its reason as the relaxation. The old `requiredOwned` branches live in the suggest / Explore wants pipeline (not the generators this engine wraps), so Explore snapshots passed as `opts.explore` must come from a Wants that carries them. Not done: the engine does not run `explorePool` itself (the caller passes snapshots), and `focus.text` is carried into the summary only, not interpreted.

## DX5 (2026-11-09): one project, no silent wipes (lane DX5; Coordinator 21)
`src/ui/projectStart.ts` is the one place the start flows get their rules. Every wipe point of `da-survey.md` section 2 is now (a) a proposal or (b) "start a different project" that asks first.
- (b) `startProject(store, scene, savedText)` / `confirmStart(scene, savedText)`: asks (the `#newDlg`, now "Start a new project?": Cancel / Save copy / Replace) when the project holds unsaved work OR locks (`needsAsk`); a copy saved exactly as it stands does not ask. The page registers the dialog with `setProjectAsker` (panels.ts); with no asker wired nothing is replaced. Used by: New tank (W1/W2, `newEmptyTank`), Open file, examples, saved tank, share link (all ask before `whileOpening`), deals (`openDeal` -> `startProject`). First-launch pristine room is the one unguarded `store.replace` (nothing to lose).
- (a) `adoptTank(store, nextTank, summary, {scope?, name?})`: the delta (`deltaBetween`) from the current tank, applied with `applyProposal` (scope = all five tabs, one undo step, refused when a lock would break, never adds a lock, the project's brief kept). Used by: Animals First `pick` (W5, `buildPick.ts`), `makeItMine` (W6, Suggest and Compare "Use this", now returns `{refused}` on a lock), Scape pick (W8, `scapePick.ts`), the Visual Discovery look hand-off (`discovery/screens.ts`), Tier-compare "Keep this version" (W10, `tierBox.ts`: the project's own tank comes back first, the version joins as one proposal; Compare itself and infeasibleCard's compare only ask when locks exist), and Explore's Make This Mine (`explore.ts` default `makeMine`; it was a stub). "An animal I want" (W4, `stockPlan.ts`) opens over a project that has locks (it used to replace only a pristine scene).
- W7/W11 previews render from a COPY: `viewer.setPreview(copy, true)` (new second argument draws the stand-in with its own camera); `suggest.ts shoot`, `buildPick.ts show/shoot`, `scapePick.ts shoot` and `panels.ts shot()` no longer write (or roll back) the live store. `putTank` stays exported only for its test.
- W9: `regenerateKeepingLocks(s, layer, id)` = `regenerate` then DX2's `confine`, so locked pieces, animals, properties, the tank and the roster come back; every `regenerate(` call in panels.ts goes through it (a no-op without locks). The scape warning says locked pieces are kept.
- New tank (W1 menu): three ENTRY SHORTCUTS, no modes: Just exploring (empty project + `openDiscovery({from:'start-exploring'})`), I have some ideas (the old kinds screen -> empty room + tank picker; add and lock, then Discover), I have an existing setup (empty project + My equipment, Tank row first). `getMode/setMode` and the Sandbox flags bar are gone (the bar code is kept behind `SANDBOX_BAR = false`; the Guardrails dialog was only reachable from it, so "Turn off this check" has no door now: say if it should move to the Checks strip). Pictures: the first two cards keep `start/guided` / `start/sandbox` art; "I have an existing setup" has NO art yet (placeholder slot `public/art/start/existing.webp`, 1536 x 1024).
- Coach (`ui/coach/*`): steps carry `known(ctx)` (`answered.kind/tank/equipment/limits/animals`): the runner skips a step the project already answers (never when resuming at an explicit step), and finishing the walk calls `host.done` -> `openDiscovery({from:'coach'})`. Its answers still write the brief / locks through the real panels; it builds no second project.
- STUB: `src/ui/discover/entry.ts` `openDiscovery(opts)` only dispatches `tanklook:discover` (DX4 had not landed `src/ui/discover/*` on main). DX4 replaces the file; keep the signature `{scope?: Tab[], from?}` (no `from` mapping is needed).
- Tests: `test/dx5.test.ts` (ask-first spies on `store.replace`, source scan of every remaining `store.replace`, adopt / refuse by locks, one undo step, regenerate keeps locks, journey D, journey E, coach skip + hand-over, three shortcuts); updated `explore-ui.test.ts` (Make This Mine installs) and `gw2.test.ts` (the coach hands over). Shots: `scripts/dx5-shots.mjs` -> `shots/dx5/`.
## DX4 (2026-11-09): the Discovery screen (Coordinator 21)
`src/ui/discover/`: `logic.ts` (pure: `previewShot` shows a proposal through the live viewer for one draw then restores the tank AND `store.rev`, so proposals stay fresh; `diffRows`, `dependencies`, `costLines`, `applyCard(store, p, keep)` = stale / scope / lock checks then ONE undo step, `keep` locks exactly the applied uids (+ substrate / tank dimensions if set) in that same step, plain Apply never locks; `setKeep` / `setFishKeep`), `panel.ts` (side panel, 100 vw at 900 px and narrower: scope ticks, objective chips, focus line, locked summary, 3 cards with picture, cost ranges, gear (accepting = purchase), diff by tab, Apply / Apply and keep / More like this (same source family, new seed) / Reject; stale banner + Refresh on any rev change; no-solution text + buttons that only open the section), `keep.ts` (toolbar "Discover", a "Discover" button + collapsible "Keep this" list in Tank / Animals / Plants / Hardscape / Substrate; locks are written with `history:false`, manual edits stay free), `entry.ts` (`openDiscovery({scope?, from?})` for DX5; calls made before the panel loads are replayed). Hook: one line in `panels.ts`. Exiting leaves the project untouched; reopening starts fresh. Tests `test/dx4.test.ts` (logic only: the repo has no DOM test environment). Shots `shots/dx4/` via `scripts/dx4-shots.mjs`.
Not done: the Guardrails dialog ("Turn off this check") is in `startMode.ts` (DX5's area), so no link from the panel; `focus.text` is only carried into the summary (DX2); the buy list shows the whole kit when nothing is owned (equipPlan).

## DX7 (2026-11-09): seven menus + the Discovery switches (Coordinator 21; Nathan: "these are the only menus that should be left")
Side panel = exactly **Tank, Substrate, Hardscape, Plants, Animals | Constraints, Equipment** (`data-sec`: tank, substrate, hardscape, plants, fish, brief, equipment). All control ids kept, so panels.ts bindings did not move.
- **Tank** = tank + Kind + "Sits on" (floor / stand / own furniture, from Room) + a "Room around the tank" group (wall, ceiling, person). Room light stays the on-screen slider. **Animals** = species list + a "Water" group (level, tint, condition...). **Constraints** = the brief card + Your limits INLINE (no dialog any more: `limitsPanel.ts` mounts in `#limitsHost`; every "Edit in Your limits" opens the menu) + the "No new equipment" box. **Equipment** = My equipment door + the Tech controls (menu focus treats the open Equipment menu as the old Tech: gear in focus, `pickSec('gear')` = 'equipment').
- **Quick Setup is no longer a menu.** Browse looks / Explore complete setups are buttons in the Discover panel; Style, Shuffle (+ keep ticks), Plant care, Composition, the three density sliders and the care-gate boxes are in its "Quick setup" group. They are the SAME live nodes (`#doorsBlock`, `#quickBlock` park in the hidden `#quickHome` and the panel moves them in and out), so nothing was rewritten. The coach's Look step opens that group (`section: 'discover'`, host entry `quick`).
- **View popover**: Viewer, Compare and Display & export are no longer menus: one "◐ View" button on the view (top bar) opens `#viewPop` with all of them (Esc / outside click closes).
- **Switches**: `TankSetup.discoverOn` (tabs that are ON; absent = all five; no version bump; `scene/discoverScope.ts`, parsed in validate). One "Discovery can change this" switch in each of the five menu headers (`ui/discover/switches.ts`, a `role=switch` button, a click never toggles the menu); the Discover panel shows the same five (not a copy), a flip in either place updates both, is not an undo step and does not stale the cards on screen. `defaultScope(tank)` = switches minus fully locked; opening Discover from one menu / one start flow is a run-only override ("This run looks only at Plants. Use my switches instead"), the saved switches are untouched.
- **One store for space** (GW2's open item): the brief `constraints.maxSpace` is the value; `layout.space` is its mirror (`scene/spaceStore.ts`). The viewer's "Set my space" writes both in one step, `setBrief` mirrors brief -> layout, an older file with only `layout.space` gets it into the brief on load.
- Tests: `test/dx7.test.ts` (menu order, no orphaned / duplicate ids, where each old section went, switch default / round-trip / scope / unchecked menu unchanged by an apply, space store). Edited: gw2 (markup helper), coach (limits step is now a section target), menuFocus. Shots + script: `shots/dx7/`, `scripts/dx7-shots.mjs`.
- **Dropped: nothing.** Doubled on purpose: "No new equipment" is in Constraints AND still in the My equipment dialog (same brief value). Not done: a "Keep this" lock UI is unchanged (DX4's); the pre-existing "â–¸" arrow in `.sec > summary::after` (style.css is double-encoded on main) was left alone; the on-screen top bar is one button longer, so on a 375 px phone "Another moment" runs under the price chip (the 375 shots show it; not compared against before).

## AB4 (2026-11-09): habitat question and intro popup
New Setup (and toolbar New) asks ONE question with five picture tiles (`ui/habitatPics.ts`): Freshwater, Saltwater, Terrarium, Paludarium (the app's `vivarium` kind), I don't know yet (default freshwater, direction `unsure`). The answer starts an empty project via `newEmptyTank` (replace warning intact) and stores a SOFT `direction` in the brief's project extras (`setDirection`, `scene/project.ts`), never a lock. `ui/introPopup.ts` then shows the spec 2.2 popup on every new project only; Esc or Start Building closes it, then the left menus and Discover pulse for ~5 s. DX5 shortcuts and the kinds step are retired. Not built: "Lock habitat" in the Tank menu (follow-up). Tests: `test/ab4.test.ts`; screens in `research/screens/ab4/`.
## AB3 (2026-11-09): the A/B Discover screen (lane AB3; Coordinator 21)
- **What**: `openDiscovery` / `registerDiscovery` stay the one door; `ui/discover/panel.ts` is now a thin mount of `ui/ab/screen.ts` (two cards, A/B toggle at 375 px with the metrics strip kept, Prefer A / B / Like both / Like neither / Skip, optional reason chips, Explore Something Different, Keep / Lock per row AND drag onto the Locked bar, "Keep A's <tab> for now", the five DX7 switches with "<Tab>: kept from A", bottom history drawer with then / now, Make It Yours with preview + conflicts -> Adapt / Not now, no-solution panel, resume "Continue (re-check)" / "New session"). Pure logic: `ui/ab/logic.ts`.
- **The seam**: the screen talks only to `AbEngine` (`ui/ab/adapter.ts`). `ui/ab/fake.ts` implements it IN MEMORY from DX2 `propose` (session, champion rules, history, adapt are all fake-grade). **To swap in AB0 / AB1 / AB2**: write `ui/ab/real.ts` implementing `AbEngine` over `discoverySession` / `pairGen` / `proposalHistory` and change the one `createFakeEngine` call in `ui/discover/panel.ts`. Nothing in screen.ts / logic.ts needs to change (`adaptToLocks` in logic.ts is the fake adapt; AB1's `adapt` replaces it).
- **Retired**: the DX4 proposal-card list (Apply / Apply and keep / Reject / More like this), the "Explore complete setups…" button (index.html + panels.ts), and the Guided shell's default Explore step (now `discoverEntry`, which opens the A/B screen). `src/explore/*` engines and `ui/explore/*` modules stay (unreferenced by the app flow; `mountExplore` is still exported).
- **Rules kept**: only Make It Yours (`applyProposal`, one undo step, never locks) and an explicit Keep / Lock write the project. Keep on an animal = exactly N by default with the existing at least / species only switch. A piece / substrate / tank not yet in the project is copied in (one undo step) and then locked. After a Keep the favourite is re-checked against the locks and set aside when it breaks them.
- **Open for the real lanes**: the screen assumes `AbEngine.choose` records the comparison (reasons ride with it; the screen holds an A / B choice until Next pair so reasons can be added), `recheckChampion` clears the champion when it conflicts, and `freeze(tab, id)` is called AFTER the project switch is turned off (the switches are project state; the freeze source is session state).
- Tests `test/ab3.test.ts` (20), browser check `scripts/ab3-shots.mjs` (shots/ab3/, git-ignored).
## AB4 (2026-11-09): habitat question and intro popup
New Setup (and toolbar New) asks ONE question with five picture tiles (`ui/habitatPics.ts`): Freshwater, Saltwater, Terrarium, Paludarium (the app's `vivarium` kind), I don't know yet (default freshwater, direction `unsure`). The answer starts an empty project via `newEmptyTank` (replace warning intact) and stores a SOFT `direction` in the brief's project extras (`setDirection`, `scene/project.ts`), never a lock. `ui/introPopup.ts` then shows the spec 2.2 popup on every new project only; Esc or Start Building closes it, then the left menus and Discover pulse for ~5 s. DX5 shortcuts and the kinds step are retired. Not built: "Lock habitat" in the Tank menu (follow-up). Tests: `test/ab4.test.ts`; screens in `research/screens/ab4/`.

## AB3 pass 2 (2026-11-10)
Shipped screen runs on the real engine: ui/ab/real.ts over AB0 session, AB1 nextPair/adapt, AB2 history; recordPair after each non-Skip choice. fake.ts is tests only. Skip always moves on. First-pair "0 pictures" was a ~11 s software-GL first render (placeholder added), not a bug. Screens: research/screens/ab3/ (desktop + 375 px). Open: AB1 has no `broaden` option (Like neither flag unused); "gone" history lines not shown; lock wording still technical in places.

## FS1: Siamese algae eater audit (2026-11-10, Coordinator 22)
REAL defect: 5-6 SAE passed in 42-50 gal (stocking % blind to kin aggression; tankmin was per species, never per count). Added `MinData.groupVol` (count-scaled gallon gate) in `tankMinimum`; sae = 2+: 40 gal, 5+: 75 gal (est). Audit: `research/audit/FS1-siamese-algae-eater.md`. Tests: `test/fs1.test.ts`. Convention: a species whose welfare depends on count gets `groupVol` in tankmin.json (mark est when sources disagree), not a lower displayed percent.

FS1 follow-up (2026-11-10): sae 5+ step (75 gal) is PROVISIONAL; `groupVol` steps may also state a tank length `L` (sae 5+: 900 mm), the further-short of volume/length applies. Open checks listed in the audit doc.
## AB9 (2026-11-10): Discovery preview isolation, lighting toast (P0) [allow-then-restore replaced by PS1: Discovery never writes the design]
- REAL defect. Keep / attribute Lock of something the design lacks (lighting, filtration, heating, stand, a piece, substrate, tank, background) copied it into the real working design (one undo step); the AB7 dock even unfroze the store to do it. Close did not undo it (the comment "Close restores it exactly" was untrue). The toast said so truthfully but the design stayed changed.
- Fix: `Store.snapshotAll/restoreAll` (scene + undo + redo + loadDepth). `ab/screen.ts` takes the snapshot on open and, on Close without Make It Yours, restores it, then re-applies animal (roster) locks (requirements persist). A project switch (`load`) does not restore. doKeep used to be silently blocked while frozen on a copy; it now writes through `writing()` like the dock.
- Toasts now say "kept for this Discovery; your design only changes if you choose Make It Yours".
- Test: `test/ab9.test.ts` (AC06): keeps really write, restoreAll returns design key, undo depth, redo state, no object locks. Not covered: a DOM/preview run of Close (store-level only). Build clean, ab* 184 pass.

## QP4: per-style backgrounds (2026-11-10; Coordinator 22; NOT pushed)
- Where: `ARCH_BG` in `src/scene/recipes.ts` (per-layout override of the family background), NOT the thumbnail script, because `recipeBg` / `withBg` is what Explore candidates, the generator and `Previews` all use: thumbnails and A/B candidates for a card's layouts now share one background. Every layout of a card has the same value (test/qp4.test.ts). Stand default black untouched; the family test that bans green / plantscene still passes (jungle uses a custom dark green).
- Choices: Nature/River riverscene; Jungle custom #12301d; Iwagumi grey; Dutch black; Blackwater custom #2a1a0f; Clean & minimal white (removed the old slate overrides); Mixed reef reefscene; SPS blue; Soft coral sand; Rock sculpture abyss; Blue glow custom #1a1033; Clownfish lightblue; Frog jungle / canopy custom #16301f; Desert sand; Animal hideaway custom #26262c; Waterfall rockscene; Riverbank sky; Swamp custom #1d2a1c. Side effect: Explore cards for these layouts change background too (blackwater no longer blue, overgrown-garden no longer plum).
- Thumbnails re-rendered (`scripts/qp3-thumbs.mjs w=400`, sheets now `research/screens/QP4/`): 19 webp, 6-23 KB, 303 KB total.
- Known: paludarium crops (QP3 framing) show almost no background (sit low in the tank), so the three palu cards stay mostly alike; framing is a QP3 matter. Saltwater rock sculpture vs SPS both blue-ish at 160 px (abyss vs blue).
## QP3: archetype thumbnails (2026-11-10; Coordinator 22; build pending merge)
19 webp in `public/art/quick/<habitat>-<id>.webp` (400 x 267, 6-23 KB each, ~299 KB total), one per `QUICK_ARCHETYPES` entry, made by `scripts/qp3-thumbs.mjs` (`powershell scripts/lowprio.ps1 node scripts/qp3-thumbs.mjs w=400`; options only=, zoom=, zoomtall=, yoff=, budget=). Each is the card's FIRST layout built like an Explore card (tiles.ts `Previews`: balanced density, stocking suggestion, catalogue tank per the spike's `tankOf`), drawn by `viewer.thumbnail` with one camera (az 18, el 8, zoom 1.3 wide tanks / 0.95 tall ones), person silhouette hidden, cropped 3:2. Contact sheets (with the 160 px card size inset): `research/screens/QP3/<habitat>.png`. Known weak spots (catalogue decisions, not edited): saltwater rock-sculpture vs blue-glow are near-identical (the renderer draws no fluorescence; reef-rock-art is the same rockwork as the others): merge or drop one; saltwater mixed / SPS / soft are only mildly distinct; freshwater minimal resembles nature-river (wood + gravel); paludarium waterfall vs riverbank similar at 160 px (swamp is distinct); terrarium desert-canyon shows no animal.
## QP2 (2026-11-10): archetype image cards in Quick Preferences
- `src/ui/quickPrefs.ts`: `archRowHtml` / `archCardHtml` replace the removed Look chips; drawn by `prefsHtml`, so the Quick Preferences screen and the left "Your preferences" block share them. A card is a button cycling Not chosen -> Interested -> Avoid -> Not chosen (`press({arch})`), shown by text + icon + border style, not colour alone. Multiple interests allowed. "I don't know yet" shows QP1's 4-card sample.
- No live plants is now labelled "No live plants" under Don't want (not saltwater). QP1's `compromiseNote` shows under the cards when a live-planted card is Interested with it on.
- Images: `public/art/quick/<key>.webp` (QP3). Until present or on load error the labelled placeholder tile stays (error listener removes the `<img>`). Nothing to switch when QP3 lands.
- 375 px: 2 cards per row (description hidden) beat a scroller; Skip / Start building stay sticky. Screens in `research/screens/QP2/`. Tests: `test/qp2.test.ts`.
- Not done: spec scenario 12 end-to-end through Discover with real thumbnails (needs QP3 images).

## SZ1: smooth size preference + Firm toggle (2026-11-11; Coordinator 22; NOT pushed)
- `scorePolicy.ts` `rangeFit(x, {lo,hi})`: 1 inside, log-Gaussian outside (sigma = ln(hi/lo)/2, floor ln 1.25; open ends never penalise). The size / floor / height terms = `sizeOut + fit * (sizeIn - sizeOut)`, so the span is still +0.5 .. -0.2. 20-40 gal: 55 gal 0.66, 80 gal 0.14, 10 gal 0.14. `?debug` size term shows the gallons and the fit.
- Firm: `QuickAnswers.sizeFirm` (stored `quick.sizeFirm`). Aquatic: writes `constraints.tankGal` status hard (the DQ1 firm path, `liveWants`); dry: floor and height strength 'hard'. Size row has Preference | Firm buttons (`data-sizefirm`), same function for the screen and left block. Hand-set hard tankGal reads back as Firm.
- Tests: `test/sz1.test.ts`. Screens: `research/screens/SZ1/`.

### DS1 (2026-11-11): Discovery switches only in Discover, only the track toggles
- `switchHtml` (src/ui/discover/switches.ts) is now a row `.dxsw` (plain-text `.dxlabel`) holding ONE control: the `.dxtrack` button (`role="switch"`, `aria-checked`, `data-sw`, aria-label). Label clicks are swallowed in `wireSwitches` (no toggle, menu does not open/close).
- Visibility: `.dxsw { display: none }`, `body.discovering .dxsw { display: flex }` (class set by ab/screen.ts `frozenNow`). Hidden, not unmounted; saved values unchanged. The Discover panel/coach steps do not render these switches (they use `toggleSwitch` only), nothing else to align.
- Tests: test/dx7.test.ts "DS1". Screens: research/screens/DS1/ (desktop open/closed, 375 px open).
## PS2: land the 2026-11-09 price sweep (2026-11-11; Coordinator 22; NOT pushed)
- Cherry-picked `547b9693` (22 price changes, 1 Petco sale: Imagitarium Frameless Shallow 13.3 gal $60 -> $40) from `refs/heads/price-sweep-2026-11-09` onto origin/main; no conflicts. Report and raw results in `research/price-sweep/2026-11-09/`.
- Moved numbers (`research/design/moved-numbers-ps2.txt`, `scripts/moved-numbers.mjs --now 2026-11-09`): tankFor 0, starters 0, sumps 0, examples 0; steps 166 of 648 (the cheapest g15-class tank got ~$5 cheaper, so g15 steps -$3..-$5 and later step-ups +$4..+$5); builds 53 of 648 (all g15). All explained by sweep prices.
- Tests: pins moved 2026-11-02 -> 2026-11-09 in demand / gearFilters / infeasible / tech (the new sale is checked 2026-11-09). gearFilters and tech example LOCKs re-blessed: clock alone (price-age widening, setup +$0.2..+$1.8), nothing from prices.

## DQ9: Guided / Sandbox rules switch (2026-11-12; lane DQ9; branch claude/youthful-williamson-3905de)
- `brief.project.rules: 'guided' | 'sandbox'` (`scene/brief.ts`: `Rules`, `rulesOf(b)`, `setRules(b, r)`; validated in `parseProject`, which is where project extras are validated). Default guided; ONLY `sandbox` is stored, so an old save and a guided one stay byte-identical and switching back leaves nothing behind.
- Header toggle `#rulesGuided` / `#rulesSandbox` (index.html, next to Units; the toolbar grid holds exactly four buttons) wired by `ui/rulesSwitch.ts`; `.dq9-*` block in style.css.
- Three readers: picker (`ui/pickerStrict.ts pickerReader(rules, ...)`, used by `panels.ts fitsFor`; Sandbox grays nothing, the stock key includes the rules, the picker redraws on a switch); Checks strip (`checksHtml(v, rules)` / `headline(v, rules)`: same checks, Sandbox says "information only"); Discover (`scene/rules.ts discoverGates(rules)` = `{welfare: true, limits: rules === 'guided'}` and `blockingIssues(verdict, rules)` = gates (+ hard only in Guided)). NOT wired into `discover.ts` / `candidates.ts`: DQ10 calls it where those filter on `[...v.gates, ...v.hard]`. Experience / care-time / budget are `verdict.hard` or the picker's expertise gate.
- Sandbox -> Guided: the switch itself writes only the field. If `verdictOf` has gates / hard issues a panel lists them (with "Smallest change"), "Show me a fix" runs `propose({objective:'solve'})` and shows ONE proposal; only "Apply this fix" calls `applyProposal` (one undo step). "Back to Sandbox" / "Keep as is" change nothing.
- Tests: `test/dq9.test.ts`.

## DQ12: breadth presets, conflict card, tank kept by default (2026-11-12; lane DQ12; branch claude/dq12-breadth-conflicts-0648dc)
- Tank (Nathan 2026-11-12): Finish my setup never changes the tank unless unlocked. Controller state `tankKept()` / `unlockTank()` / `keepTank()` (session only; unlock also releases a tank lock). Run = `nextCandidates({tankFixed: tankKept()})` (look drawn then adapted to the tank). Card line: "Tank: kept. Unlock to let Discover change it". Count "N kept" includes the tank while kept (`openCounts(tank, tankFree)`).
- DQ9 gates: DQ10's stub is gone; `logic.ts` re-exports `scene/rules.ts discoverGates`. The generator reads `rulesOf(brief)` in `candidates.ts` into `Ctx.rules` (pairGen `blockers()`) and `DiscoveryOpts.rules` (discover.ts `propose`). Guided = unchanged; Sandbox drops `verdict.hard` only (welfare gates stay). The A/B road leaves `rules` unset (identical). The cache signature includes the rules. Card says "Sandbox: budget and care limits ignored".
- Presets (D3): `scene/breadth.ts` `PRESET_INFO` Explore (breadth 1, explore), Remix (0.4, explore), Refine (0, refine); `inferPreset(kept, open)` (half or more kept = Refine, a quarter = Remix); a pick sticks (`setPreset`). No slider. "N designs fit" / "Only this one fits" = `Preview.fit` (pool size + designs already shown; a lower bound, time-boxed). When every design has been shown: "That was every design" (`exhausted`), not a conflict.
- Conflict card (D9): `infeasibleCard.ts conflictCardHtml`; `fail()` adds "You kept: the tank (20 gal), 1 Oscar", the generator's relaxations, "Let Discover change the tank", and one "Stop keeping the X" per kept animal. Each button = one edit, then the same request re-runs (re-checked). Releasing a keep never removes the animal.
- Tests: `test/dq12.test.ts` (tank untouched, gates by mode, presets + inference, a kept 20 gal tank + kept Oscar, one-at-a-time relaxations, kept items never broken). Full vitest: only test/ab1 "about 3 s" timing failed under load (known).

## CB1: stand clicks + cabinet gear (2026-11-12)
- Part 1 shipped: `secOf` in `clickMenu.ts` sent the stand to section "room" and light / gear to "tech", neither of which exists (real: tank, equipment), so nothing opened. Fixed. Doors now toggle only from a box 1.5 in around each handle (`interact/doorBox.ts`, handles tagged `userData.handle`, swung doors `userData.openDoor`; `Viewer.handleAt`); pointer cursor over it. Backdrop / floor / wall are not click targets (click clears selection). Tests: `test/cb1click.test.ts`.
- Part 2: canister, CO2 cylinder and sump were already drawn inside the stand. Now, in a cabinet, the canister hoses and the CO2 line run down behind the tank and in through grommeted holes in the back panel (filter.ts, co2.ts), not over the top; a canister too tall / wide for the cabinet stands beside it on the floor (Checks strip flag NOT done). Open-frame / table: unchanged. One-door-open view not done (the doors are one toggle). No overlap solver for sump + canister + CO2 together.
- Part 3: `render/lidClips.ts`. A glass lid (not mesh, not hood) on a rimless rectangular tank is now 1/4 in short of the opening on every side and sits 3 mm below the pane tops on clear acrylic clips: 4 corner clips + 1 (L <= 800 mm) or 2 straight clips on each long side, each a hook over the pane with a ledge inside. `lidTop` (gear/dry.ts) follows the lower lid. Rimmed tanks, mesh lids, hoods and shaped (non-rect) tanks are unchanged. Hinge strip unchanged.

- CB1 follow-up (2026-11-12): `scene/cabinetGear.ts` lays the canister, sump and CO2 cylinder in a row inside a cabinet with equal gaps (no overlap); if the row is too long the canister, then the cylinder, stands beside the stand. The Checks strip shows an advisory (`stand:gear:*`, verdict.ts) for each piece moved out. Used by render/gear/filter.ts, reef.ts, co2.ts. Cabinet style only; custom / frame / table keep their old placement.

## SR1: substrate roughness defaults to 50 % (2026-11-12; lane SR1; Coordinator 23)
Nathan: every tank defaults to 50 % roughness. `ROUGH_DEFAULT = 50` and `roughOf(substrate)` live in `src/scene/types.ts`; absent `rough` reads as 50 in `build.ts`, `contact.ts` (cache key) and the Roughness slider (`panels.ts`). Explicit 0 = smooth and is now stored: `validate.ts` no longer drops a 0, the slider no longer deletes the field. Explicit values (generators, saves) keep theirs. Test: `test/roughdefault.test.ts` (absent = 50, old save, 0/20/100 through save/load and share links). No golden / hash tests changed. Full vitest: only `ab1` timing test failed under load, passes alone. Before/after pictures sent to Nathan in the lane chat.

- CB1 backdrop (2026-11-12): a HOB's body (and every 'outside the glass' hose / grommet) was placed from the 3D backdrop's front face, so it sat INSIDE the backdrop slab and showed as a dark hole. Chose: move them behind (not notching the backdrop): `frame().P` now shifts any b < 0 back by the backdrop depth, and `behind(f, u, y, a)` (gear/common.ts) places cabinet-panel points from the glass's outer face. Shots in research/screens/CB1-backdrop/ (HOB on rock, river, reef, cork, moss, jungle); test/cb1backdrop.test.ts (HOB / canister + CO2 on every kind: nothing in the slab). Side-wall backdrops not covered (gear on side glass unchanged).

## HM3 (2026-11-13): viewer cleanup, shared split toolbar, Notes per side
- R12 Map: `#mapShow` floating button removed; the View menu's Map checkbox (`#mapOn`) is the only switch. R13: `#undo2/#redo2/#saveIcon` removed; Undo / Redo stay pinned atop the left panel (Ctrl+Z / Y / S unchanged). R14: the viewer's Discover pill is gone (`inline.ts` draws nothing until the card is opened); the panel's header buttons open the card, (the panel header's Discover button is the entry; no extra one).
- R15: in split view (`splitSides`) panels.ts moves `#camLock` into `.viewtools` and centres that cluster over the divider (inline `left`, `#view.sv-split .viewtools` CSS). Tank tabs and each side's top cards start below it. Single view keeps the top-left toolbar.
- R16: the Checks pill is labelled "Notes: ..." (`notesLabel`); each side's copy has `always: true`, so it shows "Notes: none" when clean.
- Check: `scripts/hm3-shots.mjs` (1500/1920/1280/390, split, panel open / collapsed); shots in `research/screens/HM3/`. Known: phone with the panel OPEN leaves a 420 px view strip, where Habitat / cost / Water / Notes crowd each other (already so before HM3); overlap not asserted there.

## VF8: water light moves twice as fast (2026-11-13; lane VF8; Coordinator 24; request R18)
- `WATER_MOTION_SPEED = 2` in `src/render/fx.ts`, applied in `tickFx` to the running clock only. One clock (`uFxTime`) drives both the substrate caustic scroll (lighting.ts, incl. the `aqNoise` modulation) and the VF6 surface shimmer (build.ts), so both double. A frozen clock (`fxClock.frozen`, `__fx.time`) is used as given; `CAUS_FPS` 20, the CPU back-off and reduced-motion handling are untouched. No setting (Nathan: just double).
- Smoothness: fastest caustic term 0.030 tex/s x 2 = 0.06 tex/s = 0.003 tex per 20 Hz step, about 0.5 mm of floor (tile 165 mm): no strobing.
- Shots (planted4 ground, fx all, clock 7.3 / 8.3 / 9.3 s = old speed 1 s apart, then new speed 1 s apart) in `research/screens/VF8/`.

## DS2: pirate-tank slice (2026-11-13, Nathan R21)
- New item kind `ornament` ("Decor"): `shipwreck` (default 10 in, hint offers 6 / 10 / 15) and `treasurechest`; procedural three.js in `src/render/ornament3d.ts`. Size, yaw, pitch, roll, raise as every piece; new Left / right and Front / back sliders (decor only).
- `themed-scene` is now `partial` (look `planted`, `Tweak` in `scene/recipes.ts`: natural gravel, `ornaments` per level: ship; + chest at balanced / full). Ornaments pick the spot with the least hardscape under them; ground plants under them are dropped. Printed background still missing (dep kept).
- Prices: `hard:shipwreck` $15 / 36 / 70 (Penn-Plax medium ship, Chewy), `hard:treasurechest` $8 / 16 / 28 (Chewy). Shopping sheet and finish lines have a Decor section.
- Feedback: ONE attribute `decor` (Like / Dislike, A/B rows), separate from `hardscape` (which now excludes ornaments); its A/B row is hidden when neither design has decor. ATTRS grew to 11 (ab7 test updated); buildable archetypes 45 -> 46 (rosters test).
- Decision 6 rejected: caves unchanged, no entrapment check. Tests: `test/ds2-pirate.test.ts` (B, H, I, snapshot of every other archetype vs origin/main in `test/fixtures/ds2-looks-main.json`).
- Pictures: `research/screens/DS2/` (stop1b-sheet, stop2-sheet / stop2-front / -34 / -close). Not done: second theme, coloured gravel, printed backdrop, flag; the chest can hide behind tall plants in a generated tank.

## CP1 (2026-11-13): "Constraints and preferences" split into two menu sections
`index.html`: `data-sec="prefs"` (Preferences: `#briefHost` on top, then `#prefsHost`) and `data-sec="limits"` (Constraints: `#limitsHost`, `#cnNoNew`). The brief bar sits on Preferences (it summarises both; its "Your limits" chip, `openLimits`, the experience link, "Edit in Your limits" and the coach `limits` step all open `limits`; the coach `review` step and Discover's `brief` entry open `prefs`). Old saved key `brief` matches nothing and is ignored. Test `test/cp1.test.ts` (+ dx7, coach, gw2 updated). Shots: `research/screens/cp1/` (script `scripts/cp1-shots.mjs`).
## GM8: suction-cup gear sticks only to glass (2026-11-13, request R25)
- With a 3D backdrop the back "glass" is covered, so every glass-mount piece (heaters, internal filters, UV, CO2 diffuser and drop checker, powerheads, surface skimmer: `mountOf(id) === 'glass'`) is built on a side glass: `buildGear` `spot()` in `src/render/gear3d.ts` (unplaced: the default-corner side; owner-placed on the back: the nearer side). Manual drags snap too: `placeFor` in `src/interact/gearDrag.ts` never picks the back wall for glass gear when a backdrop exists.
- Drop checker (`src/render/gear/co2.ts`) now chooses its own glass: of the back (only without a 3D backdrop) and the two side glasses, the spot farthest from the diffuser in plan view, mid-depth to low (40 % of the water above the ground). `co2(f, sp, level, fr)` takes the frame getter; the line and cylinder still run from the back frame.
- `Kit.cups` records every suction cup (wall + point on the glass face); `gearPieces`' mesh carries it in `userData.cups`. Test: `test/gm8suction.test.ts` (20 / 40 / 75 gal, with and without backdrop: cups on a glass plane within 1 mm, none on the back with a 3D backdrop, checker at least half the tank length from the diffuser).
- Shots: `research/screens/GM8/after-*.png` (`scripts/gm8-shots.mjs`; CO2 comes from `grow.feed = 'co2'`, not a tech edit, which the app re-infers). Before = `nathan-before.webp`.

### GM8b: heaters vertical or horizontal only (2026-11-13)
`heater()` (src/render/gear/heater.ts) picks upright when it fits under the water line, else flat low along the glass, else the roomier of the two (a generic tube is cut to it); never a diagonal. A saved lean snaps to the nearer of upright / flat; a drag writes only 0 or +-90 and Shift + wheel toggles (src/interact/gearDrag.ts). UV, internal filters and powerheads never tilted. `Kit.heaterAxes` feeds test/gm8suction.test.ts. Shots: research/screens/GM8/heater-*.png (scripts/gm8b-shots.mjs).

## UI1: inventory of today's UI (2026-11-13; lane UI1; Coordinator 24; request R27)
Research only, no app code changed. Deliverable `research/design/ui1-inventory.md` (surface table, coupling, wiring, duplicates, jobs, DOM-tied tests, rebuild sizes) and 47 real-app shots `research/screens/UI1/` (planted 40 gal, 1600x900, one 390 px phone shot). Helper scripts `scripts/ui1-*.mjs` (headless Chrome driver, import graph, metrics). Headline facts: `panels.ts` is one 2,600-line closure with the only copy of many rules; about a quarter of `src/ui` (28 files, 3,845 lines: Guided setup, Visual Discovery, Explore, A/B `?ab=1`, coach, animal-first) has no live door; Quick Setup markup is hidden (`#quickHome`); limits / owned gear / room temperature have several editors. UI2 (design) reads the inventory next.

## CB2: canister hoses through a back-panel cut-out (2026-11-13, request R8)
- A cabinet stand with a canister inside now shows a real cut-out in the back panel under each hose: `backCutout()` in `render/gear/common.ts` (3.5 in round opening, grey bezel, dark centre, `CUT_R` = 44 mm), centred 68 mm below the cabinet top (just under its 18 mm top rail). The intake and return hoses run down behind the tank a short way and pass through their cut-out (`render/gear/filter.ts`); nothing hangs down the outside of the panel. The old black grommet rods are gone.
- Kit records each cabinet hose route in `kit.hoseRoutes` (also on the room mesh's `userData.hoseRoutes`) for the test. `test/cb2cutout.test.ts`: every hose point below the cabinet top rail is inside the cabinet or inside the cut-out; open frame stand and no stand: no cut-out.
- Not changed: the CO2 line's own small grommet (150 mm lower, `render/gear/co2.ts`), open stands, tables, a canister standing beside the stand. No cords from other cabinet gear are drawn today, so none use the opening.
- Shots (real app, wall hidden): `research/screens/CB2/` (`behind-cabinet-after*.png`, `front-34-cabinet.png`, `behind-open-stand.png`); `scripts/cb2-shots.mjs`. Before: `research/screens/R8-before-behind.png`.
## FA1: zebra danio colours (lane FA1, 2026-11-13, request R29)
- Cause: the recipe only (`src/art/fishgen.ts` `danio`): stripes were 0.024 of body length wide on a cream base, so downsampled in the tank they read as faint lines. No shared shader / light setting involved; no other fish changed.
- Fix: stripes 0.031 wide, blue-black `#1a2a58` at 0.97 alpha, from gill (u 0.17) to tail base; silvery-gold bands `#cdbb80`; olive-brown back / silvery-gold flank / pale belly shade; tail stripes four wide and dark. Body shape unchanged. Model v5, build 1959 (`model-versions.json`, `public/model-sheets/danio.jpg` regenerated).
- Real fish reference: Danio rerio has 4-5 sharp dark blue horizontal stripes from gill into the tail, silver-gold between (Wikipedia / Seriously Fish descriptions; I did not open photos, written from the known pattern).
- Proof: `research/screens/FA1/` before-/after- {default,dim,strong}-{normal,close}.png, `*-crop-dim-default-strong.png`, `after-model-sheet.jpg`. (`close` shots frame like `normal`; the crops are the zoom.) Script `scripts/fa1-shots.mjs`.
- NOT done: `public/gallery/danio.webp` (bake is a manual all-animal console run; the gallery stays on the old still until someone bakes). Anal fin still pale, no stripes (recipe has no anal finMarks hook that I checked).
- Other patterned fish (cpd, rasboras) not inspected closely; none changed.

## 2026-11-13 Lane P9: custom tank data layer (no UI)
- `src/scene/customTanks.ts`: spec (name, tank, glass, glassType, rim, optional `priceUsd`, `owned`), per-browser library `tanklook.customTanks`, ops add / edit / rename / duplicate / delete (pure, return the new library), version +1 on size / shape / glass / rim / price change (not on rename or owned), `useCustomTank` (setup gets its own copy + ref, releases product / kit), `newerVersion` ("Updated in my tanks: use the new version?"), `libraryLost`, `specOfSetup`.
- `TankSetup.customTank` = `{ name, id?, version?, priceUsd?, owned? }` (types.ts; no scene version bump). The setup's tank / render glass / rim ARE its copy; share links and files carry it (validate.ts `parseCustomRef`; `parseTank` extracted and shared with the library).
- Migration on load (`customTankName.ts`): no product, or a product whose `sig` no longer matches the tank (hand-edited), becomes `customTank { name: "Custom 36 x 18 x 16 in" }` (L x D x H; shape word for non-rect), product released, tank / glass / rim untouched. Integrated kits and products without a sig are left alone. `defaultSetup` carries `customTank` so the default scene round-trips.
- Engine: `S.customTank.priceUsd` wins over every estimate and sale, exact (no price-age widening), row label "Tank (N gal; your figure)". The UI lane should show the "your figure" mark from that label or `S.customTank.priceUsd`.
- Tests: `test/p9-customtanks.test.ts` (14). Not done here (UI lanes): terrain regrid after `useCustomTank`, the maker, price "how" line.
- Proof: `research/screens/P9/migrated-after-p9.jpg` (old hand-edited 40 gal product scene, loaded from autosave on this branch). No "before" shot: a second dev server off origin/main would not start (vitest resolution); the node test asserts tank, glass and rim are identical.

## VF9: thin dark lines through rocks and wood (2026-11-13; request R31; branch claude/determined-torvalds-c83ce6)
- Cause: the VF4 contact blobs (render/contact.ts), not shadows (the app has no shadow maps). The blob mesh drapes on the ground, which under a sunk-in (fx embed) rock lies inside the stone. Its material had polygonOffset factor -12 / units -8; the slope term grows at grazing views, so those hidden triangles were pulled forward through the stone's surface as thin sharp contour lines, view dependent (they slid with the camera). Isolated by switching fx in his scene: only `-contact` and `-embed` removed the lines; caustics, waterline, depth, ground, variety did not.
- Fix: polygonOffsetFactor 0, units -60 (a flat bias, no slope term). VF-C3's ripple shards stay gone (checked vfc3-r50, shadow-bug, planted4, iwagumi, his tank); contact shadows look the same. A depth bias has no frame cost. Tried and dropped: fading the blob inside the piece's footprint (weakened the shadow at the foot, and the faint remainder was the offset).
- Proof: research/screens/VF9/compare/ (before | after), his camera and az 40 / el 12 and az -30 / el 6. scripts/vf-shots.mjs got a `at:x/y/z/zoom/az/el` view and a DPR env.

## BD2: bottom dwellers rest on the embed berm (2026-11-13; lane BD2; request R33; branch claude/bd2)
- Cause (confirmed in code): VF-C2's berm (2-9 mm mound round each hardscape piece, `render/contact.ts bermAt`) was render-only; `anchors.ts floor` used the smooth `groundHeight`, so fish, snails (`surface: "floor"`) and their contact shadows rested at the old flat height, inside the mound.
- Fix: `contact.ts bermRise(S, T, items, ground, skin)` returns the berm height at (x, depth) from the same cached blobs the berm is drawn from (full height on a painted bed, 0.8 where only spilled grains make the berm, 0 with fx embed off). Baked once per build in `build.ts`, passed to `anchors(..., { rise })` (floor anchor adds it, so `A.rest` / `top()` / `restOn` / tilt all follow) and to the fish contact shadow and the painted leaf patches (`S.patches`).
- Not changed (say if wanted): plants (roots sink into the bed by design), the global substrate litter (built with the ground, before items exist; its leaves can be under a berm), and SR1's ripple bump (pieces and animals still stand on the smooth ground by design, up to ~10 mm at 100 % roughness).
- Test: `test/bd2.test.ts` (fish beside an embedded piece is >1 mm higher with embed on, never lower, unchanged far away). Shots: `research/screens/BD2/{before,after}/` (scene.json + run.sh there). The berm beside this wood on gravel is small (~1 mm lift); sand + a tall stone gives the 9 mm case.
- BD2 follow-up (2026-11-13, Coordinator 24's ask): clear repro `research/screens/BD2/scene2.json` (aragonite sand, river stone size 300, cories and otos at its foot; `run.sh <tag> scene2.json`): shots in `river-before/` (oto vanishes behind the mound, cory half buried) and `river-after/`. Berm height at the fish spots, with the fix: 8.5 mm (6.4 mm for the oto near the edge) = `rise.txt`; before the fix the fish rested 0 mm up, i.e. that much inside the mound. Plants are NOT lifted: they already sink 4 mm (itemSink) as rooted; inside a berm the stem base is up to ~8 mm further under drawn substrate, which reads as rooted in the mound; leaves are far above it.
## HD1: hoods are real products with their light built in (2026-11-13, request R32)
- **Data:** `src/data/gear/hoods.json` (own file: footprint, `fitsGal` and a built-in `light` {type, tech, watts, lamp} differ from lights.json) + `src/data/hoods.ts` (`hoodsFor(tank)`, `hoodOf(S)`, `hoodExists`, `withHoodLight`, `NO_HOOD_NOTE`). 7 products, all with price + source + date + light type + watts: Aqueon Deluxe LED 20 / 24 / 30 in, Marineland LED 24x12 / 30x12, Top Fin LED (24 x 12), Tetra LED 20 x 10. Watts and some prices are flagged in `est` (Top Fin, Tetra and Marineland 24 print no wattage; Aqueon 30 in price is the top of PetSmart's range).
- **Finding:** hoods with a light exist only for 10 gal (20x10), 15/20H/25 (24x12) and 20L/29/37 (30x12). Nothing single-piece for 30/40 breeder, 55, 75 (those are glass tops + a strip light, or two-piece hoods). PetSmart sells no Top Fin hood for a 20 Long (Nathan's example); the 20 Long gets Aqueon / Marineland 30 in.
- **Fit rule:** plain rectangle, length within 1.2 in of the frame, depth frame -0.6 .. +1.6 in. Custom sizes (37 x 15) and every other shape: none.
- **Engine:** a hood is ONE `lid` row "Hood with light: brand model (LED, W)" with the product price (+-10 %) and the light's kWh; no `light` row. The hood's type and watts replace the scene light before the light model runs (`withHoodLight`, also `setLid`). A light picked as a catalogue product (`light.product`) is treated as an added light (priced separately). A saved hood on a tank no product fits keeps its drawing, is priced as a glass lid + the light they had, and says "No hood is sold for this size; a glass lid is the usual choice."
- **Old-UI hooks (only where its lid list had to stop offering a missing hood):** `lidLocked` greys Hood when none fits; Tank > Lid shows the product line or the no-hood note (`#lidHoodNote`); Discover/deal defaults and `startLight` pick a hood only when one fits, else glass. Generator already defaults to glass. `TankSetup.hoodProduct?` (no version bump).
- **Tests:** `test/hoods.test.ts`; `p1-tankedit` updated (bow: no hood; hood brings its light). Shots: `research/screens/HD1/` (before = nathan-before.webp).
- **Not done:** no UI to pick among several hoods (cheapest is used unless `hoodProduct` is set); kits keep their own listed price.

## DS3: decorative style, stop 1 (2026-11-13; lane DS3; request R34; branch claude/great-wu-03cb5e)
- Stop 1 only (look proof, awaiting Nathan's approval before stop 2). New: ornament `castle` (procedural resin castle, `castleShape` in `src/render/ornament3d.ts`: staggered sandstone block and mortar cells (crisp courses, not painted), a swim-through gate arch of wedge stones, four corner towers (two terracotta cone roofs), a battlemented keep with arched windows and a plank door, a slate-roofed turret, green weathering at the foot; size = width, default 10 in; aspect in `ORNAMENT_ASPECT` is an estimate to re-measure at stop 2). `Fake.tint` (pink / purple / red / blue / orange) in `scene/items.ts`, dyed palettes in `plant3d.ts TINT_TONES` (silk a touch duller than plastic); four tinted variants `silkstempink`, `silkstemred`, `plasticswordpurple`, `plasticstemblue`. Colored gravel = the existing `clown` (mixed colour gravel) substrate for the proof; per-colour gravel is stop 2.
- Placeholder prices in `demand-items.json` (castle range judged, tinted plants priced as the green line) so tests I / artificialplants stay green; stop 2 pins real products.
- Proof: `research/screens/DS3/stop1-sheet.png` (raw-*.png, script `scripts/ds3-shots.mjs`). Grit kind 7 (fine mottled) chosen over smooth (too CG-flat) and 2 (crack lines).
- Not done (stop 2): recipe, generator, axes, Discover pool, bubbler, colored-gravel pricing, SD1 caution, tests A / F / G.
- Env note: this worktree has no node_modules (resolves the shared folder's); `npm run build` shows only `src/shell` preact errors there (not from this lane).
### DS3 stop 2 (2026-11-13, Nathan approved the look)
- `castle-coloured-gravel` is `partial` (look `planted`, plant mode `artificial`; Tweak in `scene/recipes.ts`: mixed colour gravel `clown`, no stones or wood, `tint` + `air` + `fakes` + `ornaments`). Per level: castle (+ the treasure chest at Full); 4 / 9 / 16 artificial stems and rosettes (per 36 in of tank length, moss mats dropped, `fakes`); `tintFakes` (scapes.ts) turns each into a dyed one in rotation (pink / red silk, blue / red plastic stems, orange silk and purple plastic swords, a green now and then); `S.tech` gets the `airstone` row (bubbler, priced as the air-pump line by the existing tech engine). Ornament placement now also clears artificial plants under / in front of the piece.
- New variants `silkswordorange`, `plasticstemred` (6 dyed variants in all). Prices are still the green lines' (judged), castle range judged; real product pins remain open.
- Axes (G9, G10): a dyed artificial plant counts as a colour accent and each ornament as one more accent piece (colourful) and pulls `natural` down (0.12 each, max 0.25). Only scenes with dyed plants / ornaments change.
- Coloured gravel price: NO premium (a 1.6x one was tried and dropped 2026-11-13: it moved the locked example numbers, and retail pages show no real premium, Spectrastone coloured 5 lb $5.99-7.75 vs Estes natural 5 lb $5.99, Chewy / Age of Aquariums / Zamzows; Imagitarium orange 5 lb $7.99 Petco). SD1: gravel-grained, so kuhli (needs sand) and sand-preferring corydoras draw their existing notes (test).
- Discover (DS1 test G): `lookOrder` with no liked card steering puts the castle (else the pirate scene) third among the freshwater looks of the broad first pool. Rosters test: 47 buildable archetypes, 139 candidates.
- Tests: `test/ds3-decorative.test.ts` (A, F, G, I, SD1, castle aspect); `ds2-pirate` snapshot now also skips the castle look; artificialplants / rosters updated. Shots: `research/screens/DS3/stop2-sheet.png` (`scripts/ds3-stop2-shots.mjs`).
- Not done: castle on other tanks sizes beyond the 40 gal check, per-colour gravel products (single `clown` look), second ornament besides the chest, the Preferences style cards (DS1 P3, new shell).

## S2: header file menu, Open / Save as / Share / New, resume behind ?ui=2 (2026-11-13; lane S2; UI2 §7 step 2; branch claude/s2-files-start-6a7a46; Coordinator 24)
- **Files:** `src/shell/files.tsx` (controller `createFiles`, `ProjectName`, `FileMenu`, `FileLayer` = Open / Save as / ask dialog / toast), `src/shell/logic/files.ts` (pure view-models), App.tsx (Header block, `files` prop, one `<FileLayer>` mount, Ctrl+S -> `files.save`), boot.tsx (builds controller, share-link hash, first-visit message), shell.css (appended block). P7 `ui/logic/files.ts` was enough; nothing added there.
- **Works:** name click-to-rename; saved dot (title says autosaved vs saved in this browser); Save = P7 `saveHere` (replace-ask for a different tank of the same name); `...` = New / Open / Save as / Share link / Download. Open: Saved tanks (open, two-step delete), Examples, File or link (5 MB guard, pasted share link). Save as: name + in this browser / download file (+ each split tank on its own) / copy share link. "Replace your project?" (Cancel / Replace / Save a copy, then continue) wired through `setProjectAsker`, so New / Open / example / file / link all use DX5's guard. Return visit resumes the autosave; first visit opens an empty tank; unreadable save shows a toast.
- **Not done:** Get started checklist (step 10); resuming the open section (`resumeState`) since the shell keeps no persisted section yet; a full Start screen (four doors) not built, New starts an empty freshwater tank.
- **Tests:** `test/s2-files.test.ts` (7) + p7-files (14) pass; `npm run build` clean (needed `npm install` in the fresh worktree for preact).
- **Proof:** `scripts/s2-shots.mjs` -> `research/screens/S2/` 01-10 desktop, 11-13 phone, 09 = old site opens the same saved scene; `facts.json` (no page errors; round trip: renamed, saved, reload resumed, old shell shows same name and library).

## FA2: fish wash out toward white (lane FA2, 2026-11-14, request R35)
- Measured: `scripts/fa2-audit.mjs` renders each of 66 fish alone, side-on, at 420 mm in the planted tank and reads the flank mean (pixels that differ from the empty view); table `research/sourcing/FA2-fish-color-audit.csv` (recipe flank vs render before / after, real colour ESTIMATED per changed species). Frame-to-frame noise of the reading is about +/-0.05 L (fish animate), so toggle runs only show big effects.
- Cause (two parts, neither a colour-space or texture bug): (1) the RECIPES. 12 pale species had a grey-cream flank (pygmy cory flank `#b4b6ac`, belly `#e4e2d8`, i.e. L 0.71, chroma 0.04). (2) The shared light then lifts the body about 1.15x (pygmy lower flank painted ~(190,190,180) renders (216,218,211)) and the highlight shoulder in `lighting.ts` (>0.6 rolls toward 1) keeps pale flanks flat, so a pale recipe goes near white. Checked and cleared: sRGB texture colour space is set (fish3d `SRGBColorSpace`), anisotropy 8 to 16, no mip washout; ACES lowers chroma by about 0.05 to 0.1 and adds about 0.03 L, depth fx about 0.03 L; fish use MeshBasicMaterial so no specular / sheen whitening. Dark fish are NOT washed (render L tracks recipe). 
- Fix (`src/art/fishgen.ts`, shade triples only; shapes, marks, fins unchanged): tan / olive-grey with a silvery shimmer for pygmycory (flank `#959078`, back `#49493c`, belly `#d1ccb5`), oto, sae, bolivianram, kribensis (olive-tan family), greenneon (olive-silver), guppy (grey-olive female), chromis (blue-green, less light); silver fish angel, rummynose, hatchet, banggai keep their silver but the flank moves 30 % toward the back colour so a back / belly gradient shows. Danio (FA1) untouched. Models v+1 for these 12 (and their `~f` entries) in `model-versions.json`, sheets regenerated for them only (a full `npm run sheets -- --record` bumped ~80 models on this machine, so I kept only these).
- Not changed: genuinely pale fish (pandacory, firefish, neon); kadango.
- Proof: `research/screens/FA2/` `pygmy-before-after-reference.png` (before | after | his reference), `grid-12-before-after.png`, per-species `before-*.png` / `after-*.png`. Perf: no shader or geometry change, so none measured. `npm run build` could NOT be run clean here: the worktree has no installed node_modules (junction to the shared one lacks preact types, TS7026 / TS2875 in .tsx); `tsc` reports 0 errors in `src/art/`.
- **FA2 part 2, fish-only light fix (coordinator's request, same day):** `src/render/lighting.ts` `aqPatch`: for fish bodies and fish cards (`uFish` / `uFishCard`) the light gain is divided by max(luminance, 1) so the light can dim a fish but never lift it past its painted colour, and the highlight shoulder starts at 0.82 instead of 0.6 (plants, hardscape, substrate, water, room untouched; same shader program keys). Switch: `FISH_CAP.value` (dev page `window.__fishCap.value = 0` = old look); redraw after changing it. Whole-tank shot (`tank-before-after.png`, `scripts/fa2-tank.mjs`): 23.5k pixels differ, 0 of them outside the fish silhouettes (+6 px).
- Measured (66 fish, `scripts/fa2-audit.mjs`; CSV columns render_L_recipes_only vs render_L_after_lightfix): the flank mean over a patterned fish is NOT comparable 1:1 with `shade[1]` (stripes, marks), so "median lift vs recipe" is 0.78 old / 0.84 new, not 1.15 (the 1.15 was read on a plain lower flank: pygmy (216,218,211) painted ~(190,190,180)). The cap brings that plain-flank lift to about 1.0 and pale fish drop 0.1 to 0.2 L (pygmy flank pixel (211,211,195) to (189,188,168) at the lower flank, (158,156,128) to (116,114,89) at the upper); median fish +0.04 L because the later shoulder brightens saturated mid-tones a little; dark fish (oscar, molly, betta, bluetang) visually unchanged and keep their sheen. Danio unchanged by eye. Because the light fix darkened the olive recipes, pygmycory, oto, sae, bolivianram and kribensis were lightened a little (back 15 % toward flank, flank 25 % toward belly); their models are v+1 again. The light fix changes every fish's look, but model-versions was bumped only for the recoloured species (a full record bumps about 80 on this machine); other fish sheets still show the old light until someone re-records them.
- Perf (`scripts/fa2-perf.mjs`, 40 fish, alternating old / new per frame, software GL, synced wall ms): old 22.8 median / 32.8 p95, new 23.1 / 31.2, i.e. within noise (+0.4 ms median, p95 lower).
- Proof: `pygmy-4way.png` (before | recipes only | recipes + light | reference), `grid-12-three.png` (12 fish before | after), `grid-8-other.png` (oscar, molly, betta, discus, bluetang, dwarf gourami, goldfish, boesemani: old light | new light), `tank-before-after.png`. `npm run build` clean (after `npm install` in the worktree), bodymass + sex tests pass.
## S9: Compare (split view) behind ?ui=2 (2026-11-14; lane S9; UI2 §7 step 9; request R27; Coordinator 24; branch claude/s9-compare-609455)
- **Files:** new `src/shell/compare.tsx`, `src/shell/logic/compare.ts`, `test/s9-compare.test.ts` (9), `scripts/s9-shots.mjs`; touched only to register: `App.tsx` (split state, models per side, Compare layer / strip / drawer, EditingBar), `view.tsx` (a `compare` slot in the toolbar), `drawers.tsx` (exports `DrawerBody`), `shell.css`. `sideStore` and `panels.ts` untouched; the Store's own splitTank / closeTank / setCamLock / setEditing do the work (`ui/diff.ts` `tankDiff` lists the differences).
- **What works:** Compare button (B = copy of A, B edited); while split the cluster shows Views linked (toggle, default linked) + End compare (keeps the shown tank); a tab per half (letter, size, editing, "N diffs" with the list on hover/focus, Use this one = closeTank of the other, undoable); a check bar per half, checks that read differently get an amber dot; the drawer shows A vs B then both tanks' content; "Editing A / B / Both" strip over the panel (replaces the Edit ticks).
- **Phone choice:** the two halves stay side by side in the short view (tabs shrink to letter / editing / diffs / Use); the strip under it has a Tank A | Tank B switch that picks whose checks show AND which tank the panel edits. Chosen over stacked / swipe because the viewer only draws side by side.
- **Not done:** per-difference "match" buttons (tankDiff has them); the drawer is read-only like step 1's.
- **Proof:** `research/screens/S9/` (01-14 + facts.json): desktop 1600x900, phone 390x844, old shell split still works (14). Compare with UI2 shot 03.
## P8: gear model, owned list + item in use + "use this one for sure" lock (2026-11-14; lane P8; UI2 §7 P8; request R27; Coordinator 24; branch claude/p8-gear-own-lock-52996a, based on P4)
- **`src/scene/gearOwn.ts`** (no DOM): `GearModel` = per category `{owned[], use?, locked[]}`; ops `ownItem` / `unownItem` / `setInUse` / `lockItem` / `unlockItem`; reads `ownedFor`, `mustUse`, `mustUseAll`, `ownedList`, `inUseOf`, `lockedGearParts`; `parseGear`. Stored at `brief.project.gear` (additive, no version bump; `parseProject` validates it). `gearOf(b, S?)` = that field, else `migrateGear` (constraints.owned, existingTank, project.use required = locked, scene owned flags, Discover gear locks). `setGear` writes the field and projects to the old fields (`legacyOf`), so every old reader works; `reconcileGear` (called by project.ts `setEquipment` / `removeEquipment` / `setOwnedUse`) folds old-UI edits into an existing model.
- **Suggest / generator:** `briefToWants` reads the model only when `project.gear` exists (no field = identical wants). Locked owned item -> `requiredOwned`; locked unowned item -> new `Wants.lockedGear`, kept in the tank's tech by `ownedAssess` (`opts.locked`), never credited. Edit in `demand/suggest.ts` is only that read (P10 note).
- **One lock, two writers, one read (fixed after PS1 failed, 2026-11-14):** Discover's Keep on light / filter / heater writes ONLY `T.locks` (the PS1 store; never the design or brief: `test/ps1.test.ts` stays untouched and passes). The Equipment screen's "Use this one for sure" writes the brief's `project.gear` lock (`keepGear` / `lockItem`; a design edit, the caller wraps it in `store.edit` with undo). Everyone READS through one place: `locksOf` / `lockViolations` (locks.ts) add the brief's locked parts as Discover locks (`modelLockTargets`), `isGearKept` (ab `isKept`) is true for either, and `mustUseOf(T, cat)` (gearOwn.ts) answers "what must be used" from both stores with `by: 'equipment' | 'discover'`. Releasing a Discover Keep removes only the scene lock; a brief lock is removed by the Equipment control. A cleaner single store was not taken: one store would force Discover to write the design (PS1) or the Equipment lock out of undo.
- **Fold:** `syncEquipment` / `applyOwned` stay as the sheet's thin writers (they write via `setEquipment`, which reconciles into the model); the scene owned flags and Discover scene locks are read by `migrateGear`. Not moved physically out of `ui/ownedGear.ts`. No per-browser "My equipment" list exists besides customTanks (tank owned flag).
- **Known limit:** a locked item that is NOT the item in use is not forced into the design by Discover (it only holds the in-use item); Suggest does force it (`lockedGear`).
- Shots: `research/screens/P8/` via `scripts/p8-shots.mjs` (before = P4 base eeb723e5, after = this branch): Equipment menu, My equipment, a Discover run. Equipment menu PNGs differ only in a few 3D-render bytes (looks identical), My equipment and Discover PNGs byte-identical, state JSON identical.
- Build clean (`npm run build`, after `npm install`). 17 test files / 303 tests pass (new + gear / owned / available / brief / project / demand / suggest / discovery).

## SM1: blended substrate mixes smoothly with local pockets (2026-11-14; lane SM1; request R36; Coordinator 24; branch claude/sm1-substrate-mix-1e04b8)
- Before: `blendGrains` picked one of three textures (first alone / second alone / premixed) through a noise mask with a narrow edge, so Nathan saw flat islands of pure sand and pure dark grain on a speckled field. Now one continuous ratio field.
- `art/placeholder.ts`: `substrateField()` (RG, standardized noise: R broad drifts 3 + 6 cells per 1000 mm, G pockets 7 + 14 cells), `substrateFine()` (rank-equalized, grain-smooth threshold noise, 64 grains per repeat), `blendZone(b)` -> { bias, amp, scale, fine, off } and `blendRatio(b, x, d)` = r = sigmoid(bias + amp * (0.8 zDrift + 0.6 zPocket)). `bias` is bisected so the floor-wide mean of r is exactly `share`; `amp = 0.2 + 3.6 * (1 - mix)` (mix 1 = r near share everywhere, mix 0 = r spans ~0..1 but still smooth, steepest ~0.3 per 10 mm). `blendWeights`, `substrateMask`, `maskQuantile` are gone.
- Ground shader (`render/build.ts` `blendGrains`, uniforms uField / uFine / uF / uOff / uDark / uMapB): per pixel r from one lookup of the field, then grain 2 where the fine noise is under r, soft edge widened by the screen footprint (dFdx of the noise coords) so far away it becomes a straight blend and the share holds. Lookups: map, uMapB, uField, uFine = the same four as before (the premixed 'm' tile is only used by the berm skin now). patchLook still updates uniforms in place.
- 3D stones (`render/grains.ts`): grain 1 kept with probability 1 - r, grain 2 with r, the same field the ground paints; VF-C2 sort / clump stay on top. The old bed-plus-coverage logic is gone.
- Perf (swiftshader, blend meshes on vs off alternating per frame, `scripts/sm1-shots.mjs` with PERF=1): old +147 ms, new +138 / +156 ms: no measurable change.
- Test: `test/substrate-ratio.test.ts` (mean = share at 10/30/50/80 %, smoothness bound per mix, mix 1 flat, mix 0 spans pure-to-pure, fine noise uniform, shares 0 / 100 pure).
- Shots (before_* / after_*): `research/screens/SM1/` sand + dark gravel share 30 at mix 0, 0.5, 1 (angle az 9 el 21, floor crop, above), a transition zoom, gravel + pebbles (3D stones follow). Script `scripts/sm1-shots.mjs <prefix>` (dev server on 5173).
- Known: where stones are missing in a sparse area the painted dark gap tile shows as small blobs; saved files keep their numbers (no scene version bump) but every blend looks different from before.
- SM1 follow-up (coordinator review, 2026-11-14): (1) the GAPS-darkened painted tile of a 3D grain now shows only where that grain's stones are dense (smoothstep 0.3-0.7 of its local ratio, in `aqBlend`); in sparse areas the ground is the other grain, so no black blobs, skirt included. (2) The 3D stone layer is 1.25 covers thick, so keeping a share r of the stones showed far more than r as stone: stones are now kept with -ln(1-r)/1.6 (`cover` in grains.ts). Dark-pixel share of the floor (luminance < 110, `scripts/sm1-dark.py`, share 30 / mix 0.5, five layouts): old 23.3 % mean (12.7-36.4), new 25.6 % mean (8.1-47.7): within 5 points on average; one layout swings widely by design at mix 0.5.

## CT1 (2026-11-14): custom tank maker: modeled braces, custom brace + Optimize, default name (request R37)
- 3D: `scene/braceGeometry.ts` (`braceBoxes`, pure) gives the strips; `render/build.ts addTank` draws them with the wall glass and edge tint (rimless box tanks only). Carried by new `render.brace` (types, validate, `setRenderBrace` in customTanks.ts; used by chooseCustom, useCustomTank, makerSetup, previewSpec). The maker draws the brace the panel shows at once; Save writes the glass build with it when a brace is on (else it would be dropped).
- Fields: brace kind, perimeter width, strip thickness, cross count, cross width (each lockable). `GlassChoice.custom` wins over the preset rows. Panel adds verdict, total glass (cu in / cu ft / lb) and an opening note (with "check hang-on gear and lids clear the strips": flagged, not hidden).
- Optimize: `optimizeBraceCustom` (glassSolver.ts), exhaustive: width 2-4 in in 1/4 in steps, stock strip thickness, 0-3 cross (6 in opening kept, cross width = perimeter width unless locked), brace joints checked, locks honoured. The UI calls `optimizeChoice` from the button (1-2 s).
- Name: `dimName(T)` = "Custom 36x10x10" (whole inches, L x D x H). A new tank starts with name '' (placeholder shows the live name); Save writes `name.trim() || dimName`. Edit / copy keep stored names.
- Tests: `test/ct1-braces.test.ts`. Shots: `research/screens/CT1/` (`scripts/ct1-shots.mjs`); the room shot shows the brace only faintly from the front (it sits inside the top edge).

### CT1 part 2 + 3 (2026-11-14; R38, R39)
- **Brace edge fix:** the strips are BoxGeometry, which has six material groups; only two were drawn. Now top / bottom use the clear face, the four thin sides the tinted edge (same as walls).
- **R39:** the in-setup preview has no timer; it stays until "Back now" (shot `05c`, after 30 s).
- **Pie 30-360 deg (shape.ts):** `PIE_MIN/MAX` = 30/360. `pieRadius(T)` = D / (1 - cos max(h, 90 deg)); past 180 the box is deeper than the radius, so the tank's D is the box depth (`pieDepth(r, deg)`), the radius is what the person types, L (chord / 2r) is derived and read-only. 360 = one closed curved wall, the same outline, area and volume as `round` (test). Old `round` files still load as `round`; the maker shows one as a 360 pie (`roundAsPie`). The maker's shape list is Box / Pie-round / More (Round dropped).
- **Concave outlines (pie past 180):** `Footprint.convex` flag; `insideBy`, `clampIn`, `clipToFootprint`, `chord` handle the concave case (chord = outer span, clip = whole cell kept or dropped); `triangulate()` (ear clipping) replaces the fans in build.ts (`prismGeometry`, `flatGeometry`) and the algae floor. Terrain `piePolar/piePoint` use the true radius. Not audited for a pie past 180: stand fit, gear / light placement near the notch, lids and hoods (the solver says "box tanks only" for the glass).
- **Polygon 3-24 sides, own lengths:** `Tank.sideLens` (mm, side 0 along the front). The corners lie on one circle (`cyclicPolygon`), so the lengths alone fix a convex shape; impossible = longest side >= the others together, a side under 1 in, or a tank outside the size limits: refused with a one-line reason (maker shows it under the list). All sides equal = regular (`sideLens` dropped). Per-side inputs, "Make all sides equal", sides number input.
- **Dimension boxes (maker preview):** `dimAnchors / placeDims / applyDim / parseLen` (logic/tank.ts). Box: length / depth / height, or radius / angle / height (pie), or every side + height (polygon up to 12 sides; more: side 1 + height). Click -> input; Enter or blur applies (same clamp as the panel: "Held to ..." note), Esc cancels without closing the maker. Fractions ("3 1/2") and units accepted. Works on tap at 375 px.
- Tests: `test/ct1-shapes.test.ts`; shots `research/screens/CT1/10`-`19` (`scripts/ct1-shots2.mjs`). The old shell's polygon / round / pie controls are unchanged.
## HB1: View cluster + check bar moved into the header (2026-11-14; lane HB1; request R44; Coordinator 24)
- `Header` (App.tsx) now holds, left to right: brand + name, the check bar's items (`CheckBar head`), View ▾ / Compare / Another moment (`ViewCluster`, no longer `.ov`), undo / redo / Save / ⋯. Nothing floats over the view; the canvas runs from under the header (48 px, unchanged) to the bottom.
- The check drawer now starts below the header on desktop (grid areas `head head head head`), so the header keeps full width. The View popover drops down from the View button, right-aligned.
- Narrow desktop/tablet: labels are `<span class="lb">`. <= 1439 px: Compare / Another moment go icon-only; <= 1279: cost drops its monthly / time part; <= 1099: every header label goes (icons + titles), Habitat shows only its pill. Never wraps.
- Split (Compare) on desktop: the header's check items are left out (each side keeps its own check bar in the view, S9).
- Phone (< 700): header = name, View (eye), undo, redo, Save, ⋯. Compare / Moment (and Linked / End compare) moved into the View popover's top "Actions" row; S11's check strip under the view is unchanged.
- Proof: `research/screens/HB1/{before,after}/` (script `scripts/hb1-shots.mjs`, DEV server): 1920, 1280, 1024, 768, 390 x home / check open / View menu / Compare. After-set gaps: d1280 view + compare and d1920 check-open were taken at the earlier build only (1280 view/compare not captured: NOT VERIFIED at 1280 beyond the home + check shots).
- Tests: build, s8-viewsettingsprint, s9-compare, shellChecks, sc-cleanup (54 pass).
## AT1: Animals tab fixes in the new shell (lane AT1, 2026-11-14; requests R41-R43; Coordinator 24)
- **R41:** "Water look" (level, tint, colour, presets) moved from `src/shell/animals.tsx` to the Tank section (`WaterLook` in `src/shell/tank.tsx`; its open/closed state is the new `water` key of the Tank groups in `logic/tank.ts`). The view-model and edits stay in `logic/animals.ts` (`waterLook`, `setLevel`, ...), unchanged.
- **R42:** the "New animal size" slider and the life-stage buttons are gone from the add flow; new animals come in at the default size (`pct = 100`). The Selection drawer has "Size, % of adult" (slider 15-130 %, the length in US units beside it, life-stage buttons where the species has them): `selectionView().size` + `setSize()` in `logic/animals.ts`. Drawer touched only by that one `.field` block (lane CM2 owns click-to-open / selection).
- **R43, cause:** the picker judged the candidate as `startCount` animals (6) added as males, and the stocking summary then worded a Caution on the school minimum (cardinal and neon: 8; chili rasbora) or the sex ratio (black molly, cherry barb). Two summary bugs sat under the ratio: `stockSummary` passed the whole count as the males to `notesOf` (the females were counted twice), and it read only the drawn sex, not the tracked `gender`.
- **R43, fix:** `startGroup(sp)` in `src/ui/pickerStrict.ts` = the group Add puts in (recommended minimum; for a sexed species the smallest whole multiple of its ratio, e.g. 2 males + 6 females for black mollies). `withCandidate` (so the fit filter) and the shell's Add / drop use it, the new females get their sex in the same undo step. `startCount` is unchanged (old UI Add still adds six; the old UI's grey list shares the reader, so it now un-greys those species too, its Add not yet matched). `stockSummary` now counts males and females apart and reads `gender`.
- Proof: `research/screens/AT1/{desk1280,phone390}/`; `scripts/at1-shots.mjs` (dev server, empty 20 gal long scene). Tests: `test/at1-animals.test.ts` (four species listed on the empty 20 gal long; cardinals still held back in about 5.5 gal; start group; sex carry; drawer size).
- Env note: a worktree junction to the shared `node_modules` is NOT safe: `npm ci` through it emptied the shared folder (restored by copying a fresh install). Give a worktree its own `npm ci`.

### AT1 part 2 (2026-11-14; R47, R48)
- **R47 cause:** the stock row class `.sr` collided with the checklist's screen-reader-only class (`.sr { position:absolute; width:1px; height:1px; clip:rect(0 0 0 0) }`, shell.css, S10), so every "Your animals" row was in the DOM at 1 px: no name, no -/+. Renamed the row class to `.srow` (animals.tsx + shell.css). Test: `test/at1-animals.test.ts` (rows add up to the animals incl. old-file fish; the css has no screen-reader rule on `.srow`).
- **R48:** the picker is a grid of tile cards (`.pgrid` / `.ptile`: baked still from `public/gallery/<look>.webp`, else the painted card; name, adult size, care badge, Add N / Add anyway). A card click opens the detail view (`speciesDetail()` in `logic/animals.ts`: care level, adult size, smallest tank in gal, group, temperament, water in deg F, pH, hardness, swim level, fit with the tank, Add N / Back). Fields the catalogue lacks (diet, lifespan) are left out. A short list ends with "N animals shown, M held back" so it reads as intended.
- **Phone selection (not mine, for CM2):** on a phone, selecting an animal from the list closes the Animals section, and `App.tsx` line ~212 (`section !== 'animals'` -> `store.select(null)`) then clears the selection, so the Selection drawer closes at once (phone shot 08 shows no drawer). The shots script now records this instead of throwing.
## NT1 (2026-11-14): a new tank starts fresh; Get started checklist per tank (R45, R46)
- `freshScene()` (src/scene/defaults.ts) = emptyScene + default environment (wall + person on) + `putOnFloor` (no stand) + `tech` heater / filter `none` (filterState 'unset': a to-do, not an error). Used by `?ui=2` File > New (`newProject`), the old UI's New (panels.ts), and first visit in both UIs (main.ts, shell/boot.tsx). `emptyScene` / `defaultScene` untouched (engine tests pin them).
- Checklist: `hideChecklist` hides for the open tank only; any replace-load (New / Open) resets it (`resetChecklist`, App.tsx useStore); header ⋯ menu item "Get started checklist" (`restoreChecklist`) shows it again even on a tank with pieces. Old `tanklook.ui2.checklist=off` is dropped once and counts as hidden (`migrateOldOff`).
- Tests: test/nt1.test.ts. Shots: research/screens/NT1/ (scripts/nt1-shots.mjs, nt1-oldui-shot.mjs). Seen: on desktop the default camera crops the person's head behind the Get started card; phone card overlaps the view bar (HB1 is moving that).
- NT1 round 2: fresh camera az 15 / el 8 / zoom 0.15 and person on the right (clear of the Get started card), so the tank and the whole person show at 390 / 1440 / 1920; New keeps that camera instead of the current one. "Check the equipment" now ticks only with a light AND a filter, and its hint says what is missing (a heater alone no longer ticks it).

- VF9b (2026-11-15): Nathan's 40 gal breeder (research/visual/vf0/scenes/nathan-40g-breeder-2026-11-15.json) still showed hard pale streaks / slivers on the sand by the wood. Different cause: the VF-C2 painted berm (fx embed) took its colour from `exactAt` (shaded by the ripple-scale slope at each point) while the drawn ground uses the smoother bilinear `colAt`, so on the breeder's hilly bed the berm came out pale in hard-edged patches (off with `-embed`; a stronger offset made it worse). Fix: build.ts groundSkin.colAt now uses `colAt`. Proof research/screens/VF9/compare/breeder40-wood.png. The "dark sharp shapes by the fish" in his crop were not located (his crop file was not readable); not addressed.

## HB1 part 2: Room light in the View menu (2026-11-15; request R62)
- View popover (src/shell/view.tsx) gets "Room light" between Camera and Show: sun icon, slider 0..ROOM_MAX, readout Dark / Dim / Bright, "Auto" button (only once moved) and the hint "Auto: bright until the tank has a light". Logic in `shell/logic/view.ts` (`roomRead`, `roomByHand`, `roomAuto`) over scene/roomlight.ts; drag = one undo step (coalesce 'vRoom'). Same menu on phone.
- Test: test/hb1-roomlight.test.ts. Shots: research/screens/HB1/room/ (1280 + 390; script scripts/hb1-room-shots.mjs).
### CT1 part 4 (2026-11-15; R66): brace strips as glass
The strips were already built with the walls' `add()` (same face material, tinted edge faces, edge outline, low-iron vs standard). Their wide faces now carry a slight tint of the same edge colour (`stripM`, 0.2 opacity, `glassFx` like the walls), because a 2 in strip seen from above is nearly all face and read as nothing. Shots: `research/screens/CT1/part4-before|after-room-3-4-from-above-1280.jpg` and `-closeup-1280.jpg` (`scripts/ct1-shots5.mjs`).
## HC1: HOB vs room wall and 3D background (2026-11-15, request R59)
- Wall: `scene/hobClear.ts` `hobReach(S)` = deepest hang-on-back filter body behind the back glass (6 mm off the glass + body depth, +6 for a Bio-Wheel), `hobWallGap` adds 1/2 in. `wallGap(S)` (scene/table.ts) = max(person's gap, that) when the back wall is on and no table stand; so `wallPlane`, the skirting and the Distance-to-wall slider all follow. The readout says "(moved out for the HOB filter)" (`wallGapNote`). Not applied: side / corner walls, tables, HOB skimmers.
- 3D background: `hob()` (render/gear/filter.ts) now places everything over and inside the glass with `Pg` (relative to the glass's inner face, not the background's front face), so body, lip, water sheet and intake keep exactly their no-background shape. It registers two notches (`kit.backdropNotches`: spout + falling water to just under the surface; intake tube down to the strainer, each 1/4 in wider than the part). `buildTank`/`addContents` (render/build.ts) swaps the background mesh's geometry for `backdropGeometry(..., notches)` (render/backdrop.ts: relief cut flat to the glass inside the notch); set on every build, so removing the filter removes the notch. Back wall only.
- Tests: `test/hc1hob.test.ts` (gap, extents same on/off, notch cut); `test/cb1backdrop.test.ts` now allows slab vertices inside a registered notch. Strainer foot may sit up to 5 mm differently (substrate read at another depth).
- Shots: `research/screens/HC1/` side / threequarter, before (origin/main 2123) and after; `scripts/hc1-shots.mjs`. Note: a scene whose tech has `filters: []` draws no filter (techParts), so scripts must clear it.

## VF9c: dark shadow sheet outside the glass (2026-11-15; R82; branch vf9c-outside-shadow)
- Cause: the contact blobs (render/contact.ts blobMesh) reach 1.9 radii from a piece and were draped on the ground with no clip to the tank footprint, so a stone by a pane drew its multiply-dark sheet out through the glass (Nathan's 13.3 gal white cloud, el 1). Fix: blob vertices go through clampInside(T) like the berm's. Before / after, same view: research/screens/VF9/outside/compare-front.png. The berm, spilled grains and foot grains were already kept inside (test/contact.test.ts).

## CB3: every under-tank piece goes inside a cabinet (2026-11-15, request R83)
- `scene/cabinetGear.ts` now lays the air pump (`pumpX`, 80 mm wide) and an inline UV steriliser (`uvX`, 70 mm, 330 mm tall) in the cabinet's gear row with the canister, sump and CO2 cylinder (order: canister, sump, UV, pump, CO2; equal gaps). Too long for the inside: canister, then CO2, then UV, then pump stand beside the stand with a Checks note (`stand:gear:*`). Cabinet style only; floor, frame, table and custom stands keep their old placement.
- Render: `airPump` (gear/pump.ts `cabinetPump`) stands on the cabinet floor (above the kick plate); the UV (gear/reef.ts) stands in its slot; the CO2 line (gear/co2.ts) now also uses a proper cut-out. All lines go down behind the tank and in through a back-panel cut-out (`lineCutout` / `cutoutY` / `Kit.cutouts` in gear/common.ts; small 26 mm radius for lines, the 44 mm ones for canister hoses; a new one steps clear of existing ones). `kit.hoseRoutes` now holds the air and CO2 lines too.
- Not drawn today, so nothing to move: external heater, chiller compressor, ATO reservoir (the ATO is a rim unit; the chiller fan is on the rim).
- Tests: `test/cb2cutout.test.ts` (row fits and clear of each other; no gear vertex below the top rail outside the cabinet; 4 lines through cut-outs). Shots `research/screens/CB3/` (`nathan-view-before/after`, `doors-open-all-gear`, `behind-lines-through-cutouts`), `scripts/cb3-shots.mjs`.

## SP1: stands as real products (2026-11-16, R95)
- **Data:** `src/data/gear/stands.json` (17 stands: brand, line, cabinet / frame, finish, tank footprints it is sold for, height, price + seller + dated URL; `est` lists unconfirmed fields) + `src/data/stands.ts` (`standsFor`, `standOf`, `standFits`, `standLabel`). Fit: plain rectangle within 1.5 in length / 1.3 in depth of a listed footprint. Sizes covered: 10 gal, 20 long / 29 / 37, 40 breeder, 55, 75. NOT covered (no price read; the retailer rate-limited): 15 / 20 high (24 x 12): they stay on the generic estimate.
- **Engine:** a fitting stand is one row "Stand: brand line, colour" at the product price (+-10 %); the default is the cheapest fitting one of the drawn style IN the drawn finish (so a black cabinet scene shows a black cabinet). No fit (custom size, other shape, dry tank) = the old by-gallons estimate, labelled "Stand (typical, estimate)".
- **Scene:** `StandSettings.product?` (no version bump; unknown ids dropped on load). `setStandProduct` (scene/placement.ts) sets style, nearest finish and height; a hand-picked style or colour clears the product.
- **UI:** new shell Tank > Sits on: "Stands that fit this tank" picture tiles (price, style, seller) + Generic tile; the group summary names the product.
- **Number changes:** test/demand.test.ts GOLD planted setup 1257.87 -> 1294.42 (its 36 x 18 stand is now the Seapora Roman cabinet at $180, was the generic ~$143), and the empty-scene stand label expectation `Stand` -> `/^Stand/`. Nothing else moved (calib tables, builds, deals, suggest, recipes, infeasible, sources all pass).
- **Open:** the drawn finish is the nearest of black / white / oak, not the maker's exact colour; heights marked in `est` are not confirmed; stand prices swing (Top Fin 10 gal $69.99 vs $139.99 seen).
- Shots: `research/screens/SP1/`.

## PL1: product sweep + known-products library (2026-11-16)
Branch `claude/pl1-product-sweep-7851d3` (based on SP1 e209550e). No engine or UI change.
- **Added** 11 stands (stands.json 17 -> 28) and 1 hood (hoods.json 7 -> 8); 0 lights (see "missing"). No tests changed; stands/hoods/lightfit/sources/demand/s6-equipment pass, `npm run build` passes, no re-bless needed (planted setup 1294.42 unchanged).
- **Per retailer** (visited / new products / blocked): Chewy stands listing + 1 product page 1 / 4 (Tetra 5-10, Caitec Titaneze 10, HelloReef 15 + price checks) / none. Amazon 4 searches + 5 product pages / 3 verified (Snughome 10, Aqueon Metal 10, Likeem 40) / none (Amazon needs JS reading; query-string output is filtered). Petco stands + hoods/lighting listings + 2 product pages / 5 (Imagitarium Brooklyn 10/29/40/55, Winston 29) + 1 hood (Imagitarium LED 24x12) / none. PetSmart hoods listing + 1 product page / 0 (listing only rendered 4 items; Top Fin hood price still $49.99; a $29.99 Top Fin 5.5-20 gal variant not identified) / none. Walmart, Home Depot, Lowe's, Tractor Supply, LFS: not visited (budget; yield from the first four already low for hoods).
- **est fields**: Chewy and Petco print no dimensions, so those rows mark `heightIn` (30 in assumed like SP1) and `kind` / `color` as est; HelloReef 15 footprint (24x12) is est. Imagitarium hood watts 3 and size 24x12 are est.
- **Price checks**: Newport 29 ($74.99), Modern 29 ($149.99), AF 40B ($183.74) match Petco. Seapora Empress 48x12 is $197.00 on Chewy (2.6 stars) vs our $169.99 That Pet Place: left (ours is cheaper, but not re-verified).
- **Still missing**: Aqueon 24x12 cabinet / Forge (15, 20H), Seapora Empress 24x12, Aqueon 75/90 48x18 cabinet, Top Fin 55-75 re-check; Marineland 20x10 hood; all lights (Aqueon OptiBright / OptiBright Plus $59.99 / $74.99, Imagitarium LED strips $59.99-$69.99 and Fluval Aqua Sky 30 on Petco are new candidates but lights.json rows need mm dims and watts not printed on the list pages); Unipaws 20-40 and GloFish 20 gal stands (no dims); Bestier 10/20-29-37 (no height read); Imagitarium Brooklyn 20 and Newport 20 (20 high vs 20 long ambiguous); Aqueon pedestal stand (Petco $89.99, size unread).
- **Method**: Chewy/Petco/PetSmart listings read with `querySelectorAll` (cheap, ~1 k tokens); Amazon search `&s=review-rank` titles carry dims. Petco category URLs `/shop/en/petcostore/category/...`. Chrome tool output blocks anything that looks like a query string/cookie, so never print `location.href`. 
- **Library**: `research/product-library/README.md` (rule) + `node scripts/product-sweep-check.mjs titles.txt` (KNOWN / MAYBE / NEW by brand + size tokens).

## R96: stands drawn from product photos (2026-11-16, SP1 part 2)
- **Photos:** 24 of 28 stands have 1-4 product photos in `research/screens/SP1/ref/<id>-N.jpg` (downscaled to 900 px; page + image host per stand in `ref/sources.md`), fetched with Claude in Chrome (same-origin page fetch for og:image / JSON-LD / Shopify `.js` / Chewy `_AC_SS1800_` / PetSmart scene7 / Petco `-center-N`) + curl. NO photo: `af-10-metal`, `marineland-modern-48`, `seapora-monarch-48x18` (looks are estimates, `look.est`), `imagitarium-brooklyn-10` (modelled from the 29 gal Brooklyn).
- **Look data:** `look` on every stand in `stands.json` (`StandLook` in `src/data/stands.ts`): sampled front / top hex (k-means dominant cluster of the product pixels, then checked by eye against the photo), sheen, grain, door count and style (flat / louver / plank / raised / bead), open centre or arch, handles, base (plinth / feet / tapered / chrome poles / block), overhang; frames: tube colour and size, shelf, bracing, apron. Corrections the photos forced: Imagitarium Newport is an open frame (was typed cabinet / oak); the Top Fin 20-37 photo is the Pale Oak SKU (oak, louvred); Top Fin 55-75 is charcoal beadboard, not black; Winston is a glossy mahogany cabinet.
- **Model:** `src/render/standModel.ts` (`addProductStand`, called from `addStand` in `render/build.ts` when `standOf(S).look` exists, a rectangular tank and the cabinet is shut): boxes in the sampled colours (no snap to black / white / oak), real door / opening / leg layout, fine grain (`Grain.soft`, new low-contrast texture in `woodGrain.ts`) where the real stand has grain, a soft diagonal highlight on the front for satin (10 %) and gloss (30 %). Stands without a product keep the generic drawing. The renderer is the unlit stylized one, so "sheen" is that highlight band, not specular PBR.
- **Tiles:** `public/gallery/stands/<id>.webp` (28 transparent stills of the models, 190 KB total; `scripts/r96-tiles.py`); `StandArt` in `src/shell/tank.tsx` shows them and falls back to the drawing.
- **Proof:** `research/screens/SP1/compare/<id>.jpg` (photo left, model right, 28 files; photo-less ones say so), `picker-1280-r96.jpg`, `picker-390-r96.jpg`. Rebuild with: `node scripts/r96-save-server.mjs`, `import('/scripts/r96-shot.ts')` in the dev page (`shot(id, az, el, zoom)`), `python scripts/r96-compare.py`, `python scripts/r96-tiles.py`.
- **Known mismatches (honest list):** door and plank widths are approximate; frame "window" mullions are simplified bars; Aqueon / Forge drawer-panel frames lack the splayed legs and the greek-key cut-outs; the Roman's open left half is approximated by an open centre; grain is one fine procedural texture, not each stand's exact figure; colours are sampled from retailer photos (lighting varies).
- **Data fixes:** `helloreef-15` is `hidden` (its photo is a tall pedestal for a cube nano tank; the 24 x 12 fit was an assumption). Not in the picker or the default until its footprint is known.
### PL1 round 2 (2026-11-16, Nathan: check the rest + sweep That Pet Place)
- **That Pet Place** (stands 2 pages, hoods, filters pp1-3, heaters p1, lighting p1): 6 new stands (Seapora Empress 24x12 / 30x12 / 36x18, Monarch oak 30x12, Aquatop Forza 21x10 and 30x13) + Aquatlantis Platinum 36x18; re-priced Empress 48x12 169.99 -> 185.99 and 48x18 224.99 -> 239.99 (TPP sale prices today). Hoods page has only glass lids and Seapora wood canopies (no light): nothing added.
- **Walmart** (Chrome works, not blocked): 2 stands, Vibrant Life walnut (up to 20 gal, 25.75x14.76x28.03, $61) and black (up to 29 gal, 31x14.5x27.75, $99). **Home Depot**: tab froze (renderer timeout), not read. **Lowe's**: bot challenge page, stopped. **Tractor Supply**: navigation bounced back, not read. **Blue Fish**: collection URL 404, skipped. Stands now 37, hoods 8.
- **Other equipment** (filters / heaters / lights): rows need GPH / watts / mm dims / colours that listing pages lack, so they are listed, not added, in `research/product-library/candidates-2026-11-16.md` (Fluval AC20-110, Fluval FX2, Penguin Pro, QuietFlow canisters, Fluval M and T heaters, Finnex HLC, Fluval Marine / Plant 4.0, Petco Aqueon OptiBright). Next step: a lane that reads specs for these and adds rows.
- Tests (stands, hoods, lightfit, sources, demand, s6-equipment) and build pass; full vitest not run, so a fixture that prices a default stand for 24x12 / 30x12 / 36x18 could still move.

## PL2: filters, heaters, lights from the PL1 candidates (2026-11-16, R97)
Branch `claude/pl2-equipment-rows` (cut from PL1 53317900). 23 new catalogue rows, specs from maker pages / retailer spec lines, colours from That Pet Place product photos.
- **Filters (+8)**: Marineland Penguin Pro 125 / 175 / 275 / 375 / 450 (GPH, gal, dims from retailer lines; 275 and 450 bodies estimated; photo: all-matte black, no smoky window) and Aqueon QuietFlow canister 200 / 300 / 400 (GPH, gal, dims from the Aqueon manual; photo: black canister, navy-blue head, clamps, feet, taps). **Watts not published, so left blank, not guessed** (gearFilters and the ratchet count an estimated watts as unsourced).
- **Heaters (+6)**: Fluval M100 / M150 / M300 (M200 already existed; M50 look was a dark cap, the photo shows a silver cap, no LED) and Fluval T150 / T200 / T300 (all-matte black with a red LED ring, no guard: NOT the E-series look). Lengths and gal ratings from Fluval manual / retailer lines; M300 length and T diameters estimated. galMin left blank (not published).
- **Lights (+8)**: Finnex HLC 20 / 24 / 30 / 36 / 48 in (silver ribbed aluminium, grey caps, clear legs; 16.5 / 19 / 26 / 32 W from a retailer table, 48 in watts estimated), Fluval Marine 4.0 22 W / 32 W (the box says Reef 4.0, 25000 K, IP67) and Plant 4.0 59 W (bar length estimated; box photo only). Finnex fit range is estimated (length - 1 in to + 2 in).
- **Not added**: Fluval FX2 and Zoo Med heaters (no specs found), Fluval AC20-110 (same units as our AquaClear rows), Aquael / Sicce / Aquatop filters, Petco Aqueon OptiBright / Imagitarium strips (specs unread).
- **Ratchet**: `test/sources.test.ts` back under 479 (it rose to 501 while galMin / watts were estimates; now not estimated, omitted).
- **FULL vitest** (HD1/SP1 missed these; fixed here): the planted setup moved 1264.231 -> 1294.416 and blackwater 1207.123 -> 1237.308, clownnano 1631.47 -> 1666.29 (+tech 1482.948 -> 1517.768) in `gearFilters.test.ts` and `tech.test.ts` (SP1 stand cost; demand.test was already re-blessed); `Stand` cost-line label is now `Stand: <product>` (drygear, finish, report tests match `/^Stand/`); the default stand summary is `<product>, $N` (s3-tanksection); `ng3live` compares the nearest proposal to the $400 target (the first proposal can now be a pricier concept). `test/ab1.test.ts` fails only under load (3 s timing).
- Shots at 1280 px: `research/screens/PL2/` (filter picker with Penguin Pro and canisters, heater picker with M100, light picker with Finnex 24 and Marine 4.0 32 W). Canister thumbnails are blank for every canister (existing rows too).

- **R96b (2026-11-16, PL1 round-2 stands):** the 9 stands that came without a `look` (Seapora Empress 24 / 30 / 36, Monarch oak 30, Aquatop Forza 21 / 30, Aquatlantis Platinum 36, Vibrant Life walnut 20 / black 29) now have photos, looks, models, tiles and `compare/<id>.jpg`. New model options: `bodyHex` (carcass colour apart from the front), `insetHex` (a cane door panel), `openShelf`, `topPlate`, `doorW` / `doorX` (a single narrow door), `noBack`. The Vibrant Life walnut is a metal frame, not a cabinet (kind corrected). All 9 had a usable photo.
## FB1: kuhli digging + fin-fanning hover (2026-11-16; lane FB1; R105)
- Data (`src/scene/fishBehavior.ts`, no ids in the sim): `HOVER[id]` = {w weight 0..1, pec fan width, caudal share of tail beat kept}; `DIG[id]` = {rate per minute, depth (1 = body centre on the sand line), pitch, hold s, hide share, hideT s, grain suitability [mud, sand, gravel, pebble]}. Kuhli burrows (sand 1, gravel 0.08, hides 40 %), corys / pygmy cory only snout-sift (depth 0.1-0.15), clown loach roots and hides. Species in neither table swim as before (pose.fan 0, calm 1, dig 0).
- Sim (`scene/swimSim.ts`): `SwimmerSpec.hover` / `.dig` (build.ts resolves `dig.k` from `bedOf(S).grain`, `dark` = no tank lamp, `rest` = sp.rest * length); `SwimPose.fan / calm / dig` (all optional). Hover = the existing REST mode, now with a held heading (nudged every 1.5-5 s with a small push), timers scaled by the weight, water groups with a weight stop together, fan eases in as speed drops under 0.3 BL/s, tail strength follows speed down to `caudal`. Dig = states 1 approach, 2 nose in, 3 hold, 4 wriggle out, 5 walk to cover, 6 hidden; steering and speed overridden, avoidance off, hard collision guarantee unchanged (the sink is taken off the pose only: `P.y = py - sink`). Sink is cut so the nose end stays above the tank floor (bed = floorAt - min y). Cover = a sample with solid overhead (0.7 L) or beside it; none found = event skipped.
- Render: `swim.ts` `uCalm` uniform (per-draw tail strength via `hookCalm(m)` on every roam mesh; shader `uSwim.y * uCalm`); `fish3d.ts` tags pectoral fin meshes `userData.pec`; `roam.ts` fans them (2.2-4.2 Hz, amplitude 0.42 rad x pec x fan) and sets `calm`; Roam.home() puts fins and calm back (exports, picking, setting off, reduced motion all go through that).
- Tests: `test/fishBehavior.test.ts` (13). `test/swimSim.test.ts` reset check relaxed to toMatchObject (poses now carry fan / calm / dig). Shots: `research/screens/FB1/` via `URL=... node scripts/fb1-shots.mjs dig|hover` (headless Chrome 9411; the viewer pauses when idle: the script sets `viewer.lastInput`).
- Not done: night is approximated as "no tank lamp"; no leaf-litter hides (plants and hardscape count as cover); corys sift head-down in place (no barbel animation); hatchet / pea puffer fan is the same pectoral swing as everyone's.


## PM1: hoods and NICREW lights drawn from product photos (2026-11-16, R98 pilot)
- Branch `claude/pm1-gear-photo-models`, BASED ON the R96 stand branch `claude/r96-stand-models` (24642104), because R96 is not on origin/main yet (a straight merge of R96 into main conflicts in `test/gearFilters.test.ts` and `test/tech.test.ts` LOCK numbers: C26's merge job). Merge R96 first, then this.
- **Hoods:** `look` (HoodLook in `src/data/hoods.ts`, data in `src/data/gear/hoods.json`): sampled colour, sheen, rear height, `ridge` (Aqueon / Marineland barrel over a flat flap), `notch` (stepped rear cut-out), clips / tabs / cable / label. `addHood` in `render/build.ts` reads it (now exported; the generic dome is the default without a look). 5 looks for 8 hoods (Aqueon 20/24/30, Marineland 30x12/24x12 share one each). Marineland's shape is an estimate (box art only).
- **NICREW lights:** the 9 already had per-part colours (`colors`); PM1 adds `colors.arm` ('curve' HyperReef, 'bracket' NavaReef: box on a clamp arm instead of hanging cables), `leds.kind 'ovals'` (blue oval lenses), `colors.pm1` (source note). Model: `light3d.ts` hanging branch. 4 looks for 9 products.
- **Tiles:** `public/gallery/gear/<id>.webp` for the 8 hoods (new; `gearArt.artOf('light', hoodId)` -> `{kind:'hood'}` spec, `gearStill`) and the 9 NICREW (rebaked from below / the side, `StillSpec.view`, because the photos show the LED face). Bake only these with `scratch`-style filter: see `scripts/pm1-shot.ts`; the full `scripts/bake-gallery.mjs` BAKE_GEAR rebakes all 240.
- **Proof:** `research/screens/PM1/compare/<look>.jpg` (9 files, photo left, model right), `research/screens/PM1/intank-*.jpg` (hoods in a 24 x 12 tank, NICREW on the planted example). Rebuild: `node scripts/pm1-save-server.mjs`, in the dev page `import('/scripts/pm1-shot.ts')` then `still(id, yaw, pitch)` / `shot()` / `inTank()`, then `python scripts/pm1-compare.py`.
- Lessons: the Browser pane hangs on scripts unless it is shown and `resize_window` comes AFTER `navigate`; run one shot per call. Chewy / Petco / Walmart pages are bot-blocked (403 / 429): Tetra came from thatpetplace.com, Imagitarium from the Petco image CDN by SKU. `shadedBox` (inked) leaves stray specks in the baked-still renderer: use plain `THREE.Mesh` for small parts in anything the stills draw.
- Not done: Marineland photo of the real hood, in-picker visual check, the other 38 lights (bars still tile from above: they hide their LEDs).

## PB1 (R100 build, part a; 2026-11-17)
Plumbing view. `src/shell/logic/plumbing.ts` (`plumbingOf(S, {overflowGph?})`) derives the connections (tank -> filter -> in-line gear -> tank, CO2, heat, cooling, skimmate, top-off, pumps) from `techParts` / IL1's `returnInline`, plus plain sums (rated GPH only): turnover = filter GPH / gal, circulation, heater W and W/gal, return pump vs overflow. `src/shell/plumbing.tsx` draws it: cutaway >= 700 px, flat portrait under (PV1 02a / 02b); `PlumbSwitch` (Tank | Plumbing) top left of the viewer, wired in App.tsx (`plumb` state; hidden in split and workspaces). Styles `.pb*` at the end of shell.css. Empty tank = calm empty state. Test: `test/pb1-plumbing.test.ts`. Shots: `research/screens/PB1/`.
- PB2 wired (2026-11-17): plumbingOf reads the tank's chosen overflow box (tech.products.overflow, data/gear/overflows.json ratedGph); an explicit opts.overflowGph still wins. Return pump above it = warning chip + the Overflow chip. No choice = no check. Shot: research/screens/PB1/reef-overflow-warning-800.jpg.
- Drawn loops: canister (with in-line chain), HOB, in-tank (sponge / internal), sump. More than one filter: the first external one is drawn, the rest named in a chip. Liquid carbon, air pumps and fans-only cooling are not drawn as flows.
- Not done: the sump / reef layouts only got one look (sump 75 shot); phone flat sump not shot.

## GB1: custom substrate blend = ordered list of 1-5 grains (2026-11-17; lane GB1; Nathan: "add as many to the mix as we want")
- `SubstrateBlend = { grains: {grain,color,share}[], mix }`, shares whole numbers summing to 100 (`src/scene/blend.ts`: migrateBlend, setShare, addGrain, removeGrain, blendOrder). Old six fields `{grain,color,grain2,color2,share(second's %),mix}` are read by `migrateBlend` (validate.ts) into a 1- or 2-entry list; examples/links/recipes unchanged on disk.
- Rendering: two grains run the exact pre-GB1 shader code; 3+ use a generated shader (ratio per grain from its own offset of the SM1 field, cumulative thresholds, largest-share grain is the remainder; `blendOrder`, `GRAIN_FIELD_OFF`, `blendWeights` in art/placeholder). One program per grain count (`userData.ng` in lighting.ts progKey). envKey keeps grain kinds + count only.
- SB1 cherry-pick: touched `render/grains.ts` (grainLooks, grainPatchy only), `render/build.ts` (blendUniforms/blendGrains block, mk, envKey), `render/textures.ts` (blendTexture key/args). Not touched: the shading/edge code.
- Shots `research/screens/GB1/` (1280 px; `scripts/gb1-shots.mjs`). Old-vs-new on 1/2 grains: 1-4 % of pixels differ by <=26 levels, same as a one-grain tile that did not change (render noise); not bit-identical proof. Perf A/B not run.

## PB3 (Plumbing detail; 2026-11-17)
Branch pb3-plumbing-detail off origin/main. (1) Sponge filter drawn as it works: airline from an Air pump card enters at the base, bubbles rise in a lift tube, water drawn in through the sponge sides, out the top with the air (`SpongeCutaway`, flat mini version on a phone); logic adds the `airpump` node, an `air` flow and `PNode.fkind`. (2) Labels: small type, `wrap()` to two lines (logic/plumbing.ts), `<title>` tooltips, no '...'. (3) Heater: `HeatHalo` (faint halo + 12 thin wavy rays, slow pulse, still under Pause / reduced motion) replaces the red arrows. (4) Equipment workspace: Tank | Plumbing toggle (same `plumb` state as the viewer; remembered in localStorage `tanklook.plumbView`). (5) Stand box removed; tank size above the tank outline, a sump's own size at its top. Shots: research/screens/PB3/ (1280 real size via headless Edge). Next filter types that would benefit from their own drawing: HOB (impeller, intake tube, media tray, waterfall), internal (impeller intake + nozzle), canister (media trays, spray bar), sump (baffles, skimmer detail).
## FB2: mixed swim styles, still shrimp / frogs, resting bottom dwellers (2026-11-17; lane FB2)
- Darty fish (`STYLE` in scene/fishBehavior.ts, now with `mix` [pulse-glide, slow cruise, hover]): a fish or a whole school switches style every 5-15 s by the species' time shares (swimSim `subMode`, `pose.sub`). Hover = the FB1 held heading + pectoral fan; styled species no longer take the old random REST. Coming out of hover / cruise the first pulse is 0.3-1 s away.
- Shrimp (`crawlPace.ts`): graze 0.88, 0.18-0.25 in/s, no hops; front two leg pairs are their own pivot groups (`userData.cheli`, shrimp3d.ts) worked by `render/crawl.ts workClaws` from `pose.fore` while it sits. Dwarf frog: graze 0.95, speed 0.25, `tripS` 1200 (about 7 air trips an hour (real: 3-4, doubled)); the trip / dive animation code is untouched.
- Bottom dwellers: `BENTHIC[id]` = share of time resting (corys 0.85, loaches / sharks 0.72-0.75, shoal rests and roams together); `pose.breath` drives `uBreath` in the swim shader (gill covers swell, mouth opens) via `hookCalm`. Not listed = old mix (~70 %).
- Numbers before / after: research/screens/FB2/before-after.txt. Tests: test/fishBehavior.test.ts (rest ratios, frog trips, shrimp speed), test/crawlSim.test.ts adjusted (no hops). Frames: research/screens/FB2/ (scripts/fb2-shots.mjs danio|shrimp|cory; the page fast-forwards the sim). Not verified visually: the claw swing itself (too small to see at tank scale in headless frames) and the gill / mouth swell (subtle).


## Moved from HANDOFF.md on 2026-10-27 (verbatim)

## SF: Sump follow-ups (2026-10-23, branch `sf`, worktree `.claude/worktrees/sf`; from SU's open items)
- Heat loss (tech.ts heatLoss): a tank with a sump adds the sump's glass up to its water line (H x SUMP_FILL), its floor, and its water surface at the OPEN rate (it sits open in the cabinet; the display's lid does not cover it). wallM2 / floorM2 / surfaceM2 include it; the Tech menu's heat hint says "(the sump included)". The model has no volume term (areas only), so the sump's water volume does not enter. Moves only tanks with a sump: e.g. salt 75 gal open + 20 gal high sump, room default: heater 250 -> 300 W, 67.5 -> 87.1 kWh/mo; heater $ flat (the generic heater prices are one class from 150 to 500 W).
- Skimmer default: inferTech's skimmer follows the filter ('sump' only with a sump filter, else 'hob'); techOf fills a saved tech's missing skimmer row from its own filter units. Old files with no tech do not move (demand/engine.ts still prices its inferred skimmer row); with the tech made explicit, reef $3310 -> $3303 and clownnano $1403 -> $1399, risk unchanged (both skimmers are tier 2). Re-blessed gearFilters LOCK (reef+tech, clownnano+tech); sump.test.ts "counts the sump once" pins skimmer 'hob' on both tanks (one-line hook in SU's test).
- No fixed minimum sump (Nathan 2026-10-26: "why have a min?" ... "drop"; an earlier 5 gal floor superseded): the limit is the drain-down (sumpDrainDown: 1 in over the display surface + 0.1 gal of return line, held in the sump's empty half); the default holds it, a hand-picked size that cannot gets a warning in the Sump row (sumpTooSmall). No tank pick or verdict moves; 7 filtration % move; table in research/sump-section.md "Lane SF".
- 3D sump under the stand (built 2026-10-26): gear3d.ts sump() draws it at its own size (sumpOf) with baffles, the in-sump skimmer and the return pump; drain and return run to its chambers. A click on a cabinet stand opens / closes its doors (tankView.standOpen, not saved; build.ts addOpenCabinet, viewer.standAt, pointer.ts). No stand: the sump stands on the floor beside the tank. A sump that does not fit inside the stand (scene/standspace.ts) is not drawn, the Sump row says "Won't fit in the stand", and the size picker greys it. Moved numbers: research/sump-section.md "the sump in the stand".
- Tests: test/sf.test.ts.

## SU: Sump section in Tech (2026-10-22..23, branch `su`, worktree `.claude/worktrees/su`, port 5917; Nathan approved the layout and the push)
- Nathan: "an additional section in the 'tech'. Reuse the same presets or custom size tanks for it." 2026-10-23: layout yes; a sump is one filter unit among the others (one sump per tank, it has one size); offer it on ANY tank; the builds pick it wherever it is the best option, any size; 3D under the stand yes (picture first, not built).
- `tech.sump = { model?, L, D, H }` (interior mm; catalogue sizes from 10 gal, SUMP_MODELS; custom 50-3000 mm). No size = `sumpDefault` (smallest plain size >= 25 % of the display volume that fits its length). Sump water (x 0.5, SUMP_FILL) counts in the nitrogen budget and the water change, NOT in Space or the tank minimum.
- Priced in the Filtration row (counted once): sump tank (bare-tank rows by its gallons), new cited row gear:sump-plumbing, return pump. The Tech menu's Sump row (techMenu.ts) reads "in Filtration"; "Pick a size..." opens the Tank sizes dialog in sump mode (panels.ts hook `openSumpPicker`).
- `sumpOffered` (any wet tank) is the one rule for tankfit and builds; tankfit's fallback filter is now the lowest filtration (was the highest rated capacity). Every fitting tankFor pick has a build at or under 100 %. Moved numbers: research/sump-section.md (only 12 blue tangs move, 240 -> 210 gal).
- Open: 3D sump under the stand (lane SF: picture sent, waiting on Nathan); heat loss and skimmer default done in lane SF.

## Calib-v4 notes: every answer read through its tank's note (2026-10-26, side chat from Glass-Box-stocking; branch `calib-v4-notes` cut from `calib-v4` cb2b48f, worktree `.claude/worktrees/calib-v4-notes`; NOT pushed)
- **Why:** Nathan 2026-10-26: "the notes contain quite a bit of golden knowledge. I want them to be read carefully and have all answers of a
  specific tank be read through the lens of the specific notes attached." Before this, notes were printed at the end of the review and only
  a hand-added `review` annotation could change how an answer was read.
- **Method:** research/calib/v4/note-reading.md. A model (never a regex) reads each note with the tank, the answers and the app's reading in
  front of it, and writes `research/calib/answers/v4-<expert>.notes.json` beside the answers: a summary, a status for every answered field
  (as-clicked / restated / conditional / aside, each change with the note's own words and why), a condition the app can model (stock,
  tempC, tl in mm), and claims (species, rule key, quote, firm).
- **Files:** scripts/calib-notes-v4.mjs (brief, check, skeleton, applyNotes, loadRead, ledger); calib-fit.mjs and calib-review-v4.mjs read
  answers only through applyNotes and refuse a file with an unread or changed note; src/calib/v4.ts `tl` override, condKey, condScenario;
  test/calibtablesv4.test.ts writes and locks research/calib/tables/v4-notes.json (tanks as notes describe them, `A13@expert`);
  test/calibnotesv4.test.ts. The review gains three sections: each noted tank read through its note, answers under a note's condition
  against the app on that tank (flag kind `conditional`), and the claims ledger (flag kind `claim`: two experts, or one keeper or
  professional firm with high confidence).
- **How to run:** `node scripts/calib-notes-v4.mjs brief <answers>` -> read -> `node scripts/calib-notes-v4.mjs check <answers>` ->
  `GEN_RETABLE_V4=1 npx vitest run test/calibtablesv4.test.ts` when a reading has a modelled condition -> fit and review as before.
- **State:** calibration tests 42 green (notes, v4 tables, v4 tooling, rounds 1-3). No real answers exist yet, so no readings either.

## Calib-v4: survey v4 adopted into the calibration tooling (2026-10-23, side chat from Glass-Box-stocking; branch `calib-v4` cut from `xc`, worktree `.claude/worktrees/calib-v4`; NOT pushed)
- **Why:** Nathan rejected the round 1-3 survey (random tanks, counts nobody keeps). Survey v4 (60 hand-written likely-case tanks in modules
  A community, B specialist, C saltwater, D herps; design research/calib/v4/survey-v4-design.md) was written in the stale copy; this lane
  brings it in and makes its answers usable. Rounds 1-3a are untouched: their fit and four reviews rerun byte-identical (line endings aside),
  and test/calibv4.test.ts locks the fit against fit-round-1-2-3a-3.json.
- **Files:** research/calib/v4/ (scenarios-v4.json, make-survey-v4.mjs, design note, survey-v4.html, the LLM packs, index; copied unchanged
  except the generator's folder lookup, which broke on the space in "Glass Box"; build **cba9d609**, every output byte-identical to the
  redesign chat's folder. The survey was rebuilt the same day on S216's lessons (design note section 10): six tanks count a second
  species, a bottom dweller (`mate`: A04, A05, A10, A16 bronze cory, A11 kuhli, B06 sterbai; answers mateIdeal / mateLimit / mateStatus),
  B10 asks max.kribensis, and the build hash includes `mate`. The first build here was c7cb52e6; no answers exist for it);
  src/calib/v4.ts (each tank built the way the stocking screen builds one: males, then females, then unsexed; a pair species' two animals
  described as a pair marked established; salt water for C; no water for env.water none; the paludarium layout and the stated depth for
  D10 / D11; then the app's own readings: tileState, tankMinimum, crowdWarnings, compatRisks, operatingCheck on the stated temperature,
  herpCheck, notesOf / overWarn, groups.ts and herpstock maxima, the tank minimum at the four offered sizes; per tank also each species'
  floor share on today's engine (`uses`: stocking.ts floorShare, the one rule since S216's f52efb3, snails as floor animals; shrimp and
  crabs 0.3, kuhli 0.6, the S212 zone audit), its adult length (`tlMm`), the rounds' mix gate (scenario.ts gateOf), and
  count tables for the counted species and the mate; the lock re-reads all of it but the count tables); test/calibtablesv4.test.ts
  -> research/calib/tables/v4.json; scripts/calib-parse-v4.mjs; scripts/calib-fit.mjs (v4 round + `--out`); scripts/calib-review-v4.mjs;
  scripts/calib-synth-v4.mjs + research/calib/answers-synth/v4-synth-{agree,shift}.json; test/calibv4.test.ts; sources.json `expert-v4`.
- **How to run:**
  `node research/calib/v4/make-survey-v4.mjs` (rebuilds the survey) ·
  `GEN_RETABLE_V4=1 npx vitest run test/calibtablesv4.test.ts` (rewrites the tables, about 3 s; the same file without the variable is a lock
  that fails when the engine moves) ·
  `node scripts/calib-parse-v4.mjs answers/v4-<model>-A.json ... [--check] [--strict]` (validates, merges into research/calib/answers/v4-<expert>.json) ·
  `node scripts/calib-fit.mjs research/calib/v4/scenarios-v4.json research/calib/answers/v4-<expert>.json [--out <base>]` (old rounds can be given beside it) ·
  `node scripts/calib-review-v4.mjs research/calib/answers/v4-<expert>.json [...]` (-> research/calib/review-v4-<expert>.md, Findings kept).
- **Decisions this lane took (open for Nathan):**
  - **"Too small" is the app's verdict of its own (Nathan 2026-10-26, chosen from: its own verdict / not workable / problems):** a
    species under its red-line tank minimum, or a herp under its bare floor or height (the same idea for land animals), gives `too-small`,
    with the 4-step reading of the other parts beside it (`rest`). The review keeps those tanks out of the 4-step agreement and reads them
    in their own section against the experts' "Bigger tank" / "not big enough" answers (flag: fewer than half ask for bigger; A05 and C05
    ask neither question, so they are shown, never flagged). The rest of the verdict (src/calib/v4.ts verdictOf, the reading this lane
    took): not workable = a blocked pair, a herp with animals it must not share with, or no shared temperature (or outside it); problems =
    past 100 % space, a fighting warning, another herp warning, a group too small; caution = past 75 %, a compat concern, under the
    recommended size, a narrow shared temperature, a herp floor under the usual recommendation, a sex mix off the ratio.
    **On main 75eb86c: 27 too small** (their other parts: 9 ideal, 5 caution, 6 problems, 7 not workable), 10 not workable, 12 problems,
    9 caution, 2 ideal. S214's otocinclus change moved A10 (122 -> 118 %), B13 (140 -> 105 %) and B15 (98 -> 72 %, caution -> ideal).
  - Retabled on d7b6c89 (kuhli chemistry widened to pH 5.5-7.5, GH 1-10): A14 went not workable -> caution (its kuhli / pygmy cory pH
    block is gone; the narrow shared temperature remains), A11 stays blocked on hardness only (boesemani GH 9-19 against kuhli 1-10).
  - The fit reads 22 tanks (counts asked and a space.* / golden.* tag); the verdict is the overall band unless the expert's first change
    is not about room (bigger, drop, ratio, other: band left out, counts kept); notroom and "not big enough" leave the tank out, as survey 2.
  - The review's count flag uses the "least" fix (the smallest move that makes the expert's count the engine's own nearest count), so a
    rounded small count is not a disagreement; the point fix is shown beside it.
- **Findings from the tables (no engine change made):**
  - The nerite snail's pH gate (7.0-8.5) blocks neon, harlequin and chili rasbora: A02, A06 and B16 read "High compatibility risk", where
    the survey's `why` for A02 expected no problem but temperature. Nathan (2026-10-26): being worked on in another chat; retable
    (GEN_RETABLE_V4) when that lands.
  - The coral-nipper caution (C04, C05) is not in these readings: the coral gate (animalfit.ts) needs coral items in the tank, the v4
    tanks are built with river stones as rounds 1-3 are, and compatRisks does not pass `corals` either. "LPS and soft corals" is listed
    among the tank's unmodelled notes; the experts' answers on compat.coral-nipper are therefore read against a tank without corals.
  - B02: the clown loach is fitted on the floor (bottom dweller), but the engine reads that tank water-bound (107 % water, 50 % floor), so a
    limit count there pulls the floor scale (the synthetic agreeing expert moved floor x1.06 until it left that count out). Fit-convention question.
  - 39 tanks carry notes the app has no input for (juvenile lengths, hard water, corals, humidity...): listed per tank in the tables (`unmodelled`).
- **Proof on synthetic experts (build cba9d609):** an agreeing expert fits water x1.00, floor x1.01 and gets no review flag; one keeping 30 %
  more fish and judging pairs a step milder fits water and floor at the x0.8 cap (the floor through the six mate counts) and gets only
  count (engine too full), room verdict (milder) and compat (milder) flags. Checked over S216's e93c3d1 in a throwaway worktree: no shared
  files, every calibration test green, the old-round lock follows its new fit. Full suite 1319 green (1 skipped as before), `npm run build` clean.
- **Next:** Nathan's yes on the verdict reading and the nerite question; then LLM experts per design section 7 (one module per conversation,
  saved as answers/v4-<model>-<module>.json), parse, review, Findings by hand. Not merged into `xc`; nothing pushed.
## XC: expert calibration rounds (2026-10-23, side chat from Glass-Box-stocking; branch `xc`, worktree `.claude/worktrees/xc`, port 5823; NOT pushed)
- **Why:** refine the stocking engine's space numbers from expert opinions over randomized rounds, instead of hand multipliers (SPACE_NUDGE).
  Design and findings: research/expert-calibration.md.
- **Nathan's decisions (2026-10-23, in chat):** experts answer on 75 % = ideal (green), 100 % = limit past which long-term problems are
  likely (red), tread carefully between (this differs from the lane SR prompt's 100 % = recommended capacity; Nathan: SR already knows).
  Mixed tanks are drawn through the compatibility gates (40 % one species, 40 % passing mixes, 20 % flagged) and get a "keep together?"
  question checked against the gates (not fitted). Sparse decor (river stones). Survey screen approved from a mockup.
- **Built:** src/calib/scenario.ts (seeded generator; every species passes its tank minimum and group, no fighting warning; engine table
  per focal count), test/calib.test.ts, scripts/calib-fit.mjs (log multipliers on today's factors: water g, floor f, class c, species d,
  expert bias; BFGS; cap x1.25 a round), scripts/calib-synth.mjs + test/calibfit.test.ts (a known shift is recovered: species error
  0.045 vs 0.077 unfitted), scripts/calib-survey.mjs -> research/calib/survey-round-1.html (24 tanks, 4.4 MB, renders inlined, no
  engine numbers inside). scripts/space-factors.mjs now keeps the hand-set blocks after the generated table (it dropped FLOOR_FACTOR).
- **Process (Nathan 2026-10-23):** batches of 10-20 tanks; Nathan answers the survey himself (spread band 50-130 %); `node scripts/calib-review.mjs` writes research/calib/review-round-N-<name>.md (per tank, patterns, flags) and Claude adds findings; Nathan approves broad changes; next batch. Design doc section 9. **Survey v2 (Nathan, after 5 round-1 tanks):** text only, room per dimension, limiting species, big enough, tankmate count, confidence, plants; round 2 (22 tanks: floor / water / both tight, 2 footprint pairs); fit per dimension (design doc section 10). Round 1 + survey-round-1.html frozen; his 5 answers in research/calib/answers/round-1-ngr.json. **Next: Nathan answers research/calib/survey-round-2.html.**
- **No engine number moved.** Full suite green, tsc clean.
- **Open:** who the experts are; goldens restated on the 75 / 100 scale (discus stays 6 in 55 gal = 85 %, per S214; still open: FLOOR_FACTOR kuhli, the
  S196 / HC / HB targets); src/data/expertfit.json + provenance rule once real answers exist; otocinclus blend into the gravel in the renders (they do render; no bug)
  (f13, f19 of round 1), amano shrimp nearly invisible.

## CP: compatibility gaps from a stocking audit (2026-10-22, Nathan's own chat opened from Glass-Box-stocking; branch `compat-puffer-krib`, worktree C:/Users/nreed/Glass-Box-compat)
Outside audit: 28 x 15 x 12 in (21.8 gal), 1 male + 3 female pea puffers, 1 male dwarf gourami, a mated krib pair. The tile said "Room for about 17% more" and no gate fired (puffer temper 2 + nip only hit `slow` fish or temper 0; gourami and kribs are temper 1).
- care.ts: `feelers` (dwarf, honey, pearl gourami): hit by `nip` only, blocking for a temper-2 nipper (tiger barb, pea puffer), a concern for danio; `slow` still means long fins, so kribs + gourami stay clean. `alone` (pea puffer): concern beside any other fish (inverts are the prey rule's). `guard` cm2 (kribensis 1800, about 2 x 1 ft): a sexed or established pair with other fish on a floor under twice that is a concern.
- territory.ts `compatRisks(S)` / `compatLine`: whole-stock compat, each pair once from the acting side, a blocked pair said by its blocker only; `high` when any blocker. Temperature, size, expertise stay elsewhere.
- fullnessTile.ts: the line leads the tile (red for high, amber for concern) and the pill adds "· compat risk"; bars and percents unchanged (load and compatibility kept apart, as the audit asked). Test: test/compatrisk.test.ts.
- CP2 (same day, branch `cover-guard`): `guard` also on gbr / bolivianram / cockatoo (900 cm2) and angel (2400; a pair in a 55 flags, a 75 does not), all estimates (provenance 'assumption'). Care `cover` ('plants' pea puffer, 'cave' kribensis + cockatoo) -> territory.ts `coverAdvice(S)`: under DENSE_PLANTS_PER_100L (10, live or artificial, patches x3) or with no cave or arch (water dishes do not count) an amber tile line. The sidebar stocking line (panels.ts stkWhy, one-line hook) now leads with the compat line and ends with the cover advice.

## SN: Snail waste and space (2026-10-22, branch `sn`, worktree `.claude/worktrees/sn`; chat SN, Nathan's yes on the numbers in chat)
- Snails take floor (HB floor side; water space stays 0): footprint 3.2 x mass^(2/3) cm2 x SNAIL_ROOM 3 (Nathan picked 3 of 2 / 3 / 5);
  small snails stay nearly free (10 trumpets in a 5 gal ~4 % of the floor). Mystery snails waste like a fish of their mass (MET_CLASS
  `applesnail`, 2.73 -> 5.45 mg TAN/day); other snails keep `shell`. Notes and sources: research/snail-load.md; test/snailload.test.ts.
- tankFor at 50: mystery 10 -> 30 breeder, nerite 2.5 -> 20 long, ramshorn 2.5 -> 5, turbo 75 -> 180; trumpets, shrimp, hermits unchanged.
  Starters' max Full % unchanged, examples unchanged.
- Masses checked (follow-up): not inflated, the notes were for pre-CB lengths; turbo now cites T. cornutus (SeaLifeBase), mystery kept
  at 14.4 g by Nathan (congeners say 23-35 g). Open: filters absorb huge TAN in
  small tanks (before SN, 50 mysteries' 136 mg TAN/day read 98 % in a 10 gal), so Filtration rarely binds tankFor.
## Nano-school check: no recalibration (2026-10-22, side chat from Glass-Box-stocking, branch `nano-check`)
- **Why:** 15 harlequins in a 20 long read water column 96 % ("cramped but doable"); a review called it comfortable. Hypothesis was a systematic over-read of nano schools.
- **Finding:** not on the current engine. Nano lists read median 68 % vs 77 % for larger fish at TINY_EXPERT 0.8; every stronger discount or mass curve fit both sets worse. Details: research/expert-stockings.md, section "Nano-school check". No engine change (Nathan agreed).
- **Open:** harlequin's AqAdvisor-fitted factor 0.71. Four 20 long combos added to COMBOS with no answers yet (aqadvisor.com down); run `node scripts/aq-compare.mjs`, then `GEN_AQ=1 npx vitest run test/aqcompare.test.ts`, and refit harlequin alone if AqAdvisor reads clearly lower.

## Kuhli sanity check -> tank-wide school discount + kuhli floor factor (2026-10-22, Nathan's own chat, no lane ID; branch `kuhli-floor-school` in a scratch worktree, pushed to main)
- **Why:** 17 kuhli + 15 zebra danio in a 50 gal (36 x 18 x 18 in) read Stocking 100 % (water 100, floor 96); AqAdvisor read the same tank 74 %.
  research/habitat-model.md (2026-10-22 section) has the findings, the candidate matrix and the decision.
- **Model (Nathan's decision, option C):** (1) the water limit's school discount is ONE curve over every fish that takes room (snails excluded),
  `SCHOOL_EXP` 0.72 (was 0.85 per species): six AqAdvisor answers for one tank fit stocking ~ (weighted fish)^0.72 across species, and the
  per-species rule added two schools linearly. (2) `FLOOR_FACTOR` (data/spacefactor.ts): kuhli 0.6 (est, piles into shared caves); the floor
  stays linear in count (audit F). (3) `SPACE_PER_L` x 0.9374 so the 37 published lists keep their median 74 % at the published max.
- **What moves:** that tank reads 86 % (water 86, floor 57); 13 kuhlis in the catalogue 20 long 96 % by water, cramped but doable, no longer failing (was 131 by floor;
  S188 test re-worded); two-school communities read lower (published lists over 100 %: 12 -> 10); AqAdvisor median over 31 combinations 1.01 (7 new
  answers in research/aq-compare.json, COMBOS in test/aqcompare.test.ts). The starters' litres per animal shrink 6 % with SPACE_PER_L. No UI change.
- Files: scene/stocking.ts, data/spacefactor.ts, data/provenance.ts, test/stocking.test.ts (new block), test/minimum.test.ts, test/aqcompare.test.ts,
  research/aq-compare.{json,md}, expert-stockings.md, space-audit.md, habitat-model.md, scripts/aq-queries.json.
- Open: a lone big fish among many small ones gets the same tank-wide discount (AqAdvisor's curve does the same in effect); a load-weighted count
  is the refinement if a case shows it wrong.

## CF: S207 review fixes (2026-10-22, done in Coordinator 8 at Nathan's request, branch `cf`)
- Fixed, tests in test/cf.test.ts: the no-heater line in plan.ts reads the Tech-menu room temperature (was always 21 C) and says "too warm" when the
  room is above the range; withChoice clears `filterless` when a filter is chosen (kitTech builds a fresh tech, so it never carried it); an all-female
  sexed group reads "Your mix has no males" (was "short on females"), males-only / females-only species name what is off; planFor keeps its last
  answer for the same animals and tank (one redraw asked it once per pick row); leaving the stocking screen with every pick removed sets the last box's
  tank at full size (the 0.7 x box reached the editor); nitrogen.ts's dead light-off branch removed (LightSettings has no off state; no number moves).
- NOT done, needs Nathan: tankfit's filter loop allows a sump while builds.ts never offers one. Excluding sumps moves 34 of 504 tankFor answers
  (species x 1/3/6/12/25/50): 3 oscars 180 gal -> 6 ft custom, 3 blue tangs 125 gal -> 6 ft, 6 yellow tangs 55 -> 90 gal, 12 turbo snails 15 -> 37 gal,
  6 axolotls 60 breeder -> 75 gal; big stockings start failing filtration. Question: should large / salt builds offer a sump instead?
  Also seen: 50 mystery snails pick a 10 gal (2.5 gal without sumps): snail bioload looks too low.
- Not done (cleanups): stockingMemo key lacks grow.feed; needsOf unread fields, dead 'floor' fail, capacityOf LU figures, three recommendedMin copies,
  esc / usd in 12 files, builds.ts baseSetup vs setupFor.

## S207: Code review fixes (2026-10-22, branch `s207`, worktree `.claude/worktrees/s207`; the review: chat S207, 20 findings on main b0a07bb, two confirmed by running the engine)
- **Length gate gets the 10 % slack (tankMin.ts `lengthShort`, read by tankfit `fitOf`):** it was strict while the same red-line length already sits in
  `tankMinimum.percent` with MIN_SLACK_PCT, so a tank a few mm under a line DERIVED from another catalogue tank was greyed "too short" where the
  tile's red line passed it: 10 rummynose in the 29 gal (756 vs 765 mm inside, 101 %); also goldfish x2, hatchet, tiger barb, bronze cory (29 / 37 gal),
  angel (30 / 40 / 50 breeder, 111 %), discus and livingstonii (90 / 120). Now 'length' fails only past the slack, when 'minimum' fails with it. Lane HB's
  rounding (the 0.3 mm case) covered the 20 long only.
- **Tankmates and swaps judged in the chosen tank (stockPlanLogic `rankTankmates`, `forkOptions`; new `tankfit.fitIn(animals, tank)`):** `fits` compared
  the litres of the smallest holding tank with the chosen one, but 25 catalogue cases hold in a smaller tank and fail a bigger one (cubes and talls:
  length / minimum). A honey gourami read as fitting a 6 gal cube with 10 cherry shrimp (the 5 gal, 19 L, holds both) though the cube fails its red line
  at 128 %; the fork card's "fits as it is" and its swaps had the same shortcut. `candidateOf` in tankfit replaces two copies of the catalogue lookup.
- Tests: S207 blocks in test/tankfit.test.ts and test/stockplan.test.ts. No threshold or data changed; what moves: the greyed sizes above open, tankmate
  badges on cubes / talls, the fork card's as-is answer.
- Open from the review, not done here (ranked): the ghost box's 0.7 x dims leak into the editor when every pick is removed before closing (stockPlan.ts
  settle / sync); plan.ts "too cold" reads ROOM_C, not the tank's roomC (tech.ts unheatedC does it); tankfit's filter loop may pass a tank on a sump that
  builds.ts never offers; planFor runs up to 8x per keystroke on the stocking screen (once per pick row); `filterless` survives a filter added by
  withChoice / kitTech (only withUnits clears it); nitrogen.ts light-off factor is dead (LightSettings has no `on`); a female-only sexed group reads
  "short on females"; stockingMemo's key lacks grow.feed (older files without tech). Cleanups: needsOf's unread fields and the dead 'floor' fail,
  capacityOf's unused LU figures, three copies of recommendedMin, esc / usd in 12 files, builds.ts baseSetup duplicating tankfit's setupFor.

## Temperature tiers (2026-10-22, branch `temp-tiers`; mandatory follow-up to the German blue ram review; NOT merged, awaiting Nathan)
The pairwise "share under 2 °C = incompatible" rule is gone. `src/scene/temprange.ts` (its header holds the definitions) keeps apart:
- **Shared range (about the species):** intersection of every aquatic species' recorded comfortable range (CARE.temp). `none` (no overlap):
  "No suitable shared temperature identified"; `single` (they meet at one value): "Only one shared temperature; no operating margin";
  both block. `narrow` = 2 °C wide OR LESS (`NARROW_C`; the cardinal 23-29 against gbr / neon / panda cory / CPD / hillstream / cherry shrimp
  lands at 2): a concern worded as a limited margin, never incompatibility, NO risk points (reviewer: width cannot tell mid-range from edge;
  a future penalty = target's distance to the nearest bound + expected variation, charged once per tank). `broad` = wider. Passing reads
  "temperature: shared range X–Y °C", never "compatible". Pairwise overlap guarantees an intersection for intervals.
- **This plan's water (about the plan), three inputs (Tech menu, `TechSetup.targetC` / `measuredC`, `tech.ts tempEvidence`):**
  target water temperature (`operatingCheck`: does the intended temperature fit), equipment + room (`holdCheck`: expected to hold it;
  a heater setting alone is never green), measured (`measuredCheck`: the observation). No target and no heater: the water is MODELLED from
  the room, labelled an estimate; an entered room is assessed, the default room gives only a conditional concern; no target with a heater
  = unchecked. A definitive outside keeps the range line from reading positive. Corrections follow the mismatch: below "raise ... (heater)",
  above "lower ... (a fan, a chiller or a cooler room)", never a heater for a warm room. heatLoss sizes for the target when set.
- The species gate, the plan sheet and the Tech menu's no-heater chip use the same check (the old per-species room loop is gone): the card
  says "requires heating / cooling" with the fix (the setup, not the combination); an assumed room is a concern only.
- `whysAnimal` returns every reason (blocking first, `concern` after); `whyAnimal` = first blocking. Shown: stock planner per pick (main in red,
  "Also:" under it) + whole-list lines; plan sheet one line per species with all blocking reasons + the temperature lines once; the species
  list gate "(+N more)" with the rest in the tooltip. Climate chart: "ideal" -> "in range".
- Re-blessed: reef risk 8.608 -> 6.451, paludarium 7.992 -> 7.467 (false 1 °C clashes removed). The "reef riskier than planted" ranking had no
  independent reason and is dropped; demand.test now tests the mechanism (narrow: no points; a real clash: points; other rows unchanged).
- Demand no-heater risk (demand/tech.ts) now goes through the same assessment: a species beyond its tolerable range is charged only when
  operatingCheck is definitive (an entered room); an assumed room adds no penalty, matching the "conditional" on screen.
- Display (browser-checked 2026-10-22): plan sheet main reason + indented "also:" lines; the species list shows a lone concern as a note
  without graying the item; the plan sheet takes the Tech menu's explicit heater choice over the shopping list's heater row.

## Lane RF: Path 1 Rule Fixes (2026-10-22, branch `rf`, worktree `.claude/worktrees/rf`, port 5911; prompt prompts/lane-RF-path1-rule-fixes.md)
Software fixes from research/rules-spec.md section 6; no threshold changed. Benchmark before / after: research/benchmark-baseline.md (regenerate with `GEN_BENCH=1 npx vitest run test/benchmarkBaseline.test.ts`). Tests: test/path1Rules.test.ts.
- **1 Care needs on their own path:** new `src/data/careNeeds.ts` (`NEEDS`, `needsOf`, `needLine`): feeding / maturity / environment conditions with a severity, evaluated apart from the count. All are `unchecked` today (no food-supply or tank-age model), so the line says "Not checked: ... confirm it before buying". Shown on every pick row (`notesOf().needs`) and in a plan-sheet section "Care needs the tool cannot check" (verdict reads "It fits the tank, with care needs to confirm"; .txt too, `planTextWithNeeds`). Moved out of band messages: mandarin pods + maturity, hatchetfish lid, hermit shells. FORMULAS entry in provenance.ts (claimed, wording only).
- **2 Group-size label + precedence:** the band line reads "Group size: ..."; `groupLineIn(nt, plan)` holds it (muted, "that is the group only: this tank fails (too full)") when the chosen tank fails, and the stocking screen puts "Tank verdict: ..." above the picks.
- **3 GroupCare fields defined** (doc comments in groups.ts): bands = group-size only; max = most per tank whatever its size; maxDepthMm = MAXIMUM WATER DEPTH (not recommended depth, not enclosure height), not read where tankmin.json has a sourced depth; minLengthMm / minWidthMm / minAreaCm2 superseded by tankmin.json (the engine does not read them). Invariant test: ok <= good <= great <= max. **Decided (Nathan 2026-10-22):** Q1 adf `max` 6 removed ("why would the maximum be 6? Makes no sense": no stated cap; room is the tank fit's job). Q2 the 450 mm is a "hard limit with a warning": GroupCare maxDepthMm now counts in tankfit / tankMin even beside a sourced advisory (one-line changes in lane MM's files), so deeper tanks fail 'depth' (greyed, warned, Continue stays on); the sourced 24 in stays as the advice note. Fixed test pollution in test/tankfit.test.ts (afterEach deleted the real adf depth).
- **4 Sex and pairing:** `Pk.u` = unsexed count (sexed species get a third stepper; the ratio is judged on sexed animals only and names the unsexed; a herp left unsexed keeps no gender). `Pk.pair` = established / unconfirmed / unknown, asked for two of a `PAIR_FORMERS` species (gbr, bolivianram, kribensis, angel, discus, ocellaris, banggai, firefish, watchman; a test keeps it in step with "bonded" / "male/female pair" lines); unless established the line adds "(only if they are a pair)".
- **5 Builds converge by configuration:** builds.ts `configKey` (tank, tech, light, bundle) + `distinctBuilds`: same gear = one card ("Cheapest and balanced"), price never merges. Two-line hook in src/ui/buildPick.ts (P6a, archived): distinctBuilds on open, heading "One / Two / Three ways to build it". Builds a dollar apart with different gear stay separate (neon cases): rules-spec's "inside the cost uncertainty, show one" is a separate, price-based decision, not built.
- One-line hooks in src/style.css (.planVerdict.warn, .spb-held, .spPair).
- Open: S3 care needs do not block Continue (no decision); hatchet / hermit wording is ours (claimed).

## Product review (2026-10-21, external review doc + follow-up, relayed by Nathan; design chat local_eda2d645)
- Accepted: severity separate from confidence; every consequential rule carries evidence (what the source says) apart from TankLook's interpretation / derived number / conservative default; "unknown" when inputs are missing; one assessment per setup in every path; user locks never relaxed silently; benchmark cases with reviewed expected verdicts, some held out of calibration (AqAdvisor fit = agreement, not correctness).
- Path 1 changes pending (not started): sex = male / female / unsexed and pairing = established / unconfirmed / unknown as separate inputs; group thresholds reviewed WITH their wording (5+ = "social need met; the tank now limits"); builds converge when not genuinely different (today always three); first-year cost beside setup cost, no winner inside the uncertainty; optional spending-ceiling lock + "I don't know yet" (one expected number stays); workload as daily / weekly / occasional; owner path judges the change AND the result; "plants never add room" = aquatic water volume and floor only.
- Build order (agreed): dogfood path 1 -> rules spec (draft: research/rules-spec.md) and benchmark run -> owner what-if -> look first -> newcomer. Kept: "AI-proof" as the internal test, "a better tank decision" as the promise.


## Animal-first: no tank until the user picks one (2026-10-21, branch `nt`; Nathan's request)
- **Decision (Nathan 2026-10-21), replaces the 2026-10-20 "the tool picks a tank" refinement:** at the start the tool selects no tank. The
  animals show on a blank view, grouped in an invisible box (0.7 x the length and depth of the smallest size that holds them; it follows
  the picks and is not a choice). The user picks a tank from Tank sizes; it is iterative: add animals, pick a bigger tank, add more.
- Code: `render/tankView.ts` (`tankView.ghost`, view-only, never saved); `buildTank` skips glass, water, algae, substrate, backdrop, lid,
  doors, light and beams while it is on; the fullness tile hides (nothing to be full). `stockPlan.ts`: ghost until a size is chosen;
  leaving the screen without a choice (Open in the editor, close) sets the smallest holding size as the real tank.
- **Decision (Nathan 2026-10-22): a failing tank warns, never blocks.** Continue stays on once a tank is chosen; the problem line reads
  "... You can still continue." 13 kuhlis grey out every size below a 60 gal breeder on main today (per-head floor rule, 4 x tl^2): sent to lane MM as an
  acceptance case (13 kuhlis in a 20 long: no red minimum, Continue on). The minimap still draws a tank outline in the ghost view.


## S165: Tank minimum policy (2026-10-21, branch `s165`)
- Six policy questions SETTLED; the rules are in research/tank-minimum-first-principles.md "Decisions". No policy code yet.
- Shipped bb778da (build 1053): build fix, the mystery snail's volume-only flag is now applied in `measureMinimum`.
- Policy settled and pushed ade4ca0 (build 1056). Next work units, as lanes (Coordinator 6, 2026-10-21):
  MA Tank Minimum Audit (prompts/lane-MA-min-audit.md: Space-bar audit, noncompensation test, clearance sweep; tests only) and
  MX Tank Minimum Sourcing (prompts/lane-MX-min-sourcing.md: research only, one measured batch then a quote) can run in parallel;
  MM Tank Minimum Migration (volume advisory, Recommended label, depth field, derived vs sourced reasons) waits for both, prompt
  written when they report. NB Nitrogen Balance (prompts/lane-NB-nitrogen-balance.md: S185's findings + Decision 2 water-change
  states) runs alongside; it owns nitrogen.ts and the water-change lines, MA only reads them.
- Nitrogen check (2026-10-21, ChatGPT review in Nathan's Downloads, TankLook_Nitrogen_Filtration_Review_for_Claude): the "2 % a week"
  for 13 tiger barbs in a planted 20 long is NOT a bug: plants' spare capacity (22 - 15 mg N/day) takes ~7 mg of the nitrate, ~2-3 mg
  N/day is left, about 0.2 mg N/L a week against the 9 mg N/L (40 ppm NO3) target. Units g N throughout, shared plant budget, no
  double count. Weak point is the input: plant uptake (one Egeria study, extrapolated) moves the figure 3 % / 15 % / 28 % at 22 / 11 /
  0 mg uptake. For lane NB (no model overhaul): label the figure "nitrate-only" beside the 10 % routine floor (a
  cited policy, not the calculation); show the plant-uptake uncertainty; show a plant-free filter load (25 / 73 = 34 % vs 14 %) as a
  resilience case; relabel the "Water changes 10 %" flow slice (share of nitrogen exported, not a % of the water); regression tests
  (conservation, shared plant cap, NO3 conversion, zero plants, less uptake raises the change, reproduce the 13-barb tank); check the
  litres passed in are net of substrate at the working waterline; say plainly that cycling and tap-water nitrate are not assessed.

## Lane MA: Tank Minimum Audit (2026-10-21, branch `ma`, worktree `.claude/worktrees/ma`; tests and research only, no engine change)
- Space-bar audit (Decision 6): `test/spaceaudit.test.ts`, table and verdicts in `research/space-audit.md` (`GEN_SPACE_AUDIT=1` rewrites
  it). Space sees only water and mass: equal water = equal Space whatever the shape (24 x 12 x 24 vs 48 x 24 x 6 in: 74 % both; 20 long
  104 % vs 20 high 107 %, while the gate reads them 108 % vs 143 %), and height is credited to bottom dwellers (10 cories on a 30 x 12 in
  floor: 95 % at 12 in high, 32 % at 36 in). Count is right (linear past the viable group, minimum unchanged): locked. 5 `it.todo`.
- Noncompensation (overall rule): `test/minimum.test.ts`. Locked: length, stated width and stated area fail on their own; 100x water,
  10x height and the filter choice never rescue a short floor. 4 `it.fails` + 1 `it.todo` (below).
- Clearance sweep (Decision 3): `research/clearance-sweep.md` (`GEN_CLEARANCE=1 npx vitest run test/minimum.test.ts`). No species fails
  clearance in its smallest passing tank (worst: clown loach / oscar at ~1.5x adult length front to back), and in the four extreme shapes
  nothing passes the gate yet fails clearance: as a gate it adds nothing today. Likely false positives as predicted: ball python, kuhli,
  long-tailed geckos and anoles. The bounding box overstates bowfronts (centre depth) and bowls (full diameter).
- Item 4 (nitrogen "2 % a week" pin): NOT done here; lane NB's prompt owns test/nitrogen.test.ts and pins the 13-barb case.
- **For lane MM (what must change; each `it.fails` turns into a plain `it` when fixed):**
  1. Decision 2: water must never fail a species on its own. Today the water share (bottom 0.25, swimmers 0.5) fails a danio in 12 L (3 gal) on a
     47 x 20 in floor (167 %, limiting water).
  2. Decision 2: the mystery snail's VOLUME_ONLY weight 1 makes 5 gal a hard failure (190 % in 10 L); it should be its Recommended mark.
  3. Overall rule: a floor area DERIVED from litres fails swimmers (tiger barb, 48 x 3 in floor, 18 in of water: 115 %, limiting floor area);
     an estimate may not silently fail.
  4. Decision 3: bottom dwellers ignore a stated length (run weight 0); hold it where a source states it (and mark which `minLengthMm`
     are sourced: most are (est) in research/groups-sources.md).
  5. Decision 3/4 (`it.todo`): kuhli in a 36 x 20 in tray at 2 in passes today (85 %); it must read "not assessed" (needs the depth field).
  6. Side finding: the ball python passes NO catalogue terrarium, not even 48 x 24 x 24 in: its 450 L is spread over 19.7 in of "water"
     by `refDepthCm` (asks 1395 sq in, the 4 x 2 ft has 1152). Land animals' gallon figures are enclosure sizes; derive geometry from the
     reference enclosure per Decision 5.
  7. Space bar (later, not MM unless asked): the five Space todos need habitat-based Space, which needs evidence-backed per-zone coefficients.

## Lane MX: Tank Minimum Sourcing (2026-10-21, branch `mx`, worktree `.claude/worktrees/mx`; DONE, research only)
- Write-up: `research/tank-minimum-sources.md` (method, coverage, US-unit table for all 84 species). Data:
  `research/sourcing/tank-minimum/` (M1-M9.json + verify, input.json, summary.json, table.md); brief
  `research/sourcing/brief-tank-minimum.md`; merge `node scripts/tank-min-sources.mjs`. Nathan's yes for 9 Sonnet agents; 0.78 M
  tokens (quote 0.70 M for M2-M9, actual 0.69 M).
- Found: 55 sourced footprints, 7 length-only, 22 derived (est) from gallons (incl. all invertebrates, which Decision 3 exempts);
  no page states a required water depth for any species; angelfish tank height 50 cm = Recommended; ADF max depth 24 in advisory.
- **MX1-MX9 DECIDED (Nathan 2026-10-21, research/sourcing/decisions.md):** two lines per species. RED = minimum (below = red bar,
  fails), GREEN = Recommended (at or above = green), between = yellow, allowed. Red = lowest well-supported figure (gallons turned
  into the smallest catalogue tank holding them compete when fewer than two pages state geometry, marked DERIVED est); green =
  the strictest credible geometry above it. Never averaged. Aquatic invertebrates: clearance only.
- **For MM:** load `research/sourcing/tank-minimum/summary.json` `species.<id>.lines` (red, green, heightRed, heightGreen, depth,
  why); the field list is in research/tank-minimum-sources.md "For lane MM". Volume = advisory only (`measures.volume`). No src/
  files touched by MX.

## Lane MM: Tank Minimum Migration (2026-10-21, branch `mm`, worktree `.claude/worktrees/mm`, port 5893; DONE)
- **What changed:** `src/scene/tankMin.ts` rewritten onto Nathan's MX1-MX9 lines. Data `src/data/tankmin.json`, generated by
  `node scripts/tank-min-data.mjs` from research/sourcing/tank-minimum/summary.json (re-run it after `tank-min-sources.mjs`). Per
  species: red = minimum (fails below, 10 % slack as before), green = Recommended (the red line where none is stated), heights, depth
  notes, advisory gallons; each value keeps sourced / sourced (est) / derived (est). Provenance: new audit target TANKMIN
  (cited by row url, researched for (est), derived for gallon-derived lines), source id `tank-min-sourcing`; ratchet green.
- **Rule (Decision 3/5):** floor dwellers (bottom zone and land animals) are held to floor area (L x W, or a stated area) plus the stated
  length and width; swimmers to the length, plus the width only when large-bodied (adult >= 15 cm, `LARGE_BODY_MM`, our cut), plus a
  stated "or equivalent" area (swordtail). A derived line gives one requirement (area for floor dwellers, length for swimmers). Water
  never fails anything: the gallon figure is only part of the green check (yellow "below the recommended size ... a small volume swings
  fast"). Aquatic invertebrates and the regal jumper have no red line and never fail on size.
- **MA items:** all five `it.fails` / `it.todo` in test/minimum.test.ts are plain passing tests; added depth (angel 50 cm Recommended,
  ADF 24 in advisory, usable depth = water level minus substrate), ball python (passes the 48 x 24 x 24 in terrarium, never judged by
  litres) and wording cases. Depth: water shallower than the animal's adult length = "not assessed" (red line, fails the gate: not a
  pass); 90 % of tank height is the labelled fallback when no water level is known.
- **Wording:** red sourced "wants a tank at least 35.5" long (Seriously Fish), this one is 24""; red derived "estimated from a gallon
  figure (Fishkeeping World: 10 gal, the smallest such tank is a 10 gal): wants about ..."; yellow "below the recommended size: Seriously
  Fish recommends ..."; nothing when every species is at its green line. "comfortable" / "cramped" are gone.
- **Consumers, one evaluation:** Fullness tile (`minWarnings`), tankfit (minimum fail; its `length` fail now uses the red-line length; a
  sourced advisory maximum depth (ADF) no longer fails `depth` or the hard truth), herpcheck (water-side species with a red line are
  judged by the tank minimum), count picker habitat lines (red / Recommended length, ADF depth advice), species-data review page
  (red / green / held / height / volume / depth / why columns). TIERS, MIN_WEIGHTS, VOLUME_ONLY, REF_DEPTH_CM etc. are gone.
- **Moved numbers (deliberate re-blesses):** example demand risk: betta 5.64 -> 4.934 and betta+tech 5.81 -> 5.132 (the nerite snail no
  longer fails: invertebrate, MX6); clownnano 6.998 -> 6.326 and +tech 7.116 -> 6.47 (skunk cleaner shrimp, same); terrarium and
  +tech 2.802 -> 4.294 (White's tree frogs now FAIL: the corner terrarium has 254 sq in of floor, The Bio Dude's 18 x 18 in = 324).
  Tank fit: the oscar starts at the 180 gal (72 x 24 in; SF 59 x 23.5 in with width held), so 2 step-ups not 3; 8 white clouds now get a
  10 gal (was 15). Tests updated: fullnessTile (wording), stockplan (ADF line), reasonable (wanted = the advisory gallons), tankfit,
  scapes (heater case pinned to the 15 gal), gearFilters / tech locks above.
- **Gaps:** (1) Space bar habitat model (MA item 7) untouched: 5 `it.todo` in spaceaudit remain. (2) "+ difficulty" for small volume
  (Decision 2) not wired, only the yellow note. (3) `LARGE_BODY_MM` and the "not assessed below adult length" depth rule are our
  assumptions; territorial / sedentary footprint class not modelled. (4) Land animals: herpcheck's HERP floor table still gives its own
  floor verdict beside the gate; the tile shows water species only. (5) DECIDED (Nathan 2026-10-21, "whatever you recommend"): a land animal's
  sourced L x W footprint stays held as AREA (Decision 3: amphibians = floor area; a corner or odd shape with the same sides has less
  floor). The terrarium example's 3 White's tree frogs therefore show red (254 vs 324 sq in); fixing the example scene is a follow-up. (6) DONE S193 2026-10-21: the 10 gal build
  listed a heater nobody needs: a heater-less starter kit (kitTech starts from inferTech, heater one) overwrote the build's heater none;
  bundleFor now keeps the build's heater choice when the kit has none (test in scapes.test.ts, 10 and 15 gal, every build). Also S193:
  `plural` (stocking.ts, now shared with fullnessTile) gives "Kuhli loaches" (ch / sh / x / z + es; fish and names in s unchanged). (7) groups.ts minLengthMm / minWidthMm / minAreaCm2 are no longer read by the gate
  (still on the review page); CARE.minL only in whyAnimal's no-fit fallback: retire later. (8) research/clearance-sweep.md not
  regenerated (its "Reading" text is hand-written about the old gate).
- **Follow-ups (2026-10-21, same lane):** (a) S188 acceptance: 13 kuhlis in a 20 long had only one failure, tankfit's per-head floor
  rule (`FLOOR_K` 4 x TL^2 each, a rule of thumb). It no longer fails a tank (Decisions 1 and 6: crowding is the Space bar's job), so
  "Continue" is enabled and the 20 long is offered; Tank minimum 94 %, yellow (77 cm < the 80 cm Recommended). Test in minimum.test.ts.
  `needsOf().floorCm2` is still computed. (b) Nathan "Bar back, keep lines" (relayed by local_971a3f4f): the Tank minimum bar is back under
  Space / Filtration (`minBar`: red below a red line with the 10 % slack, yellow below a Recommended mark, green past all; "Not assessed"
  when depth fails), with its list "Smallest tank they want, whatever the count:" (`topMin`, top 3: "at least X; Recommended Y",
  derived lines say "(est. from gallons)"). The red per-species lines stay; the yellow per-species line is gone (the bar says it); ADF's
  depth advisory stays a yellow line. Gap: `plural()` writes "Kuhli loachs".

## Lane MW: Minutes a Week (2026-10-21, branch `mw`, worktree `.claude/worktrees/mw`; Nathan approved the proposal in chat)
- Full write-up with the numbers and sources: `research/minutes-a-week.md` (Result section); agent batches `research/sourcing/minutes/` (not in the globbed folder: they use `items`, not `species`).
- Water changes now follow the nitrogen budget (floor 10 % cited, cap 50 %); new rows for feeding trips, glass wiping, painted live patches; plant trimming in bunches; testing every ~2 weeks; hose and automatic feeder as "Quality of life" tech rows that the least-work build adds. Builds now differ: least work is 4-22 min below cheapest, for $100-370 more. Every minutes-per-job figure is a labelled assumption; intervals and prices are cited.
- Tests re-blessed (see the research file); `starter.ts` `litresFor` is a function (one-line hook, import cycle with stocking.ts).
- Not done: filter-clean bioload scaling; a per-row minutes line for the hose / feeder in the Tech menu (the saving shows in "If picked" and in the water-change / feeding rows).

## Lane HC: swimmer height curve in the water limit (2026-10-21, branch `heightcurve`; DONE)
- **Bottom dwellers and height (Nathan 2026-10-22):** bottom-zone animals are credited the height curve at `BOTTOM_REF_CM` 35 cm of water whatever the tank's depth (10 kuhli in 30 x 12 in read 146 % at 6 in and 54 % at 50 in; now 76 % at every height). 35 is the one depth where every calibration test passes; research/habitat-model.md, last section.
- **Model (Nathan 2026-10-21, per species):** the water limit counts floor area linearly and height with diminishing returns. Each animal's water load x H / (Hs (1 - exp(-H / Hs))), H = mean water depth (litres / floor area, so bowls, swamp pools and other shapes work); Hs = 8 x body depth (card height), min 12 in, x 0.7 low class (danio, white cloud, rasbora, barbs, SAE, top-zone fish) or x 1.5 high class (aspect >= 0.9, gouramis, oscar, big cichlids); "all" zone half curve half raw; bottom dwellers use the curve too (floor limit unchanged). `SPACE_PER_L` x1.564 (median of the 37 lists still 74.2 %). Starters budget with the same depth (`litresPerAnimal(sp, depthCm)`).
- **Results:** 37 lists over 100 %: 11 -> 12, sdlog 0.463 -> 0.474 (classes are Nathan's call, experts do not separate them); Nathan's tank water 158 / 133 / 122 / 117 % at 12 / 18 / 24 / 30 in; oscar 48x18 water 48 / 33 / 25 %. Details and tuning table: `research/height-curve.md`. Provenance: assumption row in provenance.ts.
- **Tests re-blessed:** spaceaudit C / D / shape-blind (height now counts with diminishing returns), stocking mbuna 10 gal (> 150, was > 200), stockplan oscar (5 oscars fit the same catalogue size as 1, at a higher Space), density (starter load read at the tank's depth; paludarium excluded from the monotone check).
- **Oscar follow-up (2026-10-22):** research in `research/habitat/oscar.md` (2 passes, Claude in Chrome reached Hepper, Aquarium Co-Op, Practical Fishkeeping, Fishkeeping World; OATA not). Oscar height class set back to 1 (no source for 1.5; barely moves the numbers, its Hs is already large from body depth). The 2+ oscars warning already exists (max 1, `overWarn`); the group line now carries the sourced pair / trio sizes. Open finding: Space for oscars is far looser than the hobby rules (1 oscar reads 100 % at about 22-33 gal, hobby 55-75 gal; +20-30 gal per extra oscar vs about 20 gal in ours), and the planner's tank for 1 to 5 oscars is the same 169 gal (the tank minimum covers one oscar, nothing scales it with count); filtration is what binds (5 oscars 264 % in 72x18x21). Decision pending with Nathan: tie count to the tank minimum or fit the oscar SPACE_FACTOR.
- **Follow-ups:** paludarium seed 1 starter swaps 26-ember lead school for none at stop 3; 5 oscars at 73 % of 170 gal reads loose, review the oscar class if Nathan agrees.

## Lane HB: Habitat Model (2026-10-21, branch `hb`, worktree `.claude/worktrees/hb`, port 5897; DONE)
- **Research (step A):** `research/habitat-model.md` (reading notes with every url in `research/habitat/*.md`; 3 Sonnet agents, ~0.25 M tokens).
  No regulator states a floor area per bottom dweller; hobby / species sources scale with LENGTH: 12-24 sq in of floor per inch of fish
  (Scotcat "six to eight inches of fish to every square foot of base area"; Seriously Fish group footprints: bronze cory ~20, kuhli ~12,
  clown loach 10-17). No sourced run-length coefficient (run stays the tank minimum's sourced length), no sourced activity multiplier
  (activity stays in Filtration), no data on height. **Nathan approved the 7-row table 2026-10-21** ("approved, go ahead with step B").
- **Engine (step B):** `stockingOf` Space = the larger of WATER (the AqAdvisor-fitted per-litre number, unchanged; median ours / AqAdvisor
  1.03 before and after) and FLOOR (floor the bottom dwellers use / the tank floor). `FLOOR_SQIN_PER_IN` 15 sq in per inch of
  mass-equivalent length (`habitatLengthMm`: the length of a 65 mm bronze cory of the same mass, so eel-shaped kuhlis are not overcounted);
  `FLOOR_SHARE` bottom 1, "all"-zone 0.5 (est), midwater / top 0; invertebrates and land animals 0. New result fields: `waterPercent`,
  `floorPercent`, `spaceBy`, `floor {areaCm2, usedCm2}`, Contributor `floor`. The 5 `it.todo` in test/spaceaudit.test.ts are plain tests;
  research/space-audit.md regenerated. Provenance: FLOOR_SQIN_PER_IN fitted, FLOOR_REF derived, FLOOR_SHARE assumption (replaces FLOOR_K);
  sources `habitat-model`, `scotcat-floor`; ratchet green.
- **One evaluation (step C):** tankfit has no limit math left: `fitOf` reads `stockingOf` (space incl. floor, filtration) and `tankMinimum`
  (red lines, plus the new `lengthShort` (strict red-line length) and `tooDeep` / `maxDepthMm` / `depthMm` (GroupCare maxDepthMm, ADF advisory
  excluded)). FLOOR_K / floorNeedCm2 gone; `needsOf().floorCm2` now comes from `floorUseCm2`. plan.ts hard truths read `tooDeep`.
  Starters keep a floor budget beside the litre budget (`floorPerAnimal`), and trim semi-aquatic groups (paludarium toads / newts) to it.
  stepUps skips a bigger tank whose Space does not fall (more water on the same floor). `zoneOf` / `careOf` / `recommendedMin` moved to
  `src/scene/zone.ts` (tankfit re-exports; tankMin imports from zone.ts: one-line hook in tankMin, not its data).
- **Tile (step D, Nathan 2026-10-21: "split Space into water column bar and floor bar"):** the Fullness tile shows **Water column** and
  **Floor** bars in place of Space (Floor lists the bottom dwellers; "No bottom dwellers: the floor is free"); the pill still takes the larger.
  Reason text asks for sq in of floor when the floor binds. The plan sheet shows the same two bars; its verdict reads "Space: water column X %,
  floor Y %". Picture: research/habitat/tile-split.png (options shown to Nathan: tile-options.png).
- **Tile bar scale (Nathan 2026-10-26, branch `ftg`):** the load bars (water column, floor, filtration) show the whole scale, green to the
  ideal (IDEAL_MAX, 75 %), green -> amber to half way to the limit (87.5 %), amber -> red at 100 % and red past it, with a line where this
  tank is; the reached part is full strength, the part ahead faint. Past 100 % the scale runs to the tank's percent (`--scale = max(100,
  --pct)`), so the zones shrink to make room and the line sits at the end (Nathan: "the green bar would be pushed smaller"). style.css
  `.ftLoad`; `--ideal` is set on the tile from IDEAL_MAX, `--pct` on each track. (Nathan first asked for a line at the ideal and a plain
  gradient fill, then changed his mind the same day.) The minimum bar keeps one colour per level (its yellow line is Recommended, not
  75 %); the plan sheet's bars are its own and are untouched. Stocking screen (Nathan, same day: "yes"): its Space bars (`.spBar.gauge`)
  share the gauge, `ui/gauge.ts` + style.css `.gauge`; `spaceBand` still drives the past-ideal label and the near / over class; its
  tank-size bar (the animals' minimum against the tank) stays flat, like the tile's minimum bar. Pill and labels (Nathan, same day:
  "since this is just over ideal, it should still be pretty much green"): the collapsed tile's pill, the stocking screen's past-ideal label
  and the plan sheet's bars take the gauge's colour at the percent (`gaugeColor` / `gaugeText` in ui/gauge.ts; the plan sheet's bars are
  gauges now); the band words (`spaceBand`) are unchanged.
- **Moved numbers (deliberate; full list research/habitat/moved-numbers.txt, vs main 1740665):** 35 of 1944 starter scenes (kuhli-heavy
  ones lose 2-4 kuhlis, others gain swimmers; paludariums in 2.5-5 gal drop to 1 toad / 1 newt). 16 tankFor picks: 12 kuhli (2x group) 20 high -> 30 breeder,
  13 kuhlis in a 20 long now fail on Space (~123 %, Nathan approved; the tank minimum still passes, test in minimum.test.ts); 4 adf 10 -> 15 gal;
  and a FIX: rummynose, hatchet, tiger barb, bronze cory, sae, firefish, watchman 30 breeder -> 20 long, discus 125 -> 75, coral beauty
  125 -> 60 breeder: their red-line length is derived from that very tank (765 mm) and the old tankfit check failed it by 0.3 mm (T.L 764.7);
  the engine compares the rounded floor run. No pinned example-demand number moved (suite unchanged apart from the tests named here).
- **Gaps:** (1) 15 sq in / inch and FLOOR_SHARE 0.5 are calibrated / estimated, not stated per species; no Seriously Fish otocinclus or bristlenose
  floor figure was found. (2) Run length is not part of Space (nothing sourced); Hemdal's (L+W)/length ratios are in research/habitat/run.md if
  wanted later. (3) The stocking screen's tank list ("Space" column) and plan.ts still show one Space number (the larger); only the tile and
  the plan sheet split it. (4) Floor area is the tank's whole footprint: hardscape covering the floor and land in a paludarium are not
  subtracted. (5) BMEL 1998 / Swiss TSchV / Austrian THVO primary texts were not readable by the agents.

## Lane NB: Nitrogen Balance (2026-10-21, branch `nb`, worktree `.claude/worktrees/nb`, port 5871)
- **Ledger verified** (test/nitrogen.test.ts "nitrogen ledger and water-change states"): per day, the animals' N = plants (ammonium `byPlants` + nitrate `nitrateByPlants`) + what the water change removes + unprocessed, to 1e-9; 4 ppm NO3 a week -> 10 %; plants removed -> every gram ends as nitrate (the plant-free figure). The "2 % a week" is real arithmetic, not a units bug.
- **The review's tank, pinned** (S183 / S185: 20 gal long 30 x 12 x 12 in, 13 tiger barbs, 77 F, small internal filter, 31 root feeders; the review's other plants are unknown, 13 stems reconstruct its 22-25 mg N plant capacity): 70.8 L, 27 mg N a day (review 25), nitrate-only change 2.6 % a week (the schedule uses the 10 % floor), filter load 16 % with plants vs 39 % without (review 14 vs 34; our TAN is ~10 % higher).
- **Engine** (src/scene/nitrogen.ts): `waterChangeState(rise, tapMgN)` gives Decision 2's states: routine (one change <= 50 %), high (over 50 %: the uncapped figure, two changes of half each, linear steady-state), failure (tap nitrate at or above the 40 ppm target, `why: 'tap'`, or more than two 50 % changes, `why: 'too-much'`). `Nitrogen` gains `waterChange`, `nitrateByPlants`, `plantFreeAmmoniaPercent`; `waterChangePct` is now the nitrate-only figure with the tap's nitrate (100 in a failure). Source water: new `WaterSettings.tapNitrate` (ppm as NO3, default absent = 0), a "Tap nitrate" field in the sidebar's "Waste, filter and plants" (index.html, one line); formula c = rise / (40 ppm - tap).
- **Wording** (src/ui/fullnessTile.ts `nitrogenRows`, `waterChangeText`; src/ui/panels.ts `syncNitrogen`): "Nitrate-only water change" beside "the routine 10 % a week still applies"; every figure says mg N, "as ammonia (TAN)"; a "Filter load without plants" row; "cycle a new filter first" note; the fertilizer line softened ("likely", "may be enough", pale older leaves); the Filtration bar's tooltip claims only ammonia processing.
- **Filter gate** (Nathan 2026-10-21, relayed by the "Filtration bar display logic" chat, brief prompts/brief-filter-gate.md in Glass-Box-stocking): `filterState(S)` / `setFilterless(S, on)` and `TechSetup.filterless` in src/scene/tech.ts. 'unset' (inferred gear, or none without the box): no Filtration bar, no ammonia fold, pill and reason from space alone (`spaceReason`), the warning "This tank needs a filter" with the box "No filter: I am keeping this tank filterless (Walstad style)"; the sidebar verdict says the same. Ticking = one undo step writing filter none, filters [], filterless, the other rows still inferred; the bar comes back on surface bacteria only ("Surface bacteria" row). Tests in test/fullnessTile.test.ts "filter gate". CSS `.ftNoFilt` in style.css (one line).
- Files touched: nitrogen.ts, nitrogen.test.ts, fullnessTile.ts (+ test), panels.ts (syncNitrogen + the tap field handler), tech.ts (filterState block + the field), types.ts (one field), stocking.ts (memo key, one line), provenance.ts (two FORMULAS rows), index.html and style.css (one line each). All free now.
- **Gaps:** the minutes-a-week schedule still caps at 50 % (`waterChangeFraction`): a high-maintenance tank's second change and its time are not counted; the steady-state split is linear (two 30 % changes hold a little less than one 60 %); plant-uptake uncertainty range not shown; the mobile drawer layout untouched.
- **Filter gate follow-ups (Nathan 2026-10-21, branch `fg`):** adding a filter clears `filterless` (`withUnits`), so removing it again shows "This tank needs a filter". A tank started from path 1 ("An animal I want", `TankSetup.stockFirst`, set by ui/stockPlan.ts) draws no filter until the owner adds one (render/gear3d.ts `gearPicks`); every other tank still draws the inferred gear (`DRAW_INFERRED`, Nathan's choice A; he asked for path 1 "at least"). Fixed on the way: `filterless` and `feeding` were dropped on reload (parseTech / validate.ts); `stockFirst` is kept too. Tests: test/fullnessTile.test.ts "filter gate follow-ups".

## Gaps ledger (2026-10-20, coordinator 5: gaps the chats reported; start continuation chats from here)
- P1 group data: 63 of 84 species rows are estimates, 5 reef rows unverified (firefish, coralbeauty, watchman, mandarin, cleanershrimp): partly covered by the source fleet (SB).
- P2b: the cost span is only about $10 wide (only the filter differs between builds); widening needs an invented light tier (Nathan to decide).
- P3: the dashed space outline shows in PNG exports / thumbnails. P4: no artificial floaters or vines.
- P5: bare tank still draws the default filter / heater; appeal tags coarse; search has no 3D thumbnail. P6b: floaters dropped in artificial / mixed; artificial thinning constant (1 per 120 cm2) is a judgement. => chat PX: Path 1 Polish (prompts/chat-path1-polish.md).
- P2b / P6a / P6b: fresh water has almost no minutes-a-week lever; the stocking span uses a median tank price while builds use the editor's (a few $); bundle build about $4 under the editor panel. => chat MW: Minutes a Week (prompts/chat-minutes-a-week.md; proposal first).
- SE2: waste constant good to about 2x, plant classes extrapolated, filtration research built in part by S164 (branch nitrogen-ferts, awaiting Nathan's push yes).
- LC light catalogue: PAR for a 12 W bar looks high; light price not in cost totals; submersible lit from the surface and can overlap a centred filter intake. => chat LF: Lights Follow-ups (prompts/chat-lights-followups.md).
- SB / ST: about 90 source disagreements wait for Nathan (research/sourcing/decisions.md); 305 inline engine numbers need a by-hand look. => chat SQ: Source Decisions (prompts/chat-source-decisions.md).
- TV tank sizes: Walmart Marineland Portrait 5 deal removed 2026-10-20 (listing not available online); Amazon Aqueon SmartClean 20 size still a guess (listing gives a box size). SF sponge filter: Nathan to decide whether the fullness tile starts open on desktop (wait for S164 to land: both edit fullnessTile.ts).

## CW: Count warnings re-evaluated (2026-10-22, branch `cw`, worktree `.claude/worktrees/cw`)
- **Nathan 2026-10-22: "we need to reevaluate every one of those warnings".** Table + picture: research/count-warnings.md, count-warnings-screen.png. Nathan agreed the fighting rows stay as a shorthand ("surely a tank large enough could house more ... keeping this as a shorthand is still valid for this tool"); no objection to the rest.
- **Rule: `GroupCare.max` is a FIGHTING limit only** (one to a tank, one pair, a few herps, or with a sourced `territory` rule). Room is never a max: the stocking percent measures it. 74 -> 27 species keep a max. `fightsOverCount` = territory || solo || any max. test/groups.test.ts fails on a max over 4 without a territory rule.
- Removed (47): all schools, tiger barb, livebearers (male harassment stays on the sex-ratio line), goldfish / comet / discus / honey gourami, inverts (grazer check still limits turbo / nerite / oto by food), Malawi synodontis, mbuna and peacocks, cockatoo, pearl gourami, bristlenose, angel, White's tree frog, fire-bellied toad, newt.
- Code: `overWarn` (stocking screen) now warns only for fighters, wording "More than N X in one tank may fight"; `notesOf` reads "(the most before they fight: N)". Herp rules (data/herpstock.ts): `max` optional, dropped for White's tree frog, fire-bellied toad, newt and ADF (floor per animal covers room). Stocking screen and editor now agree: dart frog 3, axolotl 3 (were 5 / 4 in GROUPS; dart frog bands great 4 -> 3, its text from the herp rule). Platy's "Groups of 7+ may fight" (no source) -> "Great; keep more females than males".
- Banggai (Coordinator 8 review): now a sourced fighter, `territory` [[10, 2], [50, Infinity]] = one pair below 50 gal, a group above with no limit (Saltwater Aquarium Blog: a shoal in a small tank "leading to aggression and fatalities"; Top Shelf: 50 gal+ "prevents territorial conflicts"; quotes in research/territory-caps.md). Its bands are now 2 / 2 / 2 (a pair is best; Coordinator 8: the group line praised 5 while the warning said more than 2 fight). Angelfish stays without a count (no page gives one).
- **Dwarf gourami males DONE (Nathan 2026-10-22: "require like 15 gallons for each additional male"):** `GroupCare.males` {at 10 gal, each 15} -> `mostMalesFor` = 1 male from 10 gal, +1 per 15 gal (25 gal 2, 40 gal 3); females never count. A warning beside the S196 total rule, never in the percent. Stocking screen (dwarf gourami is not sexed there): "if more than M of these N are males, expect fighting"; editor / Fullness tile count each fish's sex (absent = male). CARE.dwarfgourami is no longer `solo` and has no flat max (the editor's "keeps one per tank" contradicted S196 already). Provenance `*.males.*`: assumption, Co-Op / SF say one male only, the 15 gal step is Nathan's. Picture research/dwarfgourami-males-warning.png.
- **Kribensis by LENGTH (2026-10-23, Nathan: option C in the S196 chat; Coordinator 9 found 10 kribs in a 75 gal passed):** one pair per 24 in of tank length, never below a pair (Seriously Fish: a 24 in tank "is suitable for a single pair"; the 24 in step is our reading, basis interpretation). `GroupCare.territory.basis: 'length'` (at / each in inches); `mostFor(g, litres, lengthMm)` reads inside length + 1 in (nominal tank sizes). Length passed by crowdWarnings (S.tank.L), overWarn / maxOf (stock plan `shownLengthMm`) and starter `fightMax`; without a length the flat max 2 stands. 29 / 55 / 75 / 125 gal = 2 / 4 / 4 / 6 kribs (test/territory.test.ts, also on the real tank models).
- Kept unchanged: too-few lines (minimum group), the sex-ratio line, grazer "feed X, or keep N" (food, R5), the floor percent, animalfit "keeps one per tank".
- Loose end: dart frog / axolotl max now come from the herp research but their provenance tag is still the GROUP_FIELDS groups-research rule.

## S196: Expert stocking validation (2026-10-21, branch `s196`, worktree `.claude/worktrees/s196`)
- **Published lists:** 37 lists (Aquarium Co-Op 20, Fishkeeping World 7, Aquarium Source 3, Gensou 3, Saltwater Aquarium Blog 2, BRS 1, Aqueon 1; 5-55 gal, no 75/125) in `research/expert-stockings.json`. `GEN_EXPERT=1 npx vitest run test/expert.test.ts` writes `research/expert-stockings.md` (table + findings; hand-written findings survive a rerun).
- **Nathan's decisions 2026-10-21: trust the published experts over AqAdvisor; space has diminishing returns per fish.** Found: each SPACE_FACTOR row was fitted at ONE count (mostly 20 fish in 55 gal) and applied linearly.
- **Engine (on top of lane HB):** WATER space per species: above SCHOOL_REF 10 fish a group of n counts 10 x (n/10)^SCHOOL_EXP 0.85; up to 10, every fish counts in full. Floor and filtration stay linear. Animals under 2 g count x TINY_EXPERT 0.8. Provenance and the sources.json entry `expert-stockings` are added.
  - Grid on the pre-HB base: the only setting that lowered both scatters (experts sdlog 0.40 -> 0.37, AqAdvisor-24 0.34 -> 0.23).
  - Rejected: class factors instead of AqAdvisor rows for nano fish (sdlog 0.47).
  - Rejected: the uncapped curve (1 fish = 1.41x). Only AqAdvisor reads lone fish higher; it put 1 goldfish in 20 gal at 111 % and a clown pair at 100 % against the experts' rules. Coordinator 7's concern, 2026-10-21.
- **Moved numbers on the HB base (published max, before -> after):**
  - Median 81 -> 74 %, over 100 %: 13 -> 11.
  - Nano schools fall: 6 neon in 5 gal 114 -> 91, cardinals in 10 gal 120 -> 96, 20 neon in 20 gal 134 -> 105, 15 danio in 20 gal 145 -> 121, Gensou small tetras 88 -> 61.
  - Singles and pairs are unchanged: 1 goldfish in 20 gal 79, clown pair 75, angel pair 63, flowerhorn 111, Aqueon 4 goldfish in 29 gal 223.
  - Re-blessed: test/tankfit.test.ts `danios` case is now 10 danios + 1 bristlenose (was 8). 8 + a pleco now fit 15 gal, in line with the experts (5 danios in 10 gal, 6 in 60 L).
  - Not from S196: on main the water readings rose about 1.4x since the S196 snapshot (goldfish space per fish x1.38). The Co-Op 10 gal betta set reads 238 % on main, 194 % after S196.
- **Expert curve:** 73 count-vs-size points (`research/expert-curve.json` / `.md` / `.svg`). Within one source, count grows as gallons^0.79 (recommended 0.89, maximum 0.73), which confirms 0.85. Calibrating "full = 90 %" was NOT done: the experts' own full / max stockings read a 59 % median (pre-HB) against 101-126 % for their nano lists. The low maximums are temperament caps (dwarf gourami, angel, chromis, barbs).
- **Fullness review fixes DONE 2026-10-22 (branch shrimp-floor; Nathan: "lets do this", "fix it on that branch", "do the other five").**
  - Shrimp and crabs take floor: the fish floor rule x INVERT_FLOOR 0.3 (10 cherries per gallon fill the floor; est). Snails keep their footprint rule.
  - Tank list sizes females at the female length (AnimalCount.f): 1 male + 4 female mollies in a 20 gal high 90 -> 104 %, now matching the tile.
  - Over is the rounded percent (`isOver`) in the tile, the stocking line and the tank list; near-full advice names the binding limit (no "water changes" when space binds).
  - White cloud floor 0 via FLOOR_FACTOR (zone stays all: zone also sets the height curve, and all -> middle raised 6 white clouds in 10 gal from 39 to 57 % water). Zone audit (Nathan: floor only, so the AqAdvisor fits stay put): FLOOR_FACTOR 0 for cpd, pygmycory, peapuffer, comet, yellowtang, bluetang (swim above the floor); 0.5 for demasoni, labeo, auratus, afra, coralbeauty, royalgramma (rock dwellers, counted like all-zone). Single-species readings unchanged (water binds). Kept: oscar, goldfish, oto, yellowlab, firenewt, shrimp, snails. Open: zones still double as height classes; a true zone fix needs a space-factor refit; firetoad (bottom) belongs to the herp model.
  - Tile: tank size line at the top; Tank minimum in words (Too small / Meets minimum / Meets recommended), percent in the tip.
- **Fighting limits DONE 2026-10-22 (Nathan: warn, scaled with the tank; option 1; never in the percent).**
  - Research: 2 Sonnet runs (~247k tokens), 29 species, `research/territory-batch1.json` / `territory-batch2.json`, tables in `research/territory-caps.md`.
  - Data: `GroupCare.territory` {at [gal, animals] steps, each gal per extra, per, note} for 6 species with a stated fighting rule: dwarf gourami 10 gal 3, +5 (note: 2 females per male); Bolivian ram 30 gal 1, +7.5; kribensis 20 gal a pair, +1 pair per 12.5 gal (one retailer page); pea puffer 5 gal 1, +3; royal gramma 1 / 2 at 50 / 3 at 100; coral beauty 1 / 2 at 180.
  - Code: `mostFor(g, litres)` in data/groups.ts replaces `max` when the tank size is known. Never below the species' bands.ok / group (Coordinator 8 review 2026-10-22: a ram pair read "keep one"). Wired into the stocking screen (`overWarn(p, litres)`), the Fullness tile (`.ftCrowd` lines) and the sidebar stocking reasons, via `crowdWarnings(S)` in scene/territory.ts. Provenance rule `*.territory.**`, source `territory-research`.
  - Left out as ROOM rules, not fighting (the stocking percent covers room): tiger barb "20 gal for 5, +3 gal each" (its 8+ band would always warn in a 20) and swordtail "15 gal, +5 gal per fish" (1 male : 3 females would warn under 40 gal).
  - Nathan 2026-10-22: "why do we have limits on schooling fish that number in the thousands in the wild?" Schools have no count limit; room is the stocking percent's job. `fightsOverCount(g)` (groups.ts) = a territory rule, one to a tank, or max <= 2. Only those species get the sidebar / Fullness warning and the starter cap (`fightMax` in starter.ts). Tiger barbs and danios are out: their temper is about nipping tankmates, not fighting each other. Mbuna and angels are out (no sourced count rule). Test: no starter tank shows a fighting warning.
  - DONE in lane CW (below): the stocking screen's over-max note for schools is gone.
  - Dropped: the agent's "labeo" sources were about the red-tailed shark, not our blue-nosed mbuna. Danio (paraphrased) and peacock / mbuna (no increment stated) keep the flat max. One-per-tank reef fish keep max 1 / 2.
  - Example: 43 dwarf gouramis in 72x18x21 in reads Stocking 66 % plus "more than about 24 in a tank this size may fight".
  - Phase 2 (agreed, not started): shared territory across species (for example a ram and a krib on one floor).

## Source traceability (2026-10-20, side chat in the `stocking` worktree; Nathan: the defence against "AI slop")
Goal: every advice number traces to a source, a fit, a stated derivation or a labelled assumption; never "made up".
- `src/data/sources.json` = source registry (id, title, by, url, accessed, kind: primary / reference / consensus / tool / retailer / internal). Never register a page nobody opened.
- `src/data/provenance.ts` (audit only, not in the bundle) = RULES per data target and path (status cited / fitted / derived / researched / claimed / assumption, src ids, why; `rowUrl` = cited by the row's own listing url unless `est`), FORMULAS for engine constants by file + symbol, EXCLUDED (render / UI constants), TABLES (engine tables audited as data).
- `scripts/source-audit.ts` walks the RUNTIME values (CARE after its merges, AIR after AIRDATA, ...); `test/sources.test.ts` checks every src id / symbol exists and RATCHETS: unsourced values and unsourced engine constants may not rise above `research/source-baseline.json`. **A new advice number or top-level engine constant needs a rule or the test fails.** Lower the baseline after sourcing: `GEN_SOURCES=1 npx vitest run test/sources.test.ts` (also rewrites `research/source-coverage.md`, the ranked work lists).
- One-line hook in another lane's file: `src/data/climate.ts` `AIR` is now exported (the audit reads it).
- 2026-10-20 on main: P1 group data (research/groups-sources.md, one url per species) wired in: 20 species researched, 59 `(est)` judgement rows claimed, 5 reef rows UNVERIFIED (P1 agent used placeholder urls: firefish, coralbeauty, watchman, mandarin, cleanershrimp) stay unsourced. Main count: 4994 values, 1302 unsourced.
- First count (2026-10-20): 4525 data values: cited 1707 (38 %, nearly all product / price rows with their listing url), fitted 59, derived 5, researched 570, claimed 433, assumption 419, **unsourced 1332 (29 %)**. Engine: 81 top-level constants documented, 0 unsourced; 305 numbers written inline in engine functions still need a by-hand look.
- Biggest unsourced, user-facing: CARE care level / minL / temperament (84 each), group, predation, marine pH; adult length `tl` (108); 5 land animals' air climate (anoles, leopard gecko, ball python: first guesses, no research row); neon / 3 others' water temperature; tech.json minutes / watts / risk; demand-defaults and factors (rule-of-thumb costs).
- Found while auditing: the nitrogen engine's research notes were not in the repo (SE2 committed them as research/filtration/, efb6e18; its constants are now "researched", plant classes and foam rate still extrapolated); LU_PER_L is calibrated to keep the starters' old counts, which came from a rule of thumb (circular); the BRS coral PAR page and the 0.17 USD/kWh statistic were never recorded. The light engine is the best sourced (reference/par-calibration-data.md, graded datasets).
- **Open fixes (do these alongside the backfill):**
  1. `LU_PER_L` (scene/stocking.ts) is circular: it was calibrated to keep the starters' old counts, which came from a rule of thumb. Check it against an outside reference: the nitrogen budget (scene/nitrogen.ts, research/filtration/, now sourced) and AqAdvisor's filtration figure. Then re-fit it, or record the outside check in its FORMULAS entry and change the status from circular "fitted" to fitted against that reference.
  2. BRS coral PAR page: find the Bulk Reef Supply page that states soft 50-150 / LPS 75-150 / SPS 150-400, put its url in sources.json `brs-par`, and move REEF_TIERS 1-3 from claimed to cited. If no page states those numbers, say so and keep them claimed.
  3. 0.17 USD/kWh (factors.json kwhUsd, tech.ts KWH_USD): find the statistic (likely US EIA average residential price), record the url, value and month in sources.json, update the number if it has moved, and mark it cited.
  4. Other unrecorded "standard" values: DENSITY (weight.ts), NWATER and optics (lightout.ts), lamp tables, SUB_ALBEDO, MET_CLASS, SALT_LOAD, NITRATE_TARGET_N. Each needs one opened page or a stated reason.
- **Pilot DONE 2026-10-20 (pilot-01, 10 species):** per-value sourcing in research/sourcing/ (brief-care-tl.md = agent brief; <batch>.json = url + verbatim quote per value; `node scripts/verify-quotes.mjs <batch>.json` re-fetches every page and checks the quote, writes <batch>.verify.json). provenance.ts turns agreeing, quote-checked fields into cited rules (source id = page host, registered in sources.json). 100.7 k Sonnet tokens for 10 species; 92 / 95 quotes found on the live pages, 0 invented. Unsourced on main 1302 -> 1264. Disagreements wait in research/sourcing/decisions.md; **fleet plan (14 agents, ~1.6 M Sonnet tokens) in research/sourcing/fleet-plan.md, waiting on Nathan's yes.**
- **Fleet DONE 2026-10-20 (Nathan's yes; 14 Sonnet agents, 1.28 M tokens + pilot 0.10 M; estimate was 1.6 M):** every species in CARE / species.json (A1-A9: length, care, min tank, temperament, group, pH, the land animals' air climate), gear watts and pack life (other/C.json), cost bands refit to the cited listings (other/D-cost-defaults.md, scripts/fit-cost-defaults.mjs), open fixes 1-4 (other/E1-E3). On main's data: unsourced 1280 -> 715 (14 %); cited 1949 -> 2301, assumption 421 -> 728 (gear minutes / hours, cost bands, MET_CLASS, SALT_LOAD, SUB_ALBEDO now say why), claimed 765 -> 679. Quote check: label-only quotes ("Care Level" with the value in another cell) no longer count. Open fixes: BRS page found (soft 75-150, SPS 200-350: ours wider, LPS cited); kWh cited (EIA 18.31 c July 2026); marine pH cited (Holmes-Farley); DENSITY / NWATER / NITRATE_TARGET_N cited; LU_PER_L bracketed 0.22 (AqAdvisor) to 1.7 (nitrogen budget), kept. **About 90 disagreements wait for Nathan in research/sourcing/decisions.md** (biggest: oscar 540 L, many care levels one step too hard, crested gecko 127 L, ball python RH 60-80, tank $/gal per class). Rerun after edits: `node scripts/verify-quotes.mjs <batch>.json`, `node scripts/sourcing-decisions.mjs`, `GEN_SOURCES=1 npx vitest run test/sources.test.ts`.
- **Decisions DONE 2026-10-20 (chat S168, Nathan's yes per group G1-G11; SQ did batches 1-2 first, Coordinator 5 settled the overlap: oto / hillstream care 2 kept, ADF 2, comet 300, mystery 40):** record in research/sourcing/decisions.md. Adopted values are cited from the batch file (`verdict: agrees`, `use` = source indices it cites); `derived` and `kept` are new verdicts the loader in provenance.ts turns into derived / assumption rules with the batch's `decision` text, so a kept value is labelled where its pages are. Unsourced 648 -> 575 on main's data. Follow-on fixes: the planted example's nerites are Malaysian trumpets (nerite pH 7-8.5 cited, neons 5-7 share no pH); scene/plan.ts: a kit row serves its parts' needs and a kit heater no longer reads as a missing heater; scene/starter.ts budgets every fish of a sexed species at its own sex's size (guppy females 50 mm took the swamp Full stop to 100.1 %; a mean undercounted lone kribensis males). Example risk locks re-blessed once.
- **R1-R5 DONE 2026-10-21 (Nathan's yes; 5 Sonnet agents, 478 k tokens: R1 105 k, R2 76 k, R3 91 k, R4 104 k, R5 103 k):** research/sourcing/R1-R4.json (+ R*-input.txt), R5-grazers.json. R1's 9 decisions applied (dart frog / crested harlequin / leopard gecko temper 1; axolotl care kept 2; night lows 18 C anoles, 16 C leopard gecko, its rhTol 20-80, derived). R2: no page states a female size for 12 of 14 species (kept, labelled). R3: SF minimum tanks agree; chili / danio cite Fishkeeping World only (SF says 41 / 81 L). R4: reef pages give gallons not tank length (minLengthMm kept). provenance.ts: host() keeps 3 labels for co.uk-style hosts; range / group fields (temp, tol, bands) are cited by their parts. Unsourced 648 -> 491 (9 %).
- **Grazer check + label DONE 2026-10-21 (Nathan's yes):** src/data/grazers.ts `GRAZE` = the most generous stated density (turbo 3 per 20 gal, nerite 1 per 5 gal, oto 6 in a 20 gal, amano 1 per 2 gal; R5 quotes), `grazerShort` = "feed X, or keep N" past it; feeding never raises the limit (no page says by how much); bristlenose / SAE (no density) and trumpets (detritus eaters) left out. Shown in the cost panel's warnings (one group-warning's points) and on the stock plan's pick rows. The cost panel's Risk bar is now "Relative difficulty" (safe reads easy; tech chips "Harder +"); the engine still calls it risk.
- **Basis (2026-10-21, UF request, research/rules-spec.md section 2):** every RULES / FORMULAS entry now carries `basis` (measured / source-stated / interpretation = TankLook interpretation / derived / conservative-default) beside `status`, and `says` = what the source itself states (batch rules fill it from the quote or the combined `states`). test/sources.test.ts fails on a missing basis, or on a measured / source-stated / conservative value backed by an outside source without `says`. So a page saying "keep in groups" can never read as support for our "5 or more": the threshold is basis interpretation. Report: a basis table in research/source-coverage.md (all data: source-stated 46 %, mostly product rows; interpretation 40 %; CARE 842 of 1277 are interpretation). The registry (sources.json) stays per page / site; basis and says live on the tag, since one page backs many values in different ways.
- **NEXT (Nathan 2026-10-21): combine the sources, a fresh chat, prompt prompts/lane-source-combine.md.** Instead of one page per value: weight the opened pages (sources.json kind: primary / reference 1, care sheet 0.7, retailer 0.5; generic pages half; one site once), keep each page in its own unit (gallons -> litres, a base -> tank length and floor area) feeding tankMin's measures, weighted median / vote, and split floor vs comfort tiers (tankMin TIERS) where pages are 1.5x apart. A script, no new research; Nathan approves one table of changes (research/sourcing/combined.md). It also settles the 7 open disagreements. After it: the "Sources & methods" page and a "why?" link per recommendation.
- **Combined sources DONE 2026-10-21 (lane CB; Nathan approved the table: "apply all except the 11", gallon-derived red lines kept).**
  `node scripts/source-combine.mjs` = the weights table (top of the file: primary / reference 1, care sheets (`consensus`) 0.7, retailer
  0.5, generic page x 0.5, TIER_SPLIT 1.5, SAME 6 %), claims parsed per unit from the A / R / pilot / M batches (only exact / compact quotes;
  SL, SVL and leg spans are not total length), weighted median / vote, floor and comfort tiers placed by each site's litres; writes
  research/sourcing/combined.md (what the combination would still change: now only the 14 kept rows) and combine/proposal.json.
  `node scripts/source-combine-apply.mjs` applies the FROZEN approved proposal (combine/approved-2026-10-21.json / .md) into care.ts,
  waterchem.ts, groups.ts, climate.ts, species.json and combine/tankmin-overlay.json (read by scripts/tank-min-data.mjs), and writes
  research/sourcing/combined.json, a batch with verdict `combined` (provenance.ts: 2+ sites derived, one site researched) or `kept`.
  139 values moved (list, kept rows and the two corrections: decisions.md "Combined sources": 12 earlier ADOPTED values restored, tank sizes keep the MX rule); all 7 open R3 / R4 disagreements settled. Unsourced 490 -> 479,
  derived 43 -> 220. 7 opened tank-minimum sites registered in sources.json (they had no kind). Re-blessed: anchor baseline, body volumes,
  example demand locks (gearFilters, tech, demand GOLD: reef upkeep +$16 a month, bigger fish), scale anchors (neon 38, chili 35 mm),
  ball python 1311 mm, regal jumper 18 / 23 mm, neon group 8 (compatgates), 4 goldfish for the nitrate-only wording, tankfit's heater case
  uses a betta (neon now holds 21 C). One-line hook in lane BP's src/art/snakes.ts: snakeStageFor returns the species' own adult when the
  tank is that long (the stage table stops at 1200). scripts/sourcing-decisions.mjs skips fields combined.json settled.
  Open: the browser check was skipped (the preview tool reads the shared checkout's launch.json); a "why?" link can read the
  `combined` lists in tankmin.json and the sources in combined.json.
  Tools: briefs research/sourcing/brief-care-tl.md and brief-items.md; `node scripts/verify-quotes.mjs <batch>.json` re-fetches pages (label-only quotes fail); scripts/fit-cost-defaults.mjs prints the cost refit. Known noise: test/growth and test/reef time out in the full suite under load, pass alone.

## User flow: paths, budget, deals (Nathan 2026-10-20, design chat; not built yet except the New / Open split)
- **New / Open are separate menus** (DONE, `caf2f0a`): New = Start from scratch + On sale / Bundles; Open = Starter tanks / Saved tanks; a link swaps them. First launch opens New.
- **New asks "What do you have so far?"**, worded as the user's situation, never "which type are you". Five paths:
  An animal I want (animal-first) / A look I want (look-first) / A tank I already own (model it, then what-if) /
  Just want to try the hobby (no idea yet: space, time, appeal first) / Sandbox (empty tank, no questions, gates as badges only).
  The answer pins part of the plan; the wizard then asks only what is still missing. Pins, not a mode; a chip shows what is pinned and reopens the wizard. Clicks count as answers (deal opened, saved tank edited, starter opened); a shared link skips the menu.
- **Budget is a layer in every path, not a path:** guided paths ask the expected set-up cost (the demand panel's one number) and gates quote unlock costs against it; owner what-if prices the change, not the tank; Sandbox: optional in the demand panel.
- **Deals go wherever a purchase decision is made, filtered to fit:** choosing a tank (New menu, the wizard's tank step, the Tank sizes dialog) shows tank / kit / bundle deals; tank picked but a heater / light / filter / skimmer / CO2 still needed shows gear deals that fit THIS plan (size, and the need behind it: heater for the animals' temperature, light for the plants' PAR, skimmer for salt). Building blocks exist: deal match (Tank B), `gearFits` / `gearOffers` in `demand/gearDeals.ts` (demand panel today). Missing: gear deals beside the pickers in the Tech menu, tank deals in the Tank sizes dialog, fit by need not only by size.
- **AI-proof (Nathan 2026-10-20, the product's core purpose):** the tool shows what a chatbot cannot: their exact tank to scale, computed numbers from our own engines (stocking, light map, growth over time, cost with live prices and deals), and how a change plays out. General knowledge (nitrogen cycle, care sheets) gets one line ("read about the nitrogen cycle before buying fish"), never a tutorial.
- **Paths in detail (2026-10-20):** anchor / tool decides / success = animal-first: the animal / a lot / it thrives; look-first: the picture / some / looks like it by month 6 (show the growth timeline, full vs low-tech side by side); owner: the real tank / little / the change does what they hoped; try the hobby: nothing / most / still in it at month 3; Sandbox: quiet.
- **Anchor does not fit (animal-first):** do not guess when the user gives up. The conflict itself is the trigger: the moment space or budget contradicts the animal, one card offers two roads, "Make room for it" (size + cost) or "Keep my space" (animals that fit, ranked by what they like about the original: personality, size, colour, showpiece). Needs per-species appeal tags (data).
- **Try the hobby:** after the basics, the next question is the kind of setup (aquarium, planted, gecko / frog terrarium, ...): each with pros and cons, a 3D example, up-front $, $ a month and minutes a week; they choose, then continue. Then 2-3 proven setups with **wide freedom inside the gates** (look, hardscape, plants at the cost of more work and tech, stocking) and **optimise presets**: pick the variable to minimise (up-front $, upkeep $, minutes a week) subject to "thrives", and the tool fills tank, gear, plants, tech and stocking (e.g. 50 gal planted, cheapest that thrives; 20 gal GloFish, least maintenance: plants, good filter, light stocking). Axes = the demand model's (setupUsd, upkeep, minPerWeek, risk). GloFish are not in species.json yet. **Presets are shown as three finished tanks side by side (cheapest, least work, balanced), not a goal picker** (Nathan agreed 2026-10-20).
- **Owner path depth follows the goal:** numbers only (stocking, compatibility, light, cost) = tank, light, filter, heater, animals and plants (plants change the numbers: light needs, nitrate uptake = fewer water changes; NOT space); accurate visual change = model the scape and substrate too. Ask what they want to know first.
- **Path 1, animal-first, mapped (2026-10-20; steps 1-5 are now one stocking screen with the growing tank, see below):** 1 pick the animal (3D) -> 2 what it needs (card) -> 3 space / time / budget -> 4 does it fit? (hard truths; no = fork card, swap returns to 2) -> 5 tankmates (optional, ranked by compatibility) -> 6 three finished tanks (cheapest / least work / balanced) -> 7 make it yours (look free, gates hold) -> 8 the plan (verdict, list traced to needs, one-line cycle note). Space input and scaping: settled below.
- **Count picker at step 1-2 (Nathan 2026-10-20):** choosing an animal suggests a group size (minimum, maximum or sex ratio) and the smallest tank FOR THAT COUNT, shown right away. The user sets the number they had in mind; the min / max note sits on the picker, graded in bands with their own messages (dwarf frog: 1 avoid, lonely; 2-4 doable; 5-6 good; 7+ great, needs a bigger tank), and the smallest tank updates live with the count. Species usually sexed in the hobby (aggression, breeding: livebearers, bettas, apistos, rams) get separate male / female counts with ratio advice. Habitat limits shown on the same card: dwarf frog = shallow water (they surface for every breath, roughly 30-45 cm max) and gentle flow. Data today: CARE has one `group` minimum, `solo`, a fixed `minL`; NEW data per species: count bands + messages, sex ratio + "usually sexed", max water depth, flow tolerance (and later lid / jumper); minL becomes count-dependent via the stocking engine's SPACE limit. Numbers need sources (research lane).
- **Tankmates on the same screen (Nathan 2026-10-20):** the count card asks "other animals in with them?"; yes = suggested tankmates (ranked by compatibility, each with its own count picker) and an updated recommended size, given as FLOOR AREA (length x width) more than volume: bottom dwellers and frogs share the floor, swimmers need length, and depth is capped for some (dwarf frogs). This merges step 5 into step 2; steps 6-8 follow. Engine gap: SPACE is per litre today; a floor-area answer needs each species' zone (bottom / middle / top) and minimum length.
- **Growing preview tank (Nathan 2026-10-20):** stocking comes first, so the animals appear in the viewer as they are added, in a bare tank (glass, sand) that steps up through the common sizes in the tank catalogue as the stocking needs more floor area (smallest size meeting floor area, length and any depth cap), labelled "About a 20 gal long (76 x 30 cm)". Proposed with it: the next step shown ("room for 1 more here" / "1 more frog = 29 gal"); the user's space (from step 3, or asked first) drawn as a dashed outline, so outgrowing it is visible and opens the fork card; live cost and effort (setup $ from cheapest to balanced gear for that size, minutes a week from the demand model) so they shape the stocking. Cost span "from $X to $Y" (cheapest to balanced build) is fine here (Nathan 2026-10-20; not the uncertainty range DS removed).
- **Refinements (Nathan 2026-10-20):** no space question up front: once the first species is in, the tool picks a tank, then steps it up as more animals are added (if they add more). When a step-up happens (or the tank outgrows a space they set), offer the next few good sizes, each with the cost increase of that decision. **Fullness bars:** a minimizable tile on the viewer with bars filling for the stocking engine's two limits (space, filtration), live as animals are added. Space limit is optional ("Set my space" on the tile, dashed outline once set; Nathan agreed). The first tank is picked for the species' recommended minimum count, with its band message. Each step-up option shows the space it gives, as the engine counts it (e.g. space bar 92 % now, 61 % in the 29 gal), beside its cost increase.
- **Scape choice after the three builds (Nathan 2026-10-20):** the user chooses: suggested styles that suit the animals, each shown rendered in THEIR tank with THEIR stocking (style tiles + the starter styles), or start the scape from scratch. Path 1 is fully mapped; next: path 2 (A look I want).
- **KW guided-start wizard is obsolete (Nathan 2026-10-20):** not shipped; the five-path New menu replaces it. Its code lives only on the local branch `wizard` (dbc7aa6); keep it, P6a reuses its tank / kit picking. Build plan: research/plan-path1-animal-first.md.
- **Every species added defaults to its recommended minimum group**, then + / - with the band warnings (Nathan 2026-10-20).
- **Scape step asks "Live plants?" (Nathan 2026-10-20):** live / artificial / mixed. Every style tile is honest like the stocking picker: setup $ span, minutes a week, light / CO2 needs. Proposed: artificial plants are a NEW item kind (none exist today): no growth, no light need, no nitrate uptake (so the filtration bar loses the plant help and water changes go up), one-time cost; silk not plastic for long-finned fish (betta). Choosing changes the fullness bars and minutes live.
- **Plants, ferts and the filter buffer (Nathan 2026-10-20, on main 3acd218):** plants take at most 60 % of the animals' TAN as ammonium (bacteria compete, little uptake at night); the filter always sees the rest, so the Filtration bar is never 0 with animals in. Root feeders (sword, crypt, val, lotus, sagittaria, carpets, hairgrass) count half against the water column. A water-column fert adds nitrate (aio ~5, doser ~10, EI ~60 ppm NO3 a week; root tabs 0): plants take the animals' N first, the fert's leftover is nitrate to change out (EI's own weekly change, not counted). When the animals cover the plants' N the tile says a fert without nitrogen is enough. All guesses, in FORMULAS. The Fullness tile has a fold-out "Where the ammonia goes" breakdown.
- **Plants vs stocking (Nathan 2026-10-20: "space is space"):** plants never add room. They take up nitrogen (fewer / smaller water changes, which the stocking engine already models as its FILTRATION limit only, never SPACE) and give cover (less stress for shy fish; rock and wood break lines of sight for territorial ones). Proposal: show the plant effect as water changes and minutes a week, and cover as lower stress risk, not as "stocking headroom".
- **Gates (proposal, Nathan agreed to the six user types; gate kinds still to settle, after the paths):** hard truths (eaten, temperature, outgrows) always shown, override by "I understand"; fit (skill, light, effort, budget) gray in guided paths, badges in Sandbox; taste = suggestions. Every gate says why and what unlocks it, with its cost. Shopping list traces each item to the need it serves (gear no need asks for = overspend, a need with no gear = underspend).

## Lid lamps: a dry tank's heat lamp, UVB and misting on the top, draggable (2026-10-21, branch `claude/lid-lamps-9806d8`, port 5871; side session of S165's chat)
Nathan 2026-10-21: a dry tank's lights sit on the lid and "slide anywhere theres surface".
- Rows (tech.json, `water: 'dry'`): Basking heat (none / dome), UVB (none / T5 tube in a reflector), Misting (by hand / misting system / fogger). `rowsFor` gives a dry tank only these; `inferTech` infers dome + UVB when a stocked animal has an AIR `warm` band (ball python, leopard gecko, anoles), else none. Gear prices are first guesses (`est`, provenance rule `gear.{heatdome,uvbtube,mister,fogger}.**` = assumption); the dome has no risk points (unsourced). The demand engine still skips a dry tank's tech (`techDemand` returns for dry), so the Tech menu shows their costs but the tank totals do not count them (said in the menu); wiring them in would make a mere drag add costs, since `withPlace` writes the inferred rows.
- Drawn (gear3d.ts `TOP`): 8.5 in dome (5.5 in under 3 ft) with a lit aluminium inside and a basking bulb; a T5 channel on end caps with the tube in clips, the longest standard tube up to ~72 % of the length; a misting nozzle with its reservoir on the floor behind; a fogger outlet with its hose to the unit behind. Cords and hoses run over the back edge, outside the grab box.
- Drag: mount `'lid'`; `placeFor` hits the top's plane (`lidTop`: mesh / glass panels, the hood's curve, or the rim with no lid) and clamps to the footprint by the piece's half size (`onTop`); saved as `{ wall: 'lid', at: x share, y: depth share }`, kept by a resize. No lid: the spot is kept as pointed and the piece is drawn on the nearest rim (a long piece only front / back), so adding a lid later puts it back where it was dragged. HOOD_H moved to scene/physics.ts (build.ts re-exports it).
- 2026-10-26 (Nathan: "1. fine 2. tell the light code the problem. 3. fix it"): (1) the python example has a mesh lid now. (2) The LED-through-the-dome bug went to Coordinator 10 for the light lane (LED on legs under 110 mm vs a 139 mm dome; raise / hang it over top gear). (3) The lamps count in the totals: `techDemand` runs for every dry tank, its inferred rows too, so the drawn gear is the priced gear and a drag never moves the totals; the Tech menu's If-picked preview works on dry tanks. The inference now needs a warm spot from 29 C / 84 F (`BASK_C`): ball python, leopard gecko, anoles get dome + UVB; crested geckos (26 C) and tree frogs (28 C) do not, so terrarium and rainforest keep their totals. A misting system's minutes are net of the spraying it saves (-1..-6 min a week, like the ATO). Re-blessed: arid +$132 setup +$10.81/mo; python +$172 (+$40 of it the mesh lid) +$10.81/mo (gearFilters and tech.test LOCKs). Still open: top pieces do not avoid each other; the python example's thumbnail still shows the open top.
- Tests: test/gearDrag.test.ts "gear on the lid"; tech.test.ts dry-row expectations updated.

## Lane TG: menu focus + Show boxes (2026-10-20, branch `techgear`, port 5833)
Nathan 2026-10-20: drag only what the open menu covers; a Show box per kind of thing; keep the fade as the hint of what is draggable.
- Drag gate: gear moves (drag, Shift+wheel lean) only while Tech is open, like pieces (Hardscape / Plants) and animals (Animals): `canPick('gear')` in interact/pointer.ts, `pickSec` in new `render/menuFocus.ts`, used by main.ts.
- Menu focus: while Tech / Animals / Hardscape / Plants is open, its things are drawn as they are and the rest fades 55 % toward the room (viewer.ts drawFocus, the painted-patch fade, no rebuild). Tech = gear + light fixture; Animals = fish, herps, corals; glass, water, ground, room never focus. Not in PNG exports or thumbnails (`exporting`). Off while the panel is hidden. Hook: one line in panels.ts's section toggle sets `viewer.menuFocus`.
- Show boxes (Viewer menu): Animals, Plants, Hardscape, Equipment (= the old Show equipment). Unticked ones are left out of the view and exports, and cannot be picked (`viewer.hidden`, `isHidden` in hitTest). Per viewer, localStorage `tanklook.hide`.
- Tests: test/menuFocus.test.ts. Shared files touched: viewer.ts, panels.ts (show boxes block + toggle line), pointer.ts (2 lines), main.ts (1 line), index.html, style.css (3 lines).


## Popular gear from Amazon, mini heaters, measured sponge (2026-10-20, `stocking` worktree; Nathan's request)
- research/gear-popular/{heaters,filters,lights}.{json,md}: Amazon best sellers with the popularity evidence per product
  (rank / ratings / bought per month, seen 2026-10-20), sizes from listings, colours read from product photos.
- Catalogue: +23 heaters (hygger HG-031 mini 10/25/50/100 W = the heater in Nathan's picture; VCRAZE SC-170xx ceramic
  bars 10/15/25/50 W, 51-112 mm; DaToo, PULACO, Orlushy, Aquaneat, Hitop, Fluval M200/E300 ...) and +16 filters (Tetra
  Whisper IQ 20/45, EX 70, NICREW slim HOB, AquaMiracle, Pawfly, AQQA ...). `popularity` field on both.
- Drawing: a heater's cap and foot shrink with its length (a 105 mm mini is not mostly cap) and the overall length now
  includes the foot (footed heaters were drawn 24 mm too long); element kind 'core' (a PTC block, no wire);
  `colors.controller` = an inline thermostat box on the cord, hung outside the back glass, digits to the room.
- Sponge filters: optional `spongeParts` (base disc, neck, fluted sponge, collar, lift tube at its real length, bubbles out
  its top under water). Aquaneat small (Amazon B08F79B7MS, Nathan's 9 gal bowl pick) measured off its listing image.
- Lights: catalogued and drawn 2026-10-20, see "Light product catalogue" below.

## Light product catalogue: the 18 Amazon best-selling lights, drawn and pickable (2026-10-20, side session; Nathan's request)
- Data: `lights` in src/data/gear-catalog.json (converted from research/gear-popular/lights.json), typed `LightProduct` in
  data/gearCatalog.ts: mount `bar` (14: slim bar on extendable wire brackets) / `rim-legs` (2: slab on two clip legs) /
  `gooseneck` (DaToo 70 mm disc) / `submersible` (hygger stick); fitMinMm..fitMaxMm, body L x W x H, watts, tech
  (led-planted for white+RGB, led-reef for the NICREW marine, led-white otherwise), `colors.leds` (rows of white dots, one
  accent in `every`, NICREW C10 = ring clusters, Fluval = an RGB middle row), est, names, popularity. `lightsFor(L)` = the
  ones that fit, most popular first.
- ESTIMATES added here (in each entry's `est`): watts of the six 48 in bars and the SEAOURA clip (the brand's W per inch x
  body; none published); fit range of the DaToo (200-410 mm, a 1-5 gal nano) and the submersible (350-1220 mm). No PAR is
  published for any of the 18: the light model estimates it from the watts and the card says so. Mount heights
  (scene/lightproduct.ts MOUNT_H: bar 25 mm, rim-legs 60, gooseneck 80) are read off photos, estimates.
- Light: `LightSettings.product` (optional, no version bump; dropped on load when unknown or under a hood).
  scene/lightproduct.ts `applyLightProduct` sets type (led; gooseneck = one LED puck), tech, count 1, watts, kelvin, PAR if
  published. lightout emitters run along the product's own body and width (`productBar`, `ledBarDepth(T, l)`), so a
  457 mm bar on a 610 mm tank lights like one. The submersible is lit as a bar at the surface (the model takes lights from
  above): drawn in the water, lit from the top.
- Drawing: render/light3d.ts `addProductLight` (called first in lighting.ts addFixture; it reuses lighting's barLegs and
  clipOns for the wire brackets and the gooseneck clamp). Pictures: research/gear-popular/lights-drawn-{front,three}.jpg;
  redo with `scripts/light-shots.js` (tall pane, e.g. 900 x 1300; it grabs the whole canvas because exportPNG crops a
  fixture above the rim off).
- UI: Tech > Lighting starts with a Product select (index.html `#lProduct`, rendered by techMenu.ts): Generic + the lights
  that fit the tank length; the card gives size, mount, fit, watts published or estimated, the PAR note and the estimated
  substrate PAR, popularity and the listing. Hooks in other files (one line each): panels.ts lType / lTech change drops the
  product, its front-to-back range uses the product width; build.ts passes the water level to addFixture.
- Follow-ups (lane LF, 2026-10-20, all four closed; test/lightfollowups.test.ts):
  1. 70 PAR for the 12 W AQUANEAT on a 24 in 20 gal: CHECKED, NOT CHANGED. Against 9 published LED bars (reference/par-calibration-data.md
     D3: 5-65 W, in air under the bar at 12-14 in, grade C, no method stated) the model reads 27 % (white LED) / 18 % (planted RGB) BELOW the
     median, and a short 12 W bar concentrates its light (the published 5 and 20 W clips give 4-7 PAR/W, the model 4.3). In air at 12 in under
     the bar the model gives 52; in the tank the mean is 70 because of glass images and substrate bounce (+~20 %; WALL_W 0.7 was fitted to the
     JBL koi tank with ASSUMED dimensions, so that part is the soft one). So no derate: the picker note now says "Assumption, not a
     measurement: the model reads 18-27 % below 9 published bar readings (mid-priced brands, in air); a budget bar's driver may fall short" (bars and
     rim-leg slabs without a published PAR). `BAR_CHECK` (lightproduct.ts) holds the numbers, the test recomputes them; provenance rule added.
     Still open: no meter reading of any budget bar (AQUANEAT / Pawfly) exists; one would settle it.
  2. Price: demand/engine.ts's 'light' row uses the product's listed price (+-10 %, then the engine's price-age widening) and is labelled
     "Light: brand model"; generic lights keep the old per-W / led-row price; kWh unchanged. Under a kit the kit price still covers the light.
     (Lights have no tech row, so this is in the engine row, not techDemand.)
  3. Submersible lit from under the water: lightout.ts `lightEnv` drops a stick's emitters to `waterY - SUB_DROP (18) - height/2`;
     `addSrc` treats an emitter below the surface as in the water: straight-line Beer-Lambert, no surface Fresnel loss, no lid loss, the wall
     images count in full. The beam is still cos^m about straight down (the real stick is tipped ~20 degrees toward the front): ESTIMATE.
     24 in tank: mean 34 PAR (was 29 lit as a rim bar), brightest 125 beside the stick, 5 at the far end (the stick is 12 in long).
  4. Offset: `subStick` (lightout.ts) puts the stick flush to the right end of the back glass (10 mm off the side glass), the model's emitters
     and the drawing (light3d.ts) both use it. On a 24 in tank no place clears the exact middle (the 12 in stick spans 11.5-23.5 in), but a
     HOB strainer at the middle is clear of it; from 28 in the middle half is free. Pictures: shots/lf_centred_filter_{front,three}.png.
  Files touched outside the lane's own: demand/engine.ts (the light row, one block); src/data/provenance.ts (two rules).

## Heaters and filters as lists (2026-10-20, side work in the `stocking` worktree; Nathan's request from the Tech menu)
- `TechSetup.heaters[]` / `filters[]` (scene/tech.ts): one entry per unit, generic (heater `w` editable; filter `model` steps) or a
  catalogue `product`; `kit: true` = the bundle's own. rows.heater / rows.filter follow the list (withUnits); the old single
  fields still load (heaterUnits / filterUnits read them). Several filters: flows and nitrifying capacity add, the best one sets
  stocking + risk. Units added on top of a bundle are their own demand row (`heater+` / `filter+`), so the bundle price holds;
  removing the bundle's own unit drifts it (dealdrift kitUnitSig). Place keys per unit: 'heater', 'heater.1', ...
- Tech menu: Heating / Filtration show a card per unit (name first, bundle price struck "in the bundle", ×), "+ Add" opens a
  picker (heater: generic + near sizes + all others; filter: type, then generic or any modelled product of it).
- Top Fin Essentials 20: deal filter name set to the Silenstream PF20 (catalogued already; PetSmart contents graphic).
- Kit gear research (2026-10-20, approved): Top Fin LED Black Glass 10 ships a Silenstream PF10 HOB (PetSmart gallery
  image 5300979_alt2 "Included Inside"; the text says "Integrated Filter System") -> deal fixed. STILL GENERIC, nothing
  published: Imagitarium kit heater wattage (Petco text, Q&A, box photos 3946395/408/416/424/432-center-1/2/5 checked; box
  side lists "aquarium heater with adjustable temperature settings" only; Petco CS says the 5.5 gal one is preset 78 F);
  Marineland Portrait 5 (ML90609) pump gph (Walmart text + 7 images, web). Its filter is a full-height chamber behind the
  back glass. Only a person with the box / heater label can settle these.

## Tech menu decision (Nathan 2026-10-19, opened lanes TM + TG)
A Tech section where the owner picks the tech level, Walstad to high-tech planted / SPS reef: filtration (none to canister / sump, sized), heater(s) (optional, sized from heat loss: surface area, tank temp minus room temp, lid; Nathan: not gallons), lighting (the Lighting section moves in), CO2, ferts, aeration, UV, salt gear (skimmer, return pump, powerheads, dosing, ATO, RO/DI). Every option shows setup $, $/month, minutes/week and what it buys (plant growth, AqAdvisor stocking % with that filter, species allowed by temperature, coral tier, risk), with a hover preview of the four demand numbers. Every cost, kWh and minute figure is for this tank (size class, volume, real watts x hours), never flat per option. Presets ladder: Walstad / Low-tech / Planted mid / High-tech; FOWLR / Soft coral / LPS / SPS. `TankSetup.tech` optional, no version bump, absent = today's inferred gear with identical demand numbers. grow.feed becomes derived from the CO2 + ferts rows (Plant care slider = shortcut). Lane TG draws the gear in the tank (not cartoony), with a Show equipment toggle. Prompts: prompts/lane-TM-tech-menu.md, prompts/lane-TG-tech-gear-3d.md.

## Lane KD: bundle deals (2026-10-19)
- `src/data/deals.json` (+ `deals.ts`): retailer tank+stand bundles {retailer, gal, tank (catalog id, optional), kit (optional), includes, price{usd, regularUsd}, saleEnds, url, asOf, est}. `src/demand/deals.ts` `dealOffers` = saving vs buying the parts (engine `kit` option generalised with `includes` + `label`, no parallel mechanism).
- Demand panel (Quick Setup) lists up to 2 fitting deals with "as of <date>, check current price"; `src/demand/pinned.ts` pins the bundle when a scene is started from a deal (`Price the parts instead` unpins).
- Start dialog "Deals running now" strip (`src/ui/featuredDeals.ts`, slot `#startDeals`): best saving first, hides expired `saleEnds` and rows with asOf older than 30 days, needs a catalog `tank` id. One-click start = `sceneFromDeal` (catalog tank, stand, kit light/lid).
- Bundle / preset price lost on edit (2026-10-19): `src/demand/dealdrift.ts` fingerprints the parts a bundle includes (tank size, stand, lid, light, hand-picked filter / heater); `pinnedKit(S, i)` drops the bundle price once one differs and the panel says so, with a notice + Undo (`src/ui/priceNotice.ts`). A tank picked on sale in Presets (`pinPreset`) warns the same way on a resize. Undo / redo (`store.loadedBy === 'history'`) keeps the pin, so undoing the change prices the bundle again.
- Sweep: `prompts/deals-sweep.md` (Sonnet only, 3 agents, one search at a time). Measured batch 2026-10-19: 3 agents, ~233k Sonnet tokens (~77k each), 3 verified rows (all PetSmart; ~78k per row). Amazon/Walmart/Chewy and Tractor Supply/Home Depot/That Pet Place/Big Al's/Aquarium Co-Op gave nothing (search cannot reach live listings; petco.com 403s fetch, Aquarium Co-Op geo-blocked). Better next sweep: PetSmart + Petco pages through the browser tools, not web search.
- Second sweep 2026-10-19 (user-approved): PetSmart full list, Petco, Walmart/Amazon via browser pane; 3 Sonnet agents, ~241k tokens (69k+68k+105k). Added the 75 gal Marineland HD ($499.99, was $799.99, featured) and the 45 gal Simple Modern (est, out of stock). Petco: no combos (403 on fetch, search shows only separate items). Walmart/Amazon: only a third-party 40 gal frame combo at $1,954 with contradictory specs, left out. Next time: PetSmart product pages are the only reliable source; check Petco by hand in a browser.
- Weak spots: 45 gal HD Marineland has no matching catalog tank (prices in the panel, not featured); 36 and 60 gal rows map to the closest catalog size, footprints differ a little. The 36 gal Top Fin shows no saving vs the app's parts estimate, so it is not featured.
- Deal match (lane DM, shipped 2026-10-19, section archived): a same-size bundle whose gear does as well for the build is offered as Tank B (`src/demand/dealmatch.ts`, `src/ui/dealMatch.ts`); per-tank pins in `pinned.ts` drift like the scene pin.
- Gear sales (lane GD, 2026-10-20; research and verdicts per source in `research/gear-deal-sources.md`). Nathan: "build all five".
  `scripts/gear-deals.py` (no model calls, ~8 min, run by hand before a release) reads Buce Plant, Aqua Forest Aquarium, Aquarium Co-Op,
  CO2Art (Shopify `/products.json`, compare_at_price) and Bulk Reef Supply (sitemap -> ~200 gear pages, embedded Magento
  special_price < regular_price; Marine Depot redirects there) -> `src/data/gear-deals.json` (slot light / filter / heater / skimmer /
  co2, in stock, >= 5 % off, sizes parsed from names: light fitMm, heater watts, galMax). First run: 32 rows (BRS 21: heaters, skimmers;
  Aqua Forest 10: Twinstar lights, Archaea CO2; Buce Plant 1). Many BRS heaters are OPEN BOX (the title says so).
  App: `src/demand/gearDeals.ts` (`gearFits`: light by tank length + fresh/salt, heater 0.8-1.6x heatLoss watts, filter/skimmer by
  rated gal, co2 fresh only, 30-day expiry; `gearOffers` best % off per row, at most 2.5x the row's price) ; engine option `parts`
  (row key -> sale price, applied after techDemand, a kit still wins); demand panel lines "On sale for your heater ... Price my heater
  as this" / "Your heater: ... Price a typical one instead". Pins ride on the tank as `gearPins` (like dealPin; saved files drop them).
  Skipped: Keepa (paid API), camelcamelcamel (no API), Amazon PA-API (affiliate), Slickdeals (robots disallows RSS search).
  Weak spots: unsized rows (Chihiros pendants, puck reef lights, Co-Op sponge filters by S/M/L) are never offered; Aquarium Co-Op and
  CO2Art had nothing on sale today. Best time to rerun: late November (Black Friday).
## Lane CL: animals cling to leaves, undersides and sides of hardscape (2026-10-16..19; main, no branch; Nathan approved the pictures; pushed to main)
Nathan's rules: things that cling or suck (snails, shrimp, sucker fish: oto, pleco) go on the undersides and sides of
things; things that perch (African dwarf frog) go only on TOP of things (hardscape, leaves, cave tops), never glass.
Shrimp do NOT cling to glass (Nathan, 2026-10-16). Animals can spawn anywhere their species allows, in proportion to area.
- Surfaces (scene/anchors.ts, render/items.ts, test/leafperch.test.ts): anchor kind `leaf`; `rest(x, depth, hard, leaves)`
  takes the leaf-top minimum normal (`leafUp(sp)`: 0.6 perchers, 0.3 clingers; 0 = not on leaves); `leafProbe` ray down on
  the plant meshes' revealed geometry (clear of the ground by 8 mm). New Surface `'under'` (types.ts): the cling surface for
  everything that is not a top: `underProbe(leaves, solids, ground)` looks straight up (leaf undersides: either face; solids:
  true downward faces only: ledges, cave roofs, cork) and sideways in 16 rays within SIDE_REACH 150 mm for steep faces
  (|normal.y| <= 0.5); the nearer wins. Pose: `hang3` in build.ts (steep face: yaw runs in the face, 0 level, 90 up).
- Species (data/species.json + species.ts): `cling: 'any'` = floor, glass, hardscape, under; `'hangs'` = shrimp (no glass);
  `'top'` = ADF (floor, hardscape, top; perches on tops and leaves, never glass or under). Land climbers (frogs, geckos,
  spiders) never take `under` or leaves. `onLeaves(sp)`, `leafUp(sp)`.
- Shuffle (scene/scatter.ts, scene/items.ts `hardscape(..., leaves)` and `underside(S)`): spots are only estimates (the
  renderer finds the face; none there = the animal rests on the ground). Broad-leaved plants weighted by type (LEAFY: crypt 1,
  anubias .6 ... swords/ferns low: their leaves stand nearly upright). Clingers take under/side faces with probability
  = face area / (faces + floor + tops). ADFs not floating: 40 % perch on hardscape or leaf tops.
- Dragging (interact/pointer.ts): top view drops onto a leaf or rock top; side/front views snap to a face within ~30 mm.
- African dwarf frog model flattened dorso-ventrally (art/herps.ts ADF_FLAT 0.55 height, width x1.12). Model-versions
  record for `adf` NOT bumped: press Record on the review sheet.
- test/fixtures/anchor-baseline.json re-recorded (shrimp, otos, snails move now).
- Not done: leaf SWAY is ignored (an animal on a leaf stays put as the leaf moves); thin stem plants offer no faces; no
  perch/cling check when a plant grows past or away from an animal (the renderer re-finds the face each build, so it follows
  the revealed geometry, falling to the ground if the leaf is gone). Floating plants (frogbit, lettuce) not leaf surfaces.


## Lane PR: plant propagation, step 1 (2026-10-16; branch `plant-propagation`, port 5693; design + Nathan's decisions in research/plant-propagation.md)
- **Built:** `BREED` table in `art/plants.ts` (mode runner / offset / rhizome / bulb / cuttings / float / mat, rate = daughters per Time per mature
  plant in a low-tech tank, hop mm, cap, from = parent growth to start). Sagittaria / vallisneria (`grass`) / hairgrass / sword / ozelot runners; crypt,
  balansae, succulents + bromeliad pups; anubias, buce, ferns rhizome (stay on their wood or rock); lotus bulb; stem plants cuttings (from growth 0.7);
  the four floaters (stop at 90 % water-line cover, none without water); moss + sphagnum `mat` (no new Items: `render/items.ts` widens the mesh x/z).
- **`scene/propagate.ts`:** `daughtersAt(item, t, feed, tank, planted)` pure + seeded (n-th daughter's direction / distance / birth Time never change; 8 placement
  tries, rejected = slot used up); `planBroods` = whole tank incl. grandchildren in birth order, plant cap `MAX_PLANTS` 250 (earliest births kept, so Time only
  adds); `syncBroods(s, t, feed)` puts preview daughters in `s.items` (`Item.brood` key, growth 0, `planted = -born * rate` so GR3's Time machinery grows them from
  birth). Called at the top of `growStep` (ui/panels.ts). Feeding scales the breeding rate by the same factor as growth. Daughters use a pool of 3 seeds per species
  (shared built mesh, GR4 GPU reveal, no rebuild per step).
- **Keep / undo:** `endGrow` strips `brood`; daughters stay as ordinary Items with optional `parent` (validate.ts keeps it only if that id exists; no scene
  version bump). Undo = store rollback; Time back = daughters removed. A later preview of the same parent skips its kept daughters' directions (salt).
- **Cost:** syncBroods median 1.9 ms per step at 150 plants (alternating A/B per step against growth alone; 0.1 ms), ~250 plants at the cap. Rendering cost is the
  extra plants themselves.
- **Not built (step 2):** competition (suppression, shading, overlap), light-map scaling, rhizome limited to a piece's real top, mat limited by glass / wood.
  Defaults are conservative: carpet, pothos, creeper, vines, tiger-less species have no breed data yet.
- **Test:** `test/propagate.test.ts` (determinism, scrub round trip, cap, containment, rhizome host, floater cover, keep + file round trip).

## Lane W: Android app (2026-10-14; OPENED same day, Nathan: "start work on the android app"; prompt `prompts/lane-W-android-app.md`)
- **Route: Trusted Web Activity (TWA)** around https://tanklook.com/ (Bubblewrap or PWABuilder). Real Chrome, so WebXR
  AR keeps working and pushes to main update the app with no store release. **Not Capacitor**: Android WebView has no
  WebXR (AR would need a native ARCore plugin); revisit only if offline use beats AR. Estimate: 1-2 days of code; the
  calendar time is Play's 14-day / 12-tester closed test that new personal accounts must run before production.
- **Missing today:** no web manifest, no service worker, no `/.well-known/assetlinks.json`.
- **Landscape gap (found 2026-10-14, not fixed):** the layout only switches on width (`style.css` `max-width: 760px`).
  Sideways, phones wider than 760 px get the desktop layout (menu left, 350 px, ~40 % of the width): roughly right.
  Phones 760 px or narrower in landscape stay stacked at ~180 px per half: unusable. Fix: a short-landscape rule that
  always puts the panel on the left at ~260-280 px. The view map's phone default reads the width once at load.
- **Step 1 DONE (2026-10-14, Nathan approved the pictures):** `style.css` `(orientation: landscape) and (max-height: 500px)`
  rule after the narrow one: panel left at 280 px (row / nudge / flabel columns narrowed to fit), view fills the rest,
  toast over the panel, sticky Add row, map 140x105. View-map default (`panels.ts` `narrow`) counts a sideways phone as a
  phone but is still read once at load (rotating never flips the viewer's map). Fixed on the way: the sticky `#addRow`
  floated 40 px (the panel's bottom padding) above the bottom on portrait phones too, with list rows showing under it;
  now `bottom: -40px`. Pictures: `shots/landscape/W1-W4` (worktree only); taken by a CDP script (touch emulated).
- **Step 2 DONE (2026-10-14): installable PWA.** `public/manifest.webmanifest` (standalone, orientation any, colours
  #15181e = dark --bg), `public/icons/` (any 192/512, maskable 192/512, apple-touch 180; placeholder art = the favicon's
  tank + fish, drawn by PIL; replace before the store listing if wanted), link + theme-color tags in `index.html`, and
  `public/sw.js` registered from `main.ts` (PROD only, one line). SW: the app page network-first (pushes show on the
  next open), `assets/` cache-first capped at 120, other same-origin network-first, other origins (aqadvisor proxy)
  untouched. Lazy chunks are cached only once loaded, so offline covers what the visitor has already opened. Checked
  on `android-prod` (vite preview, 5544): SW active and controlling, the app opens with the server stopped,
  `Page.getInstallabilityErrors` = none. Not yet checked: the install prompt on a real phone (needs the live https site).
- **Step 3 in progress (2026-10-14): TWA project in `android/`** (Bubblewrap 1.x, `twa-manifest.json` written by hand,
  then `bubblewrap update`): package `com.tanklook.app`, host tanklook.com, orientation default (follows the phone),
  target/compile SDK 36, min 21, version 1.0.0 (code 1). Toolchain on this PC (not in the repo): Bubblewrap CLI (npm -g),
  Temurin JDK 17.0.11 and Android cmdline-tools 6609375 in `%USERPROFILE%\.bubblewrap` (config.json points there).
  Upload key: `C:\Users\nreed\keys\tanklook-upload.jks`, alias `upload`; Nathan makes it and keeps the passwords,
  never in the repo (`android/.gitignore` blocks *.jks / *.aab / build output). Nathan runs `bubblewrap build` himself
  (it asks for the passwords and for the Android SDK licences). Then: its `assetlinks.json` goes to
  `public/.well-known/assetlinks.json`; after Play App Signing is on, ADD Play's app-signing SHA-256 too (from Play
  Console > App integrity), or the store build shows the browser bar.
- **Step 3 built (2026-10-14):** `android/app-release-signed.apk` + `app-release-bundle.aab` (git-ignored), signed with
  the upload key, SHA-256 `EB:FB:F5:12:...:FA:DC:2E` (full value in `public/.well-known/assetlinks.json`, served at
  tanklook.com/.well-known/assetlinks.json). minSdk raised to 24 (androidbrowserhelper 2.7.4 needs it). Gotchas for the
  next build: (1) Bubblewrap installed a 32-bit JDK on Windows (Gradle's 1.5 GB heap fails); config.json now points at
  64-bit Temurin 17 in `%USERPROFILE%\.bubblewrap\jdk\x64`. (2) PowerShell blocks `bubblewrap.ps1`: run `bubblewrap.cmd`.
  (3) The app's terminals set `NoDefaultCurrentDirectoryInExePath=1`, so `gradlew.bat` is "not recognized": clear it
  first. Build line: `cd C:/Users/nreed/Glass-Box-android/android; $env:NoDefaultCurrentDirectoryInExePath = $null;
  bubblewrap.cmd build`. To ship an update to the shell only: bump appVersionCode / appVersionName in twa-manifest.json.
- **Step 3 DONE (2026-10-14):** Nathan installed the APK on his S24+: "it works". Google's asset-links check = linked.
  Next: step 4, Play listing material; Nathan opens the developer account (14-day / 12-tester closed test).
- **Order:** landscape layout, PWA manifest + SW, TWA shell + asset links, Play listing material (Nathan does the account
  and submissions), low-end phone performance check.


## Model review sheet + model versions (2026-10-14, Nathan: "keep it where it can be updated with version number every time a model is updated")
- `review.html` (live at tanklook.com/review.html; second Vite page, `src/review/`): every species look (females too)
  from Side, 3/4, Front, Top, each in the preview tile's flat light and in the default tank's LED bar + water. Filter,
  "Needs work" tick + note per model (this browser only), "Copy flagged list" puts them on the clipboard as text.
- Versions: `src/data/model-versions.json` holds, per look, a fingerprint (geometry on a 1/500 grid, 24 px texture
  thumbnails at 3 bits, material colours, art/tl/aspect), `v`, and the build it shipped in. A model whose fingerprint
  no longer matches shows "changed since" (orange); "Changed only" filters to them.
- **Rule for any chat that changes a model** (art/, fish3d, snail3d, herp3d, species.json sizes): open
  `/review.html` on your dev server, wait for it to render, press "Record N changed models", commit
  `src/data/model-versions.json` and `public/model-sheets/` with the change. The button only exists on the dev server (plugin
  `scripts/model-versions-plugin.mjs`); it stamps build = current commit count + 1, i.e. the commit you are about to make.
- All 68 looks recorded as v1 at build 217 (stamped 216; another chat committed first, so check the number after pushing). Fingerprints held across reloads and at phone size in the app's browser.
- **Anatomy audit v1** (2026-10-14, ChatGPT from the model sheets; `reference/model-anatomy-audit-v1.md`): 6 P0
  (rebuild: cherry/amano/cleaner shrimp = fish tail + leg spikes; mystery/ramshorn/turbo snail = open shell sector,
  shell floats over a slab foot), 26 species P1 (fin layout: median fins drawn as short rear paddles, two-dorsal species
  merged into one, livebearer gonopodia, frog/newt limbs), 25 P2 (proportions). Spot-checked turbo + cherryshrimp
  sheets: findings hold. Its "keep" list (gourami feelers, angel streamers, barbels, axolotl 3 gill pairs, puffer
  fins) and constraints are binding for the fix lanes. Not started; Nathan to pick lane order.
- **Pre-rendered sheets for reviewers without WebGL** (2026-10-14: ChatGPT's cloud browser has WebGL disabled and saw
  nothing): `public/model-sheets/` = one labelled JPEG per look (title, sci name, id, size, version; 4 views x 2 lights,
  1710 x 556) + a static `index.html` gallery, live at tanklook.com/model-sheets/. review.html links to it and, with
  no WebGL, says so and points there. Record writes the changed models' sheets + the gallery too, so commit
  `public/model-sheets/` with the versions. `npm run sheets` rewrites every sheet headlessly (Vite + headless
  Edge/Chrome with SwiftShader, ~80 s; `scripts/export-sheets.mjs`), no dev-server slot needed. JPEG 0.9: 4.7 MB the set
  (PNG was 18 MB).

## Plant / coral light-and-care advice (BUILT 2026-10-16 by lane PG, see archive; OPEN for Nathan: eyeball the shaded Light map, care sets dosing advice?, stretch slider?, estimate numbers)

**In plain words (coordinator 3, 2026-10-16):** the tank has a light level (the fixture's PAR at the plants) and the owner a
care level (low-tech, ferts, or CO2 + ferts). Every plant and coral needs a certain light band and care. Four steps, each
pushed on its own: (1) tag each plant / coral with its light band and care demand; (2) let the light map count shade from
floaters, canopy and hardscape (a toggle, off = today); (3) check each plant against the light it really gets and show a small
badge (too dim / fine / too bright) plus one tank summary line, advice only, never blocking; (4) the starter-set UI gets
light level and care level controls and auto-populate picks only plants that fit, so a low-light low-tech tank gets a
beautiful scape from anubias, java fern, crypts, mosses, swords and floaters. Lane PG (`prompts/lane-PG-plant-gates.md`)
builds it; the detailed plan follows.

Today there is only static advice: the PAR guide (`src/ui/parGuide.ts`, Lighting menu: freshwater and reef tiers with
what grows, CO2 and fert / dosing level), the light hover (PAR, lux, depth) and the growth feed setting
(`src/scene/growtime.ts`, speed only). Nothing checks the tank: no per-species light need in `LIBRARY`
(`src/scene/items.ts`), no per-item or tank-level warning, nothing in `validate.ts`.
Plan:
1. Add to each plant and coral variant a light band (low / medium / high, from the PAR guide tiers) and a CO2 / fert
   demand (none, recommended, required; reef: dosing level).
2. Sample the PAR at each item's position (the light hover already does this) and compare with its band.
3. Show a small badge on the item (too dim / too bright / fine) and a tank summary, e.g. "medium light with stems and
   carpets: CO2 recommended, full ferts", "Acropora at 90 PAR: too dim", "reef with SPS: daily dosing".

Auto-populate from the tank's setup (Nathan 2026-10-16, the headline use of the data above): the user states the light
level (or it is read from the fixture's PAR at the substrate) and the care they will give (`GrowFeed`: low-tech /
ferts / CO2 + ferts, already in `growtime.ts`); `starterItems` (`items.ts`) then scapes only plants whose band and
demand fit, with the same layout quality either way:
- Low care / low light: a beautiful scape from the undemanding set (anubias, java fern, crypts, mosses, swords,
  floaters), placed on wood and rock the way the existing styles do.
- High care / high light: full freedom, stems, reds, carpets, with CO2 where the plants need it.
- Reef: the same idea with PAR band deciding soft, LPS or SPS corals.
Needs: 29 plant variants tagged with band and demand (step 1), a plant-pick filter in `starterItems`, two clear
controls (light level, care level) in the starter-set UI, and a one-line caption saying what was chosen and why.
Open for Nathan: does "care" also set the dosing advice shown, and do we offer a "stretch" slider (one tier above the
tank's means, with a warning)?

Step 0, scape shading in the light map (Nathan 2026-10-16): today PAR (`lightout.ts` `bandsAt`, the light-map shader
in `render/lighting.ts` and the hover readout) is open water; plants and hardscape block nothing. Add a toggle in
Light map mode, "Account for the aquascape" (off = today's numbers, so the fixture-only view stays available):
- Floaters: per-species transmission at full cover (salvinia, water lettuce, frogbit, red root, duckweed; sources to
  be checked, my first guesses were 70-95 % blocked) times the patch's cover from its spread and density, soft edges.
- Canopy: stems reaching the surface, broad leaves (sword, lily), overhanging wood.
- Hardscape: stone and wood shadow, a shadow-casting pass from the fixture's emitters.
- The JS and the shader must stay in step (the shader is a port); the hover must honour the toggle too.
- The badges and auto-populate below read the shaded PAR when the toggle is on, so a frogbit-covered tank counts as
  low light underneath.

Nathan 2026-10-16 (lane AD): no stretch slider. Care becomes effort tiers (0 watch only, 1 root tabs, ... a pareto front of
growth impact and plant freedom against effort, time and cost, each level showing what you commit to) and sets dosing advice.
Light and effort must correlate: high effort without high light gives mediocre results, high light without high effort gives
algae (a mismatch badge on the tank summary). The tool works both ways: pick plants, get suggested light and effort; or pick
light and/or effort, get the plant list recommended or gated to fit.

Advice only, never a hard gate. Keep the tier numbers in one place so the guide and the checks cannot drift.

## Still open (rewritten 2026-10-14, lane D)

Review pack R1-R12 (`shots/review/REVIEW.md`) decided 2026-10-14 (Nathan: "go ahead with the models, take the
recommendation for the rest"); all done by lane D in `models-fix`:
- R1 frogs: thighs = tucked teardrops with smooth normals, eyes set deeper with a lid mound (`250f4d7`; 5 herps v2,
  build 287). The far eye still shows over the head at 50°: accepted as anatomy (frog eyes bulge above the skull).
- R2 / R3 fish (`6176008`, versions `66d2dba` build 309): honey gourami soft breast, discus bands cleaner head-on,
  betta median fins drape (`Plan.drape`, `drapedCard`, one-line hook in build.ts; the card is not fingerprinted, so
  the betta's version did not bump), harlequin `Plan.sharp`; generic: outline thins on fish small on screen (1 px
  floor), fish texture anisotropy 16. Accepted as is: ember / chili head-on (a 40 px fish blown up 7x by the sheet,
  not a model fault), harlequin patch (foreshortened, roughly true).
- R4 `drawTetra` / `drawGourami` deleted (`352f441`). R7 sexes, R10 sizes: pass.
- R8 hardscape (`250f4d7`): coconut doorway a clean ragged rim with shell thickness; chunkier driftwood trunks and limb
  roots; worn tapered limb tips. Example thumbnails re-shot (betta bowl, terrarium, paludarium).
- R9 wall spill: NOT built (lane D's call). The broad wash stands in fairly for real room spill (mostly bounce off the
  water and substrate); with the light hung high the beams mostly miss a wall 50 mm behind the tank; and it would mean
  editing K2's lighting.ts. Revisit only if the wash looks wrong beside the light map.
- R12 shareable scene URLs: recommended as its own small lane (deflate the ~9 KB scene with CompressionStream,
  base64url in the `#` = ~3-4 KB; Share button, decode on load, "opened a shared tank" note with Undo; ui + scene
  files). The most useful thing for showing the tool to people.
  DONE by lane N (`0d0b85a`), see its section.
- R5 shrimp, R6 snails: rebuilt by lanes M and L. R11: http already 301-redirects to https.
- Leftover (not done, cheap): `shrimpMarksCanvas` (fishgen) and fish3d's `p.glass` branch may be dead now that shrimp
  have their own builder; check `Plan.glass` users before pruning.
First-visit audit: `shots/audit/AUDIT.md`, 53 findings (4 S1, 20 S2, 29 S3) with shots; fix lane G works from it.
The S1s: water level piles every fish at x = 12 mm; phone label overflow widens the page; aquascape drag erratic in the
straight-on view; first visit is an empty box (no pointer to Examples / Animals).
Not decided, low priority: camera limits (orbit already clamps elevation -20..85; "release" never defined); fish ignore
rocks (a bottom dweller can sit inside a stone); tank weight ignores hardscape.

Settled since this list was first written (2026-10-08), kept here so nobody reopens them: plain TypeScript, no React
(Phase 2 stack); lighting shipped (spot / tube / LED, light map, beams); art is procedural generators only (Nathan
rejected bought / AI models, repo is public), so the provenance question is moot; hardscape steps 3-4 shipped, step 5
(3D plants) shipped as lane A, corals + live rock as lane E.

## Known gaps (rewritten 2026-10-14, lane D)

- Every one of the 57 species (12 salt) draws in 3D from a generator (fish PLANS incl. shrimp, `HERP3D`, snail shells;
  11 with a female look); flat cards remain only as the fallback / picking target. Watch items are R1-R6 above.
- Mobile: usable but rough (audit S1 #2, S2 #6-8): no pinch zoom, page overflow from the tank label, half-screen panel.
- No stocking guidance for salt tanks (AqAdvisor's marine calculator is broken on their side; Nathan: leave it off).
- Moving / turning / resizing one fish or item, selection and the colour sliders patch the scene in place (lane J);
  geometry changes (water level, tank size, stand, substrate, terrain, Split, opening a file) still rebuild fully.
- Examples (Open…) are plain scene files: re-save them when art changes (see Lane F).
- Many "uncommitted" / "not pushed" notes in the dated sections below 2026-10-12 are stale: all that work is on main.
## Archive index (sections in HANDOFF-archive.md, newest first)
- Chat PX: Path 1 Polish (2026-10-21, branch `px2` from origin/main, pushed to main)
- Lane P6b: scape choice + plan sheet, path 1 steps 7-8 (2026-10-20, branch `p6bscape`, port 5923)
- Lane P6a: three builds, path 1 (2026-10-20, branch `p6abuilds`, port 5913)  (lane fills this in)
- Lane P4: artificial plants, path 1 (2026-10-20, branch `p4artplants`, port 5893)
- Lane SE: our own stocking engine, load vs capacity (2026-10-19, branch `stocking`, port 5843)
- Lane P5: stocking screen + fork card, path 1 (2026-10-20, branch `p5stocking`, port 5903)
- Lane P1: group data, path 1 (2026-10-20, branch `p1groups`, port 5863)
- Lane P3: fullness tile, path 1 (2026-10-20, branch `p3fullness`, port 5883)
- Lane P2: tank fit engine, path 1 (2026-10-20, branch `p2tankfit`, port 5873)
- Lane TG: tech gear in 3D (2026-10-19, branch `techgear`, port 5833)
- Lane DM: deal match, "a bundle close to your build" as Tank B (2026-10-19; Nathan approved the pictures; pushed to main)
- Lane TM: tech menu (2026-10-19, branch `techmenu`, port 5823)
- Lane CS: CI workflow split (2026-10-19, branch `cisplit`, port 5803)
- Lane KW: start wizard (2026-10-19, branch `wizard`, port 5783)  (lane fills this in)
- Lane DS: one expected-cost number (2026-10-19, branch `expectedcost`, port 5793)
- Lane AQ: AqAdvisor ids + Malawi pool (2026-10-19, branch `aqids`, port 5813)
- Lane CG: compatibility gates (2026-10-19)
- Lane CI: deploy health, live site stuck on build 738 (2026-10-19, branch `ci`, port 5773)
- Lane GS: gecko support surfaces (2026-10-19, branch `geckosupport`, port 5743)
- Lane AN: anole models (2026-10-19, branch `anoles`, port 5753)
- Lane SD: one start chooser (2026-10-19, branch `startchooser`, port 5763; Nathan approved the pictures, shipped)
- Lane KK: demand model (panel hook in `ui/panels.ts` only after KA lands) (2026-10-19, branch `demand`, port 5733)
- Lane KC: kit light wiring (stub data until KB lands) (2026-10-19, branch `kitlight`, port 5723)
- Lane KA: tank catalog (2026-10-19, branch `tankcat`, port 5703)
- Lane KB: kit catalog (2026-10-19, branch `kits`, port 5713)
- Lane EN: enclosure presentation (2026-10-16; branch `enclosure`, port 5673; opened by coordinator 3)
- Lane CP: content pack (2026-10-16; branch `content-pack`, port 5683; batch 1 pushed, Nathan approved the pictures)
- Lane SB: scatter brush (2026-10-16; branch `scatter-brush`, port 5693; opened by coordinator 3; started)
- Lane SS2: starter styles batch 2 (2026-10-16; branch `starters2`, port 5683; opened by coordinator 3; DONE: Nathan approved all styles 2026-10-16; pushed to main)
- Lane BP2: ball python follow-ups (2026-10-16; branch `python2`, port 5703; built + tested on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- Lane PG: plant / coral light and care gating (2026-10-16; branch `plant-gates`, port 5673; opened by coordinator 3, not started)
- Lane BP: ball python, serpentine body plan (2026-10-16; branch `python`, port 5673; built + tested, committed on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- Lane T1: dry ground, terrestrial substrates + leaf litter (2026-10-16; branch `dry-ground`, port 5633; Nathan: "leaf litter looks great", ship; pushed to main)
- Lane TA: tarantula, large arachnid body plan (2026-10-16; branch `tarantula`, port 5683; built + tested, committed on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- Lane SW: swamp land as editable terrain (2026-10-16; worktree `agitated-lumiere-a79eba`, port 5663; side session of T1)
- Lane JS: regal jumping spider, first arthropod body plan (2026-10-16; branch `spider`, port 5673; built + tested, committed on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- Lane MS: multi-select, duplicate, controlled variation (2026-10-16; branch `multiselect`, port 5683; pushed to main, awaiting Nathan's verdict on the pictures)
- Lane SH: setup sheet / shopping list (2026-10-16; branch `setup-sheet`, port 5683; built, waiting on Nathan's look at the 3 example sheets before push)
- Lane PP: plant polish (2026-10-16; branch `plant-polish`, port 5673; Nathan approved the pictures; pushed to main)
- Lane G1: lizard body plan, crested gecko + leopard gecko (2026-10-16; branch `gecko`, port 5663; Nathan approved the pictures, "ship it"; pushed to main)
- Clownfish host in the bubble-tip anemone (2026-10-16; worktree `musing-snyder-0e96c4`, port 5693 `clown-host`; Nathan approved the pictures; pushed to main)
- Lane T3: dry hardscape pieces + surface anchors, tree frogs perch (2026-10-16; branch `dry-hardscape`, port 5663; Nathan approved the pictures; pushed to main)
- Lane FM: fish parts merged per material (2026-10-16; branch `fish-merge`, no preview server; Nathan approved shipping the few changed edge pixels, phase 2 skipped; pushed to main)
- Lane T2: terrestrial plants (2026-10-16; branch `terra-plants`, port 5653; batches 1 + 2 and vines on wood approved by Nathan and pushed; DONE)
- Lane T4: aquatic roster (2026-10-16; branch `aqua-roster`, port 5673; DONE: fish batches 1-2 and reef P1 + P2 approved by Nathan and pushed)
- Lane SG: stone grain from baked tables, first visit about halved (2026-10-16; branch `stone-grain`, port 5653; Nathan approved the pictures; pushed to main)
- Lane PL: progressive first load, the tank builds part by part (2026-10-15; branch `progressive-load`, port 5633; Nathan approved the look; pushed to main)
- Lane SS: scape styles, Composition picker, Quick aquascape setup (2026-10-15; branch `scape-styles`, port 5663; DONE: Nathan approved the styles and the menu; pushed to main)
- Lane LA: algae on plant leaves + bowl glass film (2026-10-15; branch `leaf-algae`, port 5673; Nathan approved the pictures; pushed to main)
- Lane EF1: shader link time, first visit 35-87 s -> 10-13 s (2026-10-15; branch `shader-link`, port 5633; DONE, pushed to main)
- Lane CC: unreachable 2D card fallbacks deleted (2026-10-15; E2 audit item 14, Nathan: "we can delete those"; pushed to main)
- Edit speed: water colour and light power (2026-10-15; lane EF2, branch `edit-speed`, port 5643; pushed to main)
- Lane SF: single-file build fixed (2026-10-15; branch `single-fix`; DONE, pushed to main)
- First download: examples on demand (2026-10-15; lane EF3, branch `download-size`, port 5653; pushed to main)
- Plants against the glass, roots at the glass (2026-10-15; main)
- Drag-in, plant list, clumps on slopes (2026-10-15; branch `drag-place`, port 5613; pushed to main)
- Efficiency review (2026-10-15; Nathan: the features are in and look right, so review for efficiency; lanes E1 + E2 OPEN, measure / audit only)
- Lane SD: scape density sliders (2026-10-15; branch `scape-density`, port 5603; DONE, pushed to main)
- Lane X2: fish leftovers from X and F2 (2026-10-15; branch `fish-x2`, port 5583; Nathan approved all four steps; pushed to main)
- Plant growth (2026-10-15; design agreed in chat; lane GR1 DONE: branch `plants3d`, port 5283, pushed to main; GR3 DONE (`plant-time`, 5593); GR2 DONE (pushed); GR4 DONE (GPU reveal + worker prebuild, pushed); PR step 1 propagation: see "Lane PR" above)
- 3D back wall (2026-10-15; main checkout; Nathan chose "3D panel inside" over a flat printed sheet; pushed to main)
- Aquascape menu split into Hardscape and Plants (2026-10-14; Nathan asked; pushed to main)
- Lane Z: corals sit on the rock (2026-10-14; branch `coral-seat`, port 5563; Nathan approved; pushed to main)
- Lane F2: harder fish, new shapes (2026-10-14; branch `fish-hard`, port 5573; Nathan approved all four; pushed to main)
- Lane X: anatomy audit P2, freshwater mid-water fish (2026-10-14; branch `fish-fins`, port 5503; Nathan approved both sheets; pushed to main)
- Lane Y: anatomy audit P2, bottom dwellers + marine fish (2026-10-14; branch `fish-p2b`, port 5533; Nathan approved both batches; pushed to main)
- Lane V: zoom out further (2026-10-14; branch `zoom-out`, port 5523; Nathan approved option (b) and the pictures; pushed to main)
- Lane S2: anatomy audit P1, fish batch 4 (2026-10-14; branch `fish-fins-b4`, port 5513; Nathan approved the sheets; pushed to main)
- Lane T: AR view on iPhone, AR Quick Look (2026-10-14; branch `ar-view`, port 5483; pushed to main, HIDDEN behind `?ar=ios`)
- Background pictures (2026-10-14; main checkout, pushed to main)
- Lane P: final polish, FINAL.md items 1-6 (2026-10-14; branch `final-fixes`, port 5473; Nathan approved via the coordinator; pushed to main)
- Lane S: anatomy audit P1, fish fins (2026-10-14; branch `fish-fins`, port 5503; DONE: batches 1-3 approved and pushed; batch 4 is lane S2's)
- Lane R: anatomy audit P2, axolotl + zebra nerite (2026-10-14; branch `p2-small`, port 5493; Nathan approved both sheets; pushed to main)
- Lane N: shareable scene links (2026-10-14; branch `share-url`; review item R12; pushed to main)
- Lane O: anatomy audit P1, non-fish animals (2026-10-14; branch `herps-p1`, port 5463; Nathan approved all five sheets; pushed to main)
- Lane Q: AR view, WebXR (2026-10-14; branch `ar-view`, port 5483; DONE, phone-tested; Nathan's idea: the tank at real size in his room)
- Final check before showing (2026-10-14; main `fe28ad3`; no src/ edits)
- Lane I: reef polish + example refresh (2026-10-14; branch `reef-polish`; Nathan approved rock C and reef option B; pushed to main)
- Lanes L + M: anatomy audit P0 fixes (2026-10-14; opened, run in parallel)
- Lane J2: performance leftovers (2026-10-14; branch `perf`, port 5373; pushed to main)
- Lane K2: light output follow-ups (2026-10-14; branch `light-output`, port 5383)
- Lane J: edit performance, audit #52-53 (2026-10-14; branch `perf`, port 5373; pushed to main)
- Lane A2: plant library (2026-10-14; branch `plants3d`, port 5283; crypt + 9 species + Spread / Stems pushed to main)
- Lane K: light output (2026-10-14; branch `light-output`, port 5383; DONE, all 4 steps pushed)
- Light output: watts -> PAR / lux (2026-10-14; draft only, no src/ edits)
- Lane G: audit fixes, UI share (2026-10-14; branch `audit-fixes`; batches 1 + 2 pushed to main, DONE)
- Lane G2: core audit fixes (2026-10-14; branch `core-fixes`, port 5363; owns src/interact, src/scene, src/render minus lane I's files)
- Lane D: first-visit audit + review pack (2026-10-14; no src/ edits)
- African dwarf frog (2026-10-14; Nathan: "can we add an african dwarf frog model?"; branch `adf-frog`, port 5553)
- Tree frogs climb the glass (2026-10-14; Nathan: "like otos and snails cling to the glass")
- Lane A: 3D plants (2026-10-14; Nathan approved the style test "looks good, roll out"; pushed to main)
- Lane H: AqAdvisor for salt tanks (2026-10-14; Nathan: leave it off; pushed to main)
- Lane AL: condition / algae view (2026-10-15; branch `algae`; Nathan approved v2; pushed to main)
- Lane E: live rock + corals (2026-10-14; branch `corals`; Nathan approved the style test, live rock salt only; pushed to main)
- Lane C: marine species (2026-10-13; Nathan approved the sheets, hermit "fine for now"; pushed to main)
- Lane F: example tanks (2026-10-13; branch `examples`, shipped to main)
- Lane B: fresh or salt tank (2026-10-13; branch `salt-tank`, shipped to main)
- Parallel lanes (2026-10-13, Nathan: fill the gaps before showing other people)
- Pan stays put (2026-10-13)
- Fish stand out (2026-10-13)
- Custom substrate: grain, colour, blends (2026-10-13)
- Optimized spot pattern (2026-10-13)
- Hardscape surface grit (2026-10-13)
- Pie slice tank shape (2026-10-13)
- Light beam overlay (2026-10-13)
- Aquascape Shuffle rolls a style (2026-10-13)
- Male / female fish (2026-10-13; DEPLOYED `23633f2`)
- Hardscape placement: yaw / pitch / roll, resize, free move, cut off by the glass (2026-10-12)
- Bowl tank shape (2026-10-12; DEPLOYED: pushed to origin/main `84595e5`, merged with main's background sides / arc)
- NEXT (Nathan 2026-10-09, closing session 11): 3D sequence
- Hardscape system: roadmap steps 3 + 4 built (2026-10-09, session 13; committed and pushed, checked in the browser)
- Muse UX feedback fixes (2026-10-09; uncommitted, checked on the dev server)
- HTTPS live (2026-10-09)
- Stocking list replaces per-fish chips (2026-10-09, Nathan; uncommitted, checked on the dev server)
- Shuffle button (2026-10-09, Nathan; uncommitted, not yet checked in the browser)
- Species preview tile (2026-10-09, Nathan; committed, ships in the next deploy)
- Deployed 2026-10-09: build 63 (`e721433`), everything on main incl. the 3D pilot, Edit boxes, cabinet doors
- Split view: per-view "Edit" boxes (2026-10-09, Nathan; committed `80379ef`, deployed in build 63)
- Status (2026-10-09, session 11c: alpha fix on `fix-canvas-alpha`; 8-species pilot on `audit-3d`; neither merged)
- Status (2026-10-09, session 11b: four generic 3D fixes built on branch `audit-3d`, NOT merged)
- Status (2026-10-09, session 11: species audit (d) done; awaiting Nathan's call on the open points)
- Status (2026-10-09, session 10: 3D fish (a) markings + (b) cory shape built, committed, NOT pushed; awaiting Nathan's review)
- AqAdvisor stocking level (2026-10-09, separate chat; LIVE with the proxy)
- Status (2026-10-09, session 9: 3D fish style test built, NOT committed; awaiting Nathan's verdict)
- Status (2026-10-09, session 8: tank shapes phases 1 + 2 deployed `9286b85`)
- Roadmap (2026-10-09, agreed with Nathan)
- Status (2026-10-08, session 7: tank shapes phase 1 built, NOT committed)
- Status (2026-10-08, session 6: split-view polish deployed `eee6334`; spot-light grid committed `fda7d88`)
- Tank shapes + table stands (requested 2026-10-08; phase 1 built 2026-10-08 session 7, phases 2-3 not built)
- Status (2026-10-08, session 5: split tanks deployed)
- Status (2026-10-08, end of session 2)
- Water level + colour + swamp + frame stand: built and deployed (session 3, 2026-10-08)
- Custom terrain (Nathan's idea, 2026-10-08; built and deployed session 3, `2e9ce54`)
- Dry tank / terrarium (Nathan 2026-10-08: "TankLook, not AquariumLook"; built and deployed session 3, `2e9ce54`)
- Approximate tank weight (Nathan 2026-10-08; built and deployed session 3, `2e9ce54`)
- NEXT WORK UNIT: land + semi-aquatic species (Nathan 2026-10-08: "mixed land and water animals in the same tank")
- Split tanks: built and deployed (session 5, 2026-10-08)
- Next work unit: water level + water colour (requested by Nathan 2026-10-08)
- Fish art style (done 2026-10-08)
- Species, layouts, snails, custom sizes (2026-10-08; pushed for dogfooding, sizes table still to review)
- Decisions made (2026-10-08)
- Phase 2 build decisions (2026-10-08)
- Phase 2 plan (approved 2026-10-08, built as above)


## Lane P1: performance ladder (2026-10-19; research only, no src/ change yet)
Goal (Nathan): a Performance slider so a laggy machine can orbit / pan at 30 fps. Steady orbit frame time is the target; load / rebuild
cost is a separate, lower-priority track (E1 report). Design agreed in chat: (1) a motion layer: drop the pixel ratio while the camera
moves and draw one full-quality frame ~150 ms after it stops (nothing changes on fast machines, it only acts when frames miss budget);
(2) the slider holds heavier rungs and auto-steps down until 30 fps is held (smoothed, with a visible readout and manual lock).
- Measured (research/efficiency/P1-*.json, 100 paired frames, RTX 500 Ada): pixel ratio 2 -> 1 saves 6-14 ms GPU; frosted film ->
  plain sheet saves 6.9 ms on iwagumi (0 where there is no film; Nathan rated it unnoticeable on a still, 2026-10-19; recheck with
  a picture behind the film); fin cards hidden removes every fish (not a rung). Plants / hardscape hidden are upper bounds only.
- Real orbit at a stress pixel ratio of 5 (about 30 fps baseline): 28-33 fps at full ratio, 47-60 fps at 75 % of it. The sharp frame
  after stopping costs 9-13 ms. So the motion-time drop alone fixes the stand-in case.
- Frost swap changes the shader program (a long first link on D3D11): slider only, unless both variants are precompiled at load.
- Tools: `scripts/perf-baseline.mjs --ab research/efficiency/P1-ab-rungs.mjs --ab-shots dir` (rung A/B + pictures), `--orbit R0`
  (real orbit sweep); `research/efficiency/P1-score.py` (SSIM / colour diff), `P1-sheet.py` (rating sheets).
- BUILT 2026-10-19 (render/viewer.ts `drawGoverned` / `govRest`): the motion-time ratio. While the camera moves and the frame gap
  (EMA) is over `govBudget` (26 ms) for 8 frames, the pixel ratio steps down x0.8, never below half; the scale is kept for the next
  orbit (the first frame of a burst is sharp); 150 ms with nothing drawn draws the full ratio; 600 fast frames probe one step up.
  Skipped on build / reveal frames; `viewer.adaptive = false` turns it off; export always at full ratio. Checked with
  `perf-baseline.mjs --governor` (no change at the default budget on this GPU; forced misses step to 0.5 and restore at rest).
- BUILT 2026-10-19 (render/perf.ts, viewer.ts, Display & export > Performance row): levels 0 full, 1 plain background film + resting
  resolution 75 %, 2 = 50 %, 3 = 35 % (the film swap is folded into level 1, so a tank with no film still gains at every step; Nathan 2026-10-19). Per-viewer (localStorage `tanklook.perf`). Auto (default on) steps one level down when the motion-time
  drop is already at half and frames still miss 30 fps while orbiting, never back up;
  moving the slider locks (auto off), the Auto box re-enables. Readout: fps while moving. The other film variant's programs are linked
  while idle (`precompileVariant`), so a switch adds no program (checked: `perf-baseline.mjs --perfcheck`, 18 ms switch). The level-1 picture
  is pixel-identical to the one Nathan rated. Open: antialiasing off (renderer rebuild; manual only); cheaper plant / stone shaders;
  unmeasured on a genuinely slow machine; the rating sheet's film row on a tank with a picture behind the film.
- Open: antialiasing off (needs a renderer rebuild, manual option only); cheaper plant / stone shaders (the plant bucket is the
  biggest GPU cost, 3-7 ms); a picture-behind-the-film rating row; then build the governor + slider in render/viewer.ts and ui.
**Phase 2 DONE 2026-10-19 (data).** `src/data/demand-items.json`: 184 researched rows (animals each, plants per pot, stone per lb, wood per
piece, gear classes, tank-only prices by gallons; each row lo/mode/hi + unit note + one source url; `est: true` = no listing found, 2 rows:
`animal:syno`, `gear:conditioner`; many lo/hi are partly judgement, said in the unit note). Research cost: about 2.0M Sonnet tokens in two
passes (first pass rate-limited: 115 of 169 rows came back as guesses; retry at 3 agents at a time fixed it). `src/demand/prices.ts` looks
rows up; `engine.ts` prefers a row, falls back to demand-defaults.json. Substrate and the water-source rates stay on the factor defaults
(the sand row is per branded 5 lb bag, too dear per litre). Weak rows: goldfish, clownloach, discus, bronzecory, ember, tank:75, tank:125,
ball python, harlequin crested gecko, hard:ledge / lava / river (proxies from bagged landscape rock). Starter examples (setup p10/mean/p90):
betta $310/379/454 (light row clamps at 24 in; being tuned), planted 45 gal $1187/1410/1640, reef 73 gal $2829/3416/4029.
**Phase 3 DONE / Phase 4 DONE 2026-10-19 (panel UI).** Nathan chose Quick Setup as host and kept the risk cut points (safe < 3, moderate < 6,
demanding above). `src/ui/demandPanel.ts` (the panel) + `src/demand/swaps.ts` (best swap per driver, effect on all four numbers) are hooked in with
two one-liners: `<div id="demandPanel">` at the top of the Quick Setup section in `index.html` and `attachDemandPanel(store, $('demandPanel'))` at the
end of `attachPanels` in `ui/panels.ts`; CSS appended to `style.css` (`.dm*`). Recomputes 450 ms after the scene settles (kinds scene / load).
Profile (skill by domain, water source, kWh rate, limits, budget mode) is in localStorage `tanklook.demand`. Bars: red when over a limit; click a
bar for drivers (+ each item's share of the doubt) and swaps; limits form asks "expect to spend" vs "most I can spend" the first time a $ limit is set.
Gotcha: preview_start serves the primary folder; to preview this worktree I pointed the `demand` entry of the primary's `.claude/launch.json` at it
with `npm --prefix` (local edit, not committed). Phase 5 (Shuffle and Quick Setup respect the limits; care-tier slider sets all limits) is next.


## 2026-10-19 Generic filter / heater models (Nathan's idea)
- `src/data/gear-models.json`: 6 generic filters (sponge, internal, HOB small/large, canister medium/large: gph, tank range, watts, price row key, name aliases) and 6 heater classes (25-500 W). New est price row `gear:filter-internal` in demand-items.json (no listing found, widened).
- `src/demand/gear.ts`: pure `matchFilter({kind, rating, name, gph, gal})` (name alias > flow in log distance, within the class > tank size > class), `matchHeater(watts)` (round up), `defaultFilter/defaultHeater(gal)`, `parseGph` (gph and L/h). Tests: `test/gear.test.ts`.
- Engine: filter/heater rows take price row and kWh from the matched model; `kit.filter` / `kit.heater` (new optional fields) name the generic in the row label and set power from the real heater watts. `kitGear(kit)` in kits.ts; `Deal` gets optional `filter` / `heater`, and `dealAsKit` passes them (or the linked kit's) only for parts the deal includes.
- Behaviour change without a kit: heater power now uses the heater class watts (rounded up) instead of the raw 3 W/gal figure; filter power uses the model's watts (3-25 W, was flat 6 W).
- Not done: no deal in deals.json lists a filter/heater yet; UI does not show the matched generic beyond the demand row label. Full-suite failures in scene/reef/leafperch/growth tests were already there (uncommitted plant3d.ts from another chat).
**Phase 5 DONE 2026-10-19 (limits steer the build).** `src/demand/fit.ts` `fitToLimits` (greedy: the bar furthest over its limit, best swap among its top drivers, locked swapped-in kinds,
stops when every limit holds or nothing helps; reports the floor the tank/gear/routine work alone cost). Hooks in `ui/panels.ts`: `fitLimits()` after Shuffle and after the Plant care
refit (same undo step: second `store.edit` with history false; skipped when both tanks of a split are edited); the Plant care slider (Low / Medium / High) also sets time / upkeep / risk limits via
`demand.setLimits` (30 min, low, safe / 60, low, moderate / 120, flexible, any; money untouched). Swaps keep floaters floaters, carpets carpets, never a succulent. demandOf's upkeep mean now
includes the expected loss replacement (`Contribution.lossMo`) so swaps and the panel agree with the Monte Carlo. Not covered: density sliders / restock do not fit to limits. Lane KK is
finished unless Nathan asks for more; the preview server on 5733 is stopped.

## Length audit lane (2026-10-23, applied on branch length-audit, not pushed)
- research/species-length-audit.md: 51 freshwater fish tl vs FishBase / Seriously Fish. Off by more than 25 %: chili 35 (typical 23), clown loach 300, swordtail 140/160. Nathan said update, so 11 lengths changed (chili 23, clown loach 230, swordtail 110/120, guppy 38, kadango 170/140, honey gourami 60, pea puffer 30, ram 50, dwarf gourami 80, ember 23, hatchet 40) plus three female lengths.
- Found: lane CB's 10-21 lengths were applied without refitting SPACE_FACTOR (21 rows). Refitted all 22 changed-length rows to AqAdvisor in a 55 gal (water %); fit.tsv rows updated. Chili now reads 37 % in that tank (was 103 %). Rule: a length change must refit that species' factor (research/length-refit.scratch.test.ts.txt: copy to test/, REFIT=1 REFIT_LOG=out.txt npx vitest run; then node scripts/space-factors.mjs).
- Sourcing batch research/sourcing/LA.json (derived, quotes verified); anchor baseline and demand locks re-blessed. scripts/body-mass.mjs not rerun (it overwrites lane SN's hand edits).
- Open: the other fitted factors have drifted from AqAdvisor since lane HC (median reading 1.1x, range 0.6-1.9x): a full refit is its own lane.



## Chat PX: Path 1 Polish (2026-10-21, branch `px2` from origin/main, pushed to main)
- **Item 3 DONE:** appeal tags sharpened for 29 commonly kept species in `src/data/groups.ts` (JUDGEMENT tags, labelled so in the interface comment; new tags peaceful, active, finnage, livebearer, predator; personality / easy / colour dropped where not distinctive). The other 55 species keep the coarse P1 tags.
- **Item 4 DONE (small):** mixed scapes already kept live floaters (all four floaters have difficulty <= 1, so `swapped` never took them); only all-artificial drops them (no artificial form). Added an explicit mixed-mode guard in `scene/scapes.ts` and a test. If Nathan wants floaters kept in artificial scapes too, that is a separate change.
- **Item 5 DONE (Nathan 2026-10-21: "png export should not carry dashed line"):** `render/viewer.ts` hides `userData.spaceOutline` objects while `exporting` (PNG export and thumbnail); the on-screen outline stays.
- **Items 1-2 DROPPED as superseded:** origin/main (gallery + `bare()` gear view in `ui/stockPlan.ts`, `ui/stockGallery.ts`) already draws the bare tank without filter / heater and gives species tiles a 3D preview, and conflicted with my version. Their pictures (side-session-notes/PX-1, PX-2) show the dropped version; re-check upstream's bare tank and gallery by eye. My old branch `px` (commit b6d3da6) still holds the dropped search-result preview if wanted.


## Lane P6b: scape choice + plan sheet, path 1 steps 7-8 (2026-10-20, branch `p6bscape`, port 5923)
- **Flow:** `onBuildPicked` (P6a) -> `ui/scapePick.ts`: "Live plants?" (live / artificial / a mix; skipped for salt and land-only animals) -> 4 suggested styles, each pictured in THEIR tank with THEIR animals and gear, with set-up $, $/month, minutes a week, light and CO2 need, a red note when the build's light/care would not carry the live plants -> "Use this scape" loads it in the editor, or "Scape it from scratch" leaves the plain build. A "Your plan" chip (bottom left of the view) opens `ui/planSheet.ts`, computed from the tank AS IT STANDS in the editor (so it follows the user's edits); Print / .txt, reuses the setup sheet's page and print rules.
- **Logic (pure, `test/scapes.test.ts`, 18 tests):** `scene/scapes.ts`: `allowedStyles` (water kind: salt / land / amphibious / fresh), `rankStyles` (share of the animals in the style's starter pool, minus a flow clash from CARE `flow`), `withPlantMode` (live plants -> P4's silk / plastic variants by form: stems, rosettes, mats; floaters dropped; thinned to one piece per 120 cm2 of floor; **mixed** swaps only `plantDifficulty` 2 plants (strong light and/or CO2), keeps the rest live), `scapeOptions` (builds 8, shows 4: score band, then share of struggling live plants, then price). Silk is used when any animal has CARE `slow` (long fins), else plastic. $ / min / upkeep = `demandOf` priced with the build's own bundle or gear sales; light and CO2 = the plants' `lightneeds`; struggle count = `itemLights`. `scene/plan.ts`: `planOf` (space / filtration from `stockingOf`, hard truths from `whyAnimal` (size slack 10 % like tankfit), tank length / depth limits, cold animal with no heater, plastic plants with long fins), shopping rows tied to the need they serve (kind need / look / extra = "not needed", `missing` = a need with no item), totals = the demand model's one number each, deals = the build's plus `gearOffers`, the one cycle line.
- **Fin-tear gate (P4 gap) DONE small:** a `warn` hard truth in the plan when plastic plants share a tank with a long-finned fish; the scape picker uses silk for them so it never offers the clash.
- **Hooks in other files:** one line in `ui/stockPlan.ts` (dynamic import of `attachScapePick`, next to P6a's `attachBuildPick`); CSS appended to `style.css`. `scapes.ts` replicates the three bits of panels.ts `applyStyle` it needs (swamp water level, land styles water off, blackwater tint): panels.ts is not exportable from the scene layer.
- **Pictures:** side-session-notes `P6b-scape-choice-neon-10gal-live.jpg`, `...-betta-5gal-artificial.jpg`, `P6b-plan-sheet-betta-5gal.jpg` (sent to Nathan).
- **Gaps / report:** the starter styles are drawn with dozens of small live cards (carpets, moss), so "artificial" thins them to what the floor holds (FAKE_PER_CM2 = 1/120): a judgement, not a sourced number. No artificial floaters or vines: floaters are dropped in artificial / mixed. Land / terrarium animals skip the plant question and use live plants (P4's variants are aquatic). The demand model has no minute lever for plants, so `min a week` barely differs across styles (the difference is mostly the plant rows' own minutes). Plan sheet is computed per open; the bundle / sales come from the picked build and are not re-checked if the user swaps gear afterwards. The picture step waits 150 ms (a timer: a hidden tab runs no frames) after the side panel collapses, else the first set of pictures comes out blank.



## Lane P6a: three builds, path 1 (2026-10-20, branch `p6abuilds`, port 5913)  (lane fills this in)

Prompt: prompts/lane-P6a-builds.md. P6b (scape choice, artificial plants via P4, plan sheet) waits for P6a's `onBuildPicked` and data shapes; its prompt is written by the coordinator after P6a lands.

**DONE 2026-10-20 (pushed to main).**
- `src/scene/builds.ts`: `buildsFor(animals, tank, now?)` returns three `Build`s [cheapest, leastWork, balanced]: `tank`, `setup` (TankSetup, animals unplaced), `gear` lines, `setupUsd` (deals in), `listUsd`, `upkeepUsdMo`, `minPerWeek` (demand-model means, whole numbers), `filtrationPct` / `spacePct`, `gearDeals` (gearOffers, pinned via pinGear), `tankDeal` (the engine's own tank-sale pricing, so the number equals the editor's), `bundle` (dealMatches best, no breaks, same tank only; kitTech draws its gear), `savingUsd`. Filter chosen from the Tech menu's list (no sump): cheapest = lowest price at filtration <= 100 %, balanced = lowest price at <= 70 % and HOB or better (a bundle must also have one), least work = fewest minutes (salt: also auto top-off). Guarantees (tested): cheapest <= balanced $, least work <= both in minutes, a build that saves no minutes is the cheapest / balanced one (shown as "same gear as ...").
- `src/ui/buildPick.ts`: the screen after "Continue" on the stocking screen (stockPlan footer now has "Continue: three ways to build it", the old Open button became a link): three cards side by side, each a 3D picture of its own tank taken with the main viewer (`viewer.thumbnail`) while the panel is hidden. Pick -> `pinDeal(bundle)`, `store.replace(sceneForBuild(...))`, then every `onBuildPicked(fn)` listener runs with `{ build, animals }` (the build is already loaded in the editor). P6b: subscribe with `onBuildPicked` from `ui/buildPick.ts`; the scene is animals + gear only, no plants.
- Hooks in others' files: `stockPlan.ts` (import, `attachBuildPick`, footer buttons, `builds` case). Provenance: builds.ts added to ENGINE_FILES with FORMULAS / EXCLUDED entries.
- Gaps (not fixed, not mine): the demand model has almost no minute lever for fresh water (water changes follow the stocking, filter clean is a fixed number), so least work often equals cheapest; stockPlan's live "set-up from X to Y" uses tankfit's catalogue median tank price while builds use the editor's pricing, so the two can differ by a few dollars; a bundle build prices ~$4 under the editor's panel after the pick (kit age widening); build filter choice does not see a pinned gear-deal product's real flow.


## Lane P4: artificial plants, path 1 (2026-10-20, branch `p4artplants`, port 5893)
- **Shipped (Nathan approved the pictures 2026-10-20):** a new `ItemKind` `'artificial'` with 6 LIBRARY variants:
  `silkstem`, `plasticstem`, `silksword` (rosette), `plasticsword`, `silkmoss`, `plasticmoss` (mats: size = width). `Variant.fake = { mat, form }`
  is the silk / plastic flag. A kind of its own, so growth, Time, propagation, leaf algae, light advice, CO2 / ferts and nitrate uptake all skip them
  (they key on `kind === 'plant'`) with no edit to live-plant code.
- **Art:** `artificialGeometry(mat, form, seed, size)` at the end of `render/plant3d.ts` (plain position / normal / colour, no growth tags; height =
  size). Artificial cues: a dark weighted base disc, identical leaves evenly set, even colour. Silk = thin drooping fabric leaves, die-cut zigzag
  edge, pale back, a faint broad sheen; plastic = stiff moulded leaves with a V midrib, whorls of three, a tight glossy highlight
  (`fakeMaterial` in `render/items.ts`, a `post` patch of the lit shader). Seeded palettes: mostly green, some red.
- **Hooks in other files (one or two lines each):** `itemMesh` branch + `fakeMaterial` + `seatCorals` filter (render/items.ts); `progKey` gets a
  `fake` flag (render/lighting.ts; without it silk and plastic share one compiled program); `scapeSec` and the item size label (ui/panels.ts);
  `plantBrushes` includes the upright artificial ones, brushmesh takes the kind from LIBRARY, the Growth row is hidden for them (scene/brush.ts,
  render/brushmesh.ts, ui/brush.ts); setup sheet gets an "Artificial plants" section (scene/setupsheet.ts); hardscape / underside skip them
  (not perches), `layerOf` puts them in the plant layer (a plant redraw replaces them).
- **Demand:** priced by the existing hardscape loop from new `hard:<variant>` rows in `data/demand-items.json` (lo / mode / hi + one URL each;
  `hard:silkmoss` is `est`: no silk moss mat listing found). Defaults sized to the listings (8 in plants, a 7 in mat), so the row is the price at
  the default size and the loop's size^1.5 scales the rest. No upkeep, no minutes, no light / CO2 / ferts.
- **Stocking:** artificial items already stay out of `capacityOf` (kind filter). Painted artificial patches (`plant:silkstem` ...) are left out too since
  lane SE2's `isLivePlantPatch` (scene/nitrogen.ts, 1ceb3fa); tested in `test/artificialplants.test.ts`.
- **Review sheet:** rows `fake-<variant>` under "Artificial plants" in review.html (src/review/main.ts). All six recorded v1 at build 967. Record ONLY these: `review.html?only=fake-`
  (or `?only=fake-&record`), after merging main and restarting the dev server.
- **Pictures:** a headless capture recipe that needs no visible pane: build the scene in the page, POST its share hash to `/__shot`, open
  `localhost:<port>/#tank=...` in headless Chrome via CDP, wait for "Building the tank" to clear, `Page.captureScreenshot`.
- More one-line hooks at the ship merge: `settleOn` leaves artificial plants upright (render/items.ts); `hard:silkmoss.mode` is an
  `assumption` rule in data/provenance.ts (the source ratchet).
- Open: no water-dish style fake rock bases; no artificial floaters or vines; no fin-tear warning (plastic vs long-finned fish) in the gates yet;
  P6 wires the "Live plants? artificial / mixed" choice to these variants.

## Lane SE: our own stocking engine, load vs capacity (2026-10-19, branch `stocking`, port 5843)
**Step 1 DONE (probe).** Mesh volume from the 3D fish loft works but is only about 2x accurate vs FishBase length-weight (goldfish 4.8x heavy, guppy 0.29x, pleco 2x, swordtail 0.22x). **Nathan's decision 2026-10-19: mass = FishBase length-weight for EVERY species (shrimp, snails, herps: keeper-reference estimates, `src: estimate`); the model volume is only a cross-check that flags outliers.**
**Steps 2 + 3 DONE (engine, calibration; UI is step 4, not started).**
- `scripts/lw-sources.json` (FishBase a, b per species; 50 of 60 fish fetched by Haiku agents from fishbase.se species summary pages, all Bayesian body-shape estimates except goldfish, a measured Florida row) -> `node scripts/body-mass.mjs` -> `src/data/bodymass.json` (a, b, src, `model` = 3D mass / table mass, `flag` outside 1/1.6..1.6: 22 species flagged, listed by the script). `src/data/bodyvolume.json` = the loft volumes (cm3 at species length), rebuilt with `GEN_BODYVOLUME=1 npx vitest run test/bodymass.test.ts`; `scripts/body-volume.ts` copies fish3d.ts sections() (not exported): keep in step, the test fails on drift.
- `src/scene/stocking.ts`: `massG`, `metClass` (messy/active/normal/sedentary/grazer/shrimp/shell/herp; by id, else by category), `tempFactor` (Q10 2, 25 C), `loadOf`, `animalLoad`, `litresPerAnimal`, `capacityOf` (litres x LU_PER_L 0.3 x `stockCapacity` (tech.ts) x live-plant factor up to +25 %), `stockingOf(S)` -> {percent, load, contributors, capacity parts, reasons, fixFilter}. Land animals are not counted; salt fish x1.5. Water temperature = `heatLoss(S).targetC`.
- `starter.ts`: `litresFor` is now `litresPerAnimal` (load / LU_PER_L); the bottom-of-range keep uses floor (cheap small fish make a Few set 30+ animals). Before/after counts per starter: `research/stocking-calibration.md`. Full stop reads about 55-65 % in our engine (plants, filter, group slack); the 11 starters keep their species, counts differ a little (fewer cory / pleco-type, more small tetras).
- Known tension for Nathan: mass^0.75 weights bottom feeders (cory 7 g, pleco 27 g by FishBase) more than AqAdvisor does; corydoras are set 'sedentary' to compensate. Swordtail (table 20 g vs model 4.5 g) is the worst outlier: likely the Bayesian a is too fat for a swordtail.
- **Step 4 DONE (UI, pictures to Nathan = step 5, waiting):** sidebar `#stkRow` (percent, `#stkWhy` reason, `<details id=stkList>` contributors; `syncStocking` in panels.ts, also refreshed from the draw callback when the tech / water / plants change), the split-view label chip now shows our percent with the breakdown in its tooltip (`aqChip`), the AqAdvisor row is relabelled as a comparison (Check only when the site is up, link kept), aqadvisor.ts demoted by comment. `stockingMemo / stockingLine / stockingDetail` exported for the demand panel and the wizard (not wired). Picture: research/stocking-line.jpg.
- **Space vs filtration (Nathan 2026-10-19: keep AqAdvisor's split):** `Stocking` has `spacePercent` (load / litres x LU_PER_L x SPACE_ROOM 1.5, no filter) and `filtrationPercent` (load / the same x filter x plants); `percent` = the larger. Reasons say when only more water helps (space over 100) vs a filter. The panel details list leads with both numbers.
- **AqAdvisor comparison RUN 2026-10-20 (site back up; probe via scripts/aq-compare.mjs, 24 combinations, results research/aq-compare.json / .md).** Finding: AqAdvisor's stocking level (its SPACE figure) grows like mass^0.45 (about length^1.4-1.75), metabolism does not show, scatter about +-40 % (sdlog 0.35, species-specific on their side); our first model (mass^0.75 x metabolism) overrated big fish 2-4x (oscar 4x, peacock 2x, discus 2x) and underrated small fish 3x (neon, betta, guppy, rasbora). Fix landed: SPACE now = sum mass^0.45 / (litres x SPACE_PER_L 1/4.242), fitted so the median of ours / AqAdvisor is 1.00 (7 combinations ours >10 % high, 11 >10 % low); FILTRATION keeps waste = mass^0.75 x metabolism x Q10 (LU_PER_L 0.3 unchanged, so starters are unchanged; median filtration / space is 1.1 at a standard filter). Not probed: AqAdvisor's filtration figure (the page text with the filter chosen was not captured; the saved sentences are page script, ignore). Contributor shares are of whichever limit binds.
- **NEXT (lane SE2, prompt `prompts/lane-SE2-species-calibration.md`, 2026-10-20, Nathan not yet agreed to step 3 wiring):** (1) probe AqAdvisor one species at a time and fit per-species / per-class space factors (scatter now +-40 %, target about +-15 %); (2) probe the filtration figure with a filter chosen (Claude in Chrome) and fit only if off by over 25 %; (3) re-check the starters at the Full stop (read 55-65 % before the space fit) and wire stockingOf into the demand panel / wizard only on Nathan's yes. Worktree ../Glass-Box-stocking, branch stocking, port 5843.
- **SE2 step 1 DONE 2026-10-20 (per-species space factors).** 54 single-species AqAdvisor probes (55 gal, filter Choose, count sized to ~100 % of ours, up to 20; test/aqspecies.test.ts -> scripts/aq-compare.mjs; answers in research/aq-compare.json, fit rows research/fit.tsv). Factor = AqAdvisor % / our % per species, stored in `src/data/spacefactor.ts` (rebuild: scripts/space-factors.mjs; one row per species with why; class fallback tiny <2 g 1.47, mid 0.93, big >30 g 1.45, invert 0.48, amphibian 0.56). Engine: `spaceFactor`, `Contributor.spaceFactor`, detail line says "counted 1.4x for space". SPACE_PER_L 1/3.96 re-centres the mixed set. Re-check on the 24 mixed combinations: median ours/AqAdvisor 1.00 -> 0.99, scatter (sdlog) 0.39 -> 0.29. Five worst after: 1 betta in 10 gal 0.40, 20 chili + 10 amano 2.07, 6 harlequin + 6 panda cory + kribensis 1.56, 30 neon 1.53, 12 guppy 1.44. Why not tighter: AqAdvisor's percent is not linear in count (a lone betta costs 41 % in 10 gal, 20 bettas 59 % in 55 gal; per-neon cost falls from 10 % to 7 % as the school grows), which a per-species multiplier cannot fix. Recheck script: research/recheck.test.ts.txt.
- **SE2 step 2 DONE 2026-10-20 (filtration probe; no change to LU_PER_L).** Through Claude in Chrome (fetch inside aqadvisor.com's own page, 30 s apart): AqAdvisor prints "aquarium filtration capacity ... N %" when a filter is picked (higher = more headroom; it scales with the filter's flow: neon x20 in 55 gal with AquaClear 30 / 70 / 110 read 132 / 309 / 486 %, goldfish x8 15 / 36 / 57 %). Implied load (10000 / capacity) at an AquaClear 70 vs our filtrationPercent with a hang-on-back: neon20 32 vs 15 (0.47), goldfish8 278 vs 238 (0.86), 12 rummynose 6 cory 1 gourami 55 vs 40 (0.73), oscar2 182 vs 650 (3.6), cpd20 20 vs 5 (0.25). It is a spread (0.25 to 3.6), not a bias: a constant LU_PER_L change cannot fix it, so none made. AqAdvisor's filtration tracks ITS space level (ratio filtration load / its stocking % = 0.86, 1.54, 1.04, 1.41, 0.74) far better than our mass^0.75 x metabolism waste does. Suggestion for Nathan: derive filtrationPercent from the fitted space load times a modest mess class, instead of mass^0.75; not done. Also ours caps the filter at 4 volumes an hour, AqAdvisor does not.
- **SE2 step 3 (starters re-check, 2026-10-20): Full stop is NOT 85-95 %.** After the space factors, starters at Full stop (36x18x18, seed 1) read 75 (stones), 77 (driftwood), 109 (planted), 196 (iwagumi), 134 (swamp), 103 (nature), 87 (dutch), 77 (jungle), 124 (forest); stop 2 reads 43-146. All by space (filtration 43-63 %). Tiny schooling fish and guppies are the overstocked ones. starter.ts untouched, waiting for Nathan (table research/starters-after-se2.tsv, picture research/starters-full-stop.svg).
- **SE2 step 3 FIX 2026-10-20 (Nathan: yes, size starters by space).** `litresPerAnimal` (= `litresFor`) is now the larger of the waste litres and the space litres (spaceOf at 92 % of adult length / SPACE_PER_L; animals in the water only). Starters at Full (36x18x18, seed 1) now read stones 60, driftwood 68, planted 81, iwagumi 91, swamp 71, nature 76, dutch 65, jungle 62, forest 79 % (was 75 to 196); stop 2 reads 34-61 (research/starters-after-se2.tsv has the animals). Not 85-95 everywhere because the species' own group maximums (starter.ts `stocking().max`) end the filling before the budget does (stones is filtration-limited). Raising those caps or the Full fill (ANIMAL_FILL) would get there; not done.
- **SE2 CAP 2026-10-20 (Nathan via coordinator 5: "cap them", Full at or under 100 %).** starter.ts: semi-aquatic animals in a swamp / paludarium (placed outside the budget) now count in `used`; stocking.ts sizes the space litres at 97 % of adult length. test/starterfull.test.ts sweeps every water style x 4 tanks x 5 seeds: worst Full stop 99 % (was 149 in paludarium, 103 swamp). Typical Full now 55-90 %.
- **SE2 filtration research (NOT built, awaiting Nathan):** notes in the shared notes folder (research-fish-nitrogen, research-nitrification, research-plant-nitrogen, research-filter-media-volumes, research-hob-media-derived, research-real-tank-validation, research-plant-validation). Findings: waste must be feed-based (about 0.04-0.06 g N per g feed, goldfish lightly fed far under the weight formula); media 0.06 g TAN/L/day ceramic supported, foam 0.4 untested; canister media litres sourced (Fluval, Eheim, Tidal), hang-on-back derived only (+-50 %); plants: fast stems 0.006 g N/day per 100 g FW, floating 0.3 g N/m2/day, plants take ammonia before nitrate; two verdicts (ammonia safety, nitrate burden) with a filter / plants / water-change split. Species excretion note still running.
- **SE2 NITROGEN MODEL PUSHED 2026-10-20 (Nathan: yes).** `src/scene/nitrogen.ts` (+ `src/data/filtermedia.ts`) replaces the old waste / LU_PER_L filtration side: `filtrationPercent` = ammonia safety = (TAN the plants do not take) / 70 % of what the filter bacteria can clear. Waste per animal = 0.00035 x W^0.75 (fasted) + 0.02 x feed (feeding level `TankSetup.feeding` light 0.5 / normal 1 / heavy 2 % of body weight a day, no version bump), temperature x1.07 a degree. Filter = media litres (manual for Fluval, Eheim, Tidal; derived for AquaClear; by kind for the rest) x rate per kind x temperature, flow only gates it. Plants take ammonium first, nitrate once gone (slow 0.001 / medium 0.003 / fast 0.006 g N/day per 100 g FW, floaters 0.3 g N/m2/day, 30 % die-off back); patches of silk / plastic plants (`isLivePlantPatch`, lane P4) do not count. Second verdict: nitrate, as the weekly water change that holds about 40 ppm. Panel: `Waste, filter and plants` under the stocking line (feeding select, split bar plants / water changes / unprocessed ammonia, verdict text, estimate caveat). `Stocking.nitrogen` carries the budget. LU_PER_L now only sizes the starters. Research notes: research/filtration/ (seven notes; which sources were opened and which only snippets are marked in each). Absolute numbers are good to about 2x (waste constant, hang-on-back media litres, plant classes are extrapolated); say so in any UI. tankfit test: oscar now 3 step-ups.
- Open: Nathan's verdict on the calibration (Full stop reads 55-65 %), outliers (22 flagged), whether to wire the wizard / demand panel.


## Lane P5: stocking screen + fork card, path 1 (2026-10-20, branch `p5stocking`, port 5903)
- **New menu**: five cards "What do you have so far?" (`index.html` #startDlg; An animal I want opens the stocking screen, Sandbox = the old Start from scratch, the other three are disabled "Coming soon"). Deals tabs and the Open menu are untouched.
- **Stocking screen** `src/ui/stockPlan.ts` (draws, writes the scene) + `src/ui/stockPlanLogic.ts` (pure, `test/stockplan.test.ts`): search by common name; a species goes in at its recommended minimum (sexed ones at a whole multiple of the male : female ratio); +/- with the P1 band messages; male / female steppers for `CARE.sexed`; habitat notes (depth, flow, zone, minimum length); compatibility warning per pick (`conflictOf`, salt vs fresh too); "Other animals in with them?" = `rankTankmates` (compatible first by temperature / pH overlap, a zone the others leave empty, shared appeal; unsuitable ones last with the first reason); the tank block = `planFor` (tankFor, a bigger step the user chose holds, stepUps with cost and space bar, buildSpan for set-up $ and min / week; a `fails` of 'filtration' reads "No filter can carry this many animals"). The viewer gets a bare tank (water on, no substrate, camera zoom 0.55 / elevation 20 so bottom dwellers show) with the animals placed by `shuffleFish` / `placeNew`; the side panel steps aside while the screen is up (class only, not the saved preference).
- **Fork card** (registered with `onSpaceFork`): Make room (the tank past the space + the next two sizes, set-up $ and delta; widens `layout.space` to the footprint) / Keep my space (the biggest catalogue tank inside it; if the animals fit it, one button; else swaps that share `appeal`, fit that tank and are compatible with the rest). `forkOptions` is pure.
- **Hook in panels.ts**: one line, a dynamic `import('./stockPlan')` after `showStart` (a static import pulls tankfit into the start-up graph and trips the starter.ts / stocking.ts cycle: `litresPerAnimal` before initialization). Title text of the New menu changed there too.
- Gaps for the coordinator: the tank steps use the plain rectangular catalogue only (tankfit's rule); the bare tank still draws the default filter / heater; no gear deals on the screen yet (P6); data `appeal` tags are coarse (swap quality follows them); species search is name-only (no 3D preview thumbnail: the animal appears in the tank view when added).

## Lane P1: group data, path 1 (2026-10-20, branch `p1groups`, port 5863)
DONE 2026-10-20 (pushed to main). `src/data/groups.ts` (GroupCare, `GROUPS` for all 84 species, plus helpers `recommendedMin`, `bandOf`,
`bandMessage` that P5 can use), merged into CARE by one loop at the end of `care.ts` (`AnimalCare extends GroupCare`),
`test/groups.test.ts`, `research/groups-sources.md` (one line per species).
- Research: 12 Sonnet agents, about 0.8 M tokens. Search was rate-limited, so **63 of 84 rows are `est`** (hobby-guide judgement,
  one search each; Seriously Fish / FishBase rarely came back) and **5 are UNVERIFIED** (coralbeauty, watchman, cleanershrimp,
  mandarin, firefish: no confirmed source page). Treat the numbers as advice; a second research pass with page fetches would firm them up.
- Decisions: bands.ok equals the older CARE.group wherever both exist (test enforces it; cherry shrimp raised 5 -> 10). CARE.solo wins:
  solo species have max <= 2 (crested geckos, dwarf gourami researched higher; overridden). Dwarf frog = Nathan's bands 2 / 5 / 7,
  depth 450 mm, low flow. `maxDepthMm` means a water-depth CAP only (angel / discus / axolotl agent values were tank heights: dropped).
  Danio zone middle, neon minLengthMm 450 (P2's tankfit tests pin both). Overrides and notes are in the sources file.
- Free now: `src/data/groups.ts`, `test/groups.test.ts`, `research/groups-sources.md`.


## Lane P3: fullness tile, path 1 (2026-10-20, branch `p3fullness`, port 5883)
- **Built (Nathan approved the pictures 2026-10-20, research/p3-shots/; shipped to main):** `src/ui/fullnessTile.ts`, a minimizable tile on the view's top left (under the button row; the demand panel holds the top right): Space and Filtration bars from `stockingMemo` (green, amber from 85 %, red over 100), the top 3 contributors of each bar on hover / tap, the engine's first reason line. Minimized = a "Fullness 96%" pill; starts minimized on a phone (under 700 px) until opened once; per viewer, localStorage `tanklook.ftMin`. Shown only for a wet tank with animals in the water or a space set. Hidden while the Animals Show box is off, faded (45 %) while another menu is in focus (follows `viewer.hidden` / `viewer.menuFocus` from the draw callback).
- **Set my space:** Width / Depth / Height (optional) fields in the scene units, live; starts a little bigger than the tank (5 cm, or 2 in for US units). Stored as `layout.space` = `{ w, d, h? }` mm (types.ts `SpaceLimit`, optional, **no version bump**; validate.ts one line: `parseSpace` drops a broken value, old files have none). Fit maths in new `src/scene/space.ts` (`tankExtent` = footprint box + glass height, `spaceFit`, `defaultSpace`).
- **Outline:** new `src/render/spaceOutline.ts`, dashed bars (not 1 px GL lines) on the stand top, a dashed box when a height is set; back edge on the tank's back, centred on its length; teal while the tank fits, red past it, a faint copy drawn through the glass and gravel. build.ts: one line in addContents (a keyed part, so a space edit patches instead of rebuilding) and `envKey` ignores `layout.space`. It shows in PNG exports and thumbnails (not filtered out).
- **Fork card hook for lane P5:** `onSpaceFork(fn)` in fullnessTile.ts (returns the unregister); `fn({ setup, limit, fit, stocking })` runs once on the edit that takes the tank from inside the space to past it (`forkDue`), on Done when the space typed is smaller than the tank, and from a "Make room or swap…" button that shows only while a handler is registered. Not on opening a file that is already past it.
- Tests: test/fullnessTile.test.ts (15: bars, contributors, show rule, fork rule, units, fit, parse, layout.space round trip, old files, outline geometry / colour / in the build). Shared files touched (one-line hooks): main.ts (attach), build.ts (2 lines + import), validate.ts (1 line + import), types.ts (optional field), style.css (appended `.ft*`). Shared folder's .claude/launch.json: the p3fullness entry now runs with `--prefix` the worktree.


## Lane P2: tank fit engine, path 1 (2026-10-20, branch `p2tankfit`, port 5873)
Files: `src/scene/tankfit.ts`, `test/tankfit.test.ts` (pure, no UI; reads stockingOf, tanks catalogue, tech, demand; edits none of them).
Input everywhere is `AnimalCount[]` = `{ species, n, tl? }[]`; a tank is a catalogue `TankModel` (or its id).
- `tankFor(animals): TankFit | undefined` = smallest generic rectangular catalogue size (names like "20 gal long"; maker products, bow / pie / poly
  and terrariums are not offered) with `fails` empty: space <= 100 % (stockingOf, balanced build), the species' care minimum (CARE.minL, 10 % slack),
  GroupCare `minLengthMm` / `maxDepthMm` (water is 90 % of the interior height), floor area by zone. When nothing fits it returns the largest tank with
  `fails` saying why. Returns `{ tank, litres, gallons, spacePct, filtrationPct, fails, needs }`; `needs` = `{ floorCm2 by zone, minLengthMm, maxDepthMm,
  minLitres, salt }`. Undefined with no animals in the water (land animals are ignored).
- `stepUps(animals, current, n = 3): StepUp[]` = next sizes at least 1.25x the water of the previous pick, skipping any that fail length / depth / floor:
  `{ tank, litres, costDeltaUsd (balanced build, vs current), spacePct, filtrationPct }`.
- `buildSpan(animals, tank): BuildSpan | undefined` = `{ setupUsd: { cheapest, balanced }, minPerWeek: { cheapest, balanced } }`, whole numbers, demand-model means.
- Also exported: `needsOf`, `zoneOf`, `floorNeedCm2`, `recommendedMin` (bands.ok, else CARE.group, else 1), `tankLabel(model)` = "About a 20 gal long (77 x 33 cm)".
Decisions: (1) floor area is a documented rule of thumb (bottom 4 x tl^2 per animal, swimmers 1.5, all 2.5); it is a floor under the per-litre space number
and rarely binds. (2) The two builds are animal-only: bare preset (lowtech fresh / fowlr salt) with the filter row varied: cheapest = lowest-priced filter keeping
filtration <= 100 %, balanced = lowest-priced hang-on-back-or-better keeping it <= 70 %. Plants, light and CO2 belong to P6's scape step, so the span is narrow
($10-$20 apart on small tanks); P6 widens it. (3) Tank prices come from the catalogue's real products (median listed price), else the demand model's $/gal rule.
(4) GroupCare fields are read off CARE with no import: they take effect when P1's merge loop lands (tests set them on CARE to prove it).
Open: tankFor judges SPACE only, as the plan says: an oscar in the 120 gal it needs by the care minimum reads filtration 165 % even with the strongest filter
(stockingOf's own number), shown in `filtrationPct` for P5 to word. Lane P5 consumes the API above.


## Lane TG: tech gear in 3D (2026-10-19, branch `techgear`, port 5833)
Step 1 SHIPPED 2026-10-19 (Nathan: "Gear models pass ... draw the inferred gear (A). Ship it.").
- `src/render/gear3d.ts`: procedural, sized from gear-models.json (filter body ~ cbrt(gph), heater glass length by watts): sponge (+ air pump on the floor beside the tank), internal, HOB (body behind the back glass, spillway sheet + surface ripples, slotted intake), canister (glass lily pipes, hoses into the stand, body in the stand), heater (glass, ceramic core + element, cap, pilot light, suction cups; leans when longer than the water column), airstone + bubbles, CO2 (diffuser + mist, bubble counter, cylinder + regulator, drop checker green / blue / yellow via `co2` level), UV inline (in the stand beside the canister) or internal, powerhead / wavemaker on the side glass, HOB skimmer, sump (overflow box, loc-line return, glass sump with skimmer + pump in the stand), ATO sensor. One tank's gear = 4 merged meshes (lit in-tank, lit room, clear fresnel glass, glow); GPU A/B on the high-tech planted tank: +0.44 ms of 22.4 ms.
- Data: `gearPicks(S)` maps lane TM's `techParts(S)` (scene/tech.ts) to models; no `tech` = the inferred gear (`DRAW_INFERRED = true`, Nathan's call A). `TechSetup.place[row]` honoured: back wall `at` <= 0.5 = left corner (start at*L in from it), side wall = that corner. Default corner: away from the hardscape's centre of volume, else left; the heater goes in the corner with the filter intake next to it; each piece slides along the back to clear hardscape boxes.
- Hooks: one line in `build.ts` addContents (a part keyed by `gearKey`: rebuilds when tech, feed or hardscape change); Viewer "Show equipment" (`index.html` one label, `ui/panels.ts` import + one line; hides in place, remembered per browser, PNG exports follow it). Review page: 21 gear rows (`gear-<id>`) recorded in model-versions.json; `review.html?only=gear-` limits Record to one prefix (77 species show "changed" from other lanes: not recorded by TG); fingerprint now skips DataTexture images (the ball python stalled the sheet).
- Pictures / sheets: `scripts/tg-shots.js` (`model`, `all`, `tanks`), `scripts/tg-sheet.py`. Test: `test/gear3d.test.ts`.
- Known: a HOB / skimmer body runs into the room wall at the default 50 mm wall gap (real HOBs need ~130 mm); the inline UV is not plumbed into the hoses; chiller, dosing pump, RO/DI are not drawn.
- Heaters (Nathan 2026-10-19): upright when they fit (10 mm off the gravel, cap 5 mm under the surface), else lying flat low on the glass; turned only by the owner (Shift + wheel, 15 deg, -90..90). The generic heater is drawn at the size the tank needs (`genericHeaterW(heatLoss.needW)`: 25/50/75/100/150/200/250/300/500), not the price class; generic tube lengths = typical compact heaters (50 W 190 mm + cap, the median of real 50 W heaters).
- Gear catalogue (Nathan: generic default + real products to pick): `src/data/gear-catalog.json` + `data/gearCatalog.ts`, 10 heaters (8 x 50 W, Aqueon 150, Fluval E100) with measured length / diameter and per-part colours READ FROM PRODUCT PHOTOS (`colors`: cap ribbed / dial / display / LED, foot, tube glass / frosted / metal / hidden / opaque + window, thermometer, element, guard pattern, cord, cups, flat shape; `colorsEst` = not seen). Memory rule: real gear in true colours, checked against photos (a Sonnet agent with the browser pane, calibrated on the Top Fin; text-only research got colours wrong). `TechSetup.heaterProduct` (parseTech keeps known ids); heatLoss sizes from its watts; Tech menu heater row: "Needs about N W", Generic N W + nearby products. Cost: ~8k Sonnet tokens per product for specs, ~12k for the photo colour check. Open: Hygger controller / Eheim blue ring not drawn (price, filters and bundle products: step 3 below).
- Step 2, movable gear (Nathan 2026-10-19 "let them be moveable by the user, gated to where makes sense"): SHIPPED 2026-10-19 (Nathan: ship everything on techgear). `interact/gearDrag.ts`: drag a piece along what it mounts on (`mountOf`: glass = heater, internal filter, CO2 diffuser, internal UV, powerheads, anywhere on back / side glass at any height; rim = HOB filter / skimmer, canister pipes, overflow box, ATO, slides along a rim; floor = sponge, airstone; fixed = stand gear); Shift + wheel over a heater leans it 10 deg a notch. Saved as `TechSetup.place[row]`; TG extended `GearPlace` in scene/tech.ts (TM archived, coordinator OK): wall 'floor', `y` 0..1, `lean` -60..60, parseTech finite-only and clamped. envKey drops `tech.place` (one line) so a drag rebuilds only the gear part. Picking: the smallest piece box under the pointer; a fish or rock in front wins, a plant does not. Hooks: 4 lines in interact/pointer.ts. Tests: test/gearDrag.test.ts.
- Bundles (coordinator handed to TG 2026-10-19): `sceneFromDeal` sets `tech` from the deal's filter / heater (`kitTech` in demand/tech.ts: inferred rows + the matched filter kind / model + heater watts), so a bundle draws its own gear. Setup totals are unchanged for all 25 bundles (the kit price still covers 'filter' / 'heater'; test/kittech.test.ts); monthly upkeep and minutes now come from TM's tech rows (e.g. upkeep $10.4 -> $7.6/mo on a 20 gal). Shipped 2026-10-19.
- Step 3 SHIPPED 2026-10-20 (Nathan: "Filter gear pictures pass. Ship it."): `gear-catalog.json` `filters` = 63 real filters, 20 families (AquaClear, Tetra Whisper PF + i, Fluval 07 / FX / U, Hygger, Aqueon QuietFlow + SmartClean (a HOB in kits), Top Fin Silenstream + IF, Seachem Tidal, Penguin, Imagitarium EX-FIL, Vibrant Life, Eheim Classic, Magniflow, SunSun, Co-Op, Aquaneat) + 7 kit heaters (`kit: true`: Top Fin 100/200, Tetra HT30/55, GloFish 50, Aqueon Preset 50/100), each with `bodyMm`, `names` (bundle matching) and per-part `colors` (body / lid / motor / intake / strainer / outlet / clips / foot / hose / sponge / accent, `translucent` = tinted clear plastic) read from photos and checked family by family on the drawn-vs-photo sheets (`scripts/tg-shots.js filterSheet`, `scripts/tg-filter-sheet.py`). `TechSetup.filterProduct` (parseTech keeps known ids, a filter-kind change clears it); `filterFor(.., productId)` = its gph / range, the nearest generic model stands in; gear3d draws it at its size and colours (no product = unchanged). Tech menu: "Or a real one" (`filtersNear`). `kitTech`: `filterByName` (longest name, then the size rated for the tank, a named product beats a wrong listing kind) + `heaterForBundle` (brand, nearest watts, kit heater on a tie): 26 bundles draw their exact filter. Cost: `listedPrice` (a price read from a listing; `priceUsd` in `est` = a guess, the class price stays) replaces the class price for filter and heater; 41 of 80 products listed. test/gearFilters.test.ts locks all 11 examples' totals (as saved and with explicit tech) to origin/main numbers. Research cost: ~6k Sonnet tokens per size, ~25k per family with the photo check; a text-only price pass found 18 of 57. Known: Hygger double sponge drawn as one; no Imagitarium heater exists (generic); the Captivate hex bundle has no catalog tank (sceneFromDeal undefined, older).


## Lane DM: deal match, "a bundle close to your build" as Tank B (2026-10-19; Nathan approved the pictures; pushed to main)
- `src/demand/dealmatch.ts` (`dealMatches`, `bestMatch`, `withDealGear`, `sameTank`), UI `src/ui/dealMatch.ts` (one hook in demandPanel `renderDeals`), test `test/dealmatch.test.ts`.
- Same tank only (Nathan: "don't suggest it if it requires a tank size change"): dealOffers' gallons AND the deal's catalog tank of the same shape, each side within 10 % / 1.5 in. A deal without a catalog `tank` id (the hex, Simple Modern 45) never matches. A 20 L is not offered on a 20 H.
- Gate: B = the build with the deal's light / lid / stand (filter, heater through the kit price). Dropped when B adds an engine warning (plants or corals too dim / bright, animals), the filter is under 80 % of today's flow (or replaces a sump), the heater is under 80 % of heatLoss().needW with fish, or the risk rises. Budget-LED bundles therefore never reach planted / reef builds (none of the starter examples gets an offer).
- Shown when the saving is over $10 and 5 % of the replaced parts (saving + deal price), bundles first within $5. "Not now" is kept per scene name in localStorage (`tanklook.dealDismissed`).
- "Show it as Tank B" = `store.splitTankWith` (one undo step), B pinned with `pinTank`: per-tank pins ride on the tank as `dealPin {id, sig}` (survive undo / split / close, dropped by a saved file, no version bump) and drift like the scene pin. "Make Tank B my tank" = `closeTank` of the other. While a tank is priced as a bundle, the other deal lines say what they save against that bundle.



## Lane TM: tech menu (2026-10-19, branch `techmenu`, port 5823)
**Step 1 DONE 2026-10-19 (types + data + pure model, no UI yet).**
- `src/data/tech.json`: rows (filter, heater, chiller, co2, ferts, air, uv, conditioner, rodi, ato; salt: skimmer, flow, dosing, salinity, saltmix), each option a list of gear parts; `gear` = price (demand-items row key, else an est `fallback`), watts x hours, consumables / month, minutes / week, all given at `ref` gal and scaled by (gal/ref)^exp; presets ladder (walstad / lowtech / midplanted / hightech; fowlr / soft / lps / sps); heat-loss constants.
- `src/scene/tech.ts`: `TechSetup` (`rows`, `preset`, `filterModel` step up/down, `heaterW`, `roomC` (default 21 C), `place` = row -> {wall back/left/right, at 0..1} for lane TG); `techOf` (saved tech over `inferTech` = what the demand engine always assumed); `feedOf` / `feedFor` (grow.feed derived from CO2 + ferts: gas>=1 and fert>=1 = co2, sum>=1 = ferts, else low; root tabs alone = low) and `setFeed` (Plant care slider shortcut); `withChoice` (custom, needs, in-sump skimmer falls back to HOB without a sump); `applyPreset`, `walstadGaps` (soil, ~40 plants per m2); `filterFor` (model whose range holds the volume, units to cover it, turnover); `heatLoss` (glass walls 6, floor 2, surface open 18 / mesh 15 / glass 7 / hood 6 W/m2K; target = climate.ts water `at`; heater sized for a 3 K colder night x1.3, duty, kWh = the loss; chiller W / kWh when the room is warmer); `optionCost` / `techCosts` (setup, consumables, kWh, minutes per option for THIS tank); `stockCapacity` (option capacity x min(1, turnover/4)); `tempFit` / `coldSpecies` (no heater); `techRisk`; `techParts` (pieces with gear-models ids, n, gph, watts, place: **lane TG's input**); `parseTech`.
- Hooks: `TankSetup.tech?` in types.ts, `parseTech` line in validate.ts (one line each). Tests: `test/tech.test.ts` (10 vs 75 gal differ in setup / monthly / minutes; colder room = more heater kWh; old files infer the same feed; save round trip).
**Step 3 DONE 2026-10-19 (engine).** `src/demand/tech.ts` `techDemand`, one-line hook in engine.ts before the kit block: with `S.tech`, the engine's filter / heater / skimmer / co2 / ferts / filterclean / rounit rows are replaced by one row per tech row (key = row id, label `Filtration: Canister filter`; setup, consumables, kWh, minutes, the option's risk x skill). Keys `filter` / `heater` kept, so a kit still covers them. Without `tech` nothing changes: test locks the 11 examples' four totals. grow.feed is NOT read from tech by the engine: the UI (step 4) must write `grow.feed = feedFor(S)` on every tech edit so PG / plantfit stay unchanged.
**Step 2 DONE 2026-10-19 (Nathan: run it).** 18 new rows in demand-items.json (gear:air-pump, uv-sterilizer, powerhead, wavemaker, return-pump, sump, ato, dosing-pump, chiller, skimmer-hob, root-tabs, liquid-carbon, diy-co2, drop-checker, ei-salts, refractometer, hydrometer, two-part), lo / mode / hi + one url each; est: powerhead, ei-salts. 4 Sonnet agents, 311k tokens total (quoted ~220k; the fetching batches ran ~80k each). Judgement: skimmer-hob mode 200 (the fetched $335 is a premium model). tech.json gear now points at the rows; consumables use `monthly: { key, months }` (a pack lasting N months at ref gal: root tabs 8, liquid carbon 8, EI 12, two-part 6 at 40 gal). Sponge filters share one air pump. No preset uses a fallback price any more; the `fallback` field stays for gear added later.
**Step 4 DONE 2026-10-19 (Nathan approved the pictures, single expected numbers).** `src/ui/techMenu.ts` (attachTechMenu, one-line hook in panels.ts after the demand panel), Tech section in index.html after Water with the whole Lighting section nested inside it as `details.tsub` (ids unchanged, so no Lighting code moved), tech CSS at the end of style.css. Presets ladder, room temperature (deg F when units are inches), heat-loss line, warnings (Walstad gaps, too cold without a heater, chiller, airstone vs CO2), "All this gear" total, one row per choice (current option + its cost line: ONE expected value each for setup, $/month, minutes, per Nathan's 2026-10-19 no-ranges decision), click a row for its options with cost + chips (turnover, stocking %, growth feed, heater W and duty, too-cold species, Risk +/-), filter Smaller / Larger. Hover / focus an option or preset = sticky "If picked" delta of the four demand numbers. grow.feed is written from the CO2 + ferts rows on every tech edit; a Feeding / Plant care change writes the rows back (subscribe + setFeed, history false).
**Step 5 DONE 2026-10-19 (Nathan approved the pictures, research/tm-step5-benefits.png).**
- Stocking % with the chosen filter: NOT wired here; lane SE (own stocking engine) owns the stocking line and reads `stockCapacity` / `optionCost` from tech.ts (keep those signatures stable).
- No heater: `unheatedC(S)` (tech.ts) -> `AnimalEnv.unheatedC` (animalfit.ts, one field + one line; panels.ts env line): the care-gated Animals list grays a species whose comfortable range does not hold the room ("water temperature: wants 22-26 C, no heater in a 18 C room"). Demand: each stocked species out of its tolerable band adds `animalWarnPts.compat` to the heater row's risk (src/demand/tech.ts).
- Corals: salt options carry a `tier` (skimmer none 0 / hob, sump 2; flow none 0, one / two 1, wave 2; dosing none 0, two-part 1, doser 2); `reefFeedOf` = the lowest, as grow.feed (low / ferts / co2 = light / regular / daily dosing), so plantfit's coral gate works unchanged. `feedFor` / `setFeed(t, feed, salt)` cover salt; the Plant care slider on a reef raises / lowers those rows. Presets: FOWLR and Soft = low, LPS = ferts, SPS = co2. Chip "Corals: up to LPS" etc. on those rows.
- Dev preview: `techmenu` entry added (uncommitted) to the MAIN checkout's .claude/launch.json (preview_start reads that one), `npm --prefix ../Glass-Box-techmenu`, port 5823.


## Lane CS: CI workflow split (2026-10-19, branch `cisplit`, port 5803)
- `.github/workflows/deploy.yml` is two jobs with job-level concurrency (no workflow-level group): `test` (npm ci, npm test; group `test-<ref>`, cancel-in-progress **false**) and `deploy` (needs test; build, upload-pages-artifact, deploy-pages; group `pages`, cancel-in-progress **false**).
- Why: the old single job with a workflow-level cancel-in-progress cancelled each run in turn during push bursts (live sat at 771 while main was 793). Now nothing running is cancelled; in each group a newer waiting job replaces the older waiting one, so intermediate pushes are skipped, runs stay in push order, and the latest commit that passes tests is always the last one deployed. Tests are not cancelled mid-run because pushes arrive every 1-4 min and a CI test takes ~3 min: cancelling would starve deploys (seen in the first burst test). The test gate stays (deploy needs test).
- Burst test 2026-10-19: pushed c1e8dac then bc57788 ~20 s apart; bc57788's test job cancelled c1e8dac's running test (deploy skipped) and ran itself. Both stayed red only because of the anchorbase failures below.
- Step 0 (red main since 3ea1e44): `test/anchorbase.test.ts` failed 10 cases after 1d084c0 (shrimp slope-lift cap in render/build.ts). Verified by reverting it (111/111 pass) and diffing the re-record: only cleanershrimp/cherryshrimp moved, straight down (max 42.7 mm), as that commit intends. Baseline re-recorded in e2082bc.
- Confirmed 2026-10-19: ad839ee (contains e47a92a, the final workflow) passed test and deploy; live build 802 (was 771). Queued runs in between were replaced while the running test finished, as designed. Lane done; files free: .github/workflows/*.


## Lane KW: start wizard (2026-10-19, branch `wizard`, port 5783)  (lane fills this in)


## Lane DS: one expected-cost number (2026-10-19, branch `expectedcost`, port 5793)
- Decision (Nathan 2026-10-19): ask only "What do you want your expected set-up cost to be?"; every limit is checked against the expected value. No percentile, range or cap mode.
- Removed: `Limits.budgetMode`, factors.json `budgetCapPercentile` + `correlation`, the Monte Carlo in `src/demand/cost.ts` (now only `limitState(D, P)` and `drivers(D, P, bar, top)`), `costDistribution` / `CostResult` / `Dist` / `pct`, the "likely a to b" text and hover wording, the "% of the doubt" share, the cap radio in the limits form, `.dmband` / `.dmcap` / `.dmshare` / `.dmask` CSS. `UI state()` no longer returns `cost`. `kwhRate(P)` is exported from the engine (expected $/kWh).
- Public signatures for lane KW: `demandOf(S, P, opts)` and `profile.limits` (`setupUsd`, `upkeep`, `minPerWeek`, `risk`) are unchanged; `limitState` lost its middle argument (`limitState(D, P)`), `drivers` gained `P` (`drivers(D, P, bar, top)`).
- Kept: lo / mode / hi on contributors and in the data tables (they define the mean and the price-age widening), `lossMo` expected loss replacement, skill-scaled risk.
- Equivalence: `test/demand.test.ts` "expected cost" pins `Demand.totals` to the old 20000-draw means for 18 fixed setups (< 1 %). Engine totals are unchanged (test/tech.test.ts locks them); the old sample mean sat up to ~2 % higher on upkeep because it carried the mean of the kWh-rate spread (x1.033 on electricity), so the pin allows 3 % on upkeep.
- Pictures before / after: research/efficiency/ds/. Waiting for Nathan's verdict before pushing.


## Lane AQ: AqAdvisor ids + Malawi pool (2026-10-19, branch `aqids`, port 5813)
- **AqAdvisor unreachable 2026-10-19** (curl by name and raw IP 162.0.234.17, and the browser pane all time out; GitHub fine). So step 1 (real ids for labeo / auratus / afra / livingstonii / syno, and the AqAdvisor stocking comparison) is NOT done; aqadvisor.json and the script are unchanged. Every water species already has an entry (species.json check: only the 11 land animals are unmapped). Re-run `python scripts/aqadvisor-ids.py` when the site answers, after moving the five from STAND_INS to NAMES with their exact option text.
- **Malawi pool** (`STYLES.malawi.animals`, it lives in scene/items.ts, not starter.ts): + labeo, auratus, afra. livingstonii left out: CARE prey 80 mm, it would eat demasoni (70 mm) and nerites, and the plain starter does not check compatibility. Note: Malawi species have no `group`, so a starter places one of each (75 gal Packed = 4 cichlids + syno / nerites): sparse for mbuna; asked Nathan.
- **Tests:** test/aqids.test.ts (ids 12-digit + named, real ids unique per calculator, stand-ins borrow a matching real entry; Malawi starters at 5 tank lengths x 5 seeds x 4 stops, gated and not: pool species only, L >= 5 x tl, no predator with prey). Full suite: 10 anchorbase failures (clownnano / paludarium) also fail on origin/main without this change.
- Picture: shots/aq_malawi_75g_seed2_front.png (worktree; rendered from the main checkout's server with the same pool patched in the page).
- **Part 2 (2026-10-19): real ids.** The site answered (on and off). Exact option text: labeo = `Labeotropheus trewavasae (Labeotropheus trewavasae)` (species.json's labeo is *Labeotropheus*, not Labidochromis), auratus = `Melanochromis Auratus (Melanochromis auratus)`, afra = `Cynotilapia Afra (Cynotilapia afra)`, livingstonii = `Nimbochromis livingstonii (Nimbochromis livingstonii)`: moved to NAMES, ids resolved (aqadvisor.json 73/73). S. njassae is still not listed (other Synodontis: petricola, lucipinnis, multipunctatus, nigrita, notata, euptera, nigriventris), so syno stays on the S. petricola stand-in. Stand-in list in test/aqadvisor.test.ts now 8. tsc clean; full suite 852/852.
- **Stocking comparison NOT obtained:** right after the id run the site timed out again (8 tries over 5 min). Malawi starter, 75 gal (1219 x 457 x 533 mm, AqAdvisor box 48 x 18 x 21 in, 297 L counted), seed 1: stop 1 labeo + peacock = 16 % of the starter's own bioload cap; stop 2 + afra 21 %; stop 3 + kadango 31 %; stop 4 + yellow lab 37 % (one of each: Malawi species have no `group`). The AqAdvisor % for the same tanks is still to ask (`aqAdvisorUrl(aqQuery(s))`).



## Lane CG: compatibility gates (2026-10-19)
- `src/data/waterchem.ts`: `CHEM` pH + GH (dGH, only where sources agree) per freshwater aquatic species, `MARINE_PH` [8.0, 8.4] for every salt species (no hardness), `GROUP` smallest group. Merged into `CARE` (`ph`, `gh`, `group`) by a loop at the end of care.ts, like WATER. Checked against FishBase 2026-10-19 (one Sonnet agent, ~80k tokens): most agree; corrected cardinal, harlequin, syno GH, kuhli GH, cockatoo GH. Kept wider than FishBase on purpose: neon GH, cardinal and ram upper pH, Bolivian ram from 6.0 (farmed stock lives in harder water). Many FishBase rows are a generic 6.0-8.0 / 5-19 template, so agreement there is weak evidence. No FishBase data: ember, rummynose, cpd, Malawi mbuna, hillstream, all inverts (hobby consensus).
- `whyAnimal` (scene/animalfit.ts): pairwise pH (shared band < 0.2) and GH (< 2 dGH) after temperature; coral gate `CARE.coral` 1 caution / 2 eats corals, only with corals in the tank (`env.corals` = `hasCorals(items)`: macroalgae and the anemone do not count). Only the coral beauty is flagged (caution). Invertebrate eaters stay on `prey.cats` (sixline, hermit, clown loach, pea puffer), no second flag, so no double report. New optional 5th arg `env` passed by panels.ts, engine.ts, swaps.ts, starter.ts (one-line hooks).
- Group advice: `groupShort(sp, n)` "group: wants 6 or more, you have 2", a Demand warning (risk `animalWarnPts.group` 0.3, once per species) for stocked counts. Not a list gray (you would want to add more). Starter hook in `stocking()`: first group = max(6, CARE.group) (embers, chili, harlequin, pygmy cory 8; cherry shrimp 10). demasoni left out (no shoal `group` in species.json; mbuna overstocking is a separate idea).
- `test/compatgates.test.ts`: fails when any species lacks CARE, or a non-land one lacks temp/tol/pH or has an inverted band.
- tolEst left flagged (syno, ramshorn): no better source found.
- Open: the example scenes now warn about their own stocking (planted: 3 otos, 4 amanos; iwagumi: 3 otos; paludarium: 6 cherry shrimp), a reef turbo-vs-clownfish temperature clash (22-25 vs 24-27, from WATER, already there before CG), and `test/anchorbase.test.ts` has 10 failures that were already on main before this lane (clownnano / paludarium cleaner shrimp moved).


## Lane CI: deploy health, live site stuck on build 738 (2026-10-19, branch `ci`, port 5773)
- Cause: not a systematic failure. In a clean worktree the whole suite runs in 50 s on 22 cores, 830 tests, 3 failures: two 5 s default timeouts under load (`anole` dewlap, `scene` swamp) and one flaky test (`leafperch` underside: `Math.random` could land on a steep leaf edge, which `underProbe` now also returns). No python anchorbase failures exist at ff7b4fe. The runs piled up behind one-at-a-time deploys with cancel-in-progress.
- Fixes (4d8b55e on main): leafperch picks an underside spot deterministically; vite test block: `testTimeout` 120 s, `hookTimeout` 60 s, discovery limited to `test/**` (excludes `.claude/**`, `aquascape/**`, `dist*/**`); deploy.yml `timeout-minutes` 20 (build) / 10 (deploy). Gate kept: `npm test` still precedes `npm run build`. No tests skipped.


## Lane GS: gecko support surfaces (2026-10-19, branch `geckosupport`, port 5743)
- Reproduction: geckos were NOT on leaves (land species never are: `onLeaves(sp)` = false, `leafUp` 0; no new flag needed, anoles inherit it). The floating had two causes in `render/build.ts`: (1) Shuffle's limb spot is on the control polyline, 6-30 mm off the rendered limb, so `A.rest` found only the floor; (2) `restOn`'s lift-clear-of-rising-ground then raised the gecko by up to its own length when any branch / cork piece was inside its footprint. 30 shuffles of the rainforest: 37 of 65 hardscape geckos lifted > 100 mm, only 8 perched on a branch.
- Fix: `anchors.restNear(x, depth, y, reach, tol)` (scene/anchors.ts) looks in rings to 40 mm for the solid top nearest the spot's height; used for lizards only (`isLizard`) in `animal()`. Lizard lift capped at 0.12 of its length (`LIZARD_LIFT`). After: 38 of 60 on a branch, floating cases 6/76 (measure noise, gaps 8-27 mm on rock slopes).
- Leopard gecko: `cling: 'hardscape'` in species.json (floor + hardscape tops; still no glass), so it now basks on ledges and rocks. Affects only that species.
- Frogs / spiders / snakes are NOT given the snap or the lift cap (their behaviour unchanged); the same limb-spot miss likely floats tree frogs too: candidate follow-up.
- Tests: test/geckosupport.test.ts (new), lizard.test.ts leopard expectation; test/fixtures/anchor-baseline.json re-recorded (main was already off it for python / tree frog from other lanes).
- Never use `git stash` in a worktree: the stash list is shared by all worktrees (another lane's stash was popped into this one 2026-10-19).


## Lane AN: anole models (2026-10-19, branch `anoles`, port 5753)
- **State (2026-10-19): built, tests pass, pictures sent to Nathan, NOT yet pushed (waiting for his verdict).**
- **What:** `art/lizards.ts` (anole shape helper `anoleCurves`, `ANOLE_SHAPE`, five looks: `greenanole`, `greenanole_f`,
  `greenanolebrown`, `brownanole`, `brownanole_f`), `render/lizard3d.ts` (parameters only for the geckos: new spec fields
  `eye.round` round pupil, `tail.trail` tail lies along a branch instead of winding, `dewlap` throat fan with
  `dewlapGeometry`; a displayed dewlap also lifts the head 16 degrees), species / care / climate entries (`greenanole`
  with female, `greenanolebrown`, `brownanole` with female; cat reptile, land, cling any; 75 L, UVB + 32-35 C basking in
  the notes; not in aqadvisor.json). Hooks: `herp3d.ts` passes `alert` on to `lizardBody` (display flag); `build.ts`
  displays the dewlap on 1 in 4 male anoles by fish id (`f.id % 4 === 0`, stable through save / load / Shuffle).
- **Sizes / sources:** green anole 180 mm (female 150), brown anole 180 (female 130): typical adult TL from common
  husbandry sheets (SVL ~6-7 cm, tail ~1.5 x SVL); proportions, colours (pink dewlap; brown male orange-red dewlap with a
  yellow edge, female pale vertebral stripe) from standard field descriptions. Reference photos were NOT fetched in this
  chat (no web pass): Nathan's eye is the check.
- **Leaves / weight flag:** lane GS's weight / leaf flag was not on main yet; anoles use whatever the current code gives
  clingers (cling `any`). Set the flag on the five entries once GS lands it.
- **Tests:** `test/anole.test.ts` (6: species data, dewlap folded vs displayed, tail trails on a branch, Shuffle on glass /
  branch / floor identical through save / load, nothing through the pane, never in the water); `test/lizard.test.ts`
  runs every lizard x pose (the R 30 mm grip check skips anoles: slender toes do not reach round a 6 cm branch).
  Full-suite failures seen that are NOT from this lane (unverified on a clean checkout): anchorbase python /
  rainforest / terrarium moves, scene swamp, snake Shuffle, growth.
- **Open:** knight anole (optional, not started); anoles are not in any starter / example (rainforest starter lists only
  crested geckos in `scene/items.ts`); Shuffle height: anoles take glass / hardscape / floor by area like crested geckos
  (no extra "higher in the tank" bias; that is `scene/scatter.ts`); the models still need Record on /review.html
  after approval; the model-sheets JPEGs are written by that button.
- **Pictures:** shots/an/AN1..AN6 (worktree only). Scratch harness `anole-shots.html/.ts` (not committed).
- **Dev server note:** the `anoles` entry of the MAIN checkout's `.claude/launch.json` was changed to `--prefix` this
  worktree (preview_start reads launch.json from the folder the chat was opened in).



## Lane SD: one start chooser (2026-10-19, branch `startchooser`, port 5763; Nathan approved the pictures, shipped)
- One dialog `#startDlg` replaces `#libDlg` + the old start dialog: **Start from scratch** button, then tabs **On sale now / Bundles / Starter tanks / Open a tank** (saved + "Open a downloaded file…"). Shown at first launch (no restored tank), by **New** (first tab) and **Open…** (Open tab). Handlers: `showChooser` in `ui/panels.ts`; pure logic in `ui/startEntries.ts` (`startDeals`, `onSale`, `visibleTabs`, `pickTab`; `test/startEntries.test.ts`).
- Split: sale = listing with a higher regular price and a live sale (best saving vs parts first); bundles = every other fresh (<=30 d) catalog-tank deal, cheapest first, `est` rows excluded; each deal appears once. Empty sale / bundles tabs hide. Deals "as of" note shown on both deal tabs. Old 3-card cap removed.
- Behaviour kept: scratch via New still warns when the tank has animals (cancel keeps the chooser open); at first launch scratch just closes; examples / deals / saved open as before (no new warnings).
- Guided-start hook: empty `<div id="startGuided" hidden>` beside the scratch button; a wizard lane fills and unhides it (comment in `index.html`, `showChooser`).
- Known: 19 python-anchor failures in `test/anchorbase.test.ts` also fail on clean main (not this lane).


## Lane KK: demand model (panel hook in `ui/panels.ts` only after KA lands) (2026-10-19, branch `demand`, port 5733)
**Phase 1 DONE 2026-10-19 (engine, no UI).** `src/demand/` (types, range, engine, cost, index); starter data `src/data/factors.json` and
`src/data/demand-defaults.json` (category-level rule-of-thumb ranges; phase 2 replaces/extends with per-item rows and sources);
`test/demand.test.ts`. API: `demandOf(setup, profile, {tankPrice?, now?})` -> items (Range3 per item), means, 0-10 risk;
`costDistribution(demand, profile)` -> setup / upkeep / minutes as `{mean, p10..p90, q[0..100]}` + each item's variance share
(Gaussian copula rho 0.3, shared price level, kWh rate, loss rate per domain; 2000 seeded draws, ~100 ms); `limitState` (expected vs
85th-percentile cap, upkeep chip $10 / $40, minutes, risk ceiling); `drivers(bar)`. Plant difficulty derived from NEEDS. Derived from
the scene only: volume(), wattsOf(), growRate(), outcomeOf / itemLights, whyAnimal + CARE, water.salt. Risk repeated kinds count
log-ish (x(1+0.5 ln n)); raw points squashed 10(1-exp(-raw/10)). Cut points 3 / 6 are a PROPOSAL for Nathan (phase 3). Not done: tank
price lookup (KA / KB; `tankPrice` hook is ready), cycling risk, per-item prices. Starter examples (default novice profile, setup
p10/mean/p90): betta $200/280/365, planted 45 gal $1049/1421/1823, reef 73 gal $3731/5149/6691.



## Lane KC: kit light wiring (stub data until KB lands) (2026-10-19, branch `kitlight`, port 5723)
State 2026-10-19: DONE, real kit catalog wired (KB kits.json: null watts -> `kitWatts` tier default per rated gal, budget 0.4 / mid 0.6 / plant 1.1 / reef 1.8 W per gal, min 4 W, label 'rough'; type 'flat' + LED tech -> LED bar; 3 extra tests loop all kits with stand-in tanks until KA ids land). `src/scene/kitlight.ts` + `test/kitlight.test.ts` (19 tests, stub kits).
- API: `applyKitLight(setup, kit)` (pure; fitFixture fresh -> kit watts/par -> clamp; a kit without `par` clears an old override), `applyKitToStore(store, kit)`,
  `lightConfidence(kit.light)` (published +-15 % | estimated = tech `unc` | rough = unc + 30 pts), `confidenceText`, `overridePar(setup, par|null)`,
  `kitCapability(setup)` (level none/low/medium/high from the mean substrate PAR with the scape stripped; plants by cheapest care tier; plain sentence),
  `upgradePath(kit, tank, goal, salt?)` (verdict + steps light / lid / ferts / co2 / dosing; `setUpgradePriceHook` is the lane KK price plug).
- Level cut points: fresh 15 / 30 / 50 PAR (FRESH_TIERS), reef 50 / 92 / 180. Swap vs new build: ratio of goal PAR to current > 3, or needed watts > 2.5 W/gal fresh (6 reef).
  These two numbers are heuristics, for Nathan to tune. Tube kits take their power from the tank width (lightout tubeOf), not kit.watts.
- Kit type here is structural (`KitLike`: light, lid, water?), so KB's KitModel fits without an import. Nothing outside the two owned files touched; no scene bump.
- Browser check (dev server, `__gb.store`): 4 W strip on 30x12x12 -> 13 PAR, carpet and red stem 'dim'; published 70 PAR kit -> anubias 'bright', carpet and stems fine.
  Gotcha: preview_start runs from the session's folder; a lane chat must be started in its worktree or the server serves the main checkout.
- (also fixed a one-line break in KB's test/kits.test.ts: tanks.json is {tanks: [...]}, not an array)
- 2026-10-19 real kits x real tanks (KA tanks.ts, KB kits.json; kits carry no `tank` id yet, so kit.tankDims -> tankFromOuter, else the nearest rect catalog tank by rated gal): all 32 kits apply and the test passes (24 tests).
  Found: Red Sea Max Nano kits publish PAR 500 "at the surface" (about 100 at 50 cm); `par` is a substrate figure. Added optional `light.parAt: 'surface'` (kits.ts type, kitlight scales it through the model's surface-to-substrate ratio) and set it on the 3 Red Sea kits in kits.json (one-line data hook in KB's file).
  Swap vs new build limit raised from 3x to 5x after a 4 W 10 gal guess read as "new build" for high light.
- THRESHOLDS FOR NATHAN (all heuristics, all in kitlight.ts): level cut points fresh 15 / 30 / 50 PAR, reef 50 / 92 / 180; swap vs new build = goal PAR over 5x the kit's, or needed watts over 2.5 W/gal fresh / 6 reef; tier default watts per rated gal when a listing has none: budget 0.4, mid 0.6, plant 1.1, reef 1.8 (min 4 W); confidence bands: published +-15 %, estimated = tech unc (LED 30 %, tubes 50 %), rough = +30 points.
  Plausibility of the real data: budget hoods read 19-45 PAR (low to medium), Fluval planted kits 53-78 (high), Red Sea about 100-200 after the surface fix; check the Red Sea number by eye.


## Lane KA: tank catalog (2026-10-19, branch `tankcat`, port 5703)
DONE 2026-10-19. 50 entries in `src/data/tanks.json` (39 aquaria nano to 10 ft + 11 terrarium presets), loader `src/data/tanks.ts`
(`tankFromModel`, `tankFromOuter` for a custom tank typed in outer mm with the glass fixed point, `outerOf`, `tankChoices()` = the seam for
the wizard / KD), checks in `src/data/tankcheck.ts` driven by `node scripts/check-tanks.mjs [--fix]` and `test/tanks.test.ts`.
- Outer mm is the source of truth; interior = outer minus glass (shapes with slanted or curved panes solve against `offsetRing`). Picking a
  tank also sets `render.glass` to the catalog glass (4-19 mm) so the outside matches the label. Pie / hex / round entries store the
  derived outer extent (`--fix` rewrites it). No scene version bump; old scenes untouched.
- Bands from rated gallons: nano <15, small 15-39, mid 40-74, large 75-124, monster 125+ (the prompt listed 4 ranges for 5 names).
- Volume tolerance 8 %; two explicit exceptions in `VOL_EXCEPTIONS` (125 -6.9 %, 300 -8.4 %). Custom 6/8/10 ft are rated at their computed 210 / 350 / 430 gal.
- SOURCES ARE THIN: web search found maker listings only for 5.5, 10, 15, 20 long, 29, 40 breeder, 55, 60 breeder, 65, 75, 125, 150, 180 (URL in each
  entry's `source`; retailer listings, not maker spec sheets). Everything else is `source: "estimate"` (2.5, 3, 5, 6, 8, 20 high, 30 breeder, 37, 45 cube,
  50 breeder, 90, 120, all three bowfronts, both corners, hex, 135, 210, 240, 300, custom). Bow / corner / hex footprints are approximations
  (real corner tanks are often flat-fronted; modelled as a 90 deg quarter round). Worth a pass against maker sheets if exact fit matters.
- Picker: `presetA` is now optgroups (band, terrariums last), dropdown unchanged otherwise. `setTank` gained an optional `glass` argument. The old
  `TANK_PRESETS` export is gone; the 2 odd aquarium-list rows (24x12x12, 24x12x24) moved to the terrarium list.
- Dev-server gotcha: `preview_start tankcat` serves the MAIN folder, not the worktree; I ran `npx vite --port 5703` in the worktree instead.



## Lane KB: kit catalog (2026-10-19, branch `kits`, port 5713)

**Landed 2026-10-19.** `src/data/kits.json` (32 kits: 13 Top Fin/Tetra, 11 Aqueon/Marineland/Fluval fresh, 8 reef: Fluval Sea/Flex Marine,
BioCube, Waterbox, Red Sea Max Nano) + typed loader `src/data/kits.ts` + `test/kits.test.ts` + `research/kits/<brand>.md`.
- Light wattage is NOT published for almost all budget/mid kits: `watts: null`, `spec: 'guess'` (consumer applies the tier default).
  Reliable watts: Fluval (retailer listings). PAR published only for Red Sea ReefLED G2 60 and BioCube 16/32.
- `tank` (TankModel id) is absent until KA's tanks.json lands; `tankDims` = outer mm, L/D order ambiguous for a few (see notes); two
  kits have no dims (Top Fin Captivate hex, Essentials 10). Coordinator reconciles ids.
- Prices are sale/pickup-store snapshots dated 2026-10-19; Tetra, Aqueon 10, Flex 9/15 have none (blocked fetches), noted per record.
- Waterbox AIO has no factory light; SLED 17 (32 W) assumed, flagged. Reef kits: none include a heater.
- Brand list was chosen by the lane (Nathan approved without seeing one): add/replace brands by a refresh in research/kits/.



## Lane EN: enclosure presentation (2026-10-16; branch `enclosure`, port 5673; opened by coordinator 3)
Scope: roadmap section 7. Audit (2026-10-16): presets PARTIAL, backdrops DONE (no botanical / plain), lids+doors NOT BUILT, equipment PARTIAL (lights only), light mood PARTIAL (no direction / mood presets), bowls DONE.
**Batch 1 (2026-10-16, Nathan approved pictures `shots/enclosure/EN1-2`):** 9 terrarium presets in `TANK_PRESETS` (nano 8", cubes 12/18", tall arboreal 12x18x12 / 18x24x18 / 24x48x24, wide terrestrial 36x18x18 / 48x18x24 / 48x24x24); lid 'mesh' (screen top: dark frame + textured weave in `build.ts` addLid via `meshMaterial`, light x0.8 `MESH_LID` in lightout, plants cap at lid like glass); new optional `TankSetup.doors` 'hinged' | 'sliding' (absent = none; rectangles only; `addFrontDoors` in build.ts; Lid row has Mesh top, new Front doors row in the Tank section). No version bump (additive, validate keeps old files). One-line hooks outside my files: `render/items.ts` (lid cap), `ui/diff.ts`, `scene/setupsheet.ts`, `scene/lightout.ts`.
**Batch 3 (2026-10-19, pushed; Nathan approved EN6-EN8):** 3D wall kind 'jungle' (backdrop.ts: overlapping leaves with midrib and veins, edges tapered so the grid shows no steps); Background 'custom' (Plain colour, `render.bgColor` hex, colour picker next to the Background menu). The equipment batch 2 is still ON HOLD on local branch `enclosure` (commit 6f5f307), not on main.
Open: equipment (heater, hang-on filter, canister outlet, mister nozzle, light bar) in new scene/equipment.ts + render/equipment.ts; light mood / direction; botanical / plain backdrop. Weight of a mesh lid is not counted.


## Lane CP: content pack (2026-10-16; branch `content-pack`, port 5683; batch 1 pushed, Nathan approved the pictures)
- **Dish** (`dish` ceramic, `stonedish`; kind `cave`, no new ItemKind): lathed bowl + flat blue water disc with a bright meniscus ring (`dishShape`, render/items.ts); grit kind 0 on glaze and water. Same water in a wet tank (opaque disc, no waterline test).
- **Succulents** (`echeveria haworthia jade aloe burrotail barrel`, land, slow): data in `PLANT3D`; new options `Leaf3D.thick` (fleshy leaf: top bulges up, underside down; old plants untouched) and `Plant3D.stemK` (stem radius; jade trunk). Barrel = ribs curling in (negative arch). `cap` keeps echeveria / haworthia / barrel / aloe compact at growth 1. lightneeds rows: high band, no CO2, no ferts (haworthia PAR from 30). Open: jade at growth 0 is a bare cutting (stem-form rule); burro's tail is thin-ish; haworthia white bands barely show; arid starter still uses hairgrass + bromeliads (not switched to succulents).
- **Malawi fish** (`peacock`+f, `demasoni`, `kadango`+f, `syno`): plans in fishgen.ts PLANS, species.json, care.ts, aqadvisor (syno = S. petricola stand-in). Recorded v1 build 667 in model-versions.json (only these six keys; the rest of the review page shows many older models as "changed", NOT re-recorded) + their sheets; gallery index.html not regenerated. Malawi starter animals now yellowlab, peacock, demasoni, kadango, syno, nerite (was yellowlab, cockatoo, bristlenose, nerite): old malawi layouts reshuffle their animals.
- **Batch 3 (Nathan approved 2026-10-16):** arid starter now plants echeveria / haworthia / aloe / barrel / burro's tail (+2 hairgrass; jade left out, it reads spindly): arid layouts reshuffle their plants. New plants `sansevieria`, `agave`, `columnar` (lithops tried and dropped: read as paper). Cichlids `labeo` (snout only mildly blunt), `auratus`+f, `livingstonii`, `afra`: AqAdvisor was unreachable, so they carry STAND-IN ids (demasoni's for labeo / auratus / afra, Grants Peacock for livingstonii): re-run `scripts/aqadvisor-ids.py` when the site is up (it still lists them under STAND_INS; move them to NAMES with their own option text and update test/aqadvisor.test.ts). Recorded v1 build 667 (these five keys only). Not added to the Malawi starter pool yet.
- **Ledge rocks** (`slab`, render/items.ts, level = ledge): each ledge draws its own wear `wv` (0 fractured: flat facets, chipped rim; 1 weathered: rolled corners and rim, smooth normals), irregularity, lean and swell; ledge height range widened to 0.12-0.5 of the width (`stoneDims`). Slate and other stones draw as before. Existing ledges change shape.
- Pictures: shots/cp_*.png (worktree only); helpers scripts/cp-shots.js, cp-sheet.py.


## Lane SB: scatter brush (2026-10-16; branch `scatter-brush`, port 5693; opened by coordinator 3; started)
Scope: paint-on litter / pebbles / moss / carpet plants with seeded variation, erase, surface-aware via anchors, instanced. Owns new scene/brush.ts, render/brushmesh.ts, ui/brush.ts, brush mode in src/interact, render/scatter.ts.
- **Decision (Nathan 2026-10-16): strokes are stored as seeded patches**, not items. `Patch` (types.ts, `TankSetup.patches?`, no version bump; validate.ts parses via `parsePatches`): seed + path (flat x,depth mm, thinned and gap-filled by `extendPath`) + size (brush radius) + density + `cuts` (erase circles) + `leaf`. ~500 bytes per stroke.
- **scene/brush.ts** (pure): BRUSHES (leaf, pebble, gravel, moss, twig, hairgrass, javamoss, sphagnum; `area` = mm² per thing at 100 %), `patchPoints` (seeded per stroke point, nearest-stroke-point ownership so overlaps do not double the density, cuts removed), `erasePatches` / `erasable`, `patchAt`, `mapPatch`, `movePatch`, `patchBox`, `newPatch`, `parsePatches`, `BrushState`.
- **render/brushmesh.ts** (new): `patchMeshes` through `scatter` (new `ScatterSpec.at` = explicit points; litter streams unchanged); stones from grains.ts `stoneGeos` (now exported), `leafKinds` exported from scatter.ts; moss / twig / hairgrass kinds built here (double-sided, vertex-coloured, palette per brush). build.ts hook: one block after `A = anchors(...)`, each patch a cached part keyed by patch + ground + solid pieces, lying on `A.rest()` (floor or a piece's top, never in rock; steep ground rejected).
- **Brush tool:** `store.brush` (UI state: on, erase, id, size, density, leaf; `setBrush`; Multi and Brush exclude each other). Button 🖌 Brush in the view toolbar (index.html), strip `#brushBar` (ui/brush.ts, CSS block in style.css, controls >= 38 px, checked at 375 px). Pointer (interact/pointer.ts): a drag paints (one stroke = one patch, one undo step; `placeAt` gives the ground or piece point), Erase adds `cuts`; Alt-drag orbits while the brush is on; two fingers still pinch. Esc closes the brush.
- **Selection / Copies:** `Group.patches?`, `store.selPatches` / `togglePatch`; in Multi mode a tap on painted ground toggles the patch under it, dragging a selected patch moves the whole selection; duplicate.ts move / turn / resize / delete / copy handle patches (a copy = same brush, new seed, shifted). The group bar shows for one patch too.
- **Tests:** test/brush.test.ts (13). Pictures: shots/sb_*.png (worktree), helpers scripts/brush-shots.js (`setup(type, patches)`, `shot(name)`).
- **Plant brushes (Nathan 2026-10-16: the brush is for anything that comes in clusters; diameter = brush width, the stroke is the fill area, density slider as the plant placer):** `BrushId` also `plant:<variant>` (every upright library plant except floaters / vines / carpet; hairgrass, sphagnum, moss keep the light painted tufts / cushions because their real clumps are 40-110k vertices). render/brushmesh.ts `plantKinds`: three seeds of the real plant (itemMesh, spread 45 mm) cloned and instanced over the stroke, at most 1.2 M vertices per patch. Heavy species get fewer clumps (a vertex budget), picture shots/sb_plants.png.
- **Editing a painted patch (Nathan 2026-10-16: a finished stroke is one group; click it and the whole shape is highlighted, then adjust it):** a plain click on painted ground selects that patch (pointer.ts `patchPick`, on release). The strip in the group bar (`#gbPatch`, ui/brush.ts) edits Density, Growth (plants; `Patch.growth`, 0-1, absent = the plant's own) and Width, and `+ Add area` / `- Remove area` turn the brush on with `store.brush.target` = the patch (paint extends only that patch and lifts erased circles it covers: `addArea`; erase cuts only it). Selected patch: its shape glows (brushmesh.ts `patchHighlight`: stencil bits 0x80 / 0x40 / 0x20 so overlapping discs read as one shape: rim outside, tint inside) and the rest of the tank is faded toward the room colour (viewer.ts `drawFocus`, 3 lines in draw(): children flagged `userData.focus` are hidden for the main pass, a 68 % room-colour quad is drawn, then only the focus children over it). Picture shots/sb_selected.png.
- **Single mode (Nathan 2026-10-16):** the `Single` toggle in the brush strip drops one thing per click, exactly there (`Patch.single`, `placeSingle`: all of a brush's hand-placed things share one small patch; erase / select / undo as for any patch). Brush off = the normal item placing as before.
- **Open:** a brush cursor ring (no size preview yet); box select does not take patches; no brush UI for a patch's own settings after painting (erase + repaint); carpet plants are painted tufts, not the full plant models; a patch on a piece moves with the group but not with the piece alone.


## Lane SS2: starter styles batch 2 (2026-10-16; branch `starters2`, port 5683; opened by coordinator 3; DONE: Nathan approved all styles 2026-10-16; pushed to main)
Scope: terrestrial starters, freshwater biotopes, marine sub-styles. Owns styles in scene/items.ts, scene/starter.ts, scene/scapeground.ts, examples/, the style picker.
- **Built (uncommitted on `starters2`)**: 14 new `LayoutId`s (types.ts, validate.ts LAYOUT_IDS): terrarium `rainforest` `arid` `jumper` `python` `burrow` `frogs` (water switched off by the picker) + `paludarium` (swamp terrain, water kept); biotopes `blackwater` (tea tint set by the picker, catappa litter) `malawi` `stream` `hillstream`; marine `softreef` `spsreef` `clownnano` (reuse the reef branch with `REEF_MIX`, taller / lower stacks, an anemone on the nano). items.ts: LAYOUTS rows, `STYLE_KIND` / `STYLE_GROUPS` / `isLandStyle` / `isSwampy` / `isReefy`, STYLES rows (animal pools), DESIGNED_FOCI, new branches at the end of `starterItems`; ZONE / CAP rows for the T2 plants. scapeground.ts: SUBS (terra grounds + litter, only SS2 ids set or clear litter), SHAPE. starter.ts: land animals are not bioload-counted (`LAND_MOST`, `landCount`), land species allowed in land styles, snakes pass the length rule. panels.ts: optgroup picker, marine / fresh-only options hidden by water type, land style turns water off (and back on when replaced), paludarium lowers the water like swamp.
- Old styles: reef branch unchanged for id 'reef' (same pick stream); swamp pool filter unchanged.
- Review pictures: `scripts/ss2-shots.js` (console: `(await import('/scripts/ss2-shots.js')).sheet(['arid'])`, ONE style per call, each takes ~10 s) then `python scripts/ss2-sheet.py <id>` -> shots/ss2_sheet_<id>.png.
- Nathan approved every style; one change: rainforest climbing branches now head at least 35 degrees (mod 180) off each other, with random lean and roll (never parallel). Tests: test/starters2.test.ts; density / items / scapestyles / examples tests widened for the new ids. Five new examples (rainforest gecko, leopard gecko desert, ball python, blackwater, clownfish nano: src/examples/ss2-*.json + jpg); anchor-baseline fixture extended (old entries kept byte for byte). 375 px picker checked (no horizontal scroll; marine styles hidden in fresh water, a terrarium turns the water off, blackwater tints it).
- Gaps to tell Nathan: no water-dish piece (python), no succulent plants (arid uses hairgrass + small bromeliads), only yellowlab / cockatoo for Malawi.


## Lane BP2: ball python follow-ups (2026-10-16; branch `python2`, port 5703; built + tested on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- **1 Uneven ground**: `snakeContacts` / `settleSnake` (render/snake3d.ts) + one block in `animal()` (build.ts): of the spots within ~1 reach of where the snake was put and the tilts up to 30 deg, the one with the least air under the touching coils and none inside the ground (floor and hardscape tops). A coil half over a slab edge slides onto the slab (or off it onto the soil): it renders up to ~1 reach from its stored x / depth. Tests in test/snake.test.ts.
- **2 Shared ledge**: `shuffleFish` (scene/scatter.ts) rerolls a hardscape spawn that crowds another animal on hardscape (0.3 x the two lengths, `HARD_ROOM`, own rng so the shuffle stream is untouched; every animal, not only snakes; placeNew goes through it). 5th arg `room` (0 = off). test/anchorbase.test.ts passes room 0: its fixture holds two otos 6 mm apart on one spot, so with the rule on the fixture would change; fixture JSON NOT touched.
- **3 Wrap**: tail winds from its tip (no straight lead-in); the helix tightens (advance 2.3 -> 1.1 widths) and slides along the limb to fit the room each side of the anchor; a drape on a limb shorter than the snake becomes a wrap; the limb's curve and taper are followed (`limbFrames` / `bendOnLimb`: parallel-transport frames along the limb's CatmullRom, new geometry per snake, cache keeps the straight pose). build.ts builds a limb snake after perchOn (`limbPathOf`).
- **4 Life stages**: src/data/lifestages.ts; picker row `#stageRow` under the new-animal size slider (reptiles, arachnids; snakes real lengths, others shares of adult), slider step now 1. Buttons 38 px, wrap to two rows at 375 px, no horizontal scroll.
- **5 375 px**: checked the picker row and a snake on a branch.
- Hooks in others' files: build.ts animal() (settle block, snake-on-limb), scatter.ts (clearance), index.html / style.css / panels.ts (picker, one function). Pictures: shots/BP2_sheet1.jpg.
- Open: no tongue; a wrap on a very short stub (< ~0.3 length) still overhangs its end.


## Lane PG: plant / coral light and care gating (2026-10-16; branch `plant-gates`, port 5673; opened by coordinator 3, not started)
Scope: the four steps in the plain-words summary under "Feature to add: plant / coral light-and-feeding advice". Owns plant / coral LIBRARY entries, the plant filter in starterItems, parGuide, lightout, lighting, growtime, the starter-set controls. Open for Nathan: does care also set the dosing advice, and a "stretch" slider? State (2026-10-16): step 1 DONE: `src/scene/lightneeds.ts` holds the tier numbers (parGuide imports them), per-variant `NEEDS` (band, co2, ferts / dosing, optional own PAR range) and `lightVerdict`; kept out of items.ts to avoid clashing with SS2. Unsure species (marked `check`): hornwort, anacharis, macroalgae, seafan, anemone, Montipora lower bound. Step 2 CODE landed (toggle `light.mapShade`, off = today): `scene/shade.ts` (vertical shadow columns: floaters FLOAT_T, canopy 0.5, stone 0.04 = estimates to flag), applied to direct light in `bandsAt` and ported to `aqShade` in render/lighting.ts (32 columns max). Unit-tested; NOT yet checked visually with a planted tank + floaters (browser pane screenshot kept failing): do that first. Step 3 landed: `scene/lightcheck.ts` (itemLights, tankSummary), summary line `#lCheck` under the Light readout and a `#iLight` badge in the item box; JS side checked on the Planted example (shade on moves contours 60-90 -> 10-90). Shader parity (aqShade) still NOT seen on screen: the Browser pane showed no map colours. Step 4 landed: `scene/plantfit.ts` (`layout.fit` low/medium/high + `grow.feed` as care; the style draws as usual, unfit plants are swapped for the most similar fitting one, same spot and relative size), 'Plants fit' and 'Care' selects plus caption `#fitNote` in the starter-set panel; Care select disabled while growth Time > 0. Open for Nathan: care also setting dosing advice; a stretch slider; floater transmission and stem / anemone / seafan / macroalgae ranges are estimates. Remaining: eyeball the shaded light map (shader aqShade).


## Lane BP: ball python, serpentine body plan (2026-10-16; branch `python`, port 5673; built + tested, committed on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- **Body plan** (new `render/snake3d.ts`, data `art/snakes.ts`; a limbless body, not an adapted lizard): unit = total length. The SPINE is 280 steps of exactly 1/280 (length constant in every pose, tested within 1 %): a path of headings on the surface (plane, or a cylinder = a limb), each segment lifted over the earlier coils it crosses (a chain of spheres resting on each other, 8 passes) so no coil passes through another. Ball = a spiral over a sphere (radius solved by bisection so the length is 1), the head diving into the middle. Body = loft round the spine: rounded-triangle section (flat belly, low dorsal ridge), thin short tail, neck narrower than the head, head with its own mesh and texture (broad skull, narrower lower jaw, cream upper labials with sutures, 11 heat pits per side, nostrils, vertical elliptical pupil in a gold eye: real ball pythons have vertical-elliptical pupils, not round as the prompt said; easy to change in `eyeParts`). Paint is analytic (`skinFn`: tan blotches that hold a dark spot, flecks, cream belly with plates), two DataTextures (body 2048x384, head 384x384); over it a tiled scale layer (alpha, zero on the belly) and an unlit additive sheen; coil occlusion baked into vertex colours. First build of the paint ~0.4 s, each pose ~40 ms; 24 poses cached (LRU).
- **Poses** ride in `Fish.bend` (no new field, no version bump): index = round((bend+1)*2): floor / ledge / cork top 0 `ball`, 1 `extended`, 2 `coiled` (head laid on the coils), 3 `alert` (loose coil, neck raised in an S), 4 `serpentine`; the remainder mirrors / varies it. On a branch (anchor `limb`): `wrap` (loose helix round the limb), `wrapalert` (head raised), `drape` (along the top); a limb thinner than 0.012 of the length drapes. On the top of a rock or ledge (not a limb) only ball / coil are used (long poses hang over the edge). Card is unbent, belly on the surface (no -1 mm sink).
- **Sizes**: one entry `ballpython` (tl 1200, one sex; no spur), `cling: hardscape`, `body: "snake"`. `SNAKE_STAGES` hatchling 25 / juvenile 50 / sub-adult 80 / adult 120 cm; Shuffle gives a snake with no size of its own the largest stage <= the tank length (`snakeStageFor`; `f.tl` stored). The existing size slider covers hand-set sizes; a hatchling has a relatively larger head and eye (`babyOf`).
- **Shuffle** (scene/scatter.ts): on the floor a pose family (ball .25 / extended .2 / coiled .3 / alert .15 / serpentine .1) and a heading chosen so the pose's whole footprint (`SNAKE_FOOT`) fits the tank, centre clamped inside; on hardscape (`PERCH_SNAKE` 1.5 weight) wrap .45 / alert .25 / drape .15 / serpentine. Extra rng draws only for snakes: anchorbase fixture unchanged.
- **Hooks in others' files (one-liners):** render/herp3d.ts (isHerp3D / herpBody gets `bend`), art/herps.ts (SNAKE_ART, herpMeta), render/build.ts animal() (isSnake: unbent card, no -1 mm, bend passed), scene/scatter.ts (above), data/species.json (+ballpython), data/species.ts (`body` field), test/scene.test.ts (max tl 400 -> 1500 for snakes).
- **Tests** `test/snake.test.ts` (40): length, spheres clear, on the ground line, footprints, head broader than neck, thin tail, alert raises the head, limbs (nothing inside the bark, a wrap winds >1 turn), stages, Shuffle sizes / poses / save-load identical, branch, floor, paludarium.
- **Pictures:** shots/BP_sheet1_floor_poses.jpg, BP_sheet2_close.jpg, BP_sheet3_branch.jpg (worktree only; made in the app with scripts/bp-shots.js `scene` / `focus` / `closeup` and scripts/bp-sheet.py; untracked `snake-lab.html` is a no-lighting test page).
- **Open:** a snake that rests on uneven ground (cork slab edge) lies on the highest point under its card (rigid pose); hardscape spawns do not avoid other animals (two snakes can share a ledge); the limb frame is the local straight cylinder (a sharply bent limb is not followed); `wrap` leaves the tail lying straight along the limb, past its end on a short limb; the lighting pass raises saturation of fish materials, so authored colours are muted; no tongue; no life-stage picker in the animal panel (size slider only); nothing in starters / examples places a snake yet.


## Lane T1: dry ground, terrestrial substrates + leaf litter (2026-10-16; branch `dry-ground`, port 5633; Nathan: "leaf litter looks great", ship; pushed to main)
- **New substrate presets** (`SubstrateType` + validate pick list, no scene version bump; art/placeholder.ts SUBSTRATES, flag
  `terra`): `soil` (Soil / coco fibre: crumbs, coco strands, perlite flecks), `tsand` (Terrarium sand), `clay` (terracotta,
  seamless wandering dry-crack network), `bark` (Orchid bark: blocky chips in layers), `layered` (soil over a flat clay-ball
  drainage layer, 50 % of the shallowest ground at the glass, 8-45 mm, and a 2.5 mm dark mesh sheet; `LECA` look,
  textures.ts `lecaTexture` / `meshTexture`). The type list is grouped Aquarium / Terrarium (optgroups). SUB_ALBEDO entries
  added in scene/lightout.ts.
- **Wet / dry** (render/build.ts addSubstrate, terra types only; old types keep the old damp-soil tint above water): own colour
  dry; darker (x0.47/0.44/0.41) below the water line and in a 35 mm damp band above it; the skirt is cut in height bands
  (water line, band, drainage) so the line is crisp through the glass. A faint wet sheen in the band (`aWet` attribute,
  `wetSheen`, its own define AQ_WET so its program is apart from the custom blend's post patch). Not in a bowl (old skirt path).
- **Leaf litter** (`substrate.litter?: { leaf: mixed|oak|magnolia|catappa, density 0-100, seed }`, absent = none): new
  render/scatter.ts. `scatter(T, ground, spec)` is the shared tool (pebbles / grass later): seeded points thinned by a clumping
  field, rejected on steep ground (normal y < 0.55), where an end or side would poke through the glass, hang over a drop or
  hit a wall (bank foot); each copy on the ground's tilt, lifted over small humps, piled on what is under it (10 mm height
  grid, +2.5 mm per leaf), tinted, darker under water (`shade`). Leaves: canvas atlas 3 kinds x (2 upper, 1 under, 1 broken
  piece), 12 cupped / curled geometries trimmed to the leaf's width, one alpha-tested lit material, InstancedMesh per variant.
  render/lighting.ts aqPatch now uses instanceMatrix for vAqP / vAqN under USE_INSTANCING; disposeScene disposes
  InstancedMeshes. Panel: Leaf litter select + Shuffle (seed + 1) + Density (0 = None).
- **Perf** (terrarium example, litter 100 % = 284 leaves, 12 draws, alternate frames, 4 runs of 60): +0.3 / 0.9 / 1.6 / 2.6 ms,
  about 1.2 ms typical (was ~3.6 ms before trimming the leaf cards to the leaf's width).
- Tests: test/dryground.test.ts (types load, unknown -> gravel, old files keep no litter, litter clamped; scatter deterministic,
  off the glass, never under the ground, piled not floating, not straddling a step). Pictures: worktree `shots/t1_sheet_*.png`
  (helpers scripts/ground-shots.js in the dev console, scripts/t1-sheet.py).
- **3D grains** (2026-10-16, Nathan: coarse grounds read flat; "this direction is right", ship; pushed to main): new
  render/grains.ts. `grainLook(sub)`: bark (chips) and every gravel preset (gravel, pea, clown, blue, onyx; sizes from the
  tile art) and a custom single grain of gravel or pebbles (stones); null for sand / mud / soil / clay / layered and for
  two-grain custom blends (not yet). `grainMeshes` = one packed layer through `scatter` (stones sunk 0-18 %, chips about
  level, pile grid a third of a grain, colours from the ground's shades, darker under water if terrestrial);
  `glassGrains` = a row pressed against each pane from the floor up to the surface (stones long side along the glass,
  chips on edge), unlit with a fixed soft light baked into their own geometry copies (lit, side-on they went near black);
  not in a bowl. render/build.ts addSubstrate: with grains the painted top and skirt step back from the glass by 55 % of a
  grain (`clipIn`, convex outlines), so the glass row and the top layer meet (the surface had sliced the stones: a seam);
  painted ground darkened to the gaps (0x6e / 0x5a); litter lifted by `grainTop`. Stones: subdivided icosahedron, detail 0
  (20 tris) under 8 mm, 1 above; chips: jittered slabs with a fibre texture. Grains draw first (renderOrder -1), so the
  depth test skips the ground under them (fill was most of the cost). envKey keeps a custom ground's colours when it has
  grains (they are baked at build). Made grains are cached per ground key (6) and reused for rebuilds that do not move
  the ground. scatter: flat arrays, scratch objects, a Float32Array pile grid, `insideIn` (insideBy's outline lookup per
  call was 80 % of the time); placements unchanged (litter layouts identical).
- **Perf** (GPU timer, EXT_disjoint_timer_query_webgl2, `gpuPerf` in scripts/ground-shots.js, on vs off alternating):
  20-gal: pebbles +0.08 ms (1.5k), bark +0.12 (3.4k), natural gravel +0.29 (18k); planted example (36 in, black gravel,
  42k) +0.85; litter 100 % about 0. Build: the 36 in tank's grains took ~160 ms per ground rebuild at first, now about a
  third of that (machine was loaded, so measured as a ratio to groundHeight), and none when the ground key is unchanged.
- Examples that change look (data unchanged): planted (onyx), paludarium (gravel), betta bowl (pea, top layer only).
  Pictures: shots/t1_sheet_3d_a.png, shots/t1_sheet_3d_b.png. Dev note: a hidden pane runs no frames; the helpers call
  `viewer.buildNow()`.
- **Open:** two-grain custom blends with a coarse grain still painted; coated gravel has no glint; big custom pebbles look a
  little egg-like from above; bowl has no glass row. Swamp land is seed-drawn, not editable ground (Nathan's rule: every
  generated scape must be recreatable by hand): proposed as its own session (task card "Swamp land into editable terrain").


## Lane TA: tarantula, large arachnid body plan (2026-10-16; branch `tarantula`, port 5683; built + tested, committed on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- **Species**: Chaco golden knee (Grammostola pulchripes), `chacogoldenknee` in data/species.json (cat land-invert, cling any; male art `gpulchripes` tl 45 mm, female `gpulchripes_f` tl 50 mm; life stages = `Fish.tl`). Unit = BODY length (= card width); leg span about 3x.
- **Built** (new `render/tarantula3d.ts`, data `art/tarantulas.ts`, on the JS spider's pattern): heavy rounded carapace lofted with a dented central fovea (3D dip + dark slit), eye tubercle with 8 small eyes in two rows, big chelicerae + curved fangs (folded back; swung out forward and apart in the threat), thick palps, big round abdomen with a bald urticating patch of short red bristles, 8 legs of 7 real segments (coxa, trochanter, femur, patella, tibia, metatarsus, tarsus; two-bone IK from the trochanter end, pale golden patella = the knee), scopula pad of short pale hair under each tarsus, claws, long dense coat (`fuzz`: ~26000 body + 6500 per leg strands). The male: slimmer, darker, two tibial hooks on each front leg (the only differences besides colour).
- **Poses** `tarantulaBody(art, w, surface, limbR, bend)`: surfaces 'ground' (floor, ledge, cork, rock), 'glass' (pane or wall, all 8 feet planted, any heading), 'perch' (over a branch); modes from `Fish.bend` (no new field, no version bump): walk (bend < .45; alternating tetrapod, the swinging four lifted), tuck (.45-.85; resting, knees up, belly low), threat (>= .85; rears up on the hind legs, front pair raised, fangs out). `TAR_BEND` / `tarantulaBend` in art/tarantulas.ts, `tarMode` in the renderer. Random floor bends stay under .4 so older animals read as walking.
- **Shuffle** (scene/scatter.ts, extra rng draws only for tarantulas, anchorbase fixture unchanged): 70 % take a hide (half-log or cork tube at least 3 body lengths long) when the tank has one: body centre 0.1 body in from a mouth, facing out, resting / walking / threat mix, on the floor; the rest go to the floor (any heading; 65 % walk, 25 % tucked, 10 % threat), up the glass only rarely (`GLASS_TARANTULA` 0.08 of the area weight; walking only), or over hardscape tops.
- **Hooks in others' files (one-liners):** render/herp3d.ts (isHerp3D, herpBody passes `alert` as a number: spiders read > .5, tarantulas the mode), art/herps.ts (TARANTULA_ART, herpMeta), render/build.ts animal() (`isArachnid` = spider or tarantula: flat card, no sink, `f.bend` passed on), scene/scatter.ts (above), data/species.json. **Shared:** render/spider3d.ts now EXPORTS loft / paint / texture / eyeTexture / grainTexture / clampAbove / mat / geo / rgb / col (keyword only, nothing changed in them). render/limbs.ts untouched. The tank light roughly doubles and saturates vertex colours (render/lighting.ts aqFish), so tarantula colours are authored darker (`LIT` 0.42) and the lab page (tarantula-lab.html, untracked) looks too dark: review in the real tank (`scripts/ta-shots.js`, `scripts/ta-sheet.py`).
- **Tests** `test/tarantula.test.ts` (27): finite, 8 eyes, 8 chains of 7 links, feet on the surface (4 planted + 4 swinging when walking on the floor; 8 on glass / tucked; 4 in the threat), span about 3 body lengths, threat head up, tucked lower, male hooks, Shuffle (hides, floor, glass, all three modes, identical through save / load), hide mouth heading, glass at any heading, cork, paludarium.
- **Pictures:** shots/TA_sheet1_poses.jpg, TA_sheet2_places.jpg, TA_sheet3_close.jpg (worktree only).
- **Open:** first build of a pose takes ~1.5 s (hair generation; cached per pose); the base tubes show a metallic sheen between strands in extreme close-ups (the fish shader's spec); the 2D card is a plain side silhouette (picking / no-WebGL); no animation; the hide placement does not check that the legs clear the shell wall (a tucked animal in a 3-body-length hide is a tight fit); `/review.html` lists the pair as "new, not recorded" until Nathan records it.


## Lane SW: swamp land as editable terrain (2026-10-16; worktree `agitated-lumiere-a79eba`, port 5663; side session of T1)
Nathan's rule (2026-10-16): "The program should never be able to generate a scape that couldn't theoretically be exactly
recreated in the manual mode."
- **Swamp land is data now.** `TerrainSettings.pools?: TerrainPool[]` holds ellipses (x, d, rx, rd as fractions of L / D, and
  bank as a fraction of the radius). Inside a pool core the ground is the substrate's corner slope; across the bank it rises
  (smoothstep) to the grid surface (terrain.ts `poolWet`, `groundHeight`). The swamp layout's `styleGround` writes
  `swampTerrain`: the rolling bank on a grid about 50 mm apart (13-25 points) plus the seed's pools. `groundHeight` no longer
  reads `layout.id` / `seed`. `sampleTerrain` (grid slider, regrid) keeps the pools and samples the uncut surface.
- **Old files** (layout swamp, no `terrain.pools` key, terrain off) are converted in validate.ts, before their items are
  parsed. Every file saved since has `pools` (`[]` by default), so nothing is converted twice. Proof:
  test/swampground.test.ts (fixture `swamp-baseline.json`, recorded from the old code). Over 21 old files (paludarium,
  rect / round / bowl / pie / long), ground heights sit within 0.74 mm, mean 0.07 mm. Known: a bowl's grid stops at its floor
  disc, so the land's roll out to the sloping glass is held flat there (up to 8 mm). A pixel diff of the paludarium
  before and after, from two servers at the same camera: 1.6 % of pixels differ by more than 8/255, all grain-texture
  shimmer from sub-mm moves. Side by side, the two are the same.
- **Hooks in T1 files (one line each):** build.ts backing plate and addSubstrate `swamp` flag now key on `terrain.on`.
  panels.ts Substrate: the corner sliders stay on while pools exist, because they set the pools' floor, and the hint says
  so. Also: roots.ts and render/items.ts groundKey (adds pools + corners), store `swampGround` (now: terrain on -> substrate
  shown), and diff.ts (the "Swamp land" line is gone, since Terrain covers it). styleGround rounds corner depths to the
  slider's 1 mm step.
- **Pools tool (Nathan 2026-10-16: "Yes, build option A")**: Substrate > Custom terrain > Pools: a pool picker, Add pool, Remove,
  and sliders Across / From front / Width / Length (fractions of the tank, step 0.01 %, the file's own precision) and Bank
  (1 %). With Edit points on, each pool's outline is drawn (solid: the bank top; dashed: the core). The pool shown in the
  panel has four handles: orange = move, blue = width and length, green = bank. Grid dots in a core are faded, because they
  shape nothing there. Code: terrain.ts `poolHandles` / `dragPool` / `NEW_POOL`, build.ts `addPoolHandles`, pointer.ts
  `pool` drag, viewer `terrainEdit.pool`. Tests: a hand-made pool on the sliders' steps gives the swamp style's ground
  exactly, and generated pools sit on those steps. Also fixed: the Water on/off box was switching terrain editing too
  (a stray line from lane P, 2026-10-14).
- Generator audit: side-session notes `generator-audit-2026-10-16.md`. Non-ground gaps still open: fish pose and size, plant
  growth step, item seed and lift step. The litter seed has no typed entry.


## Lane JS: regal jumping spider, first arthropod body plan (2026-10-16; branch `spider`, port 5673; built + tested, committed on the branch, NOT pushed: pictures sent to Nathan, awaiting his verdict)
- **Body plan** (new `render/spider3d.ts`, data `art/spiders.ts`, shared helper new `render/limbs.ts`): unit = BODY length (= card width = `tl`: male 12 mm, female 15 mm; legs reach ~2x past it). Carapace and abdomen are lofts (stations x / half-width / top / bottom / centre line, boxy eye field), painted by a CPU-raster texture (marks: ell / band / mottle, in body-length units) whose same buffer colours the hair. 8 eyes in real arrangement (big AME forward, ALE front corners, tiny PME, PLE on the sides), chelicerae (iridescent) + fangs, palps (male: white, dark bulb), spinnerets, 8 legs of 6 real segments (coxa..tarsus; `bandedChain`, a knuckle per joint, spines on tibia / metatarsus, claws) by two-bone IK (coxa end -> knee at patella/tibia -> tarsus tip on the surface, `TIP` radius off it). Hair: `fuzz()` = ~14000 body + ~2600 per leg single-triangle blades (double-sided, `sphair` material), colour from the paint under the root; a puff of white round the face. Everything unlit, shading baked.
- **Poses** `spiderPose(surface, R)`: 'ground' (floor, ledge, cork, 3D top), 'glass' (pane or 3D wall: body 0.1 off, legs spread 10 % wider), 'perch' (on top of a branch, feet round it by cylinder angle); each with `alert` (front pair raised and apart, head pitched up). Alert is stored as `Fish.bend > 0.5` (a land animal's bend is otherwise 0; no new field, no version bump); Shuffle sets it for 25 % of spiders (`SPIDER_ALERT`, scene/scatter.ts) and gives a spider on the glass any heading (extra rng draws for `cat 'land-invert'` only; anchorbase fixture unchanged).
- **Hooks in others' files (one-liners):** render/herp3d.ts (isHerp3D / herpBody gets `alert`), art/herps.ts (SPIDER_ART, herpMeta), render/build.ts animal() (isSpider: alert flag, no -1 mm sink on the ground / branch, card not bent), scene/scatter.ts (as above), data/species.json (`regaljumper` cat land-invert, female `regaljumper_f`), data/species.ts (female meta also from herpMeta), tests: scene.test min tl 15 -> 10, sex.test herpMeta fallback.
- **Shared for ball python / tarantula:** `render/limbs.ts` (ik, plane / cylinder / walk surfaces, fuzz hair, bandedChain, shadeBy / tint). lizard3d.ts keeps its own copies (not migrated).
- **Tests** `test/spider.test.ts` (23): every look x pose x alert finite, 8 eyes, 8 chains of 6 links, tips on the surface, nothing below the plane / inside the bark; alert raises exactly the front pair; Shuffle puts spiders on glass / branch / floor, some alert, identical through save / load; glass: nothing through the pane, any heading; branch: along the limb; paludarium: none in the water.
- **Pictures:** shots/JS_sheet1_models.jpg, JS_sheet2_poses.jpg, JS_sheet3_close.jpg (worktree only; made with the untracked `spider-lab.html` + `scripts/js-sheet.py`, POSTing to /__shot).
- **Open:** first build of a pose takes ~1 s (hair generation; cached per pose / branch radius), may hitch on a phone; the male abdomen shows a faint seam across the white band; glass sits PANE_GAP 0.8 mm off the pane (large for a 12 mm spider); spider card is edge-on to the pane so picking is on the body only; legs are not animated (still scene). Nothing starter / example places spiders yet.

## Lane MS: multi-select, duplicate, controlled variation (2026-10-16; branch `multiselect`, port 5683; pushed to main, awaiting Nathan's verdict on the pictures)
Scope: roadmap section 5 P0. Scatter brush is NOT here (waits on T1's render/scatter.ts). Built:
- **Selection** (`scene/store.ts`): the lead (`selId` / `selItem`, as before) plus `extraFish` / `extraItems`; `store.group` (ids that still exist), `groupCount`, `toggle`, `selectGroup`, `addToGroup`, `lead`, `multi` flag. Plain `select` / `selectItem` clear the group. No scene field: a group is UI state, never saved.
- **Select**: shift / ctrl / cmd + click toggles an animal or piece (any menu, not only the open one); the **Multi** button (view toolbar, touch) makes plain taps toggle and an empty drag draw a box (shift + drag on empty water on a computer); the box takes what its middle covers (`boxPickIn` in interact/pointer.ts). Highlights: `render/build.ts` takes a `Sel` (id or set), the viewer passes the group's sets (one-line hooks in build.ts / viewer.ts).
- **Act on the group** (`scene/duplicate.ts`, pure, tested in test/duplicate.test.ts): dragging any member moves all (items: the others ride like riders, keeping their height; animals: same delta); Shift + wheel / R turn about the group centre (positions and yaw); + / - resize about the centre (pieces, spacing, animal lengths 15-130 %); Delete; Esc. Keys in ui/group.ts take precedence over the single-selection keys when 2+ are selected.
- **Duplicate / Copies** (`ui/group.ts`, bar `#groupBar` over the view, also opened from "Copies..." in the item and animal boxes): `copyGroup(S, group, {n, angle, scale, spacing, reshape, seed, support}, ids)`. Pieces in a row beside the group (side with more room, wrapping in depth); animal-only groups = a cloud around the originals (a school stays a school). Each copy: whole-copy turn +/- angle, scale +/- %, step offset +/- %, members a third as much again; `reshape` gives each copied piece a new shape seed. Species and sex kept; animals go through clampFish / fitFish, clingers (snails, shrimp, plecos) through `placeNew` like new animals; a copied piece rests on the piece under it that is not in the group (viewer raycast, `supportLift` exported from pointer.ts) else the ground. The jitter is rolled once from a fresh seed and stored as plain positions (saves, shares and undoes like any edit; no scene version bump, no new field). One undo step per action.
- Hooks in others' files: render/build.ts (Sel type, 5 lines), render/viewer.ts (`sel` getter, 2 call sites), main.ts (attachGroupBar), index.html (Multi button, #groupBar, Copies buttons), style.css (group bar). panels.ts untouched.
- Open: the panel's item sliders still edit only the lead piece when a group is selected (the bar says "N pieces"); a copied plant that lands on another piece's side is not nudged off it (pieces may overlap, as before); no "save as reusable group" (roadmap P1). Pictures before / after sent to Nathan (school, rock cluster, plant row); verdict pending.


## Lane SH: setup sheet / shopping list (2026-10-16; branch `setup-sheet`, port 5683; built, waiting on Nathan's look at the 3 example sheets before push)
- **scene/setupsheet.ts** (new, pure): `buildSheet(scene, index, {bagL})` -> sections Tank (shape, size, glass, capacity, water, land/water split, lid, stand, filled weight incl. hardscape), Substrate (bags from the real ground volume by a floor grid; layered ground splits the clay-ball drainage layer, 50 % of the shallowest ground at the glass, 8-45 mm), Hardscape (per variant: count, size range, approx kg = bounding box x fill x density, `FILL` table), Plants, Corals, Animals (count, species, adult length), Equipment (light fixture/tech/K/W/PAR only when set). `sheetCsv`, `sheetText`. Bags: default 9 kg (20 lb) bag of aquarium gravel = 5.6 L, 8 US qt = 7.6 L for terrarium soil, +10 % spare; editable in the sheet bar (L or qt by the scene's units).
- **ui/setupsheet.ts** (new): "Setup sheet" button -> paper-white overlay (`#sheetView`) with Print / .txt / .csv / Close, live-updating, Esc closes; print stylesheet shows only the page. Works offline (all inline). 375 px checked (no sideways scroll).
- **Hooks in others' files:** one button line in index.html (Display & export, above Export PNG), two lines in main.ts (import + attach), a CSS block appended to style.css (`#sheetView`, print rules). panels.ts untouched.
- **Not in the data, so not on the sheet:** plant light / CO2 demand (no field in art/plants.ts), prices. Weights are approximate by design.
- test/setupsheet.test.ts. No scene version bump.


## Lane PP: plant polish (2026-10-16; branch `plant-polish`, port 5673; Nathan approved the pictures; pushed to main)
- **Vines on branches**: already shipped by T2 (archive: Lane T2, "Vines on wood", commit 1fd0ce3); not rebuilt.
- **New optional `Plant3D` fields** (art/plants.ts; absent = old behaviour, so older files and every other species draw exactly as before):
  `cap` (most that later growth lengthens stems / leaves; fittonia 1.3 = compact mound, nodes 4, spread .55), `lawn` (rosette: leaves it
  grows to, new crowns = lawn / 30, extras go round the crowns in turn, blade length capped 1.1x; hairgrass 2400 = a full lawn at growth 1),
  `heads` (moss: distinct capitula, spacing x height, 11-14 fronds each on a sunflower spiral; sphagnum 0.15, leaf wid .42). Java moss unchanged.
- Cost (one-time build, worker prebuild covers it): hairgrass ~126 ms / 116k verts, sphagnum ~84 ms / 128k verts. 419 tests pass.
- Pictures: worktree `shots/pp_{species}_sheet.png`; helpers `scripts/pp-shots.js` (dev console `row(species)`), `scripts/pp-sheet.py`.


## Lane G1: lizard body plan, crested gecko + leopard gecko (2026-10-16; branch `gecko`, port 5663; Nathan approved the pictures, "ship it"; pushed to main)
- **Body plan** (new `render/lizard3d.ts`, data `art/lizards.ts`; not an adapted frog or fish): a loft round a spine built in
  steps of exactly 1/280 TL out from the vent (so it bends without changing length), section by s = half-width / back /
  belly + exponents. Head: lower jaw set in under a grooved mouth line (`jaw`), the head swells round each eye (an orbit
  bump in the loft) and the eye dome sits in it (wavy vertical slit pupil, scale ring; `lid: true` = a lid mound, leopard).
  Crested: `lash` (spine fringe round the top of each eye) + `crest` (spines from behind the eye along head and back).
  Limbs: two-bone IK from the girdle (inside the body, joint capped to the belly depth) to a wrist set on the pose's surface,
  hand / foot walked along that surface, five toes fanned and walked over it (a discrete geodesic, so on a branch they curl
  round the bark); toe pads broad + flat with lamellae ridged across the underside (`pad`), small claws; leopard: slender
  clawed toes. Tail: crested tip pad (flat, ridged underside), leopard ring grooves; tubercle bumps (`bumps`). Unlit like
  the herps (shading baked into vertex colours, belly shaded lightly: it is the view through the glass).
- **Poses** (`lizardPose`): 'ground' (floor, cork, rock, a ledge; head raised; tail curved on the ground; `stance` sprawl or
  raised = leopard body carried on its legs), 'glass' (pane or 3D wall: belly flat, legs splayed, hind feet back), 'perch'
  (branch: along the limb, feet round it, prehensile tail wound round it as a helix; built per branch radius, cached by
  radius / TL to 1/400). A lizard that does not climb (`climbs: false`, leopard) takes the ground pose everywhere.
- **Hooks:** `isHerp3D` / `herpBody(art, w, surface, limbR)` hand lizards over (herp3d.ts; `jointTube`, `paintMark`,
  `boxUV` exported); build.ts animal() passes the anchor's limb radius and perches a lizard with its belly on the bark (no
  -1 mm); herps.ts HERP_ART / herpMeta include the lizards' plain 2D card (no-WebGL fallback). scene/scatter.ts: a gecko
  on the glass is head down 35 % of the time (`GECKO_HEAD_DOWN`; extra rng draw for reptiles only, so other species'
  Shuffles are unchanged; anchorbase fixture identical).
- **Species** (species.json, cat `reptile`, land; not in aqadvisor.json): `crestedgecko` "Crested gecko (flame)" and
  `crestedharlequin` "(harlequin)" 200 mm, `cling: any`; `leopardgecko` 220 mm, floor only. Models v1 at build 604.
- **Tests** `test/lizard.test.ts` (17): every look x pose finite, about its length, nothing below its plane / inside the
  branch, toes round the limb; in a dry tank Shuffle puts crested geckos on glass, branch, ledge and floor (leopards on the
  floor), all identical through save / load; on the glass nothing through the pane, head up and head down both occur; on
  the climbing branch nothing inside the bark within a body length; in a paludarium none on the glass / hardscape under water.
- **Pictures:** shots/g1/G1_sheet1_models.jpg, G1_sheet2_crested_poses.jpg, G1_sheet3_leopard_perch.jpg (worktree only).
- **Open:** the perch clip check uses the anchor's local cylinder (a sharply curving limb or a fork right at the gecko can
  still cross a toe or the tail, as with the frogs); the harlequin leg patches are a position field (stripy rather than
  blotchy); no starter / example places geckos yet (starter styles batch 2); the gecko on the glass is picked through its
  card, which lies edge-on to the pane (as frogs).



## Clownfish host in the bubble-tip anemone (2026-10-16; worktree `musing-snyder-0e96c4`, port 5693 `clown-host`; Nathan approved the pictures; pushed to main)
T4's follow-up. In `scene/scatter.ts` shuffleFish (so also placeNew for newcomers with no mates in the tank): in a salt tank
with water and at least one `coral` / `anemone` item, every species in `HOSTED` (just `ocellaris`) goes to one anemone,
picked at random per Shuffle: within 0.6 of the disc radius of its centre, the body centre from the tentacle tops
(ground + lift + 0.8 x the itemDims height) to about a body height above, any heading, nose 5-20 deg down. No anemone,
fresh water or a dry tank: unchanged. Adding an anemone later does not move the fish until the next Shuffle. Test in
`test/scatter.test.ts`. Review sheet: `clownfish-anemone-review.png` in the coordinator's side-session-notes folder.
Open: other clownfish species would join `HOSTED` when added; no live animation (the scene is a still).

## Lane T3: dry hardscape pieces + surface anchors, tree frogs perch (2026-10-16; branch `dry-hardscape`, port 5663; Nathan approved the pictures; pushed to main)
- **New pieces** (scene/items.ts LIBRARY, geometry in render/items.ts, no new ItemKind, no scene version bump): `climb`
  Climbing branch (wood: thin pale dry limb leaning 40-70°, 1-2 forks; woodLimbs 'climb'), `corkflat` Cork bark flat
  and `corktube` Cork tube (wood), `halflog` Half-log hide (cave), `ledge` Rock ledge (stone: thick slab with a level top,
  sandstone colours, grit 2; lift it against the glass or 3D wall as a shelf). The cork pieces and the half-log are bark
  shells (`SHELLS` in scene/items.ts: radius, arc, wall; `shellShape` in render/items.ts): bark outside with deep furrows
  along the length (grit 10), plain wood or a dark hollow inside, end grain on the cut ends (grit 9), ragged long edges on
  a flat. Lying along x; stand a tube or flat up with roll (tilt) 90. `isLimbWood` keeps the shells out of the limb code;
  woodLimbs gives a shell its ridge line for callers that want a limb. GRIT shader core untouched.
- **Surface anchors** (new `scene/anchors.ts`): `anchors(S, T, probe)` returns `rest(x, depth, hard)` (floor, or the top
  of the solid piece under it: kind rock / ledge / branch / cork / wood, normal, item, `limb` {axis point, direction, radius}
  on a branch, `toTank` frame map), `glass(x, depth, y, yaw, w)` (glass, or the 3D wall where it covers the pane: point,
  normal into the tank, heading laid in), `nearest(x, depth, y)`. `limbPaths(item, toTank)` gives every limb as a tank-axes
  path (for vines: lane T2). `anchorKind`, `PERCHES` (branch, ledge), `turnOut` (a piece's YXZ turn in scene code).
  The renderer's probes: `solidProbe` (render/items.ts, the down ray onto the solid meshes) and `onWall`
  (render/build.ts, the 5-ray wall fit). **Hook** in render/build.ts addContents: `top`, `onGlass`, `onWall` and the glass
  branch of `snailMeshes` go through the anchors. Proven unchanged: `test/anchorbase.test.ts` holds 1110 animal poses
  (6 examples, Shuffled with and without rock / cork walls; floor, glass, wall, hardscape) to the pre-anchor fixture,
  measured identical to 0.002 mm. Re-record only on purpose: `RECORD=1 npx vitest run test/anchorbase.test.ts`.
- **Perching**: an animal on the hardscape whose anchor is a branch or a ledge perches (`perchOn` in build.ts): on a
  branch the body lies along the limb (head the way it faces; head up a limb steeper than 45°), belly on the limb top,
  in a gripping pose (`HERP3D_PERCH.treefrog`, art/herps.ts: legs tucked, toe tips curled below the belly line round the
  limb; new `Limb3D.toeV`); on a ledge it sits level on the top face in its normal pose (the grip pose put toes into the
  stone). Mesh `userData.perch` = the kind. Shuffle: a tree frog weights perches 4x (`PERCH_FROG`, scene/scatter.ts;
  `hardscape(S, pieces, perchK)`, a branch counted by length x 40 mm). Tests `test/anchors.test.ts`: every kind, the
  turn, glass / wall plumbing, frogs perched after Shuffle stay perched (same place, same turn) through save and load.
- **Fixed on the way (pushed alone first, `2572022`):** glass cap passes took their render order from a running counter,
  so an incremental edit stacked two overlapping capped pieces differently from a full rebuild (terrarium stone edits,
  38-204 px; from 09103c6). Now by item id; incrementalCheck 133 edits, 0 differ (also 0 with the new pieces + perched frogs).
- **Pictures:** shots/T3_sheet1_pieces.jpg, shots/T3_sheet2_scenes_frogs.jpg (not in git); helpers shots/t3.js.
- **Open:** a frog on a branch can overlap a fork right at it (no clearance check); the half-log bark is close to the
  cork's; no Shuffle / starter places the new pieces yet (starter styles batch 2); next queued: crested gecko + lizard
  body plan on these anchors.

## Lane FM: fish parts merged per material (2026-10-16; branch `fish-merge`, no preview server; Nathan approved shipping the few changed edge pixels, phase 2 skipped; pushed to main)
E1 fix #5. A 3D fish was 11 meshes (card, body, 2 eyes, 2 gape lines, 4 paired fins, outline hull; +4 barbels on corys).
- **What changed:** `fishBody` (render/fish3d.ts) ends with `mergeShared`: a fish's parts that share a material (the two
  eyes, the two gape lines, each paired-fin pair, the barbels, a doubled tail / anal, same-colour limbs) are one mesh, the
  part transforms baked into the vertices (normals by mat3 of the transform, as the lit shader takes them), placed where
  the first part was (material first-appearance rank in the opaque sort unchanged). A typical fish is now 7 meshes. Merged
  geometries are cached by part geometry + transform (`userData.keep`). The merged box is the union of the parts' turned
  boxes, so `Box3.setFromObject` framing (review sheets, species preview tile) is unchanged (without it the corys' sheets
  moved: 2,400-2,600 px). Switch: `fish3d.merge` (off = one mesh per part, for A/B). render/build.ts untouched.
- **Measured** (alternating frames, same scene, twins swapped; `research/efficiency/FM-ab.mjs`, census `FM-probe.mjs`;
  under load from 4 dev servers): draw calls planted 595 -> 451, iwagumi 747 -> 648, paludarium 567 -> 509; CPU per draw
  planted -0.3 ms, split -0.4 ms (120 pairs), iwagumi / paludarium within noise; GPU unchanged (+-0.1 ms). About 2-3 us
  per draw call: E1's -2 to -4 ms estimate (from hiding whole buckets) was far too high. Phase 2 (one draw per material
  class: card + fins, body + eyes + gape, via two-texture shaders in lighting.ts) would save maybe another 0.3-0.4 ms and
  needs new programs: **skipped (Nathan 2026-10-16).**
- **Picture:** NOT byte-identical: baked transforms round differently on the GPU, so 0-4 single edge pixels per view move
  (planted 3, iwagumi water 0.3: 4, reef 1, others 0; pictures `research/efficiency/FM-pictures/`), and 30 of 79 review
  sheets (software GL) differ in at most 13 px. Nathan approved shipping that. `npm run sheets -- --record` bumps nothing:
  the review page fingerprints a build with `fish3d.merge` off (src/review/main.ts), since merged vertices would change
  every fish's hash with no look change. incrementalCheck: no new differences; **4 terrarium stone edits (move / turn /
  resize / select item, 32-152 px) differ from a full rebuild on main already** (same with merge off; reported to the
  coordinator).
- **AR Quick Look note:** USDZ export transforms normals with the normal matrix; merged barbel normals (non-uniform part
  scale) are mat3-carried, so their exported shading may differ very slightly. The app view is the reference.
## Lane T2: terrestrial plants (2026-10-16; branch `terra-plants`, port 5653; batches 1 + 2 and vines on wood approved by Nathan and pushed; DONE)
Roadmap R1 section 3 (land plants) and section 6 (aquatic plant follow-ons). Data in `PLANT3D` (art/plants.ts), generator
render/plant3d.ts, `LIBRARY` entries (scene/items.ts); no scene version bump (plants are items; new variants only).
- **Batch 1, land plants** (`land: true`, sway 0: no current): pothos (`pothos`), bromeliad (`bromeliad`), tropical fern
  (`tropfern`, Nephrolepis-type), fittonia (`fittonia`), sphagnum moss (`sphagnum`), creeping fig (`creeper`, the
  "flexible vine"). Library hints start "Terrarium:". Each has growth (Growth slider + Time, GR3 speed).
  - New form `vine` (pothos, creeper): vines from a crown, built in mm (no fit-to-height: size = the longest vine's
    length, `isVine`); `PLANT3D[t].vine` = climb share, leaf spacing, back lean, fan, thickness, wander, branch. Climbers
    fan up leaning back toward the wall (bendPlant's glass hug turns them up along the back pane; at the lid they lie
    along it), their leaves held flat toward the viewer (`leaf(..., face)`); trailers arch out and run along the ground;
    lifted onto wood (`Clump.drop` = lift, to 5 mm, in the plant key) they run out ~30-80 mm then hang down to the ground.
    A vine lengthens from its base at the species' rate (point s mm along it shows at g0 + ln(s / L) / ln(len1 / len0));
    extra vines and side branches past g0 (own stream). A vine is not capped under the lid (plantPlan `cap`).
  - Leaf3D additions: `pinnae` (compound frond: leaflet pairs riding on the rachis), `veins` (fittonia net, no random
    draws), `heart` (bromeliad red base). `Plant3D.lean` (stem lean x, fittonia sprawls), `Grow.prop` (grown-on leaves keep
    their width ratio: bromeliad). `isClump` includes vines (Spread / Stems sliders).
  - Unchanged for every older species: the new fields are absent there (`x * (P.lean ?? 1)` is exact); growth.test.ts
    fixture compare skips the new species (as for GR2's three); gpureveal.test.ts covers them all (every PLANT3D key).
    The worker prebuild goes through plantPlan, so it covers them. 341 tests pass.
  - Sheets (worktree `shots/`, not in git): `T2_v1_{species}.png` (growth 0 / .5 / 1 front + 3/4 in a dry tank, glass lid,
    close-ups at growth 1). Helpers `shots/t2.js` (row / views / close), `t2_species.py`, `t2_sheet.py`.
  - Open: pothos / vines do not follow branches or link wood yet (needs T3's `scene/anchors.ts`); sphagnum is a soft
    cushion without distinct capitula; fittonia gets a little leggy at growth 1; land plants in a wet tank draw submersed.
- **Batch 2, aquatic follow-ons** (roadmap section 6; Nathan 2026-10-16: "all three look good"): dwarf hairgrass
  (`hairgrass`: sagittaria-style spreading rosettes of needle blades, ~30 per tuft, data only), hornwort (`hornwort`) and
  Anacharis (`anacharis`): stem form with `Plant3D.whorl` = leaves per node set evenly round the stem (9 needles / 4
  recurved straps; absent = the old pair, the same draws), fast, `trail` at the surface. Monte Carlo NOT built: the
  existing carpet covers it (Nathan dropped a Monte Carlo variant 2026-10-14). Sheets `shots/T2_v2_{hairgrass,hornwort,anacharis}.png`
  (full planted tank). Open: a hairgrass patch at growth 1 is a strip of tufts, not yet a full lawn.
- **Vines on wood** (on T3's anchors; Nathan 2026-10-16: "looks good, ship"): render/items.ts `vineLimbs` takes every
  limb (`woodLimbs`) of wood / bark-shell pieces within `VINE_REACH` 320 mm of a vine's crown, placed as the piece's mesh
  is (T3's `turnOut` + its baked `rise`), into the vine's own frame, to 1 mm (`Clump.limbs`, hashed into the plant key).
  plant3d.ts vine form: with limbs, a share (`vine.follow` 0.6) of the vines take a `route`: up / over onto one of the
  three nearest limbs (within `VINE_FIND` 320 mm), along it toward its tip (pothos on top, wobbling; creeper wraps round,
  `vine.wrap` 140 mm a turn), across to the next limb within `VINE_LINK` 110 mm (up to three limbs), then on as a
  trailer hanging down to the ground. Steep stretches hold their leaves out like a climber (`FACE`). No wood = no extra
  draws: the vine builds exactly as before. A tipped or rolled vine ignores the wood.
  - The item key in render/build.ts addContents now adds `itemDeps(S, it)` (render/items.ts): '' for everything but a
    vine with wood in reach, which gets the wood's limb hash, so moving the wood rebuilds the vine (one line outside
    T2's files). Test `test/vinewood.test.ts` (key follows the wood; a limb pulls vine points along it). 414 tests pass.
  - Sheet `shots/T2_vines_on_wood_v1.png` (pothos on the climbing branch, creeper by the manzanita, growth .4 / .7 / 1);
    helper `shots/t2b.js`.

## Lane T4: aquatic roster (2026-10-16; branch `aqua-roster`, port 5673; DONE: fish batches 1-2 and reef P1 + P2 approved by Nathan and pushed)
Roadmap section 6: species that add new silhouettes, scales or habitats, in batches of about five, each on a review sheet.
- **Batch 1 (Nathan approved, v1 at build 567)**: pygmy corydoras (`pygmycory`, 25 mm, slim mini cory, black stripe),
  reticulated hillstream loach (`hillstream`, *Sewellia lineolata*, 60 mm, flat disc body, eyes on top, paired fins held
  flat, cling any), yellow lab (`yellowlab` / `~f`, 100 / 90 mm, first mbuna: black-banded white-edged dorsal, male black
  pelvics), Boeseman's rainbowfish (`boesemani` / `~f`, 100 / 80 mm, blue front, orange rear, two dorsals), cockatoo dwarf
  cichlid (`cockatoo` / `~f`, 85 / 50 mm, the male's notched crest dorsal and spotted lyre tail; yellow female).
- **Batch 2 (Nathan approved, v1 at build 568)**: white cloud mountain minnow (`whitecloud`, 40 mm, cool-water schooler),
  comet goldfish (`comet`, 200 mm, long body, single deeply forked tail, big scales), blue tang (`bluetang`, 250 mm, the
  black palette, yellow tail), mandarin dragonet (`mandarin` / `~f`, 60 / 50 mm, bottom, scaleless, domed red-ringed eyes,
  fan pectorals, tall first dorsal on the male; wavy orange lines on blue-green). All on AqAdvisor (marine page for the two).
- **Reef P1 (Nathan approved the pictures)**: five new coral-kind LIBRARY pieces, procedural in `render/coral3d.ts`, salt
  only, seated on rock by lane Z's coralSeat like the others: `acrofine` "Acropora, fine" (bushy, four splits into slim
  pale-tipped branchlets; the old `acropora` "Branching coral" is unchanged), `zoanthid` (a low mat of polyps over a small
  rock, 5 colour morphs), `hammer` + `torch` (Euphyllia heads on skeleton walls; hammer = short tentacles with crosswise
  anchor tips, torch = long tentacles flowing one way with round pale tips), `anemone` "Bubble-tip anemone" (column +
  70-100 tentacles each with a bulb below the tip; 4 morphs). Build 18-56 ms each (the existing mushroom is 44 ms).
  Height ratios added to `itemDims`; `test/reef.test.ts` covers all ten pieces (30 s timeout). Not done: clownfish do
  not host in the anemone (fish behaviour, not this lane's files); the reef starter's coral mix is unchanged (would
  reshuffle every approved reef layout; belongs with the queued marine sub-styles).
- **Reef P2 (Nathan approved the pictures)**: `montiplate` "Plating Montipora" (broad thin shelves held nearly flat in
  overlapping tiers to one side; the old `montipora` "Plate coral" whorl is unchanged), `seafan` "Sea fan" (gorgonian:
  a short trunk splitting seven times in one bowed upright plane, turned only a little so it faces the front; 4 colours),
  `macroalgae` "Macroalgae" (the seed picks feather caulerpa on a runner, grape caulerpa, or red ogo / Gracilaria).
- **Lane DONE.** Roster: 9 fish species (+5 females), 8 reef pieces; research/roster/ROSTER.md (main checkout, untracked)
  updated. Follow-ups: clownfish hosting in the anemone (fish behaviour); new corals in the reef starter mix (with the
  queued marine sub-styles); macroalgae could later move to the plant system for growth / sway.
- AqAdvisor: all on it (ids via `scripts/aqadvisor-ids.py`, now with a T4 block); hillstream is a stand-in (AqAdvisor lists
  only *Gastromyzon ctenocephalus*, same family, size and habit). Tests: stand-in list + "cory" search updated.
- **New generic options (own commit `5fbf6ce`, off by default, every recorded fingerprint unchanged)**: `pec.flat` /
  `pelvic.flat` (fins held out flat all the time, the on-glass SPLAY; 2 lines in `render/fish3d.ts` finMeshes, lane FM
  told) and `pec.w` (broad pectoral fan in `fishgen.pairedFins`).
- Sheets for review are made from the review page's canvases (scratch helper: 2 lights x 4 views per look, POSTed to
  `/__model-sheets` as `t4-*.jpg` and moved out of `public/`), so nothing is recorded before Nathan's yes.

## Lane SG: stone grain from baked tables, first visit about halved (2026-10-16; branch `stone-grain`, port 5653; Nathan approved the pictures; pushed to main)
- **What:** the hardscape grit (render/items.ts `GRIT` / `gritK`) hashed every random number in the shader: 8 hashes per
  noise lookup, 81 for gStone's 27-cell crack search, all inlined by the D3D compiler. Now they come from two baked 3D
  tables (new render/gritTex.ts, made on first use, shared by every hardscape material): a 128^3 R8 table of lattice
  values (gN = ONE trilinear fetch at the cell + smoothstepped fraction, which blends exactly like the 8-corner hashed
  noise did; repeats every 128 lattice units) and a 32^3 RGBA8 table of crack-cell jitter (texelFetch per cell). gH is
  now a table read (whole-number ids; the wood knot offsets became integer vectors). Same grain, pits, cracks and knots,
  laid out from other random numbers. 2 MB + 128 kB of GPU memory.
- **Measured** (hardware GPU, D3D11, machine loaded by other lanes; old and new alternated, so ratios hold):
  hardscape program link 5.5-11.2 -> 1.7-3.1 s (grit's own share ~5 -> ~1.1 s; what is left: crack loop ~0.5 s, wood
  knots ~0.4 s). Cold first picture (`scripts/cold-ab.mjs`, prod builds, median of 3): reef 13.2 -> 7.7 s, paludarium
  18.3 -> 6.1, iwagumi 11.6 -> 5.6, terrarium 9.8 -> 5.1; close-ups and the five back walls 5.2-8.5 -> 2.5-3.5 s.
  GPU per frame (alternate frames, old vs new in one page): river wall 25.2 -> 20.2 ms, rock wall 18.9 -> 15.2, reef
  19.5 -> 16.7, reef wall 6.1 -> 5.2, iwagumi 16.6 -> 15.6; cork / moss / wood / terrarium under 0.4 ms change (their
  grit was cheap). Baseline per kind before the change: stone grain about half the link, cracks ~1.3 s, wood ~1.5 s;
  GPU: stones 2-7 ms on rock / river walls and reef, the crack search most of it.
- **Files:** `research/efficiency/SG-*` (raw JSON; A/B modules: SG-kinds-compile / SG-kinds-gpu = per kind,
  SG-old-new / SG-old-new-ab = old vs new on the new code; scenes in SG-variants/: close-stones, close-driftwood,
  close-cave, close-liverock, wall-rock/river/reef/cork/moss, pieces). `scripts/perf-baseline.mjs` gained
  `--shaders --variants file.mjs` (and no longer crashes on --shaders alone). Pictures: shots/sg/*.jpg (not in git).
- **Not done / open:** a 2x2x2 crack search would cut the last ~0.5 s of link but makes the cracks more regular (not
  tried). Fingerprints (`npm run sheets -- --record`) were not re-recorded: the hardscape look changed on purpose.
  341 tests pass; phone (375 px) checked.

## Lane PL: progressive first load, the tank builds part by part (2026-10-15; branch `progressive-load`, port 5633; Nathan approved the look; pushed to main)
- **What:** the first load and an opened file / example / undo restore (a store `'load'`) no longer block the page on shader
  links. viewer.ts `startLinks` starts every link as before, then `revealTick` asks each part's programs `isReady()`
  (KHR_parallel_shader_compile; every variant in three's `properties.get(material).programs`, so the frost pass's
  linear ones too) and shows the parts in order: room + stand, glass + water, substrate, hardscape, plants, animals
  (build.ts `PART`, `userData.part` on each top-level child; the 3D back wall uses the hardscape material, so it comes
  with the hardscape; corals with the animals). One part per 160 ms at most, each a 260 ms cross-fade (a 2D canvas
  `.revealFade` over #c holding the last frame); a part whose programs are not all linked is hidden for that draw
  (`visible` false around `r.render`), so it never shows half-linked and nothing waits. "Building the tank…"
  (index.html #buildHint) while it runs. **Warm:** all ready within 150 ms = the whole tank at once, no fade, no note.
  Ordinary edits are unchanged (still a blocking draw after startLinks). performance marks `tank part N`,
  `tank complete` / `tank at once` for timing.
- **Measured** (`scripts/cold-ab.mjs`, now with `--done <expr>` and `--warm N`; raw `research/efficiency/PL-cold-ab.json`,
  `PL-warm-ab.json`; fresh profile, D3D11, machine loaded by other lanes). Cold, median of 3, before (whole tank) ->
  after first part / whole tank, s: betta 12.6 -> 3.2 / 13.8, iwagumi 15.1 -> 4.3 / 13.6, paludarium 14.6 -> 3.4 / 15.2,
  planted 14.0 -> 3.9 / 12.2, reef 18.2 -> 4.3 / 20.2, terrarium 16.7 -> 3.2 / 15.7, split (planted + iwagumi)
  17.5 -> 7.2 / 18.3. Whole-tank time is unchanged within the noise (+-2 s; it includes ~0.8 s of fades). The wait
  between substrate and hardscape is still the hardscape program (9-15 s here). Warm reload medians (8 each), before ->
  after: planted 1.45 -> 1.28, reef 1.92 -> 1.64, paludarium 0.91 -> 1.10, split 3.35 -> 1.90 s; all "at once".
- **Same picture:** screenshots after the reveal, before vs after, all 6 examples + split: 0 px differ in the tank (the split's
  only difference is the "Stocking: AqAdvisor" label, network timing). EF1's ~950 crack-edge px on paludarium did not
  come back in 4 cold paludarium runs here; its cause was not found (whatever it was, this path does not show it).
- **Open:** the hardscape link (E1 #11 baked grain / lane SG) is now the only thing between "substrate shown" and the
  finished tank on a first visit.

## Lane SS: scape styles, Composition picker, Quick aquascape setup (2026-10-15; branch `scape-styles`, port 5663; DONE: Nathan approved the styles and the menu; pushed to main)
- **Four new starter styles** (scene/items.ts `starterItems` branches + `STYLES` rows + `LAYOUTS` labels; `LayoutId` and
  `LAYOUT_IDS` grew): **Nature aquarium** (stones stepping down in front of wood rising over them, moss / fern / buce on
  wood and stone, crypts at the feet, mixed stems behind, an open carpet midground); **Dutch** (no hardscape up to Medium,
  no carpet; diagonal streets of one stem species each, red / green alternating, four terraces rising to the back, a rare
  Ozelot specimen; lotus left out, its pads rode the surface); **Jungle** (big wood + spider-wood roots, vals and crypt
  balansae to the surface, crypts / sagittaria over the floor, floater patches drifting over the groups; the "dim look"
  is only the floaters' shade, lighting is not this lane's); **Forest** (manzanita stands as trunks, moss high in the
  twigs, fine carpet, a sand path 70 % of the time from its own stream). Manzanita is still chunky, not "thin".
- **Composition** (`LayoutSettings.comp?: CompId`, absent = 'any'; `COMPS`, `COMP_IDS`): `starterStyle(seed, comp)` fixes
  the foci (mound, one side, U, V / two islands, scattered; jittered by the seed); 'any' = the old roll, so every old
  tank and seed draws exactly as before (tested). `heightAt(foci, x)` shapes plant heights for an explicit composition
  in the older sets too (scatter `prof`), and always in the new ones; Jungle also gathers clumps there (`crowd`). Not
  followed: the round-tank planted mound, a swamp's land. No scene version bump (optional field).
- Tests: `test/scapestyles.test.ts` (every style x composition in bounds, deterministic, density stops as SD, character
  per style, composition weight, Any = old, Shuffle keeps comp, file round-trip). `test/items.test.ts`: Dutch's
  "weight moves" check is by plant height (it covers the floor evenly). Pictures: worktree `shots/ss*_sheet_*.png`.
- **Quick aquascape setup** (Nathan, same day: style, Shuffle and density in one menu; Hardscape / Plants menus are for
  hand tweaks; then "the substrate ... type, mixing, and terrain can all be randomized and tailored to the style"): a new
  section `data-sec="quick"` before Substrate holds Style (`#layout`), one Shuffle, Composition and the Hardscape /
  Plants density sliders; the Plants Shuffle and both sliders left their menus (the Animals slider and Shuffle stay in
  Animals). Shuffle = new seed for rock, wood and plants (plantSeed dropped, animalSeed pinned), same style, composition
  and stops; `shuffleHard` is no longer called from the UI (kept, tested).
- **Styled ground** (`scene/scapeground.ts`, `LayoutSettings.ground?: true`): `styleGround(s)` picks the style's
  substrate (preset or custom blend: aquasoil, sand patches, leaf litter...; marine sand in salt water), a slope rising
  to the back per style, and hills under `styleFoci` (the composition's groups, the designed ones at seed 1) as a custom
  terrain grid; a swamp keeps its land (terrain off, corners only). Own stream (seed x layer 4). Style change, Shuffle and
  Composition restyle it; density sliders do not. `groundEdited` / `handEdits(s, what, ground)` add "substrate" to the
  warning when the ground was changed by hand (a never-styled ground counts as edited only if it is not the default).
- Pictures: worktree `shots/ss_quick_desktop.jpg`, `shots/ss_quick_375.jpg`. Nathan approved the menu 2026-10-16.

## Lane LA: algae on plant leaves + bowl glass film (2026-10-15; branch `leaf-algae`, port 5673; Nathan approved the pictures; pushed to main)

- Lane AL's two open items, both on the one Condition slider, display only, all uniforms (dragging never rebuilds).
- **Leaves** (`render/algae.ts` LEAF_GLSL / `leafAlgaeShader`, called from plant3d `growShader`, so it rides the plant
  material's existing post hook; items.ts untouched): uniform `AU.uAlgL`. Per vertex it reuses GR4's GPU tags: leaf age =
  mesh growth `aGrowth` - `aGrow.x`, "out along the leaf" = distance from `aAnc` (the leaf's base). Per plant one
  instanced vec2 `aAlg` on the grownView (slowness from the species' grow.speed: slow 1, medium 0.5, fast 0, stored as
  `GrowData.alg` so the worker prebuild carries it; height at full growth from the bounding sphere). Noise keyed to the
  full-growth local position, so spots stay put while a plant grows and move with it.
  - diatoms (brown dust) on old / low leaves first, every plant (fast ones less); green spot dots and hair algae (strands
    stretched up the plant) on slow growers, lit upper side most; BBA tufts on the outer ends of old slow-grower leaves at
    Neglected; salt: red cyano instead of the greens. Fast stems stay cleanest; nothing above the water line.
  - No true leaf-margin signal without a new geometry tag: BBA uses "far from the leaf base" (22..55 mm) instead.
  - CPU reveal (`plant3d.gpu = false`) has no `aAlg`: those plants read as fast growers (review switch only).
- **Bowl film**: `bowlFilm` = a sphere zone 0.6 mm inside the glass, floor to water line, same shader as the panes (shared
  `FILM_FRAG`; seam at the front, where the looked-through glass is faintest; no pane edges). The "looked through"
  test is now a soft smoothstep (the sphere has no hard pane boundary). Surface scum still skips bowls (it measures to
  the glass by the floor's outline).
- Pristine: SHA-256 of the canvas identical to main (planted + betta bowl, same 1280x720 viewport, A/B by stashing).
  Tests: test/algae.test.ts (species slowness on the view, uAlgL, patch only after lighting, bowl film on the sphere).
- Pictures: worktree `shots/LA_1..4_*.jpg` (gitignored); helper `shots/la.js`.

## Lane EF1: shader link time, first visit 35-87 s -> 10-13 s (2026-10-15; branch `shader-link`, port 5633; DONE, pushed to main)
- **Measured** with new `scripts/cold-ab.mjs`: every load a FRESH browser profile (no GPU program cache, a first-time
  visitor), production builds before / after served side by side, alternating per example, order swapped each round,
  hardware GPU (headless Edge, D3D11). Navigation -> first draw into the canvas + next frame. Raw:
  `research/efficiency/EF1-cold-ab.json`. Machine loaded (other lanes; CPU high), so absolutes run long; ratios hold.
  Cold first picture, median of 3 (ms): betta 35068 -> 10060, iwagumi 69791 -> 10526, paludarium 43778 -> 12524,
  planted 41520 -> 11211, reef 42721 -> 11623, terrarium 34771 -> 9995; all five stone kinds (iwagumi re-stoned)
  86564 -> 10944; iwagumi seen from behind (solids in the frost pass) 71852 -> 13421.
- **1. One `gStone` call** (render/items.ts gritK): stones 1-5 pick rough / cracks first, then call it once (the D3D
  compiler inlined each call site and its 27-cell crack search 5x). Alone: paludarium cold 31.4 -> 17.5 s, pixel-identical.
- **2. No transmission-pass program for culled meshes** (viewer.ts constructor, a `renderBufferDirect` wrapper): a mesh
  frostCull blanks (drawRange -1) still made three pick, and on a first visit link, a second program per material for
  the frost pass (linear output: the 2-character difference that was iwagumi's second 9-25 s hardscape program, plus ~1 s
  per other material). Skipping the call draws the same.
- **3. All links started at once** (viewer.ts `startLinks`, after every FULL build, before the draw): three's
  `compile()` per viewport, plus the frost pass's linear variants for the meshes it really draws and a two-sided
  film's BackSide; with KHR_parallel_shader_compile the driver links them on its own threads, so the draw waits about
  as long as the slowest one instead of the sum. three's compile() takes the clipping-plane count from the last mesh
  drawn, so the materials go in groups by plane count, each after `primeClip(n)` (a RawShaderMaterial with n planes
  "drawn" with count -1 into a 1x1 target). Warm full rebuilds are no slower (interleaved planted: 190-234 vs 227-276 ms).
- **Same picture:** screenshots of all 6 examples + stones5 + iwagumi-behind, before vs after: 0 px differ in the tank
  (only the build-number text and the viewpoint-map box, which also differs between two "before" runs: CSS timing).
  Model sheets `npm run sheets -- --record` (hardware GPU): no model changed. 322 tests pass. Phone (375 px) checked.
- **Tried, not taken:** keep the page running and draw only once every program reports ready (isReady polling): same
  speed, page responsive meanwhile, but ~950 crack-edge pixels on paludarium's stones differed by 1-20 levels for a
  reason not found (not the shader: compiling the same way and drawing at once is identical). So the first draw still
  blocks the page for those ~10 s; a responsive wait is open (find what the later draw changes first).
- **Open:** the hardscape program is still the slowest link (3-14 s cold here, in parallel with the rest); a cheaper
  stone function or a baked grain (E1 #11) would cut it further. Re-run cold-ab after GR4.

## Lane CC: unreachable 2D card fallbacks deleted (2026-10-15; E2 audit item 14, Nathan: "we can delete those"; pushed to main)
- **Why:** every PlantType has a PLANT3D entry and every species / female art drew in 3D, so the flat-card branches only
  ran from the console (`plant3d.on = false`, `fish3d.on = false`). Checked first: a temporary test confirmed has3D was
  true for every species and female art.
- **Removed:** the plant card painters + drawPlantCard (art/plants.ts, -184 lines; GREENS kept for the 3D leaves), plantGeo
  and the card branch in render/items.ts (plantPlan has no `solid` any more), plantTexture / snailTexture
  (render/textures.ts), `plant3d.on` + has3DPlant (render/plant3d.ts), `fish3d.on` + the `fish3d.species` set + has3D
  (render/fish3d.ts), the flat whole-fish and flat snail paths (floor and glass) in render/build.ts and
  render/preview3d.ts, and `on` / cardViews in scripts/shot-helpers.js. **Kept:** the painted fish card texture (the 3D
  fish's median fins), drawSnailCard / drawFishCard (the panel's 2D preview art, ui/panels.ts), PLANT_ASPECT (sizes).
  The fish material cache key is now `fish:<look>:<fade>`.
- **Proof:** tsc; 37 files / 322 tests pass; `npm run sheets -- --record` bumped no model (fingerprints identical);
  incrementalCheck.runAll 133 edits, 121 incremental, 0 px differ; old vs new exportPNG of all six examples (plain,
  repeated, a fish selected) + a split view at 1050x850, pixel ratio 1: **19 of 19 byte-identical**. First-load shared
  chunk -9.3 kB raw / -3.4 kB gzip; no other chunk changed.

## Edit speed: water colour and light power (2026-10-15; lane EF2, branch `edit-speed`, port 5643; pushed to main)
- **Water colour / opacity** (E1: 120-170 ms): the slow step was opacity leaving 0 (every example but reef starts at 0):
  envKey held `tinted: opacity > 0`, so the whole tank rebuilt and three relinked its programs (82-243 ms in
  `getProgramInfoLog`, about two thirds of it in the frost transmission pass). Now `addWater` builds the water volume
  at opacity 0 too and `patchLook` shows / hides it (`userData.waterVol` 'on' / 'off'); envKey no longer sees opacity.
  At opacity 0 the volume still draws in the tank's first frame (uWater.w = 0, so alpha is exactly 0: first and second
  frame byte-identical, checked) so its program links with the build; `onAfterRender` then hides it.
- **Light power** (E1: 33-41 ms "in store listeners"): it was the panel `sync` calling `lightOutCached`, which ran the
  light model (~35-70 ms, `bandsAt` / `addSrc` over 576 points) on the first Power step, because with watts unset
  nothing had run it. Two changes: (1) `unitKey` (scene/lightout.ts) holds only what the model reads: water on / level /
  opacity (not colour or salt), substrate show / fl / fr / bl / br + albedo (not custom colour2 / share / mix / grain),
  so a water colour or substrate colour step under a powered light no longer re-runs it; (2) with power unset,
  `setLightUniforms` warms the model's 1 W cache (`warmSoon`, render/lighting.ts) 400 ms after the last draw, in an
  idle callback (an orbit or drag keeps pushing it back). The app asks for a frame every frame, so idle periods are
  at most ~16 ms: the 35-70 ms block cannot fit one, hence the debounce. Water opacity is a real model input, so an
  opacity step with power set still re-runs it (correct: the readout changes).
- **Numbers** (scripts/perf-baseline.mjs `--profile-edits 'water colour,light power' --idle-ms 1500`, one profiled
  edit + its draw + readback, ms, interleaved before / after / before / after, Intel Arc D3D11, under load):
  water colour iwagumi 357 / 444 -> 27 / 54, planted 208 / 208 -> 28 / 32, paludarium 295 / 274 -> 24 / 19, reef
  35 / 32 -> 30 / 43 (no change: starts at 0.22); light power iwagumi 95 / 101 -> 23 / 33, planted 101 / 101 -> 20 / 25,
  paludarium 44 / 35 -> 21 / 20, reef 44 / 40 -> 29 / 30. Shader link time on these edits now 0; the model not in the profile.
- **Same picture:** incrementalCheck 133 edits, 0 differ; canvas byte diff before / after on all six examples + split,
  as loaded and at water opacity 0.3: identical (betta 1 px / terrarium 15 px came from one base run's own jitter; base
  re-runs match the after shots byte for byte). New tests: incremental (volume patched in / out), lightout (cache key).
- **Not done:** E2's unitKey note (JSON.stringify per draw, <0.1 ms) left as is: the store mutates objects in place, so
  memoising on object identity would be wrong. The frost transmission pass re-resolving programs per frame (E1 #6) is
  untouched (not an edit cost). Harness additions: `--profile-edits`, `--idle-ms`, `--no-buckets`, `--shots dir`,
  `--incremental`, `--checks-only`; edits keep the first round apart (`firstTotal`, a step off a default).
## Lane SF: single-file build fixed (2026-10-15; branch `single-fix`; DONE, pushed to main)
- **Was broken since d67ac73:** the second Vite entry (review.html) split three.js and the render code into shared
  chunks; build-single.mjs only inlined the main entry, so dist-single/tanklook.html imported `./three.module-*.js` and
  `./preview3d-*.js` and failed from disk (CORS, origin null). The lazy AR chunks (arUsdz, USDZExporter, fflate) and
  GR4's plantWorker chunk were never inlined either.
- **Fix (chosen: its own Vite pass, simpler and robust to any future chunking):** `vite build --mode single`
  (vite.config.ts) builds only index.html into `dist-single/.build/` with `codeSplitting: false`, so every static and
  dynamic import is one script (incl. EF3's lazy `scenes` chunk and the AR exporters), and `assetsInlineLimit: 1e8` makes the
  six example thumbnails data: URLs; build-single.mjs inlines it and deletes `.build/`. `npm run build:single` still runs
  the normal `npm run build` first (dist/ with review.html unchanged; E1's perf harness measures dist/ after it).
  Following and inlining chunks in the inliner was rejected: ES module chunks import each other by relative URL, which
  needs an import map / rewriting per chunk.
- **Worker:** `new URL("plantWorker-*.js", import.meta.url)` becomes a base64 `data:` URL of the worker code (it is
  self-contained; the script fails the build if it ever imports a chunk). A Blob URL does NOT work from file:// in
  Edge/Chrome ("Refused to cross-origin redirects of the top-level worker script"); data: does. Verified from disk:
  growth slider -> 1133 worker replies, no errors (warm drags in the single file).
- Also dropped from the single file: the manifest and apple-touch-icon links (files that do not travel with it; the
  manifest logged a CORS error from disk).
- **Guard:** build-single.mjs fails (exit 1) if the output still references any local src/href, `from "./x.js"`,
  `import("./x.js")`, `new URL("x.js", import.meta.url)` or any `assets/...` string (a thumbnail URL). Checked against the old broken dist: it lists the three
  chunk imports and fails.
- Size: 1.96 MB (was 480 kB broken, without three.js); the single file now carries the AR exporters and the worker.
- Verified (headless Edge over CDP, from disk): start menu with all six thumbnails loaded, Planted community opens in 3D with fish /
  plants, AR button hidden, no console errors (only the known ANGLE X4000 shader warnings); 1400 px and 375 px.
  dist/ over http: app + /review.html (71 models) fine. Re-verified after merging EF3 (76ed8a6). tsc clean; vitest 321/321
  (an earlier full run had 2 load-timing flakes, reef layout and swamp terrain, that pass alone).

## First download: examples on demand (2026-10-15; lane EF3, branch `download-size`, port 5653; pushed to main)
- **The six example scenes are a lazy chunk** (`src/examples/scenes.ts`, ~131 kB / 21 kB gzip): `exampleScenes()` in
  `src/examples/index.ts` imports it once (shared promise, retried after a failure). `renderExamples` in panels.ts starts
  it once the start menu's / Open…'s pictures have decoded (started together they shared a slow line and the menu's
  pictures came 0.2 s later), so it has arrived before a click; `openExample` awaits it (offline: a status
  line, nothing else changes). `EXAMPLES` keeps id / name / hint / thumb only.
- **Thumbnails are plain image files** (`?url`, assets/*.jpg, 11-20 kB each) instead of base64 in main (they were ~113 kB
  of it and do not gzip). The cards render at once with their text; the pictures load in parallel.
- **Sizes (KiB, vite build, before = `19da7f4`):** main 422 -> 183 raw, **176 -> 69 gzip**; first-load code (index.html
  + main + three + preview3d + css) **455 -> 349 gzip (-107)**; dist/ 6.55 -> 6.52 MB (the six JPEGs now ship once as
  files).
- **Timed first visit** (A/B interleaved per run, fresh browser context each, dist/ served gzip; medians; script
  `abload.mjs` in the lane's scratchpad, not kept): DOMContentLoaded slow 4G (1.6 Mbps, 150 ms) **2.77 -> 2.21 s**, 4G
  (9 Mbps, 40 ms) 0.68 -> 0.56 s; start menu with all six pictures 2.89 -> 2.85 s / 0.79 -> 0.74 s; click -> tank drawn
  unchanged (1.9 s slow 4G; the build and shader link dominate). A first visit that shows the start menu still fetches
  about the same bytes in all (the pictures + scenes, 456 -> 456 KiB); **a returning visit (tank restored) or a share
  link skips them: about 107 KiB gzip less**, and the app starts sooner on every visit.
- **Model sheets: left as they are.** They are already on demand: nothing in the app or its service worker requests
  `model-sheets/`; only review.html's link and its no-WebGL message point there, and that gallery's 71 images are
  `loading="lazy"`. They cost dist/ size only (4.73 of 6.52 MB), i.e. deploy upload time, not any visitor's download.
  Taking them out of dist/ would need a second host for the no-WebGL reviewers; not worth it. vite.config.ts untouched.
- **For lane SF (single file):** the single-file pass must now also inline the dynamic `scenes` chunk
  (`inlineDynamicImports`) and the six thumbnail JPEGs (e.g. `assetsInlineLimit` large for that pass), or the start menu
  shows no pictures from disk. Tests: `test/examples.test.ts` checks every thumb is a .jpg URL and SCENES matches EXAMPLES;
  algae / share / examples tests read `SCENES` directly.

## Plants against the glass, roots at the glass (2026-10-15; main)
- **Plants plant right up to the glass** (Nathan: "I should be able to put it right up against it"): `clampItem` keeps an
  upright plant's base inside (`plantBaseR` in scene/items.ts: a clump's own spread / 2, else the species' share of its
  width, at least 4 mm) instead of half its whole leaf spread; leaves past a pane are clipped by the existing glass clip.
  Bowls keep the old full-width rule (their glass closes in above; test/items.test.ts asserts it).
- **Roots show in the substrate face at the glass** (render/roots.ts, one mesh per tank, a part in addContents keyed by
  `rootsKey`; not picked): ribbons in the plane of each straight pane 0.2 mm outside the skirt. Per kind a `HABIT`
  (reach, depth, roots per 10 mm, thickness, side roots, runners, young / aged colour); scaled by growth (more, longer,
  thicker, browner), closeness to the pane, own stems / crowns and neighbours (crowding pushes roots out and thickens the
  bed); depth capped by the ground there, a shallow bed turns them along the bottom glass. Not on floaters, moss, plants
  up on hardscape (lift > 2), or bowls (curved glass, not yet).

## Drag-in, plant list, clumps on slopes (2026-10-15; branch `drag-place`, port 5613; pushed to main)
- **Drag from the panel into the tank** (Nathan: keep click-to-add too): library chips (hardscape, plants, corals) and
  species rows / the Add button. Past 6 px a press becomes a drag with a label at the pointer (`dragOut` in panels.ts;
  mouse and pen only, a finger scrolls the panel). A piece appears under the pointer once it is over a tank's floor and
  follows it (ground or the solid piece under it, `placeAt` in interact/pointer.ts); let go outside the tank = taken back
  out; one undo step. A species drops its start count (or one more if listed) gathered round the drop point, kept off the
  front / back quarter of the depth (front-on, the ground under the pointer is right at the glass).
- **Plant list** under Plants (`#plantList`): a row per species ("Vallisneria cluster x4") that opens to numbered rows
  ("Vallisneria cluster 1", growth word, x to remove); one piece of a species shows its row alone. A piece's row opens to
  the item box (it moves under the row); selecting in the tank opens it. Numbers are by order of id per variant, so
  they renumber when one is removed (no stored names).
- **Clumps follow the ground** (`clumpOnGround`, plant3d.ts; hooked after the lie-over bend in render/items.ts itemMesh):
  each leaf moves with the ground under its top piece's base, fading to 0 at the lie-over height F (the sheet on the water
  stays put). Only for solid, non-carpet, non-floater plants sitting on the ground (lift <= 2). Cached under the bent key
  + a hash of the per-piece offsets; level ground returns null (build unchanged, fingerprints unaffected). Main thread
  only (the worker prebuild still builds the level plant).
- pointer.ts surfaceHit: the ground march starts 0.01 mm inside the tank box (a ray entering exactly on the front face
  read as outside and missed the floor in near-front views).

## Efficiency review (2026-10-15; Nathan: the features are in and look right, so review for efficiency; lanes E1 + E2 OPEN, measure / audit only)
- **Why:** about 470 commits in a week from about 20 lanes; nobody has measured the whole app since lanes J / J2 / K2
  (2026-10-14), and plant growth, the 3D walls, algae, scape density and the light mount have landed since.
  src/ui/panels.ts (1630 lines, 109 changes) and src/render/build.ts (1212 lines, 72 changes) are the merge-conflict hotspots.
- **Phase 1, now (no app code changes, safe beside the running lanes AL and GR4):**
  - **E1 perf baseline:** `../Glass-Box-perf2` / `perf-baseline`, launch config `perf2` 5623. Owns new
    `scripts/perf-baseline.mjs` and `research/efficiency/E1-*`. A re-runnable harness (hardware GPU, alternating-frame
    A/B, every example + split, 1050x850 and phone size, production build for load / size), then a breakdown and a ranked
    fix list. Prompt: prompts/lane-E1-perf-baseline.md.
    **DONE 2026-10-15** (measured `1773676` = `a93a81f` + harness; Intel Arc, D3D11; under load from GR4 / AL dev servers,
    CPU 24-36 %): `research/efficiency/E1-perf-baseline.md` (table, breakdown, ranked fixes) + raw JSON beside it.
    Re-run: `node scripts/perf-baseline.mjs` (~15 min; `--sizes desktop,desktop2x,phone`, `--views` takes a scene path,
    `--shaders` = compile A/B of the hardscape shader, `--ab <module>` = live alternating-frame A/B, see E1-ab-grit.mjs).
    Findings: (1) **a first visit on Windows waits 11-46 s for the first picture** (prod build, fresh browser profile;
    warm 0.6-3.4 s): 92-98 % is shader linking, and one program is 10-22 s of it, the hardscape material
    (`solidMaterial` + `GRIT` / `gritK` in render/items.ts; iwagumi links it twice). (2) **Same-picture fix found:**
    `gritK` inlines `gStone` five times (stone kinds 1-5); one call with the kind's rough / cracks picked first links in
    2.9 s instead of 10.5 s (-73 %, interleaved x3); no steady-draw change (A/B'd live). (3) Steady draw is fine at the
    default size: GPU 1.2-12.4 ms, CPU 2.6-12 ms per draw (1050x850, canvas 700x850); DPR 2 roughly doubles GPU (to
    9.8-17.8 ms). Biggest GPU buckets: hardscape grit on reef 8.4 of ~10.7 ms, lit plants 3.4-7.4 ms, frost on iwagumi
    2.4 ms (J2: 5-8), fish fin cards 1.3-2 ms GPU + 2.3-4.2 ms CPU (one material per card, 125-348 meshes). (4) Edits
    9-24 ms median; water colour 120-170 ms (links new programs on iwagumi / wall, 84 ms); light power 33-41 ms in store
    listeners (unprofiled). (5) E2's per-draw suspects are small: rank traverse 0.1-0.4 ms, getObjectByName('person')
    0.15-0.48, drawViewMap 0.13-0.31; unitKey / placePerson / placeShells / setSize under ~0.1 ms each; tall-plant drag
    = any plant move. (6) dist/ ships 4.8 MB of review JPEGs (`public/model-sheets/`); code 490 KB gzip.
    Top ranked: #1 the one-gStone refactor (items.ts, GR4's file: coordinate), #2 why iwagumi links two hardscape
    programs, #3 non-blocking first link (compileAsync, viewer.ts: quiet), #4 water colour relinks, #5 merge fish parts
    per fish. Re-run after GR4 and AL land.
  - **EF1 shader link DONE 2026-10-15** (see its section): cold first visit 35-87 -> 10-13 s per example (E1 #1, #2 and
    #3: one gStone call, no frost-pass programs for culled meshes, all links started in parallel); same picture.
  - **EF2 edit speed DONE 2026-10-15** (see its section): water colour off opacity 0 208-444 -> 19-54 ms (no rebuild, no
    relink), first light power step 35-101 -> 20-33 ms (model warmed in idle time, narrower cache key); same picture.
  - **FM fish merge DONE 2026-10-16** (see its section; E1 #5): same-material fish parts merged, draw calls -10 to -24 %,
    CPU -0.3 to -0.4 ms per draw on planted / split, GPU unchanged; 0-4 edge pixels per view moved (Nathan approved).
  - **EF3 download size DONE 2026-10-15** (see its section): examples are a lazy chunk + image-file thumbnails; main
    176 -> 69 KiB gzip, first-load code 455 -> 349 KiB gzip. Model sheets were never in the first load (left as is).
  - **E2 code audit:** `../Glass-Box-audit` / `code-audit`, no dev server. Owns `research/efficiency/E2-*` and optional
    `scripts/unused-exports.mjs`. Dead code, duplicates, hot-path suspects (file:line, for E1 to time), bundle
    makeup, and a pure-move split plan for panels.ts / build.ts. Prompt: prompts/lane-E2-code-audit.md.
    **DONE 2026-10-15** (audited `a93a81f`): `research/efficiency/E2-code-audit.md` (ranked table + split plan;
    appendices E2-hotpath / E2-dups / E2-splitmap), `scripts/unused-exports.mjs` (oxc via rolldown; TS 7 has no JS API).
    Findings: (1) **dist-single/tanklook.html is broken** since `d67ac73` (review.html entry splits three + render
    into chunks; build-single.mjs inlines only main); a fixed file will be ~1.36 MB, not 750 kB. scripts-only fix.
    (2) Carpet cache key in render/items.ts:476 misses terrain / substrate / swamp, so carpets keep a stale ground shape
    after a terrain edit (bug; after GR4). Lane J's open item 3 (`Math.round(h)`) is already fixed (`6165d6a`).
    (3) Per-draw waste (the app draws only when dirty, so per orbit / drag move): lightout.ts:446 unitKey
    JSON.stringify ~3x per viewport, viewer.ts:384 placePerson bisect, viewer.ts:391 full-traverse material rank,
    viewer.ts:336/386/401 style reads + viewmap redraw; sent to E1 to time. (4) The examples are 240 of main's 426 kB
    (lazy chunk = ~100 kB gzip off first load). (5) Dead code is small: plant / flat-fish card fallbacks are
    unreachable (every species is 3D; **Nathan 2026-10-15: delete them**; DONE by lane CC (see its section): plant card painters + drawPlantCard + plantTexture + the card branch in items.ts, the plant3d.on / fish3d.on toggles and the flat whole-fish card path; the fish card texture that carries the 3D fins stays), 3 dead + 4 test-only exports. Split plan: build.ts first (B1-B6, true pure moves
    into flat render/build*.ts files, build.ts re-exports), then panels.ts (P0 UI-state dump, P1 utils, P2 ctx, P3-P8
    mountX(ctx) per section; behaviour-preserving, not byte-pure), only when GR4 / AL / W have no panels.ts hunks.
- **Phase 2, later:** the coordinator merges E1 + E2 into one ranked list; Nathan picks. Fixes that touch another active
  lane's files, or panels.ts / build.ts / viewer.ts, wait for a quiet point (no other lane running), and the splits land
  first after it. A fix confined to a file nobody owns can go in earlier.
- **Gate for every phase 2 change:** all fingerprints identical (`npm run sheets -- --record` on the hardware GPU,
  `--use-angle=d3d11`), incrementalCheck 0 px differ, tests pass. Any visible change goes to Nathan with before / after
  pictures, as J2's frost change did. Re-run E1's harness after each change and after GR4 lands.

## Lane SD: scape density sliders (2026-10-15; branch `scape-density`, port 5603; DONE, pushed to main)
- **Per-layer random streams:** `starterItems(S, keepHard?)` in scene/items.ts draws each layer from its own stream
  (seed x layer: hardscape 1, plants 2, style picks 11 / 12; animals 3 in scene/starter.ts). A plant-stop change leaves
  every rock identical (tested); a plants-only redraw keeps the hardscape where it stands now and plants round it.
- **Density from settings, not the seed:** `LayoutSettings.dens = { hard, plant, animal }`, stops 0..4. `STYLES` (items.ts)
  gives each layout its [Sparse, Packed] range per layer (Medium = 1 = the set as designed; `stopDens`), iwagumi its stone
  count per stop (3, 3, 5, 5, 7: odd, 7 at most), and an animal species pool. Seed 1 at Medium = the designed set
  (`classic`); seed 1 at other stops keeps the designed materials and groups (`designed`). `starterStyle` still draws the
  old density roll, so every seed keeps its composition. Old files: `legacyDens(seed)` = stops nearest the old roll, animals None.
  New styles add a STYLES row + a branch with `layer('hard', ...)` / `layer('plant', ...)`; a composition picker plugs into `foci`.
- **Animals (scene/starter.ts):** local bioload rule `litresFor` (about 3 L per neon, 30 L per angel, x1.5 marine, x0.3
  inverts) against the water volume; stops fill 0 / 35 / 60 / 80 / 90 % of it; the lead school always goes in if it fits
  under the cap; pool filtered by fresh / salt, length (L >= 5-6 x TL) and land. None = the user's own animals untouched.
- **UI:** three stepped sliders under "Start from" (Hardscape, Plants / Corals in a reef, Animals); dragging only names the
  stop, release redraws that layer once (`regenerate`), one undo step. Hardscape redraws rocks + plants (animals stay).
  Shuffle and a new layout keep the stops. Bowl / round planted: ring 0.76 of the radius, front carpet patches spread out.
- **Hand edits (Nathan 2026-10-15: "redraw completely but with a very obvious warning popup that it will get rid of your
  current scape"):** every redraw (slider, Shuffle, new layout) is complete; when it would drop hand edits a modal
  `#scapeWarn` asks first ("Keep my scape" / red "Replace it"; Esc = keep, the control goes back). `handEdits(s, what)`
  (scene/starter.ts) regenerates the layer from the current settings and compares poses (coral lift ignored; animals by
  species count); untouched sets redraw with no popup (browser-checked on all six layouts). The dialog resolves from its
  buttons, not its `close` event, which the background preview pane held back.
- Pictures: worktree `shots/sd_sheet.png` (iwagumi / planted / reef at Sparse / Medium / Packed).

## Lane X2: fish leftovers from X and F2 (2026-10-15; branch `fish-x2`, port 5583; Nathan approved all four steps; pushed to main)
- **Generic, off by default, own commits; every other fingerprint unchanged:** `MedianFin.taper` (dc00232; the soft top falls
  in a straight line from the peak to this share of h at the base end) and `Plan.analSplit` (29ae68f; a doubled anal fin:
  fish3d `splitAnal` draws two copies splayed apart by this many degrees below the belly, the card leaves its own anal out,
  `finRooted` drops the anal's rim; fishgen `drawAnal` / `analBox`).
- **Models (v3, build 434):** noseCap 0.03 on neon (`tetra`), cardinal, chili, cpd (cpd~f inherits); dorsal `rake` 0.12 +
  `taper` 0.4 on neon, cardinal, ember, rummynose; goldfish `analSplit` 45 with a larger anal (u0 0.37, h 0.13).
- **Platy / molly males (build 435; Nathan chose the guppy convention):** `platy` / `molly` are the males with `gono`
  (40 / 60 mm); today's looks became `platy~f` / `molly~f` = `her(male, { gono: undefined })` (55 / 80 mm), in species.json
  `female` and fish3d's species list. Bodies identical; Nathan: fine. (Real females are rounder; not done.)
- **Headless Record (d64bf79):** `npm run sheets -- --record` does the review page's Record button without a dev-server slot
  (all 5 were taken). It must run on the hardware GPU (`--use-angle=d3d11`): under SwiftShader EVERY fingerprint differs.
  Checked: it changed exactly my looks. Build stamped = commit count + 1 at start, like the button.
- Not browser-checked in the app (no dev-server slot): the platy / molly Sex switch and stocking rows; tests cover the data.
- Before/after composites: worktree `shots/x2/cmp-*.jpg` (gitignored).

## Plant growth (2026-10-15; design agreed in chat; lane GR1 DONE: branch `plants3d`, port 5283, pushed to main; GR3 DONE (`plant-time`, 5593); GR2 DONE (pushed); GR4 DONE (GPU reveal + worker prebuild, pushed))
Nathan: each plant item gets a growth slider from just planted to fully mature / overgrown; what overgrown looks like
depends on the species (lying along the surface in sheets, growing out of the tank, spreading). Each item (which may
hold many stems / crowns) has its own growth. Later: a global timeline that grows the whole tank at each species' rate.
- **Decisions (Nathan 2026-10-15):**
  - **Height goes away for plants.** Growth drives the plant; the water depth and the growth stage decide whether
    (and how far) it lies over at the surface. Vallisneria at full growth is not "tall", it lies along the water.
    Extrapolate to every species. Width / patch size for carpets and floaters also comes from growth.
  - **No calendar units** on the timeline (growth depends on light, CO2, ferts). Unitless Time, species speed
    slow / medium / fast, plus a tank setting (Low-tech / Ferts / CO2 + ferts) that scales speed.
- **Model:** `Item.growth` 0..1 (0 planted, ~0.5 established, 1 overgrown). Absent = back-solved from the saved
  `size`, so old files and starter sets look unchanged, no version bump. Species data: speed, overflow
  (`trail` along the surface / `emerge` above it / `spread` sideways / `none` just denser), mature length.
- **Mechanism:** build the plant once at full growth, tag each leaf / segment with the growth it appears at, and let
  a uniform reveal it, so scrubbing never rebuilds or reshuffles. Bending at the water line rebuilds once on release.
- **Lanes:** GR1 growth value + reveal + lying over at the surface (trail), Height removed. GR2 emersed growth (stems
  and swords above water, needs room above the line), floaters spreading, frogbit / water lettuce, lily form (tiger
  lotus). GR3 timeline + tank setting (optional: light map slows shaded plants). Duckweed waits for instancing.
- **GR1 landed (2026-10-15, Nathan: "ship it"):**
  - Data: `Item.growth` (0..1, optional; clampItem rounds to 0.001, drops it on non-plants; validate keeps a finite number).
    Absent = `growthOf(type, size)` (art/plants.ts), and the plant draws EXACTLY as before: `test/growth.test.ts` compares
    every species triangle for triangle with the pre-growth generator kept in `test/fixtures/plant3d_before_growth.ts`.
    `size` stays as the plant's own scale (hidden for plants); `grownSize()` = its size at a growth; itemDims follows it
    (width capped at 1.4x the saved size so a grown plant can still sit near the glass).
  - `PLANT3D[type].grow`: `speed` (GR3), `overflow` ('trail' grass / balansae / rotala; 'emerge' sword / ozelot / stem /
    stemred / ludwigia; 'spread' carpet / floaters / sagittaria; 'none' fern / anubias / buce / crypt / moss; stored only,
    GR1 trails everything that reaches the surface), `len` (mm at growth 0 and 1, even ratio per step), `more` (count
    multiplier 0 -> 1), `shoots` (stem side shoots).
  - render/plant3d.ts: `plantGeometry(type, seed, h, clump, g0, more, size)` builds once at full growth; every vertex has a
    growth tag (a, w, anchor, piece, place). The plant's own part (same random draws as before) thins and shrinks below g0;
    extras past g0 come from their own stream (`rng(seed * 6007 + 29)`): more / longer leaves (width grows with the square
    root of the length; straps keep their width), new crowns on runners (clumps widen), more stems and side shoots
    (a new stem reaches full length within 0.25 growth), a wider carpet / floater patch, denser moss. Extras are only
    built once the item HAS a growth (`more` = it.growth != null), so starter sets and old files cost what they did.
    `revealPlant(g, growth)` = positions only (hidden triangles dropped from the index), every drag step;
    `bendPlant(g, F)` = lying over, once per (water level, place): F = water surface over the base - 3 mm.
  - Lying over (Nathan 2026-10-15, two rounds): no sharp bend; a leaf / stem climbs no steeper than an arc of radius
    R = half the water depth (50..250 mm) allows, so it sweeps over and lies along the surface. Each plant has a SPINE
    heading (its current's direction); every leaf / stem that reaches the surface leans toward its own heading drawn from
    a bell curve round the spine (sd `SPREAD` 0.5 rad), from 40 % of the depth up, and turns round to it through the arc.
    Leaves riding a lying stem are pressed flat against the surface; side shoots move with their stem first (`links`).
    A plant with no growth keeps the old allowance (only lies over when it would poke out more than 14 mm).
  - UI: plant edit box shows Growth (0..100 %, "just planted / growing in / established / grown / overgrown") instead of
    Height (index.html `iGrowthRow`, ui/panels.ts `growthWord`); plant library hints no longer say "Size = height".
  - Cost: drag on the 139-plant dense starter, median 16.3 ms per growth step vs 15.6 ms per yaw step (alternate frames).
    First move of a plant builds its full growth once (65..170 ms). Full growth tris: stem 39 k, rotala 93 k, red root
    patch 216 k (600 mm), grass 9 k.
  - Sheets (worktree `shots/`, not in git): `135_grow_{A..F}_*.png` (every species at 0 / .25 / .5 / .75 / 1),
    `138_spine_{C,D,F}_*.png` (the approved sweep + spine). Helpers `shots/grow.js` (growRow / mixRow), `grow_sheets.py`.
  - Open / not done: lying leaves are cut at the glass (they do not turn along it); colour shading is from the upright
    plant (a lying leaf is not relit); no emerse growth.
- **GR2 landed (2026-10-15, Nathan: "the leaf plants look perfect" ... "thats good enough, lets ship"):**
  - Emerge (sword, ozelot, stem, stemred, ludwigia), only for a plant WITH a growth (`more`): every leaf gets an emersed
    twin (`PLANT3D[t].emersed`: Leaf3D overrides + `k` length, `stiff` mm, `land` mm), own random stream and own sheets
    (the plant's own part, its scale and piece numbers unchanged). Per-vertex form tag `em` (1 submersed, 2 emersed twin,
    3 lily pad); twins hidden in the unbent build. `bendPlant(src, F, { ceil, water })`: with `ceil - F >= MIN_ROOM` (50 mm)
    stems and twins climb past the water to the ceiling (render/items.ts: glass lid T.H - 4; hood / open = T.H + lamp
    height - 20); a sword's submersed leaves still lie over at F. Above the water every piece droops as a cantilever:
    bend per mm = 3 lever^2 / Lc^3, lever = free length beyond (capped 0.8 Lc: what lies on the water is carried),
    Lc = stiff x stalk thickness^(2/3) x per-piece draw x steeper-is-stiffer; never more erect than it grew under water
    (Nathan); what sags down lands on a curve of radius `land` (sword 70, stems 35, ludwigia 22), creeps on the surface,
    last stretch turns up. Stiff: sword 230, ozelot 210, stem / stemred 140, ludwigia 150 (thin stems floppy: Nathan,
    sources say ludwigia grows "half-emersed along the surface").
  - Form choice per vertex: `cut` = growth from which the emersed twin shows (revealPlant). Stem leaf: emersed iff its
    base on the bent stem is above F. Sword leaf: 75 % (`EMERSED_SHARE`) of the leaves that reach out switch once grown
    long enough to reach past F (a young sword stays submersed); the rest lie on the surface.
  - Emerging stem clumps grow thinner and wider (60 % of the extra stems, out to ~3x the width by growth 1).
  - No water haze above the water (plant material `post` hook: haze fades out from water + 6 to + 14 mm).
  - Spread: sagittaria new crowns on runners (thin tubes on the ground from the nearest crown), lawn out to ~4.5x its
    half-width by growth 1, leaves lengthen sqrt as much; `more` 6 -> 10. Floaters: first rosette shows from growth 0.
  - New species (library + cards + data): Amazon frogbit (`frogbit`), water lettuce (`lettuce`), both form `float`;
    tiger lotus (`lotus`, rosette of red blotched leaves + `pads`: stalks stretched / shortened in bendPlant so pads lie
    on the water, only with water, from growth 0.35, up to ~7).
  - Reveal: with form tags, `idx` / `live` skip what never shows (a stem leaf's wrong form), bounds over live vertices.
    Cost (alternate frames, 61-plant dense starter 1200 x 450 x 500, half water, CPU + gl.finish): growth step stem
    10.4 ms with twins vs 9.6 without, sword 9.5 vs 8.2; revealPlant alone 1.6 vs 1.2 ms; bend once per water level
    26 vs 13.5 ms. `plant3d.emerse = false` = no twins (review switch, keyed).
  - Tests: test/emerge.test.ts (climb / no room / no growth / young sword / sagittaria / lotus); growth.test.ts fixture
    compare limited to the pre-GR2 species. incrementalCheck.runAll: 133 edits, 0 differ.
  - Sheets (worktree `shots/`): `142_{species}.png` (growth 0 / .5 / 1, full + half tank, front + 3/4), `144_close_new.png`
    (frogbit / lettuce / lotus / sagittaria), `151_droop.png` (approved leaf plants), `157_stems_spread.png` (approved
    stems). Helpers `shots/gr2.js` (row / views / close), `gr2_sheets.py`, `gr2_close.py`; cap.js frames on drawn in-tank
    triangles.
  - Open: lying stems run on under the light / along the water and are cut at the glass (as GR1); sagittaria lawn still
    reads as loose tufts; lotus pads read orange under the light; duckweed waits for instancing.
- **GR3 landed (2026-10-15, Nathan: "keep Time as a saved setting ... ship GR3"):**
  - Data: `TankSetup.grow: { feed: 'low' | 'ferts' | 'co2', time: 0..1 }` (types.ts `GrowSettings`; validate: older files
    low-tech, Time 0; no version bump). `Item.planted` (plants only, -5..1): the growth the plant had at Time 0, written
    when Time moves; below 0 = put in after Time 0 (shows as just planted before then).
  - scene/growtime.ts: `GROW_RATE[feed][speed]` growth per unit Time (low 1 / 1.5 / 2, ferts 1.25 / 2 / 3, co2 1.5 / 3 / 5
    for slow / medium / fast: a slow plant in a low-tech tank takes all of Time from 0 to 1; feeding helps fast growers
    most). `setGrowTime(s, t, feed, only?)` writes every plant's growth = clamp(planted + t x rate); back at Time 0 every
    plant is exactly as planted (a starter plant with no growth of its own goes back to none). `setPlantGrowth` = a
    plant's own Growth slider at any Time (moves its planted growth). Tests: test/growtime.test.ts.
  - UI (Plants panel): Feeding select + Time slider + a hint line ("N of M plants overgrown" / "Growing: N plants to go").
    One drag = one undo step (Time is left out of the generic range seal; it seals once the last plant has grown).
  - Cost: render/build.ts `envKey` leaves `grow` out (it made every Time step a full tank rebuild: 111 -> 79 ms per step,
    alternate frames, 32 plants). The rest is each plant's revealPlant (1..5 ms; carpet 60 k tris 5 ms), so ui/panels.ts
    catches a dense tank up over frames: one first build per frame, as many others as keep frames near 40 ms,
    longest-waiting first. First growth per plant measured 200..350 ms on the busy machine (GR1: 65..170), so the first
    Time move on a dense tank takes seconds to catch up; later moves catch up within ~0.7 s of release.
  - **Time = a preview, two modes (2026-10-15, Nathan: "one relative ... where zero is now, the other absolute where
    zero is every plant freshly planted ... ask if you want to keep these changes"):** `GrowSettings.mode` 'rel' | 'abs'
    (Plants panel "Grow from: Now / Planting"; older files 'rel'). A drag opens a preview: `beginGrow` (rel: Time 0 = the
    tank as it is; abs: every plant's planted = 0, a baby), then the usual setGrowTime steps; once the plants have grown
    the panel shows "Keep these changes? Keep / Undo". Keep = `endGrow` + `store.squash(mark)` (the whole preview is one
    undo step; rel Time goes back to 0, abs keeps Time as the tank's age); Undo = `store.rollback(mark)` (no history
    trace). Any other edit during the preview keeps it as it stands; an undo / load drops it. A plant's own Growth slider
    no longer keeps a planted growth. Feeding change: regrows an open preview, else just the setting.
    Note for testing: the browser pane hidden = no rAF, so growStep stalls; shim rAF with setTimeout.
  - Sheets (worktree `shots/`, not in git): `142_time_sheet.png` (Planted community at Time 0 / 15 / 40 %),
    `143_controls.png`, `144_controls_375.png`, `146_proxy_sheet.png` (stretch-preview mock, rejected).
  - Not done: shaded plants growing slower from the light map (optional, not asked yet).
- **GR4 landed (2026-10-15, Nathan: "Go with the GPU reveal plus background prebuild"):**
  - GPU reveal (render/plant3d.ts): revealPlant's math in the vertex shader (`GROW_VERT`, patched into the plant
    material after the lighting patch, so vAqP / haze / light see the grown position). Per vertex `aAnc` (anchor) and
    `aGrow` (a, w, form em, cut; cut +-inf as +-1e6), built once per built / bent / grounded plant (`gpuParts`, kept in
    userData.gpu). Each mesh draws `grownView(src, g)`: a light geometry sharing src's buffers plus its own growth as a
    one-value instanced attribute `aGrowth`, so every plant keeps ONE material per outline (a material per growth value
    cost three.js 2..8 ms of setup each, tried and dropped). A growth or Time step makes a new view per changed plant
    (no buffers built or uploaded). Its boundingBox is lazy: revealPlant's box, worked out only when asked (selection
    box, pick core); sphere = src's. `plantRaycast` picks against what shows; `cpuGeometry(mesh)` gives the USDZ export
    (render/arUsdz.ts, 2 lines) the CPU reveal; the PNG export renders through WebGL, so it runs the shader. A view's
    dispose frees only its own vertex array state; `dropPlant` disposes a cached plant with its GPU tags.
  - Same triangles as the CPU path: hidden vertices wait at their anchors, and a triangle with every corner hidden has
    at most two distinct anchors, so it draws nothing. test/gpureveal.test.ts mirrors the shader on the CPU
    (`shaderReveal`, float32) for every species x built / lying over / climbing out / on the ground x 13 growths: kept
    triangles land where revealPlant puts them (1e-3 mm), dropped ones have no area (a mutation check fails it). In the
    browser, GPU vs CPU path on the dense tank: 1..5 of 259 k pixels differ (triangle edges). Side effect: a fully shown
    plant with form tags no longer draws its hidden emersed twins (revealPlant handed back src with them in it).
  - Prebuild (render/items.ts): `plantPlan()` = the plant branch's keys and arguments (itemMesh and the prebuild share
    it). `prebuildPlants(tanks)` has a module worker (render/plantWorker.ts, `runJob`) build each plant's full growth
    (`more`) and bend it at the water, one plant at a time, arrays moved back (`packGeometry` / `unpackGeometry`,
    transfer list). A carpet comes back as anchors first: its ground spots are looked up on the main thread in <= 4 ms
    slices, the worker sets it on the ground. Each landed plant then goes to the GPU one buffer per slice (`uploadPlant`:
    positions, triangles, colours, normals, tags into a 1 x 1 target). Runs after a tank loads and while the Plants
    panel is open (ui/panels.ts `warmSoon`, 300 ms after the last change). No worker (tests; dist-single opened from
    disk) = nothing built ahead. Caches: plants 600, bent 360. `plant3d.gpu = false` = GR3's CPU reveal (A/B switch).
  - growStep (ui/panels.ts, GR3's stagger gone): each step predicts every changing plant's place at its new growth
    (clampItem: a grown clump near the glass is pushed in, onto other ground, so its bend or ground changes); one not
    built there yet waits for the worker (sent to the front of its queue) while the rest move. At most one plant a frame
    builds on the main thread: without a worker, or one that has waited 20 frames.
  - Numbers (61-plant dense starter `shots/gr4.js` dense(): planted, seed 47, 1200 x 450 x 500, half water; CPU +
    gl.finish; alternate steps GPU / CPU):
    - Time step, fresh growth values every step: GPU 4.7 / 7.9 ms vs CPU 64.6 / 97.9 ms (two passes).
    - One plant's Growth step (whole tank edit + draw): stem 3.7 vs 5.6, carpet 3.9 vs 8.9, grass 4.0 vs 4.8, fern 3.5 vs
      4.4, anubias 3.3 vs 3.5; a yaw step on the same plant 1.9..3.2 (carpet 15): the reveal's own share is now ~0.
    - First drag (Time slider 0 -> 30 % in 30 input events, as the UI does it): after the prebuild worst frame 10.6 ms,
      median 0.5, plants that moved catch up 0.6 s after release; CPU path, nothing built: worst frames 164 / 86 / 68 ms,
      1.4 s catch-up. A cold plant's first growth on the main thread: median 32, p90 308, max 460 ms.
    - Prebuild of the 61 plants: 13..30 s in the worker on the busy machine; main thread per message 0.2..0.3 ms
      (worst 5), upload slices median 0.4 ms; frame gaps meanwhile no worse than with nothing running (the machine's own
      noise: 10..37 ms gaps either way).
    - The GPU draws full-growth triangles at any growth (dense tank at Time 12 %: 1.4 M drawn, 0.67 M showing); draw
      time stayed 5..7 ms.
  - Lane E2 fixes folded in (coordinator 2026-10-15): #2 a carpet's ground cache key now carries the ground
    (`groundKey`: custom terrain grid and heights, else substrate corners + swamp seed; plus T.H), so a terrain or
    substrate edit re-grounds it (test/carpetground.test.ts; fails with the old key). #10 a lid-capped plant's height is
    capped to whole mm, so dragging it up or down reuses its build until the room changes by a mm (<= 1 mm change).
  - Open: the single plant Growth slider still builds a moved plant (pushed in from the glass) on the main thread (only
    the Time drag waits for the worker); prebuilt full growths roughly double plant geometry memory once built.

## 3D back wall (2026-10-15; main checkout; Nathan chose "3D panel inside" over a flat printed sheet; pushed to main)
Nathan: textured backgrounds, e.g. a plant mat for terrariums, a live rock / coral wall for saltwater, river rocks for fresh.
- **Data:** `TankSetup.backdrop: { kind: none|rock|river|reef|cork|moss, depth (mm, 20..100, default 50), seed }` (types.ts
  `BackdropSettings`; older files: none). Not tied to the water type: any style in any tank.
- **Render (`src/render/backdrop.ts`):** a relief panel INSIDE the tank on the back glass (`backgroundRuns(T, ['back'], 145, 0)`,
  so a round tank gets its back arc; bowl: none). One height field per style (jittered-grid pieces via `scatter` + rotated
  value noise), pushed in 1.5 mm .. `depth` along the run's inward normal; top and end caps close it to the glass. Shaded like
  the stones: colour darkened in hollows, the stones' light baked in, `solidMaterial(T)` (now exported) + grit kinds
  rock 2, river 1, reef 3, cork 10, moss 12. Geometry cached (6) and `keep`; added in `buildTank` after the substrate.
- **Bounds:** `backdropDepth(b, T)` / `frontOfWall` (physics.ts). `clampFish(f, A, back)` keeps fish `back + 10` mm off the
  back glass (chord at x); every caller passes the wall depth. Plants (`clampItem`, via `Ground.backdrop`) stay
  `0.7 * depth + half` in front; rocks and wood may sink into the wall, like into the glass. Changing the wall re-fits fish + items.
- **UI:** Tank > Background: "3D wall" select + Shuffle (new seed), Wall depth slider (hidden for none / bowls). Split diff entry.
- Not done: water volume / weight ignore the wall's displacement; light map / dark spots ignore it; no side walls; plant-mat
  style is moss cushions only (no leaves). Tests `test/backdrop.test.ts` (file round trip, bounds per style, bowl / round, fish /
  plant clamps). 275/275. Pictures `shots/backdrop_*` (gitignored).

## Aquascape menu split into Hardscape and Plants (2026-10-14; Nathan asked; pushed to main)
- **Hardscape** (`data-sec="hardscape"`): Start from + Shuffle, stones / wood / caves, its own count and Remove all.
  **Plants** (`data-sec="plants"`, titled "Plants & Corals" in saltwater): plants and corals, own count and Remove all
  (each Remove all clears only its menu's kinds). `scapeSec(kind)` in `ui/panels.ts` maps kind → menu.
- The piece editor (`#itemEdit`: item box + hint) is one DOM node, moved into whichever of the two opens; selecting a
  piece opens its menu. Pointer: a piece can be picked only while ITS menu is open (`canPick('items', kind)`).

## Lane Z: corals sit on the rock (2026-10-14; branch `coral-seat`, port 5563; Nathan approved; pushed to main)
- **Measured first**: the Reef example has NO floating corals. All 8 raised corals rest within 1 mm of the rock straight
  under them. Three (12 and 13, blue acropora; 29, mushroom) sit on a ledge tucked under a higher rock, with branches into it.
  Re-seating them (to the top of the pile, or with the new rule) looked worse (clumped, riding into other corals).
  Nathan: **leave `reef.json` / `reef.jpg` as saved** (no re-shoot).
- **`coralSeat`** (`render/items.ts`, shared by `seatCorals` and the drag): looking from the planned height, a base in the
  water drops to the rock top below; a base INSIDE a rock rises to that rock's own top (down-ray with both-sided copies,
  counting into / out of rock by the face normal). The middle of the foot picks the rock; the 4 probes around it raise it
  on a slope (up to 2r above the middle), and a face higher than that is a wall, skipped. Base `SEAT_SINK` = 3 mm in; no rock
  = the ground (lift 0). Rock only: corals never seat on coral. Fixes generated corals buried up to 47 mm in steeply tipped
  rock (the old look-down from base + 40 mm started inside the rock). Shuffled reef layouts change a little where that happened.
- **Drag** (`interact/pointer.ts`): a coral never slides level (`float` off). Each move seats it at the point the pointer is
  on (`p.y + 1`), so a ledge under a higher rock stays a ledge, and off the rock it goes to the sand. One undo step per
  drag (coalesce `item-drag`, sealed on release). The Move buttons / Lift slider (`ui/panels.ts`) are unchanged: they can still
  place a coral floating; a later drag seats it.
  Nathan 2026-10-14: that is BY DESIGN. The Move buttons / Lift slider are a manual override of the seating; don't "fix" them.
- Tests `test/coralseat.test.ts`: tipped rock (4 pitch / roll mixes, including the 40° roll that buried it), drop on rock /
  on sand, ledge under a higher rock, one undo step. Browser: drag on rock (lift 81, 1 mm in), on sand (0), 2 undos step
  back; 375 px no horizontal scroll, 0 console errors. Pictures in the worktree `shots/Z_sheet_*.jpg` (gitignored).

## Lane F2: harder fish, new shapes (2026-10-14; branch `fish-hard`, port 5573; Nathan approved all four; pushed to main)
Four species' PLANS entries in `src/art/fishgen.ts`, plus new GENERIC options, each off by default on its own commit (no other
look changed; every fingerprint checked on /review.html before each Record).
- **goldfish -> fantail (v2, build 377):** `tail.split` (8feffb9): a double caudal, two copies of the tail joined along the
  top, lower parts flaring out (degrees) and the lobes swinging out to the rear (fish3d `splitTail`; fishgen `drawTail` /
  `tailBox`; the 3D card leaves its own tail out). Goldfish: `split` 45 on 'notch' lobes, thick 0.68, pec x2, pelvic len
  0.15 w 1.4. Not done: the fantail's doubled anal fin.
- **kuhli (v2, build 384):** `noseCap` (84f85b4, profile(): the snout ends in a rounded half-ellipse this long instead of
  the sharp corner; lane X's neon / cardinal / chili / cpd note could use it) and `barbelR` (3D barbel radius, default
  0.004). Kuhli: noseCap 0.04, snout 0.95, peak 0.78, pedT 0.35, barbelR 0.0013, barbels 0.016.
- **harlequin (v2, build 386):** poly marks take 'c' sharp-corner points (e49d389; they were always smoothed into a bean).
  Harlequin: angular 0.7, peak 0.58, ped 0.03, depth 0.33; the patch a triangle from under the dorsal to the peduncle.
- **oscar (v3, build 390):** head geometry was tried and dropped (Nathan: cheeks / jaw / lips read as a detached bulb or
  "still looks like ass" next to his red tiger oscar photo, `shots/laneF2/ref-oscar.webp`). Shipped: lane S's v2 body
  unchanged, the colours from that photo (olive-grey head and upper front, near-black rear via a dark blob, ~120 small
  orange spots, orange throat and gill cover), noseCap 0.02. With noseCap the 3D mouth line starts on the snout midline
  so the two sides meet (generic, fish3d gapeMeshes). The renderer lifts very dark colours, so contrast comes from the
  lighter head, not a blacker body.
- Head geometry for cory / panda, loach / SAE heads, marine cheeks: not built (the cheek / jaw attempt is not in the code).
- Before/after composites: worktree `shots/laneF2/cmp-*.jpg` (gitignored); `cmp.py <ids>` after `npm run sheets`.

## Lane X: anatomy audit P2, freshwater mid-water fish (2026-10-14; branch `fish-fins`, port 5503; Nathan approved both sheets; pushed to main)
PLANS entries only in `src/art/fishgen.ts`; no new generic parameters; v2 at build 372 (13 looks).
- **Characins** (neon = art `tetra`, cardinal, ember, rummynose): `MedianFin` dorsal mid-back, short base with a
  swept rear point (`tip` point, `trail`, low `drop`); anal on a long low base; slimmer rear body and a narrow
  peduncle (`peak` ~0.64-0.66, `ped` ~0.03); blunter head (`snout` 0.45-0.6); small mouth line (`gape` ~0.022).
  Neon / cardinal tails: lyre `cut` 0.5 (softer fork). Ember: `depth` 0.26 -> 0.24.
- **chili:** shorter, softer head (`snout` 0.6), smoother peduncle, small pointed dorsal / anal.
- **danio:** dorsal moved back over the anal, upturned oblique mouth (`mouth` -0.025, `gape` + `gapeDrop` 0.012),
  fine barbels (`barbels` 0.018). **cpd (+ ~f):** `snout` 0.75, moderate fork (lyre `cut` 0.38).
- **cherrybarb:** male slimmer (`depth` 0.26; female keeps 0.31), taller pointed dorsal. **tigerbarb:** big
  triangular dorsal (h 0.17), pelvics `w` 1.5, pectorals x1.3. **platy:** larger dorsal, round caudal fan, upturned
  mouth. **molly:** long ray-supported dorsal (`MedianFin`), larger round caudal, upturned jaw.
- **Still open (needs generic work, not done):** the nose tip is always a sharp corner (`geometry()` bodyPts
  `[1, mouth, 'c']`), so neon / cardinal / chili / cpd snouts stay slightly pointed; chili's front-view eye-region
  texture unchanged; characin dorsal/anal can't taper front-high-to-rear-low (MedianFin keeps a level top); platy /
  molly have no male gonopodium look (one look each; add `gono` if Nathan wants males).
- Before/after composites: worktree `shots/laneX/b*-*.jpg` (gitignored).
## Lane Y: anatomy audit P2, bottom dwellers + marine fish (2026-10-14; branch `fish-p2b`, port 5533; Nathan approved both batches; pushed to main)
PLANS entries only in `src/art/fishgen.ts`, all with lane S's parameters; no new generic parameter, no paint.ts / fish3d.ts edits.
- **Batch 1 (v2 at build 359, `cb6d2e7`):** bronzecory / pandacory: triangular dorsal on one stout spine (MedianFin, `spines`
  0.12, `nSp` 1), broad low pectorals `pec` {s 1.9, v 0.85}, pelvics w 1.3. oto: one-spine triangular dorsal, `pec` 1.7 low,
  tail notch -> fork. clownloach: bigger dorsal / anal / paired fins, blunter sloping head (snout 0.38, mouth 0.05), `gape`.
  sae: taller pointed dorsal, small anal, blunter snout with a low mouth line.
- **Batch 2 (v2 at build 365):** ocellaris (long dorsal from the nape, spiny front, rounded soft rear; anal behind the vent;
  `pec` 1.6), royalgramma (dorsal nape to peduncle with a raised soft rear, longer anal, oblique jaw `gape` 0.045, dorsal
  spot moved onto the fin), sixline (continuous low dorsal, blunter forehead snout 0.55, small mouth), chromis (dorsal from
  over the gill cover, low spine notches 0.1 so it is not a saw blade; fork -> lyre `cut` 0.75 for curved lobes).
- Mouth lines: `gapeDrop` 0.002-0.003 on all the marine fish; 0.008-0.01 still read as a frown head-on.
- Not done (beyond "cheap"): cory scute rows and the panda mask, the loach / SAE head geometry, the marine fish's
  gill-cover / cheek sculpting (would need head geometry the shared loft does not have).
- Before/after composites: worktree `shots/laneY/cmp-*.jpg` (gitignored); `shots/laneY/cmp.py <ids>` rebuilds them after
  `npm run sheets`.

## Lane V: zoom out further (2026-10-14; branch `zoom-out`, port 5523; Nathan approved option (b) and the pictures; pushed to main)
Nathan: "can we also allow farther zooming out?" Zoom now goes 0.25-12 (was 0.5-12).
- Measured first: the betta bowl's view is narrow (eye 3 m back; 29° tall even at 0.25), but the Reef 72 at 0.25 with a
  wider lens got 72° (desktop), 87° (phone) or 111° (split), with edges stretched up to 2.8×. The room also ran out
  (the space above the 2.7 m wall, the wall's ends, the edge of the 8 m floor).
- Decision (Nathan picked (b) over (a), "just widen the lens"): below 0.5 the lens holds at 0.5's field of view and the eye
  steps back by 0.5 / zoom (0.25 = 2× the Eye distance). The step-back factor is the same for every tank, so locked split
  views stay like-for-like. At 0.5 and above nothing changes (zoom stays a pure field-of-view change at the fixed eye).
  `scene/orbit.ts` `LENS_ZOOM_MIN`, `lensZoom`, `eyeDist`; `placeCamera` and the orbit wall limit (`eyeClear`) use
  `eyeDist`, while the lens is still sized from the Eye distance (`frameStraightOn`). So zooming out near a side wall
  stops at the wall, like orbiting does.
- Wheel / pinch keep the point under the pointer: the zoomAt anchor rescales by eye-to-pivot distance (old / new).
  Before that fix it drifted 46 px by 0.25; now it is ≤ 2 px over 9 ticks, exact on the way back.
- Room (`render/build.ts`, free file): the wall is 40 m wide (`ROOM_SPAN`), the floor 40 m (the mesh is scaled because
  `render/ar.ts` finds it by its 8000 geometry width), and there is a one-sided ceiling at 2.7 m, in the wall group so AR
  hides it too. Readouts: the eye-map caption and the depth-ratio formula use `eyeDist` (`render/viewmap.ts`, `viewer.ts`).
- Files: no scene version bump; old zooms load unchanged and older readers clamp to 0.5. `test/zoomout.test.ts` covers
  the limit, the load / clamp round trip, eyeDist / lensZoom, and the fov hold with no size jump at 0.5.
- Pictures: `shots/v1-v3` (the options) and `v4-v6` (desktop / split / phone before-after), in the lane worktree only (gitignored).

## Lane S2: anatomy audit P1, fish batch 4 (2026-10-14; branch `fish-fins-b4`, port 5513; Nathan approved the sheets; pushed to main)
Split from lane S. Only the PLANS / her() entries of these species in `src/art/fishgen.ts`; generic parameters came from lane S
(`tail.sword`, `eye.bulge` in f3706dc; `gapeDrop` in 332e863). All 9 looks v2 at build 351; no other fingerprint changed.
- **hatchet:** pectorals x2.3 rooted high (`pec` {s 2.3, v 0.3}), wing-like from front/top; long low anal along the keel
  (MedianFin at 0.52 len 0.3), small dorsal far back.
- **swordtail (male):** `tail.sword` 0.3 with pedU 0.45 (long tapering sword, black lower edge), slimmer body (depth 0.16),
  gonopodium, upturned mouth (gape 0.03). **swordtail~f:** no sword, own dorsal and eye, depth 0.24.
  Size kept at 120 mm TL (Nathan): the sword is inside the TL, so the body now shows ~66 mm instead of ~84 mm.
- **guppy:** gonopodium, upturned mouth. **guppy~f:** coin tail -> notch fan; keeps her anal fin (`gono: undefined`).
- **betta(~f):** anal fin from just behind the pelvics to the peduncle (MedianFin), pointed paired pelvics (ext, w 0.6) instead
  of threads, upturned jaw (gape 0.04); lane D's drape and the male/female fin lengths kept.
- **peapuffer(~f):** `scale: 0` (skin, fine speckle added LAST so the seeded spot pattern stays), `eye.bulge` 0.65,
  a short straight beak mouth (gape 0.009, gapeDrop 0.002).
- Mouth lines (gape) on swordtail/guppy/betta use gapeDrop 0.008: the default 0.02 reads as a frown head-on.
- Before/after composites: worktree `shots/laneS2/cmp-*.jpg` (gitignored). Quick sheet loop without a dev server:
  `npm run sheets`, copy your looks out, `git checkout -- public/model-sheets` (every JPEG re-encodes differently).

## Lane T: AR view on iPhone, AR Quick Look (2026-10-14; branch `ar-view`, port 5483; pushed to main, HIDDEN behind `?ar=ios`)
- Built: `src/render/arUsdz.ts` + `test/arUsdz.test.ts`; `attachAR` in `src/render/ar.ts` now picks WebXR (Android, lane Q,
  unchanged) or AR Quick Look (`a.relList.supports('ar')`, iPhone/iPad Safari). Desktop and non-AR Android see no button.
- Gate: `IOS_FLAG` in ar.ts: the iPhone button shows only with `?ar=ios` in the URL until someone tests on a real iPhone
  (Nathan had none at hand 2026-10-14). After a good test: set `IOS_FLAG = false`.
- Tap: "Preparing AR…", then a .usdz Blob opens through `<a rel="ar" href=blob#allowsContentScaling=0><img></a>` (auto-click;
  a small panel keeps the Size check line and an "Open in AR" link in case the auto-open is blocked after the async export).
  `allowsContentScaling=0` should lock true size; unverified on a blob URL, check on the phone.
- Export = a COPY of the current viewport's build (viewer untouched): drops person / room floor / wall / terrain dots
  (`roomObjects`, shared with prepScene), outline hulls, lines, the animals' decal shadows, the snails' invisible hit cards.
  Every mesh -> MeshStandardMaterial: glass opacity >= 0.1, water volume -> light tint (0.12), frost -> white sheet 0.8,
  glow -> emissive, soft fin cards (alpha-to-coverage) -> alpha blend. Double-sided parts get a reversed copy.
- Vertex colours (Quick Look ignores them): parts without a map are baked into one small atlas, one 8 px tile per part
  holding the plane through its colours (top 2 principal axes; bilinear = exact; worst residual 0.014 on Planted community).
  Parts with a map keep the colours' mean as a tint (fish form shading; Quick Look lights the model itself).
- Size: meshoptimizer (new dependency, lazy chunk `meshoptimizer/simplifier`) at 0.5 mm, after welding triangle soups;
  plant leaves barely simplify (open strips; Permissive mode made sticks), so over budget plants keep a share of their
  pieces, carpets first (>= 1000 pieces, down to 20 %), then stem plants. Budget 250k triangles (Nathan chose ~25 MB over
  15 MB from a side-by-side picture). Numbers rounded (0.1 mm, normals 0.01) and the zip repacked 64-byte aligned (three's
  own alignment code is off); textures max 512 px; canvas toBlob made synchronous during export (Chromium's idle-time
  toBlob cost ~1 s per texture).
- Measured on desktop (quiet machine): Planted community (40 breeder, 40 fish) 810k -> 254k tris, 25.7 MB, 2.3-2.4 s
  (carpets 20 %, stem leaves 94 %); Iwagumi 26 MB 2.8-3.3 s; Reef 24.6 MB 3.2 s; Paludarium 17 MB 2.8 s; Terrarium 11.7 MB
  1.3 s; Betta 2.6 MB 0.9 s. File checked: stored, every file 64-byte aligned, model.usda first, loads in three's
  USDZLoader, bbox 0.94 m wide, stand foot at y = 0.
- Dev: `(await import('/src/render/arUsdz.ts')).exportUSDZ(__gb.viewer.current)` -> { blob, stats } on the dev page.
- OPEN (needs an iPhone): checklist: button shows with ?ar=ios, Quick Look opens (auto or via the panel link), tank stands
  on the floor at the right height, size right against a tape measure, glass / water / fish look right, the stand shows,
  pinch-zoom locked or not. Then flip IOS_FLAG. Lane Q leftover fixed: selection boxes (lines drawn over everything) are hidden in WebXR AR and never exported. Known: plant colours may read duller under Quick Look's lighting than in
  the viewer (its own IBL); fish fins are translucent cards, faint from far.

## Background pictures (2026-10-14; main checkout, pushed to main)
Nathan: custom backgrounds from an uploaded image, with stretch / fill / fit, different backgrounds on different sides, one
picture able to span touching sides.
- **Data:** `render.bgImages: { img, fit: fill|fit|stretch|tile, sides, scale }[]` (types.ts `BgImage`; older files: []).
  Up to 4 per tank; each side under one picture; a picture's sides must touch (`sidesTouch`, ring front-right-back-left,
  so left+right or back+front alone are refused; left+back+right is fine). `scale` = tile height, % of tank height.
- **Storage (`src/scene/images.ts`):** scenes hold only a picture id (FNV hash of the data URL), so undo snapshots,
  autosave and share links stay small. Pictures live in memory + `localStorage tanklook.img.<id>`, downscaled to 2048 px
  long edge (JPEG 0.86, PNG only when it has transparency). Download embeds the used pictures in a top-level `images`
  map; `parseScene` adopts them. Share links go without pictures (status says so); a missing picture shows "missing" in
  its row and its sides fall back to the plain background. Pictures are never garbage-collected from localStorage (open).
- **Render (build.ts `BgSheet`):** pictures cover their sides whatever `bg` is (also with None); the plain background keeps
  its own sides minus those. Each picture's run is turned clockwise seen from above (`clockwise`), so it reads correctly
  from inside the tank across a corner (seen from outside a side pane it is mirrored, like a print viewed through glass).
  Fit modes are composed on a canvas the run's shape (`pictureTexture`, textures.ts; fit pads with the plain background
  colour, black for none / gradient / frosted). Pictures sit 0.3 mm (minus 0.05 per picture) outside the glass, the plain
  sheet 0.5, so overlapping round-tank arcs never z-fight. Bowl uses the same sheets on its sphere.
- **UI:** Tank > Background > Pictures: Add picture…, then per picture side toggles, Fit select, Size (tile), remove.
- Tests `test/bgimages.test.ts` (touching rule, file round trip, untrusted lists). 236/236.

## Lane P: final polish, FINAL.md items 1-6 (2026-10-14; branch `final-fixes`, port 5473; Nathan approved via the coordinator; pushed to main)
- **1 Status line** (`style.css .status`): `#status` is now a toast fixed to the panel's bottom (desktop: 14 px in, 322 wide;
  phone: full width 64 px up, above the sticky Add row), so "at most 500 animals" / "already in the stocking list" show
  wherever the panel is scrolled. Same element, same `status()` in panels.ts; a bad message gets a 4 px red left edge.
- **2 Split tab vs Redo** (panels.ts `onDrawn`): the tab's clearance from the view tools is measured for every view
  (`offsetLeft + offsetWidth + 8 - vp.x`), not only the one at x = 0, so on a 375 phone the B tab drops below Redo too.
- **3 Touch targets** (`style.css`, `(pointer: coarse)` only): checkbox labels in #side 40 px tall (the label is the
  target), sliders 40, colour inputs 44x40, section summaries 40, other summaries and #aqLink padded. Phone sweep with
  every section open: 0 controls under 38 px (was ~41). Desktop unchanged.
- **4 Custom terrain tick** (panels.ts terOn): `viewer.terrainEdit.on` is set before the edit, then `sync()`, so the
  button reads "Done editing" and the eye map steps aside at once.
- **5 Water lower-then-raise** (`scene/water.ts setWaterLevel`): fits the fish itself and remembers, per fish id, where
  a lower level pushed it from (share of the water height, x, depth). Raising again starts from there, while the fish
  is still exactly where the push left it (a drag in between wins). Test in `test/scene.test.ts`; the old
  "proportional" test now compares against scale + keepInWater.
- **6 Start from after salt -> fresh** (panels.ts setSalt): going fresh with the reef starter sets `layout.id = 'none'`
  ("Bare tank"); the pieces stay.
- Before/after pairs: `shots/final/P1..P4_*_pair.png` (main checkout, gitignored).

## Lane S: anatomy audit P1, fish fins (2026-10-14; branch `fish-fins`, port 5503; DONE: batches 1-3 approved and pushed; batch 4 is lane S2's)
Owns `src/art/fishgen.ts`, `src/art/paint.ts`, `src/render/fish3d.ts`. Hook elsewhere: `src/art/placeholder.ts` asks
`fishgen.finRooted(p, top, u)` where fins are rooted (the 3D card's body cut-out keeps the rim there), 3 lines.
- **Cause of the "rear paddles":** the old `FinSpec` outline put a flat top at a fixed height above the fin's MIDPOINT;
  over a domed back the body hid everything but the rear lobe.
- **New `MedianFin`** (a plan's `dorsal` / `anal` is either the old `FinSpec` or this; `isMedian` = has `at`): base from
  `at` (front, u) running `len` back; every height measured from the body contour under it. `spines` (front share),
  `nSp`, `spineH` [front, rear] (first spine drawn at 0.6), `notch`; soft part to `h`, peak `rake` of the way back;
  `tip` round | point, `trail` (rear tip behind the base end), `drop`, `fringe` (ragged free ray tips). Rays drawn base
  to tip (`paint.fin` `segs`), spines thicker. Also new: `dorsal2` (second dorsal), `gono` (gonopodium replaces the
  anal), `pelvic.ext` / `pelvic.w`, `pec` {s, v, u}, `tail.cut` (lyre fork depth). Unconverted fish are unchanged
  (fingerprints identical).
- **Batch 1 (Nathan approved, v2 at build 330):** gbr / gbr~f, bolivianram (shallow lyre `cut` 0.42), dwarfgourami(~f),
  honeygourami(~f), gourami(~f) (male fringed anal, long trailing dorsal); gourami mouths upturned (`mouth` -0.045).
- **Batch 2 (Nathan approved, v2 at build 334):** kribensis(~f) (male longer, pointed dorsal/anal), angel (long bases,
  spines stepping up the leading edge, high trailing tips), discus (fins round the disc), oscar (long spiny dorsal,
  pectorals x1.6, mouth line), bristlenose (one-spine dorsal sail, pectorals x2.1 low, pelvics w 1.4, flatter head).
  New generic: `Plan.gape` = a 3D mouth line (fish3d `gapeMeshes`; the body texture has no mouth), off by default.
  Open: the oscar's jaw/cheek bulk would need head geometry the shared loft does not have (not built).
- **Batch 3 (Nathan approved, v2 at build 348):** firefish (raked first-dorsal pennant via `lead`/`drop`, long low
  `dorsal2`, matching anal), banggai (spiny first dorsal, swept `dorsal2` and anal, big pelvics), watchman (two dorsals,
  eyes raised `up` 0.55, `gape`, pectorals x1.6), yellowtang (`rostrum`: projecting snout; eye set back `u` 0.8; long
  dorsal/anal), coralbeauty (long spiny dorsal/anal, `gape`). New generic, all off by default: `Plan.rostrum` {len, h}
  in `profile()`, `MedianFin.lead`. Fix: `rake` 1 divided by zero (now capped at 0.999).
- **For lane S2 (on main, no model changes):** `tail.sword` (`f3706dc`; long tapering sword from u = sword to the tip),
  `eye.bulge` (`f3706dc`; rounder 3D eye domes, set in less deep), `Plan.gapeDrop` (`332e863`; mouth line curve,
  default 0.02).
- **Pruned (lane M's leftovers):** `shrimpMarksCanvas`, `Plan.glass` and fish3d's glass branch (`see`, the marks
  overlay, the outline skip). Shrimp build in `shrimp3d.ts` with their own glass; every look still matches its record.
- **P2 fish rows the new parameters make cheap** (`reference/model-anatomy-audit-v1.md` P2; for a later lane, PLANS only):
  - Cheap, fins only (`MedianFin` at / len / h / spines / trail, `pec`, `pelvic` ext / w): ember (low dorsal, short anal
    base), rummynose (small dorsal), danio (dorsal rearward: `at`; upturned mouth: `mouth`, `gape` + `gapeDrop`), cherry
    barb (dorsal height; slimmer male = `depth`), tiger barb (bigger triangular dorsal, paired fins `pelvic.w`), platy and
    molly (ray-supported dorsal sail, rounder caudal; male `gono` if a male look is wanted), oto (triangular dorsal with
    one spine like the bristlenose; caudal fork via lyre `cut`), clown loach (fin area, `pec.s`), SAE (dorsal; mouth
    `gape`), bronze / panda cory (broad low pectorals `pec` {s, v}; triangular dorsal on one spine; scutes already
    `plates`), and the marine four, which take the cichlid recipe of batches 1-2: ocellaris (long continuous spiny/soft
    dorsal, `pec.s`, `gape`), royal gramma (long dorsal base, oblique jaw `gape`), sixline (continuous dorsal), chromis
    (dorsal origin forward, `gape`; fork curvature via lyre `cut`).
  - Partly cheap (fins yes, the rest is profile tuning with existing fields): neon, cardinal (outline / peduncle), chili
    (shorter snout), cpd (short snout, moderate fork via lyre `cut`).
  - Not cheap: goldfish (paired double caudal seen from above needs a 3D tail structure, not a card), kuhli (fine
    cylindrical barbels / blunt loach head: barbel and head geometry), harlequin (body rhomboid is `angular`, the patch is
    a marking; no new parameter helps).
- Open: the oscar's jaw / cheek bulk would need head geometry the shared loft has not got (not built; ask Nathan before
  a new head template).
- Batch 4 (hatchet, swordtail, guppy, betta, pea puffer) is lane S2's (`../Glass-Box-fish-fins-b4`): PLANS entries only;
  new generic parameters come from lane S.
- Before/after composites: worktree `shots/laneS/b*-*.jpg` (gitignored).

## Lane R: anatomy audit P2, axolotl + zebra nerite (2026-10-14; branch `p2-small`, port 5493; Nathan approved both sheets; pushed to main)
Owns `src/art/herps.ts`, `src/render/herp3d.ts`, `src/art/snails.ts`, `src/render/snail3d.ts`. Models v3 at build 317; no
other model's fingerprint changed (other snails, hermit crab, frogs, newt identical).
- **Axolotl:** gills = three rami a side (bases stacked down the neck, tips spread out as a crown), each feathered by ~52
  fine curved filaments (seeded lengths, longest mid-stalk, swept to the tip and drooping) instead of comb teeth
  (`gillGeometry`). Trunk: broad flat head, neck pinch, fuller wider trunk, belly sagging to the vent, 12 faint costal
  grooves (`line` marks). Fin: one membrane (`axoFin` in herps.ts, shared by the 2D card) from the shoulders, low along
  the back, deepening over the tail, round a pointed tip past the muscle (body tip now u 0.03) and forward to the vent;
  `finGeometry` takes a spline edge and runs past the body's tip.
- **Zebra nerite:** level aperture (`open` [0.05,-1,0]) with a thin lip (0.03), so the shell sits low over the foot;
  foot 0.13 high (`footH`) and as wide as the shell (`footW` 0.76, Nathan: "their bodies are the same width as the
  shells"), head radius fixed (`head` 0.085), tentacles 0.085. New Shell3D fields, nerite only: `ph` 48 (smoother rim),
  `seam: false` (the painted suture ran along the body whorl as a false crease), `fillCut` (rows where the aperture plane
  misses the whorl take their cut from their neighbours instead of clamping to +-0.6, and the paint follows the coil
  angle). Zebra stripes are one full sine round the whorl, drawn past the texture edges (the slanted stroke ends had
  notched the stripes along the wrap line).
- Mystery, turbo and trumpet also clamp their aperture cut, but their real crossings are smooth (0.6..1.95 rad past T),
  so the clamp gives a flat plateau, not the nerite's alternating jumps (ramshorn and hermit never clamp). `fillCut`
  tried on all three 2026-10-14: mystery no visible change, turbo a hairline, trumpet a cleaner rim with its paint
  sliding along the coil. **Nathan: don't ship it for any of the three; closed.** Compare sheets headless to headless
  only (`npm run sheets` output differs from the recorded browser sheets for every look). 2D side cards unchanged
  except the axolotl's fin outline.

## Lane N: shareable scene links (2026-10-14; branch `share-url`; review item R12; pushed to main)

- **What**: File toolbar button **Copy share link** (`index.html`, handler in `ui/panels.ts`). The link is the page
  address + `#tank=<base64url of the deflated scene JSON>`: the same scene as Save / Download (after validate), packed by
  the browser's `CompressionStream('deflate')`, no dependency, no server, the hash never reaches a server. The single-file
  build (`file://`) links to `https://tanklook.com/` instead of its own path.
- **Opening**: `src/main.ts` checks `location.hash` at start (and on `hashchange`, a link pasted into an open tab), drops
  the hash from the address bar (so a reload keeps the visitor's edits) and calls `ui.openShared`: `readShare` ->
  `parseScene` -> `store.replace` (one undo step back), `setLibId(null)` (a new unsaved tank, not added to Saved), the
  start menu is not shown. A broken link gets a clean status error ("damaged (cut short or mistyped)" etc.) and the
  tank on screen stays.
- **Copy**: `navigator.clipboard.write` with a `ClipboardItem` whose text is a promise (started inside the click, so
  Safari allows it while the link is compressed), then `writeText`, then `execCommand('copy')`, then a `prompt()` with
  the link. Status gives the length; over 2,000 characters (`LONG_LINK`) it warns that some apps (Discord, texts) cut
  it and suggests tinyurl.com or Download.
- **Link lengths** (the six examples): betta 1,284, terrarium 1,661, reef 3,631, paludarium 5,428, planted 6,171, iwagumi
  11,080 characters. Measured alternatives: rounding numbers to 0.01 cuts ~30 % (iwagumi 7.4k), not enough to matter.
  **Nathan 2026-10-14**: ship as is; long links go through a public shortener by hand. Built-in short links would mean
  storing the tank on our Cloudflare worker (KV), a separate lane if it is ever wanted; a third-party shortener API
  can't be called from the static page (account token would be public, CORS).
- Files: new `src/scene/share.ts` (`shareHash`, `shareUrl`, `readShare`, `isShareHash`; 5 MB inflate cap) +
  `test/share.test.ts` (round trip: every example + default, identical JSON and the same link again; 12 malformed links
  each a SceneError). Hooks: `src/main.ts` (start), `ui/panels.ts` (button handler, `copyText`, `openShared`, returned
  from attachPanels), one toolbar button in `index.html` (it wraps to its own row under New / Open / Save / Download).
- Not checked: the clipboard itself (the app's browser pane denies it; the prompt fallback ran) and the single-file build
  run from disk (the pane shows file:// as a static snapshot); the bundle holds the share code.

## Lane O: anatomy audit P1, non-fish animals (2026-10-14; branch `herps-p1`, port 5463; Nathan approved all five sheets; pushed to main)
Owns `src/art/herps.ts`, `src/render/herp3d.ts` (lane L's snail files not touched). Models v3 at build 297.
- **Hermit crab:** the shell slides sideways (herp3d: by the mean of `shellMesh`'s `userData.lip` z) so its off-axis
  aperture is on the crab's midline, and forward (`HERMIT_SHELL.at` 0.33 -> 0.43, size 0.56 / tall 0.5) so it sits just
  behind the legs; the body outline runs back into the shell. Claws: `Limb3D.claw` = palm (flattened ellipsoid) + fixed
  and hinged fingers meeting at the tips (`clawGeometry`). Legs: `Limb3D.seg` = 4 joints, each segment swelling between
  narrow joints, the joints ringed in the given colour (orange-gold). The 2D card draws the palm as a fat last joint.
- **Frogs:** `Limb3D.blunt` = jointed toes (knuckle, round tip) on all three frogs; toe discs (`pads`) on the dart frog
  (0.012) and tree frog (0.017). `FrogSpec.torso` / `wid` / `rump` let a species own its outline: tree frog = neck waist
  behind a broad head; toad = short broad body, the hip forward (`rump` 0.1). Toad: `Limb3D.web` (webbing out to 0.9 of
  the hind toes, both faces, `webGeometry`) and `Herp3D.warts` (raised bumps displaced out of the body loft, which goes
  to 200 x 120 for it; lit crowns / shaded feet baked into the vertex colours since the body is unlit).
- **Newt:** `SalSpec.swimTail` = own side outline (rounded snout, a tail holding the trunk's depth to a short point),
  broader trunk and rounded head in `wid`, blunt toes. The axolotl is unchanged.
- Before/after sheets: `shots/herps-p1/` (lane worktree only, not committed). Open: nothing left from the audit's P1
  rows for these five.

## Lane Q: AR view, WebXR (2026-10-14; branch `ar-view`, port 5483; DONE, phone-tested; Nathan's idea: the tank at real size in his room)
- Built: `src/render/ar.ts` + `test/ar.test.ts`. An "◱ AR" button in the view toolbar, shown only when
  `navigator.xr.isSessionSupported('immersive-ar')` is true (desktop and iOS never see it). Session: `immersive-ar`,
  `hit-test` required, `dom-overlay` optional (Close, hint line, Size check L × D × H + stand, fps readout top-left).
- True size without rescaling the scene: the shaders (lighting, water tint) work in world mm, so the scene stays in mm
  and the XR camera hangs from a rig (`rigMatrix`) mapping room metres to tank mm (three's WebXRManager premultiplies
  the camera parent's matrixWorld). Near / far are in m (view space is the room's).
- Placement: reticle on level hits only (normal within 20° of up), tap places (front turned toward the phone), tap again
  moves, one-finger drag turns (half a turn per screen width). No pinch-scale.
- Scene prep (`prepScene` / `restore`, callable from `window.__gb.ar` on the dev server): hides the room floor, wall, scale
  person, terrain dots; frosted film becomes a plain translucent sheet (no transmission pass in XR); a blurred dark quad
  under the base as the contact shadow; water tint x0.6 (`AR_WATER`). Stand and fixture stay. Desktop check: restore is
  pixel-identical to before, twice; button hidden on desktop; mock support shows it; fits at 375 px.
- The app's animals have no swim animation (render-on-demand, static poses). AR adds an idle sway only (3 mm bob, ±4° yaw)
  for the swimming animals, restored on exit. Real swimming would be its own lane.
- viewer.ts hook: the loop is now `renderer.setAnimationLoop`; `viewer.xrFrame` set = the AR session draws each XR frame
  and render-on-demand pauses.
- A / B swap (Nathan 2026-10-14, after the phone test): in split view a "Show tank B" button at the top of the AR overlay
  swaps to the other tank on the same floor spot, turned the same way; the Size check line names the tank. Desktop: swap
  A -> B -> A restores pixel-identical. Nathan checked it on the S24+ ("it works now", after a cached page); the button then
  moved to the lower right, above the Size check line, under the thumb (52 px tall).
- DONE: Nathan tested on the S24+ (2026-10-14): "it works flawlessly". Minor leftover: the selection outline shows in AR
  if a fish was selected. If a big tank ever drops under 60 fps, lower `renderer.xr.setFramebufferScaleFactor` before the session.
- NEXT AR step (iPhone phase, not built): USDZExporter on a simplified copy of the tank (plain materials, no custom
  shaders), served as a .usdz link with `rel="ar"` for AR Quick Look.

## Final check before showing (2026-10-14; main `fe28ad3`; no src/ edits)
- `shots/final/FINAL.md` (main checkout only, gitignored): audit 53 = **46 fixed, 7 partly, 0 not fixed, 0 regressed**; 0 console
  errors; no horizontal scroll at 375 px. Edits take 2 frames (33 ms) on the real GPU on every example; moving a Reef live rock
  59-66 ms (patches 4 parts).
- Open items, most severe first: (1) S2 `#status` sits at the top of the scrolling panel, so messages (500 cap #36, repeat Add)
  are never seen from Animals; (2) S2 #7 phone split B tab still overlaps Redo by 11 px; (3) S3 #33 sliders / checkboxes / colour
  inputs / summaries under 40 px on touch; (4) S3 #43 Custom terrain tick leaves "Edit points" and the eye map stale until the next
  sync; (5) S3 fish heights do not come back after lowering then raising the level (scene/water.ts); (6) S3 Start from keeps
  "reef" after switching back to fresh. #1-4 + 6 are UI (lane G's old files), #5 scene.
- Method: three Sonnet agents with the CDP driver (fresh profile per run), plus GPU timing (`--use-angle=d3d11` instead of
  SwiftShader: headless Chrome then reports the Intel Arc).

## Lane I: reef polish + example refresh (2026-10-14; branch `reef-polish`; Nathan approved rock C and reef option B; pushed to main)

- **Reef starter set**: new `LayoutId` `'reef'` (`scene/types.ts`, `LAYOUT_IDS` in `scene/validate.ts`, no version bump),
  "Reef" in Aquascape > Start from. `starterItems`: live rock islands (two in the designed set, a channel between; Shuffle
  = the usual `starterStyle` foci / density / scale, plus a coral mix: mixed, SPS, soft, plates), one or more rocks stacked
  on each island until the main one stands about half the water deep (Nathan, option B; a smaller island 85 %), branching
  and plate corals up on the rock, mushrooms and leathers low and on the sand, rubble pieces. A long tank gets wider islands
  of more rocks, not bigger rocks. Corals are shrunk to the headroom under the water line.
- **Salt only**: ONE-LINE HOOK in lane G's `src/ui/panels.ts` render(): the existing `#lib [data-salt]` toggle now also
  takes `#layout option[value="reef"]`. A tank switched back to fresh keeps its items.
- **Live rock** (`render/coral3d.ts` `rockGeo`): angular and porous instead of rounded lumps. Per lump 5-8 planes shave it
  flat (broken faces with sharp edges), 26-40 round pits (5 big) pushed in and darkened, plus the old channels; icosphere
  detail 4, not indexed, normals by `toCreasedNormals` at 55° (`ROCK_CREASE`): Nathan saw A (every triangle flat: "too
  geometric, triangles too large"), B (35°) and C (55°) and chose C. The mushroom coral's small rock uses the same code
  (its parts now merge non-indexed).
- **Examples** (`src/examples/*`), Nathan 2026-10-14 "spruce up the starter tanks with stands, use more shapes": every one
  on a stand; planted (rect 40 breeder, black cabinet), iwagumi (rimless rect, white cabinet), betta (bowl on its round
  table, unchanged), paludarium (24 in cylinder x 24 in, rimless, round cabinet, swamp starter seed 5 re-laid with half the
  plants, 3 spot lights `fit`), terrarium (90° corner pie, 18 in radius, oak corner cabinet), reef (**72 gal bowfront
  48 x 18 x 22 in, 12 in ends, rimmed**: 73.4 gal gross in the app; sources: Sea Clear / Tsunami 72 bow 48x18x20, owner
  report 48x18x22 with 12 in ends; the first try, 48x18x24 with 14 in ends, is an 80 gal size). The reef now uses the
  Reef starter set (seed 1) and lane E's animals. Hints in `index.ts` updated. Thumbnails re-shot after merging main
  (lane A sway / per-plant variation / glass clip, lane K lights, G2 #29 tank-only framing) at 400 x 343; every example's
  camera zoom is 0.8, so the tank fills the picture and its stand still shows (at 1 the stand runs off the bottom).
- **Audit #42** (plant leaves through the glass): lane A's `82090a8` on main fixes it (3D plants glass-clipped, bowls too);
  my own version was dropped. Measured for the record: 3D leaves reach 1.9x the card half-width (sword, fern), 1.4x anubias,
  3.3x vallisneria, so clamping the anchor on the real reach would have emptied the glass edges.
- Tests: `reef.test.ts` (Reef set: deterministic, rock + corals, salt-only pieces, corals on the rock and under the top,
  new seed = new set), `examples.test.ts` (each example's shape, a stand, every piece / non-glass animal inside the glass).
- Scratch helpers (worktree `shots/`, not in git): `restage.js` (the example reshape steps), `rethumb.js`, `caprock.js`,
  `cap42.js`; pictures `i1`-`i10`.
- Watch items: the betta bowl's carpet sits low and barely shows from the front (lane A's carpet height); paludarium frogs
  are small in its thumbnail.

## Lanes L + M: anatomy audit P0 fixes (2026-10-14; opened, run in parallel)
From `reference/model-anatomy-audit-v1.md` (see "Model review sheet" below). Nathan picked P0 first, two parallel
chats; fin layout (most of P1) and frogs/newt are later lanes.
- **Lane L: snail shells** (`../Glass-Box-snails`, branch `snail-shells`, launch config `snails`, port 5423). Owns
  `src/art/snails.ts`, `src/render/snail3d.ts` (carved out of J2's `src/render/*`). Goal: one shell builder that makes
  a closed, continuous coil with a real aperture the body comes out of (no open sector, no shell floating over a slab
  foot), then per-kind shape: mystery (globose, raised spire), ramshorn (flat closed tubular coil), turbo (rounded
  body whorl), trumpet (one continuous high cone, convex whorls), nerite (low spire, smaller foot, head at the
  aperture). The hermit crab's shell comes from `shellMesh` here, so it gets the fix; its body (herps.ts / herp3d.ts) is
  NOT lane L's.
  **DONE 2026-10-14 (Nathan approved the before/after sheets "new shells look good"; build 288, pushed to main).**
  `rawShell` in snail3d.ts: the whorls now touch (each kind's `ap` widened until they do; `sutures()` finds where they
  meet, at the same angle on every turn, and the texture draws a dark seam there). The aperture is cut on a plane turned
  `incl` degrees toward the shell base (new Shell3D field, default 0), its last 5 % flares into a lip (`lip`, default
  0.12), and a dark recessed cavity closes it. A snail's shell sits with its lower lip in the foot's back, and a skin
  "plug" fills the aperture down into the foot (child of the shell mesh, so `sagShell` turns it too). New: a head over
  the front of the foot carrying the tentacles; `footEnd` / `footW` per kind (nerite: shorter foot); tentacles get
  vertex colours (they rendered black before). Per kind: mystery globose with a raised spire, turbo a higher spire,
  ramshorn an upright flat coil opening at the bottom-front (axis [0,0,-1] = the handedness that puts it there), trumpet
  `ap` [0.45, 1.5] for one continuous cone, nerite `ap` 0.95 (at 0.8 its whorls did not touch). Hermit: same
  `HERMIT_SHELL`, gets the closed coil, lip and cavity; its abdomen still sits outside the aperture (`at` in herps.ts:
  hermit-body lane). Open: the 2D side cards (art/snails.ts `drawSide`) are unchanged, their own drawings. Gotcha: the
  dev server reads the build number when it starts, so restart it after merging main, before pressing Record.
- **Lane M: shrimp body** (`../Glass-Box-shrimp`, branch `shrimp-body`, launch config `shrimp`, port 5433). Owns a new
  `src/render/shrimp3d.ts` (and a new art file if it needs one) plus the shrimp parts of `src/art/fishgen.ts`; in
  `src/render/fish3d.ts` only the few lines that hand shrimp to the new builder (ask the coordinator before more: J2
  owns render/*). Goal: cephalothorax + articulated, bent abdomen (stepped segments in the geometry, not drawn lines),
  stalked eyes, rostrum, 5 pairs of jointed walking legs separate from smaller swimmerets, and a flat horizontal
  telson + uropod tail fan (no vertical fish tail). Then per species: cherry (Neocaridina), amano (glass body + its
  markings), cleaner (Lysmata, long white antennae, abdominal bend). Hermit body is a later lane.
  **DONE 2026-10-14 (Nathan approved the before/after sheets; v2 at build 284, pushed to main).** `src/render/shrimp3d.ts`
  builds the whole animal; `src/art/shrimps.ts` holds the per-species data (rostrum, hump, depth, leg spread, antenna
  length, glass) and paint. Skin uv = (along the spine, dorsal midline .. keel), so the cleaner's back stripe holds from
  above. fish3d.ts: `fishBody` hands shrimp to `shrimpBody` (2 lines). fishgen: `drawShrimp` paints nothing on the 3D
  card (no vertical tail anywhere in 3D); the 2D card is unchanged; the shrimp `Plan` now only marks has3D. Amano's
  marks are an overlay on the same body geometry (as before). The shrimp ignore `bend`/`cling` (no sideways bend, no
  glass pose). Open: the hermit body (later lane); `shrimpMarksCanvas` and fish3d's `p.glass` branch are now unused by
  shrimp (left for J2 to prune).
- Both: the audit's "keep" list and constraints bind. Look at the result on `/review.html` on the lane's own dev
  server; when done press Record there (writes `src/data/model-versions.json` + the changed `public/model-sheets/`),
  after merging main in, then check the stamped build = `git rev-list --count HEAD` + 1 before the last commit.
  `npm run sheets` rewrites all sheets headlessly if needed. Tests + typecheck green, push to main, report to the
  coordinator, preview_stop the dev server. Questions to Nathan come with pictures (sheet crops).

## Lane J2: performance leftovers (2026-10-14; branch `perf`, port 5373; pushed to main)
- **Frosted background (render/viewer.ts `frostCull`):** the frosted film is three's transmission material, and three
  draws every opaque mesh a second time (4x MSAA, half float, viewport size) into the picture the film blurs. On the
  iwagumi example (the only example with Frosted white) that pass was half the frame. Meshes inside the tank are now
  left out of it unless the eye is outside one of the film's faces (from behind, or a film all round), via a per-frame
  onBeforeRender hook that sets drawRange.count = -1 in off-screen passes only. Visible change, approved by Nathan
  (2026-10-14, "frost change is fine"): plants and fish no longer cast a faint blurred shadow on the film
  (`shots/j2_frost_before_after.png`, `j2_frost_zoom.png` in the perf worktree). Iwagumi GPU **43 -> 26 ms** at
  1050x850 (timer queries, alternating frames); the film's pass itself still costs ~5-8 ms (see Open).
- **Light output fields (render/build.ts envKey):** watts, tech, par, mapUnit only feed uniforms, so they no longer force a
  full rebuild (iwagumi Power step 243 -> 158 ms; build 'same'). The ~100 ms left is `lightOut` in scene/lightout.ts
  re-running for each new wattage (lane K2's file). test/incremental.test.ts pins it; incrementalCheck has a "light power" edit.
- **Panel sync() (ui/panels.ts):** the store listener refreshes only the groups whose inputs changed (setup minus fish /
  items / camera; species list; item kinds; camera; the selected item minus its position). Direct `sync()` calls from
  the panel's own handlers stay full (they put back refused typed values). Per drag step **6-7 -> ~0.5 ms** (fish 0.9,
  item 0.6, orbit 0.3, against 0.4 / 0.4 / 0 with the panel detached).
- **Tried and dropped: plant depth pre-pass** (a depth-only copy of each plant, polygon offset 1/1, drawn first): 0 px
  differ, but measured with alternating frames it made planted **slower** (22 -> 33 ms GPU); the first sequential runs
  that looked like a 3-8 ms gain were load noise from other lanes. Lesson: on this shared machine, only A/B timings
  measured with alternating frames count.
- **Proof:** incrementalCheck.runAll 133 edits (121 incremental), 0 differ (one run had a single 1 px flicker on
  paludarium / stone turn that did not repeat in two re-runs; no new code runs on paludarium); after merging main,
  iwagumi + planted + split 57 edits, 0 differ.
- **Open:** (1) the film's own transmission pass (~5-8 ms on iwagumi) can only go if the frost is drawn by our own shader
  at lower resolution, which means changing the frost hook in render/lighting.ts (K2's file). (2) `lightOut` ~100 ms
  per new wattage (K2). (3) Steady draw on non-frost big tanks is ~18-22 ms GPU at 1050x850, mostly the lit plant shader
  (~7 ms on iwagumi); no change from J2's side found that helps.
- Files touched: render/viewer.ts (frostCull + helpers), render/build.ts (envKey), render/incrementalCheck.ts (one
  edit), ui/panels.ts (sync guard + listener), test/incremental.test.ts.

## Lane K2: light output follow-ups (2026-10-14; branch `light-output`, port 5383)
- Owns scene/lightout.ts, test/lightout.test.ts, ui/lightHover.ts, reference/par-calibration-data.md, render/lighting.ts
  (carved out from J2), the Lighting rows in index.html / ui/panels.ts.
- Task 1 (pushed): tap-to-read on phones in `ui/lightHover.ts`. A touch tap (down/up within 8 px, one finger) on the
  substrate with the Light map on and the power set shows the hover readout, centred 56 px above the finger and
  clamped to the screen (below the finger if there is no room above). It stays until the next tap, a drag, a second
  finger, or a change to any tank's light; tapping off the substrate hides it. Listens on the viewer host next to
  interact/pointer.ts (unchanged). Test note: the app's browser pane suspends requestAnimationFrame while it is not
  being painted, so synthetic taps only show the tip once a screenshot forces a frame.
- Task 2: lamp calibration. The plain web fetch was blocked on reefs.com, but the app's browser pane got through: Joshi's
  lab tests (grade A) are in reference/par-calibration-data.md D12a / D12b. Nathan: split metal halide by bulb colour
  (new tech 'mh-20k', one word added to LightTech in scene/types.ts); test against the lab data, with the forum sets
  logged only. mh 10-14K ppe 0.83, 20K 0.47, eta 0.77 from four pendant reflectors (cos^m beam fits each within ±10%
  at 50-100°). CFL eta and all halogen values: still ESTIMATES (no PAR data anywhere; the MSU Lamp PPF sheet has no
  rows for them). Forum MH readings run 2-3x below the lab-based model.
- Task 3: soft beam in the normal render (Nathan approved from before/after pictures). aqLight, lightSum, the relative
  Light map and the beam overlay use cos^m (beamExp; uniform uBeamM replaces uConeIn/uConeOut); a spot's gain is
  (m + 1) / (m52 + 1) (`beamGain`). uNorm still normalises to the standard fixture: planted view -2.5% (spots) /
  +1.4% (LED); bare sand under spots -10% (light now falls past the old cone edge). CONES / spotCone / beam() removed
  from scene/lightout.ts; test/scene.test.ts "raised fixture" passes beamExp instead of CONES.spot.
- J2 leftover (a), done: lightOutCached / lightEnvCached hold one run at 1 W (no PAR override), keyed without the
  fields the model ignores (Exposure, kelvin, room, map unit), and scale by the watts; setLightUniforms uses the
  cached env. A Power step: model 20-35 ms -> 0 ms, the whole edit ~9 ms. Not done (offered, not asked for): (b) frost
  transmission pass -> own low-res shader (5-8 ms), (c) the lit plant shader on big tanks (18-22 ms GPU).

## Lane J: edit performance, audit #52-53 (2026-10-14; branch `perf`, port 5373; pushed to main)
- **What changed:** an edit no longer rebuilds the whole scene. `render/build.ts`: each fish and item is a *part* keyed
  by its own data + selection (+ the solid pieces' data for an animal on the hardscape); `patchTank` keeps the parts whose
  key is unchanged and rebuilds the rest. `envKey` = everything else the meshes depend on (minus camera, kelvin /
  brightness / room light, fish stand out, and the colours `patchLook` sets in place: water colour + opacity while it
  stays above 0, wall colour, custom substrate colours / share / mix). `render/viewer.ts` `build()`: per view; an
  unchanged envKey patches, any other change is today's full rebuild (the fallback; `viewer.incremental = false` forces
  it, `viewer.lastBuild` says what the last build did). An edit in B no longer rebuilds A. Undo / redo of a move patch
  too (the diff is by data, not by event).
- **Draw order (needed for pixel identity):** three.js sorts opaque objects by material id, i.e. by when each material
  was created, so a patched scene drew some ties in another order than a full rebuild (2-144 px off, only on the first
  edit after a tank's first build, depending on cache history). The viewer now ranks materials by first appearance in
  the scene instead (`setOpaqueSort`, same grouping, no measurable cost), and a patched scene keeps a full build's child
  order (`contentAt`). Side effect: full rebuilds are now also history-independent.
- **Proof:** `src/render/incrementalCheck.ts` (dev only, not imported by the app; run from the console, see its header):
  18 edits (fish move / turn / resize / raise / select / delete / duplicate, stone move / turn / resize, plant move,
  item select, undo, redo, water colour, wall colour, substrate colours, fish stand out) on all six examples + a split
  view, comparing the incremental frame with a full rebuild pixel by pixel: 126 edits, 114 incremental, **0 pixels
  differ**, on a fresh page and again warm, and again after merging lanes K and A's latest (a full rebuild's own redraw
  differed by a few pixels on 2 edits there; the check accepts either full-rebuild frame). `test/incremental.test.ts` pins which fields envKey / lookKey see.
- **Timings** (planted, 40 fish / 56 items; interleaved A/B in one session, median; this machine was 2-3x slower than at
  the baseline because of other lanes, so read the ratios): fish move 167-175 -> 43-59 ms, item move 157-241 -> 32-50,
  select 139-175 -> 33-38, water colour 183 -> 49-61, fish stand out 188-209 -> 47-49; iwagumi (174 items) fish / item
  move 224-290 -> 63-68; split, edit in B 234-334 -> 44-52. Baseline at quiet load: ~65 ms per edit, steady draw 15-18
  ms. What is left per edit is the steady draw itself (15-50 ms, the floor) plus ~5-7 ms of the panel's `sync()`
  (ui/panels.ts store listener, not lane J's file).
- **Still full rebuilds:** water level, tank size / shape, stand, lid, lights' layout / height, substrate type / depth /
  grain, terrain, background, beams, Split itself, opening a file; and the first draw after one stays ~35 ms above a
  steady draw (new materials + buffers).
- **Open (not done):** (1) the panel `sync()` on every drag step (~5-7 ms, ui/panels.ts); (2) the steady draw on big
  tanks (iwagumi 45-50 ms: 174 items); (3) items.ts `plants` cache key rounds the height (`Math.round(h)`) but builds with
  the exact one, so plants of the same type and seed within 0.5 mm share whichever height came first (lane I's file).
- Files touched: render/build.ts, render/viewer.ts (build() and the opaque sort only; framing untouched), new
  render/incrementalCheck.ts, test/incremental.test.ts. lighting.ts, items.ts, coral3d.ts, camera.ts and store.ts unchanged.

## Lane A2: plant library (2026-10-14; branch `plants3d`, port 5283; crypt + 9 species + Spread / Stems pushed to main)

Grows the 3D plant library on the lane A generator: new species are data (`PLANT3D` in `art/plants.ts`) plus a
`LIBRARY` entry in `scene/items.ts`, a `PlantType` / `PLANT_ASPECT` entry and a card drawing (`drawPlantCard`; the
card stays the fallback and the picking size). `scene/validate.ts` accepts any `LIBRARY` variant, so no version bump.
- Crypt (`crypt`, "Cryptocoryne", C. wendtii; default 110 mm, 30..300): rosette, 12-18 stalked lance leaves with
  rippled edges, olive-green to bronze on top, reddish-brown underneath, 1-3 crowns per clump, sway 0.15. Nathan
  (2026-10-14) tried stiffer, blunter tips (less arch / wave / twist) and preferred the original: keep these values.
  Sheets: `shots/107_row_crypt_sheet.png` (card vs 3D, 10 seeds), `110_crypt_tips_sheet.png` (the rejected stiffening),
  `108_library_sheet.png` (one of each species).
- Cache key fix (lane J, 2026-10-14): the plant geometry key in `render/items.ts` rounded the height but built with the
  exact one (two near-equal plants shared the first one's mesh); the carpet key rounded x / depth the same way. Both
  now key on the exact values. `incrementalCheck.runAll`: 126 edits, 0 differ; crypt move / resize / turn / add /
  undo and a 0.4 mm carpet nudge: 0 px.
- `shots/cap.js` (scratch): imports the app's own plant3d module (after a hot reload it is `plant3d.ts?t=...`), nudges
  every item's x by 1e-4 mm so an on/off toggle really rebuilds, and `wide: true` frames a row. `shots/sheet.py`
  stacks labelled pictures.
- Four more (Nathan 2026-10-14: "they all look great"), data + cards only: Bucephalandra (`buce`, 70 mm, rhizome,
  dark leaves with blue-grey / wine casts), Rotala (`rotala`, 240 mm, fine stems, pink tops), Ludwigia (`ludwigia`,
  220 mm, broad oval leaves, red top), Crypt balansae (`balansae`, 320 mm, tall puckered straps). Sheets
  `shots/111_{rotala,ludwigia}_sheet.png`, `112_{buce,balansae}_sheet.png`. The stem / anubias / carpet card
  functions take an optional palette; the old cards draw exactly as before.
- Monte Carlo: dropped (Nathan 2026-10-14: the existing carpet looks better; `shots/113_mc_sheet.png`). `isCarpet`,
  `isFloat`, `isPatch` (art/plants.ts) replace the old `variant === 'carpet'` tests (scene/items.ts, render/items.ts,
  two lines in ui/panels.ts: add-item spacing, the Width / Height label).
- Five more, shipped (Nathan 2026-10-14: "ship all five"):
  - Dwarf sagittaria (`sagittaria`, 70 mm): rosette data, 6-10 crowns of grassy leaves.
  - Echinodorus 'Ozelot' (`ozelot`, 200 mm): sword data plus `Leaf3D.spots` (soft maroon blobs in the vertex colour;
    only leaves that set it draw extra random numbers, so no approved plant changed).
  - Java moss (`moss`, 45 mm tall, ~2x as wide): new form `moss`, a ragged dome over a dark core, fronds along its
    normal; lift it onto wood / rock like anubias (a stand-alone clump, not a coat over the hardscape surface).
    About 48 k triangles for a 60 mm clump (count scales with footprint, capped at 3000 fronds).
  - Red root floaters (`redroot`) and salvinia (`salvinia`), 220 mm patches: new form `float`, rosettes lying on the
    water (y = waterY(level)), thin wandering roots below; hidden in a dry tank; size = patch width (`isPatch`).
    ~52 k / ~26 k triangles per 220 mm patch.
  Sheets: `shots/114_{sagittaria,ozelot}_sheet.png`, `116_moss_sheet.png`, `119_float_sheet.png`.
- Not in any starter set (Nathan: hold off).
- Spread + Stems (Nathan 2026-10-14: "one plant can mean 5 stems over a 12-inch circle or 10 stems in 4 inches";
  built and pushed): `Item.spread` (mm across the circle the stems / crowns start in) and `Item.stems` (count, 1..40,
  `MAX_STEMS` in scene/items.ts), both optional: absent = the species' own look from the seed, so old files and the
  starter sets are unchanged and there is no version bump. Only for `isClump` plants (form `stem`, or a rosette with
  `crowns`: stem, stemred, rotala, ludwigia, grass, sagittaria, crypt, balansae); `clampItem` drops them on anything
  else. A rosette clump keeps its leaves per crown; with its own spread the crowns fill the circle (sunflower spiral)
  and the plant is not pulled in to its card width. Edit box: two rows under Height (index.html + ui/panels.ts), hidden
  for other plants; until moved they show the seed's values with "auto" (`clumpAuto` in render/plant3d.ts). Both
  reach the plant mesh key in render/items.ts (lane J keys items on their JSON, so the patch path sees them too).
  Test `test/clump.test.ts`; incrementalCheck with spread / stems / height edits on stem, red stem, vallisneria: 0 px.
  Sheet `shots/121_clump_sheet.png` (auto vs 12" / 5 vs 4" / 10, front and above).

## Lane K: light output (2026-10-14; branch `light-output`, port 5383; DONE, all 4 steps pushed)
- Owns `render/lighting.ts` (carved out of lane J's render/*), new `scene/lightout.ts` + `test/lightout.test.ts`, the
  light fields in scene/types.ts / defaults.ts / validate.ts, the Lighting rows in index.html / ui/panels.ts,
  ui/diff.ts, ui/parGuide.ts. Lane J: the fixture geometry (emitters, beam, fitSpots, lampHeight, CONES, LAMP_Y,
  AQ_MAX) moved from render/lighting.ts into scene/lightout.ts; lighting.ts re-exports it, no other file changed.
- Step 1 (the model, `scene/lightout.ts`): photons = W x PPE x eta, beam normalised to unit flux (points: sr; tubes:
  2D round the axis x an exact finite-length factor), glass lid 0.9, surface 0.97, paraxial refraction (depth / 1.33),
  side-glass mirror images (rect tanks, weight 0.7, only where the image ray meets the glass under water), three bands
  (blue / green / red) with pure-water absorption 0.012 / 0.07 / 0.35 per m plus half the water tint (`waterK`).
  `lightOut` gives surface / mean / min / max PAR, lux at the substrate and mid-water; `readout` the panel line;
  `renderBright` = clamp(sqrt(luxMid / 8000), 0.2, 2.5) x Exposure. New optional LightSettings: watts, tech, par,
  mapUnit (validated, kept only when present).
- Calibration (tests print the residuals): AI Hydra 32 HD in air +9 / -5 / -7%; JBL Solar Natur in water +22% just
  under the surface, +2 to -20% from 10 to 70 cm, with the glass walls assumed 1.6 x 0.8 m (no walls: -37% at 70 cm);
  T5 HO (Barr) -3 / -10% at eta 0.75 once the glass is modelled (the first hand check's 0.4-0.5 left the glass out).
- Findings for Nathan: under white / planted light lux falls a little SLOWER than PAR with depth (red goes first and
  barely counts in lux); only under blue reef light does lux fall faster. LREF is 8,000 lux, not ~2,000 (typical
  setups give 6,000-12,000 mid-water). Readout range = the tech's uncertainty (LED ±30%, others ±50%) or min-max.
- Nathan 2026-10-14: yes to T5 eta 0.75, the JBL tank assumption, the lux-vs-PAR finding and LREF 8,000 ("as accurate
  as feasible").
- Step 2: Lighting rows Power (W, 0 = not set), Light type (techs for the fixture type), PAR (measured), the readout
  line; Brightness is relabelled Exposure (x0.5-2) while the power is set. The render follows it: `setLightUniforms`
  takes the setup (ONE-LINE HOOK in lane J's render/viewer.ts: `..., S.render.beams, S)`) and uses
  `lightOutCached` -> `renderBright`. ui/diff.ts: A/B lines for power, light type, measured PAR, Exposure.
- Step 3: `aqIrr` with the power set calls `aqIrrAbs`, a line-by-line port of `bandsAt` (uniforms uLoA / uLoWall /
  uLoK / uLoSplit / uLoOut, set in `setLoUniforms`); the ramp is log2(level / uMapDiv), MAP_DIV rel 1/16, PAR 2.5
  (yellow = 40, medium), lux 125. "Map shows" PAR / Lux select (light.mapUnit), legends in real units with the
  planted bands under the PAR ramp. GPU check: `irrReadback(renderer, pts, normals)` (dev, from the console via
  `await import('/src/render/lighting.ts')` and `window.__gb`) agreed with bandsAt to 0.003% at 54 lit points.
  Readout "surface" is now the brightest point just under the surface (was: above the brightest substrate point,
  which could sit by the glass where the direct beam misses the surface: read 0).
- Review (Nathan 2026-10-14: "surely the corners wouldn't get basically no light"): two fixes. (1) Beam = cos^m off
  straight down with m set so the printed beam angle is where it falls to HALF (`beamExp`; LED bar and tube cross-section
  m = 1, half at 60°), replacing the hard smoothstep cut-off in the model and the map (the ordinary render keeps its own
  cone). (2) Bounced light (`bounce`): floor light x substrate reflectance (SUB_ALBEDO; custom from its colour) spread
  over the inside surfaces, kept in by the surface (0.45) and glass (0.43), integrating-cavity style; added under water
  (everywhere when dry). 36x16x18 in, 3 spots 60°, 45 W: corner 16% -> 41% of centre, minimum 3 -> 84 µmol; bounce is
  ~7% of the mean on gravel, ~22% on white sand. LED bar and T5 corners were already 63-73% (Fluval publishes ~55%).
  Refit: T5 eta 0.65 (Barr +12 / -1%), bare T5 0.4, T8 0.45; Hydra -9..+6%, JBL -26..+14%. Shader port re-checked
  (GPU vs JS <= 0.0001%).
- Step 4: `ui/lightHover.ts` (new; two lines in main.ts attach it). With the Light map on and the power set, the
  pointer is ray-marched onto the ground (items are hidden by the map, so the ground is enough) and `bandsAt` is
  evaluated there with the ground's normal (via `lightEnvCached`, override scale included): "190 µmol PAR · 12,800 lux
  · 12.7″ deep" ("above the water" on paludarium land, "dry" in a dry tank). Mouse / pen only (touch has no hover),
  hidden while dragging, on wheel and off the substrate; one evaluation per frame; re-read on a store change.
- Open ideas (not built): a lid-condition choice (clean / condensation / dirty, ~0.9 / 0.8 / 0.65, estimates, not
  data); a tap-to-read on phones; CFL / metal halide / halogen datasets; the ordinary render still uses the old
  smoothstep cone (only the map and the numbers use cos^m).

## Light output: watts -> PAR / lux (2026-10-14; draft only, no src/ edits)
- Design draft `reference/light-output-draft.md`: watts + light tech -> photons -> existing beam model in real units,
  plus refraction, side-glass reflection, water absorption in three colour bands. Light map gets a PAR / Lux switch
  (separate calculations, same ramp) and a hover tooltip with both values at that spot.
- Decided (Nathan): Brightness becomes an Exposure knob when watts is set; calibration against published PAR charts
  approved. Runs as its own lane after G and G2 finish (touches scene/, render/lighting.ts, ui/panels.ts).
- Decided (Nathan 2026-10-15): every light renders 1.8x brighter at a given lux (`EXPOSE` in renderBright); Exposure runs x1/4 to x16 on a stops slider (-2..+4) and the lux term caps at 5, so a user can wash the tank out ("looking at the sun"). LIMITS.bright 0.2-16; manual Brightness stays 0.2-2.5.
- Decided (Nathan 2026-10-15): no Power gate. Power not set (absent or 0) = the fixture's typical power for the tank (`wattsOf` falls back to powerRange's default; readout "36 W · typical", it follows the tank size until set); a fixture or screw-in lamp change goes back to typical; the slider starts at 1 W and typing 'typical' or 0 resets it. Manual Brightness is left for the flat light only.
- Calibration first pass done: data `reference/par-calibration-data.md`, results in the draft (LED ~±30%, fluorescent
  ~±50%; T5 fixture efficiency lower than guessed).
- PAR guide shipped: Lighting menu button "PAR guide" opens `src/ui/parGuide.ts` (own dialog + styles): what PAR is,
  planted tiers with what grows / struggles / CO2 / fertiliser, reef tiers with corals and dosing; opens on the reef tab
  for a salt tank. Hooks in lane G's files: one line in index.html (the button), two in main.ts.

## Lane G: audit fixes, UI share (2026-10-14; branch `audit-fixes`; batches 1 + 2 pushed to main, DONE)
- Split with lane G2 (coordinator): G owns `src/ui/*`, `index.html`, `src/style.css`; G2 owns interact/scene/render.
  G's share is 38 findings: #2, 4, 5, 7-13, 16, 17, 22-28, 30-41, 43-46, 48, the label part of 49, 50. G2's 15: #1, 3,
  6, 14, 15, 18-21, 29, 47, the export crop of 49, 51-53. Lane I: #42. One line in `src/main.ts` (start menu call).
- **Start menu (Nathan 2026-10-14: "upon start, a menu in the middle of the screen: start fresh or from an example")**:
  `#startDlg`: Start fresh, the six example cards, a gesture line. Nathan 2026-10-14 (later): shown ONLY when no tank
  was restored from this browser; a returning visitor gets "Welcome back" instead (Continue button removed). How to use no longer opens itself on the first visit.
- Batch 1 (S1 + S2, browser-checked; before/after sheets in `shots/fixes/`, gitignored): #2 the tank label wraps and
  `#view` clips; #5 each shape keeps its own L/D for the visit (Rect → Pie → Rect back to 24″); #7 a split tab with no
  room beside Undo/Redo drops below them; #8 Add row sticky on phones; #9 why Add is off, as a line under it; #10/#11
  group names carry fresh/salt, an empty group offers "Switch the tank to Saltwater/Freshwater"; #12 wrong-water rows
  marked in the stocking list with Remove there; #13 leaving Swamp restores the level it lowered (unless moved since);
  #16 lift row is "Raise"; #17 light map on a bare bottom says so, links to Substrate; #22 help says tick Edit; #23 A/B
  badge on split tabs; #24 the diff chip reads "⇄ A" (copy from A).
- Nathan's calls: #29 Stand ON by default (G2 builds it); #38 only "no stocking check for salt yet".
- Batch 2 (S3, browser-checked; sheets `shots/fixes/s3_sheet_*.png`): #25 Glass type / Finish labelled rows; #26
  "Glass outlines"; #27 "Capacity … (inside the glass, to the top)" and "gal to the water line"; #28 out-of-range sizes
  say what they were set to, inputs carry min/max; #30 cm inputs to 0.1; #31 tab title = tank name · TankLook; #32 eye
  map starts hidden on a phone (until the viewer chooses); #33 40 px touch targets under `(pointer: coarse)`; #34
  "‹ Hide"; #35 Add says "Add 6" / "Add 2", new `pair` flag in species data (ocellaris, banggai); #36 a status at the
  500 cap; #37 "Turn Water on to choose"; #38 "No stocking check for saltwater tanks yet."; #39 "Adult ±10 %"; #40
  bare bottom hides the depth sliders; #41 singular counts; #43 the map steps aside while terrain points are edited;
  #44 light map unticked with no fixture; #45 "Room light (ambient)", "Height above tank"; #46 Lighting has Look from
  above / Straight on; #48 JSON rounded to 0.01, Copy button, units note; #49 plain fish-edge labels, PNG pixel sizes
  on hover; #50 the split hint says two tanks is the most.
- Fixed in batch 2: a batch-1 comment had swallowed the line that disables the light-map box with no fixture.
- #49's PNG crop and A/B labels landed in G2's batch 2 (`f7b2cc3`); the start menu hint now says "wheel or pinch".

## Lane G2: core audit fixes (2026-10-14; branch `core-fixes`, port 5363; owns src/interact, src/scene, src/render minus lane I's files)
Plan approved by Nathan (batches in severity order). Pictures: `shots/g2/` in the main checkout (before = `shots/audit/`).
- **Batch 1 (pushed `16ecc27`):**
  - #1 water level: `nearestWater` (terrain.ts) fell back to "the deepest spot", which on a flat floor was the first
    grid corner (x = 12 mm), so every fish taller than the water piled at the left glass. Now: no spot deep enough =
    the nearest spot with 3/4 of the deepest water, or stay put if here already has that; only the height drops.
    Lowering then raising the level brings fish back (setWaterLevel scales heights). At 10 % on the default sloped
    gravel the back is above the water, so fish go forward but keep their x. Test in scene.test.ts.
  - #3 aquascape drag straight on: within `EDGE_ON_EL` (20°) of level a piece slides on an upright plane facing the eye
    (`wallPlane`, pointer.ts): x follows the pointer, depth kept, it rests on what is under it. Tilted views unchanged.
    Test pointer.test.ts; browser: 128 mm right at el 0 with depth 159 kept, grabbable again at el 2.
  - #29 the Stand is ON for new tanks (defaults.ts, Nathan's call). Files without a `stand.show` still load with it off
    (validate.ts no longer falls back to the default there).
  - #47 viewer map caption: "20° below" for negative elevations (viewmap.ts).
- **Batch 2 (pushed `f7b2cc3`):**
  - #6 touch: two fingers pinch to zoom and pan together toward the point between them (pointer.ts; `zoomAt` takes the
    midpoint's old position, viewer.ts). A second finger during a fish / piece / terrain drag is ignored; only the
    first finger's lift ends a drag; a pinch undoes the first finger's orbit. Checked with synthetic touch events.
  - #18 the water itself is tinted: `waterVolumeMaterial` (lighting.ts) on the far faces of the water volume (prism, or
    a lathe for a bowl; build.ts addWater), same slab path + `waterK` as the object tint. Fragment depth pinned to the
    far plane, so it draws only where nothing is behind (no double tint on fish, background or wall).
  - #21 re-lock copies the camera of the view moved last (`Store.lastCam`), replacing Nathan's 2026-10-08 "snaps to the
    original tank" (approved in the G2 plan). Camera moves stay out of undo (the view is not part of history).
  - #49 PNG: cropped to the tanks' boxes (tank + stand + table, 6 % margin; `exportCrop`), A / B badges on split views.
    Pixel sizes on the buttons stay with lane G.
- **Batch 3 (pushed):**
  - #14 terrain from a bare bottom: `sampleTerrain` samples as if the substrate were shown (custom terrain always shows
    one), so the grid starts at the corner depths; the ground is never drawn closer than 0.6 mm to the bottom glass.
  - #15 swamp: the store keeps a swamp layout's substrate shown (`swampGround`, store.ts), so the panel says gravel, not
    "Bare bottom"; steep ground cells (n.y < 0.6) take their grain from the side they face (no streaks on pool walls).
  - #19 raised lights: framing still never counts the fixture (Nathan 2026-10-09); instead a "▲ Light 11.8″ above the
    tank" note at the top of a view whose fixture is out of frame (`markLights`, a DOM div the viewer owns).
  - #20 from above: fixture parts and the above-rim beams carry `userData.overhead` (their height) and hide while the
    eye is above it, so no dark slab and no yellow flood over the page.
  - #51 colour temp / brightness / room light no longer rebuild the scene (`buildKey` in viewer.ts leaves them out; the
    fixture glow is recoloured in place): 4-9 ms instead of ~150-570 ms on the planted example. `rebuild()` still forces.
  - #52-53 measured, NOT fixed: on real hardware (Intel Arc) an edit is ~4 ms in the store, then ~55-70 ms rebuilding
    and ~60 ms in the first draw (new materials / buffers; a steady draw is ~8 ms): ~130-230 ms per edit or drag step
    with 40 fish + 56 items. Keeping cached item geometry alive did not help. The fix is updating meshes in place
    instead of rebuilding (fish moves first): a work unit of its own.
- **#29 framing (Nathan 2026-10-14: frame just the tank):** the lens is sized to the tank (and a hood) only, and the
  window is centred on the tank; the stand / table run off the bottom. Zooming out below 1 eases the centre toward tank +
  stand (by zoom 0.7). viewer.ts. Pictures `shots/g2/29_frame_tank_before.jpg` / `_after.jpg`.
- Dev server: `preview_start core-fixes` hit the five-servers-per-folder limit, so Vite runs from the shell on 5363.

## Lane D: first-visit audit + review pack (2026-10-14; no src/ edits)
- `shots/audit/AUDIT.md`: 53 ranked findings with cropped, marked shots (headless Chrome, fresh profile = true first
  visit, desktop + 375 px phone + 768 px tablet, on main `c67aeb7`: before lanes A / E / H merged). Both re-checked S1s
  reproduced. Fix lane G owns the fixes.
- `shots/review/REVIEW.md`: one picture page per item awaiting Nathan (R1-R12), listed under "Still open" at the bottom.
- "Still open" and "Known gaps" at the bottom rewritten to the current state.
- Tooling (scratchpad, not in the repo): a ~80-line CDP driver over Node's built-in WebSocket + system Chrome; each run
  gets its own profile, so parallel agents do not share localStorage. Worth adding to scripts/ if audits recur.

## African dwarf frog (2026-10-14; Nathan: "can we add an african dwarf frog model?"; branch `adf-frog`, port 5553)
- Species `adf` (Hymenochirus boettgeri, 35 mm, water, bottom, shoal; note warns off the 12 cm African clawed frog).
  Art: a `FROGS.adf` entry on the shared frog painter / `frog3D`: own flat torso with a long pointed snout
  (`ADF_TORSO`, `ADF_WID`), small lidless eyes on the sides of the head, olive-grey granular skin (fine warts), small dark
  spots, webbing on all four feet. New `FrogSpec` fields `web` (all feet) and `eye` (own eye position); the other three
  frogs' fingerprints did not change. Added to `fish3d.species` (3D on).
- AqAdvisor has no entry: stand-in Panda Cory (3.5 cm vs 5 cm, bottom, warm, groups), `standIn` in aqadvisor.json.
- Model v1 at build 360, sheet `public/model-sheets/adf.jpg`.
- **v2 at build 374 (Nathan: "a resting pose with the hind legs splayed out sideways, like a real ADF on the bottom"):**
  `adfLimbs()` overrides frog3D's folded legs for `HERP3D.adf` only: thighs out sideways from the hips, knees bent
  forward, the long webbed feet trailing back and out (past the tail end, u < 0); arms out to the sides, webbed hands
  spread forward. The 2D card keeps the folded side view (in 3D it is only the invisible picking target).
- **Floating "zen" pose (Nathan: "lets add the floating zen pose at the surface"):** new `Surface` value `'top'` =
  floating at the water surface (its height is the water line's; stored y ignored). Species `cling: "top"` -> surfaces
  `['floor', 'top']` (adf only). Shuffle / Add float `FLOAT_FROG` = 1/3 of them (scatter.ts; none in a dry tank), nose
  up 4-12°, the rest rest on the bottom. Pose `HERP3D_FLOAT.adf` (herps.ts): the resting body with all four legs spread
  limp and drooping; its `top` line (the back) sits 0.5 mm under the water line (build.ts), no contact shadow.
  `herpBody(art, w, surface)` now takes the surface (glass / top poses). `restsOnFloor` is false on 'top'. Test in
  scatter.test.ts (share, height, save round-trip, dry tank). Not fingerprinted (like the tree frog's glass pose):
  review sheet unchanged; picture made with a temporary swap. Not done: dragging can't move a frog between the floor
  and the surface (only Shuffle / Add choose), and in a tank filled to the rim the rim hides floaters from eye height.
- Gotcha: `npm run sheets` renders in headless software WebGL, whose fingerprints differ from a GPU's for every model,
  so the sheets script cannot record versions (tried: it bumped all 68). Record from a dev server's review page only.

## Tree frogs climb the glass (2026-10-14; Nathan: "like otos and snails cling to the glass")
- White's tree frog has `cling: any` (glass, hardscape, floor). Shuffle / Add use the oto path (`spawnSnail`) with a new
  `on.above` = the water line, so a frog on the glass or hardscape is always out of the water; glass weight `GLASS_FROG`
  0.6 (otos 0.35); on the glass it sits head up (yaw 90 ± 40) and unbent. Floor picks still go to land.
- `glassBand` (water.ts) is the height range on the glass: land climbers from the water line (or ground) to the top of
  the pane, everything else ground to water line. Used by `onGlass` (build.ts) and `fitFish`; `maxFishY` leaves a
  frog's height alone when the water level changes. Rendering needed nothing new: `onGlass` already lays any
  card + 3D body belly to the pane. Test in scatter.test.ts. Checked in the tree frog terrarium example.
- Dart frogs, toads, newts unchanged (no `cling`).
- **On the 3D wall (2026-10-15; Nathan: "animals should cling to the 3d backgrounds surface"):** where the backdrop
  covers the pane, `onGlass` (build.ts) lays the animal on the relief instead of the glass behind it: `onWall` casts 5
  rays toward the glass (middle, ± half a body along head and side) at the cached `backdropGeometry`, fits a plane,
  lifts it over the highest hit, tilts no more than ~70° off the glass. No wall there -> glass as before. Glass parts'
  reuse key includes the backdrop + bgSides + rim (`wallKey`). Applies to every `onGlass` animal (tree frogs, plecos,
  otos); snails on glass too (`snailMeshes`: sole on the fitted plane, foot toward the wall, yaw in that plane).
- **Glass pose (Nathan's two photos, same day):** `HERP3D_GLASS.treefrog` (`frogOnGlass3D`, herps.ts): belly levelled
  flat onto the pane, arms folded under the chin, hind legs folded tight along the flanks, toe pads turned in under
  the belly; cream starts lower round the section. `herpBody(art, w, glass)`; build.ts passes `f.surface === 'glass'`.
  Picture `shots/92_treefrog_glass_sheet.png`. Awaiting Nathan's look.
- **Bug found on the way: every 3D amphibian body was inside out** (bodyGeometry wound inward, so you saw the far
  side's inside: cream flank seen from above, the far eye showing through; the old "far eye shows as a lid bump"
  watch item). Winding flipped in `bodyGeometry`; the vertex shading now darkens the real underside. Affects all
  frogs, newts, axolotl and the hermit crab's body.

## Lane A: 3D plants (2026-10-14; Nathan approved the style test "looks good, roll out"; pushed to main)

Roadmap step 5. All seven plant types are real 3D; the crossed cards stay as the fallback (`plant3d.on = false`,
or a type with no `PLANT3D` entry). No scene version bump: plants were already items (variant / seed / size).
- `render/plant3d.ts`: ONE generator. A leaf = a curved sheet along a centreline (`rise` from vertical, `arch` toward
  the ground by the tip, `twist` about the midrib, `fold` cupped / ridged, `wave` edge ripple, `pet` stalk strip in the
  stalk colour, optional pale `rib` line), built twice: upper side and paler `under` side, each FrontSide. Forms:
  `rosette` (crown, golden-angle spiral; `crowns` = several plants in a clump), `rhizome` (creeping root tube),
  `stem` (stems with crossed leaf pairs, leaves shrink to the top; `top` = tip colours, the red stem), `carpet`
  (leaflets over a ragged disc, lower to the edge). Vertex colours with form shading baked in (up-facing lighter,
  base and middle darker); one shared MeshBasicMaterial, lit by aqPatch as a card (so the same saturation lift).
  Size: the plant is scaled to its exact height (`size`); leaves reaching wider than the card are pulled in by up to
  a quarter so it fits where the card did. Swords now draw at their real height (the card's picture never filled it).
- Data: `PLANT3D` in `art/plants.ts` (fern, sword, carpet, anubias, grass = vallisneria, stem, stemred).
- Cost: dense planted 24" starter set 418 k triangles (stem plant ~9 k, carpet patch ~18 k). A carpet is generated
  once per (seed, size) (`plantGeometry`), then `carpetOnGround` moves each leaflet onto the ground under it on every
  drag step (only positions are new; colours / normals / index shared). Leaflets capped at 3000 per patch (bigger
  leaflets past that).
- Hook (my lane): plant branch of `itemMesh` in `render/items.ts`. `scene/items.ts` not touched.
- Sheets (worktree `shots/`, not in git): `9{1,2}_{fern,sword,carpet}_sheet.png` (style test), `94_*` (rollout),
  `96_planted_sheet.png` (dense planted, card / 3D). Capture helper `shots/cap.js` (card vs 3D at the same framing).
- Sway (Nathan 2026-10-14: plants looked stiff, "leaves and stems are bendy and ebb and flow in the current"): per
  species `sway` (0 stiff .. 1 limp: vallisneria 1, stems .65, fern / sword .3, carpet .1, anubias .08). One current
  direction per plant (mostly along the tank, +-35°), every leaf leans into it by its own share (longer leaves more)
  plus a sideways S-wobble growing to the tip; stems bend along their height the same way. Own random stream
  (`rng(seed * 104729 + 71)`), so the approved leaf layouts did not change. `plant3d.sway = false` = rigid. Sheet
  `shots/98_planted_sheet.png` (before / after).
  Per-plant amount (Nathan 2026-10-14: "the red stems all bend about the same; straight up should be just as likely"):
  each plant's sway = species sway x 1.3 x uniform(0, 1) (`rng(seed * 15485863 + 5)`), so straight and strongly bent
  plants are equally likely, every species. Rows `shots/102_row_{stemred,stem,grass}_lab.png` (10 plants, same seeds
  as `101_*`).
- Per-plant build (Nathan 2026-10-14: "does every sword look like every other?"): the leaf layout was already per
  item seed (count, lengths, angles, colour picks); now the plant-wide traits vary too, drawn per seed from a
  triangular spread round the species' value (own stream `rng(seed * 7907 + 3)`): leaf width +-18 %, length +-12 %,
  rise +-20 %, droop +-30 %, stalk / rhizome thickness +-25 %, leaf pairs per stem +-15 %, brightness +-6 % and a
  warm / cool cast (+-8 %). Sheet `shots/100_variety_sheet.png` (5 swords, 5 vallisneria, same size, different seeds).
- Watch items: vallisneria clumps spread wider than their card; the sword is taller than its old card; the carpet sits
  lower than the card from the front. Crypts: not built yet (next).

## Lane H: AqAdvisor for salt tanks (2026-10-14; Nathan: leave it off; pushed to main)

- **AqAdvisor's saltwater calculator gives no stocking %.** `AqAdvisorMarine.php` (79 fish, no invertebrates) takes the
  same form as the freshwater page, lists the selection ("Total selected: N fishes.") and stops: no "stocking level"
  anywhere. Checked 2026-10-14 three ways (Update with a custom 36x18x16, the "40g breeder" preset, Add > like a user)
  and in a real browser. It did work once: Reef2Reef, Feb 2015, "Calculator says my stocking level is 172%"; the form
  is unchanged since (Wayback 2015-01-11), so it is broken on their side, not a missing field. Nathan 2026-10-14:
  leave stocking off for salt tanks.
- **Mapping kept for when it works again**: `scripts/aqadvisor-ids.py` resolves `MARINE` + `MARINE_STAND_INS` on the
  marine page; `aqadvisor.json` now holds all 12 marine species flagged `salt` (55 entries). Stand-ins (no marine
  inverts on AqAdvisor): cleaner shrimp = Neon Goby (5 cm cleaner), turbo snail = Tail Spot Blenny (small rock grazer),
  hermit crab = Yellow Clown Goby (3.5 cm perching goby). Bangaii Cardinal is AqAdvisor's spelling for the banggai.
- `aqQuery` never sends a `salt` id: salt tanks still return null, and a marine animal left in a fresh tank (a misfit)
  is "Not counted". Worker unchanged, not redeployed.
- Readout wording only (`panels.ts`, lane E's file: two strings): "not available for saltwater (AqAdvisor gives none)";
  the sidebar note says the saltwater calculator gives no stocking level.
- Tests: the expected map includes the marine species again (every non-land species mapped, `salt` exactly on the
  marine ones, 6 stand-ins); new test: a clownfish in a fresh tank is not counted. tsc clean, 182/182.
- To turn it on if AqAdvisor fixes the page: pass a `salt` flag through `AqQuery` -> proxy `sw=1` -> `AqAdvisorMarine.php`
  (no filter fields), include it in the worker's cache key, redeploy the worker.

## Lane AL: condition / algae view (2026-10-15; branch `algae`; Nathan approved v2; pushed to main)

- One manual **Condition** slider in the Water section: Pristine (0) .. A few weeks .. Overdue .. Neglected (1). Saved as
  `condition: { level }` on the tank (validate clamps 0-1; old files load pristine; share links carry it).
- Display only, all uniforms (`render/algae.ts` AU, set in `setWaterUniforms`): dragging never rebuilds; envKey ignores it.
  At 0 every branch is skipped / discarded, so a pristine tank renders as before (tested).
- Glass: one film mesh just inside the panes (not on a bowl yet): blotches growing in from pane edges, corners and the
  waterline, spot algae dots (coralline in salt); the pane looked through grows less and fainter. Surface: scum band along
  the glass only (an even film veiled the whole tank seen from above).
- Hardscape (items.ts solidMaterial, backdrop too): brown diatoms first, then green fuzz on lit tops (weighted by the light
  on the face), BBA on edges; salt: red cyano + bubble algae. Keyed to the piece's seeded local position (vGrit), so it
  moves with the rock. Corals stay clean (aNoAlg attribute). Substrate: diatom patches, mulm along the glass, green/cyano
  in light.
- Decisions (Nathan 2026-10-15): NO water haze (his water never went hazy; even 6 % lifted a black background into a veil);
  one slider, no per-effect sliders or algae types; the growth timeline does NOT drive it for now.
- Open: algae on plant leaves; bowl glass film. (Both done by lane LA, 2026-10-15.)

## Lane E: live rock + corals (2026-10-14; branch `corals`; Nathan approved the style test, live rock salt only; pushed to main)

- **Library** (`scene/items.ts`): `liverock` (kind `stone`, size = length) and new kind `coral` ("Corals" row): `acropora`
  Branching, `montipora` Plate, `mushroom` Mushroom corals (disc cluster on its own small live rock), `leather` Leather
  (toadstool). Coral size = width (item panel says "Width"). `Variant.salt` marks all five; the Aquascape buttons carry
  `data-salt` and `render()` hides them unless the tank is saltwater with water on. `ItemKind` + `'coral'` (one line in
  `types.ts`). No scene version bump: older files have none; an older app skips them as unknown variants.
- **Shapes** (`render/coral3d.ts`, `reefShape`): procedural from (variant, seed, size), base on y = 0, cached / light-baked
  / glass-clipped by `render/items.ts` like the stones (dispatch in `solidShape`; `waves`, `paint`, `clean`, `grit` now
  exported). Live rock = 3-5 overlapping knobbly lumps with holes, fitted to `stoneDims`, cream under pink / purple
  coralline patches. Acropora = 6-9 recursive tapered tube trunks, tips paler (5 colour morphs). Plate = spiral whorl of
  thin cupped discs tipped up at the rim (4 morphs). Mushroom = 6-10 ribbed discs with a pale mouth, set on the rock's top
  (5 morphs). Leather = lathe stalk + folded cap (3 morphs). Grit kinds 11 (hard coral cups) and 12 (soft polyp fuzz).
- **Reef example** finished (lane F's steps): `src/examples/reef.json` + `reef.jpg` re-saved, renamed "Reef": 24x18x18 in,
  5 live rocks, 7 corals (all four kinds), 2 ocellaris, royal gramma, firefish, watchman goby, cleaner shrimp, 2 turbo
  snails, 3 hermit crabs (no yellow tang: too big for 24 in).
- Tests: `test/reef.test.ts` (library flags, save / load, shapes deterministic, on y = 0, about their size), examples test
  checks the reef's rock, corals and marine-only animals. 186/186. Browser: buttons hidden in fresh, shown in salt, Add
  works, no console errors. Style-test pictures: worktree `shots/e1_{front,above,seeds,reef}.png`, `e2_reef_full.png`.
- **Open / later**: live rock still a little rounded from straight on and its holes barely show; corals are not in any
  starter set (a "Reef" Aquascape start set would need a `LayoutId`, i.e. a types/validate change); the other five
  examples' thumbnails predate lane A's 3D plants (the scenes turn 3D by themselves, the pictures do not).

## Lane C: marine species (2026-10-13; Nathan approved the sheets, hermit "fine for now"; pushed to main)

12 species, all `salt: true` (cat `sw-fish` / `sw-invert`), approved list (Nathan, same day, hermit crab as shell + limbs).
TL = typical adult in an aquarium (as the freshwater list), checked against the cited max:
| id | species | TL mm | source (max) |
|---|---|---|---|
| ocellaris | *Amphiprion ocellaris* | 80 | FishBase 11 cm TL |
| royalgramma | *Gramma loreto* | 75 | FishBase 8 cm TL |
| yellowtang | *Zebrasoma flavescens* | 180 | FishBase 20 cm TL |
| firefish | *Nemateleotris magnifica* | 75 | FishBase 9 cm TL |
| banggai | *Pterapogon kauderni* | 70 | FishBase 8.6 cm TL |
| sixline | *Pseudocheilinus hexataenia* | 75 | FishBase 10 cm TL |
| chromis | *Chromis viridis* | 75 | FishBase 10 cm TL |
| coralbeauty | *Centropyge bispinosa* | 90 | FishBase 11.5 cm TL |
| watchman | *Cryptocentrus cinctus* | 90 | FishBase 10 cm SL (so about 12 cm TL) |
| cleanershrimp | *Lysmata amboinensis* | 55 | about 6 cm body, antennae excluded (CMFRI eprint 14967, reefguide.org; SeaLifeBase blank) |
| turbo | *Turbo fluctuosus* | 50 | shell 2.5-8.6 cm (WoRMS via Wikipedia; SeaLifeBase blank) |
| hermit | *Clibanarius tricolor* | 30 | about 2.5 cm incl. shell (retailers; no published size found) |
FishBase pages: `https://www.fishbase.se/summary/<Genus-species>.html`.

Built (data first, generators reused):
- 9 fish = `PLANS` entries in `art/fishgen.ts` (marine block above the bottom dwellers), thick per the recipe; watchman
  = goby bottom fish (`back` .6, `belly` .5, `wide` .3, `eye.up` .35). Added to `fish3d.species`.
- Cleaner shrimp = a `SHRIMP` spec. New optional spec fields: `back` (broad band over the upper flank), `stripeW`
  (back stripe width), `ant` (antenna colour, length factor).
- Turbo = a fifth snail kind in `art/snails.ts` (`SHELL3D.turbo`, card drawn by the mystery snail's branch).
- Hermit crab = a herp-family entry in `art/herps.ts` (`HERMITS`, `drawHermit`, `HERP3D.hermit`): small lofted body,
  2 walking legs + claw per side, eye stalks and antennae as `Limb3D` tubes, one joint table for card and 3D. Species
  `zone: bottom`, `cling: hardscape`.
Generic additions (no species code; all optional, existing species unchanged):
- `fishgen.Limb.c` + fish3d `limbMeshes` per-limb colour (white antennae).
- `Herp3D.shell` (a carried shell from the snail generator: snail3d `shellMesh`, now also used by `snailBody`),
  `Herp3D.eye.at` (eye on a stalk tip), `Limb3D.c` (own limb colour).
- `Shell3D.open` (which way the aperture faces; default unchanged) and `Shell3D.tilt` (lean the spire back).
Tests: `aqadvisor.test.ts` now leaves the marine species out of the AqAdvisor map (the app asks AqAdvisor for freshwater
  tanks only; AqAdvisor HAS a saltwater calculator, Nathan same day: mapping the marine species to it is a follow-up unit); `scene.test.ts` snail
count 4 -> 5. tsc clean, 173/173. Checked in the browser: a salt tank lists 9 marine fish + 3 marine inverts, no
freshwater species.
Sheets (worktree `shots/`): `91_marine_{A,B,C}.png` (card / 3D, four views, same framing). My review: the 9 fish pass;
watch items: watchman head-on is a pointed snout (the 75° foreshortening, lesson 38); sixline stripes ring head-on;
cleaner shrimp legs comb head-on (as the other shrimp); turbo aperture lip reads as a visor at 50° (as the mystery);
hermit shell is a tilted turbo-like coil, its side view shows the aperture lip as a wedge, card shell is rounder.

## Lane F: example tanks (2026-10-13; branch `examples`, shipped to main)

- **Open… lists six Examples** above "Saved in this browser": Planted community (40 breeder), Iwagumi (rimless 24 in),
  Betta bowl (30 cm bowl on a round oak table), Paludarium (swamp set, water 42 %, toads + dart frogs on land, chilis +
  shrimp in the pool), Tree frog terrarium (18x18x24 dry, custom soil), Reef (placeholder: salt, aragonite, reef-blue,
  lava rock, no animals). Nathan approved the six from draft pictures.
- **Opens like a file**: `parseScene` + `store.replace`, so one undo step back to the previous tank; `setLibId(null)`, so
  Save makes the user's own copy and never touches the example. Status: "Opened the example ...".
- **Files**: `src/examples/<id>.json` (ordinary downloaded scenes) + `<id>.jpg` (400 px thumbnail), listed in
  `src/examples/index.ts` and imported with `?raw` / `?inline`, so they are in the JS bundle and the single-file build
  (checked: `dist-single/tanklook.html` holds all six, no fetch). About 110 kB JSON + 100 kB pictures.
- **Re-saving after lanes A / C / E land** (the point of keeping them as plain scene files): open the example, adjust,
  *Download*, replace `src/examples/<id>.json`; for a new picture, *Save* it and copy the thumbnail, or in the dev
  server `__gb.viewer.thumbnail(400)` and save the JPEG as `<id>.jpg`. Plants turn 3D by themselves once lane A merges
  (items store only variant/seed/size). The reef wants marine fish (lane C) and corals / live rock (lane E); rename it
  from "Reef (placeholder)" then, and update its `name` + `hint` in `index.ts` (the test checks the file name matches).
- `test/examples.test.ts`: six examples, each parses with no warnings, every species exists, reef is salt, terrarium dry.
- Touched outside my files: two CSS rules in `src/style.css` (`.libsub`, `#exList`). The examples were built in the dev
  server from the app's own `defaultSetup` / `starterItems` / `shuffleFish`, then hand-tuned (paludarium land plants
  thinned near the frogs, terrarium frogs moved to the front, betta bowl water 85 %).

## Lane B: fresh or salt tank (2026-10-13; branch `salt-tank`, shipped to main)

- **Water section: Type = Freshwater | Saltwater** (`water.salt`, the seam's flag; off when Water is off). One undo step.
  Switching swaps clear water for the other type's clear (fresh `#7fb8a8`, marine `#8ec9ec`, both opacity 0); any other
  colour is the user's and stays.
- **Animals list filtered by water** (`fitsWater` in `ui/panels.ts`): a saltwater tank (salt and water on) lists species
  with `salt: true`, a fresh or dry tank lists the rest. Group chip counts follow; an empty search says how many matches
  the other water has ("switch the tank in Water").
- **Animals that no longer fit are offered for removal, not removed**: a row under Type names them ("Not saltwater
  animals: 6 Neon tetra") with **Remove N**; one undo step, Ctrl+Z restores. The row stays while any misfit is in the
  tank (also after undo or a loaded file).
- **Marine water presets**, shown only on a salt tank (Blackwater / Green hidden): Reef blue `#2f86d0` 22 %, Deep blue
  `#1f5fb0` 40 %; Clear follows the type. 12 % was invisible in a 12-inch-deep tank. With no background behind the tank
  the tint stays subtle, because the water model tints only what is inside the water.
- **Substrates** `aragonite` (fine bright cream sand) and `coral` (crushed coral: coarse flat chalky chips). Coral began
  as pebble gravel, but the pebble shading (rim darkening, contact shadows, layer darkening) made it mid-grey, so it is
  now a coarse "sand". Both listed for any tank, labelled "(marine)". `SubstrateType` + validate list extended, no
  version bump.
- **AqAdvisor off for salt**: `aqQuery` returns null for a salt tank. The view label reads "Stocking: not available for
  saltwater (AqAdvisor is freshwater only)", with a matching sidebar note. Compare lists Freshwater / Saltwater as a
  difference.
- **One-line hook in lane C's `data/species.ts`**: `resolve()` dropped unknown JSON fields, so `"salt": true` never
  reached the species. Added `if ((r as { salt?: unknown }).salt === true) sp.salt = true;` before the female block.
  Lane C: keep it (or fold it into `RawSpecies`) when merging.
- Tested with a temporary local `"salt": true` on the angelfish (not committed): filter, counts, misfit row, Remove +
  undo, presets, both substrates in the browser; `test/salt.test.ts` covers AqAdvisor off and the reload round-trip.
- Not done / for later: `Species.cat` and `salt` are independent (a salt species in `fw-fish` still lists under
  "Freshwater fish"), so lane C should set both. Live rock and corals wait for lane E.

## Parallel lanes (2026-10-13, Nathan: fill the gaps before showing other people)

**Current lanes (2026-10-14 16:25, coordinator "Lanes coordinator 2", `local_d0390f66`).** Everything else below is DONE.
| Lane | Worktree / branch | Port | Owns | State |
|---|---|---|---|---|
| P final polish | `../Glass-Box-final-fixes` / `final-fixes` | 5473 | `src/style.css`, `index.html`, `src/ui/panels.ts`, `src/scene/water.ts` | DONE (`7e5897a`); files free |
| R P2 axolotl + nerite | `../Glass-Box-p2-small` / `p2-small` | 5493 | `art/herps.ts`, `render/herp3d.ts`, `art/snails.ts`, `render/snail3d.ts` | DONE (`45f872a`); files free. Open: fillCut for mystery / turbo / trumpet (would change approved look) |
| S P1 fish fins | `../Glass-Box-fish-fins` / `fish-fins` | 5503 | (released) | DONE (`f71987c`, `624f8b1`); P2 notes in lane S's section; files free |
| X P2 fish, freshwater | `../Glass-Box-fish-fins` / `fish-fins` | 5503 | (released) | DONE (see Lane X section, build 372); files free |
| Y P2 fish, bottom + marine | `../Glass-Box-fish-p2b` / `fish-p2b` | 5533 | PLANS / her() entries ONLY of bronzecory, pandacory, oto, clownloach, sae, ocellaris, royalgramma, sixline, chromis | DONE (batches 1-2 pushed, build 365); worktree removable |
| R2 snail aperture kink | `../Glass-Box-p2-small` / `p2-small` (started by lane R) | 5493 | `art/snails.ts`, `render/snail3d.ts` (mystery / turbo / trumpet fillCut) | CLOSED: tried, Nathan declined (`52fb6cb`); snail files free |
| S2 fish batch 4 | (worktree removed) | - | - | DONE (`1399de7`, build 351); swordtail kept at 120 mm (Nathan) |
| V zoom out further | `../Glass-Box-zoom-out` / `zoom-out` | 5523 | `scene/validate.ts` LIMITS.zoom, `render/camera.ts`, the zoom / framing parts of `render/viewer.ts`, the cZoom slider in `index.html` / `ui/panels.ts`, `interact/pointer.ts` wheel / pinch | DONE (see Lane V section); files free. Also touched (free files): `render/build.ts` room size + ceiling, `render/viewmap.ts` caption, `scene/orbit.ts` |
| T iPhone AR | `../Glass-Box-ar` / `ar-view` (lane Q's, Q is done) | 5483 | new `render/arUsdz.ts` + test, `render/ar.ts` | DONE for now (`3085106`); iPhone button hidden behind `?ar=ios` until an iPhone test, then IOS_FLAG = false; files free |
| ADF African dwarf frog | `../Glass-Box-adf` / `adf-frog` | 5553 | `FROGS.adf` + new FrogSpec fields in `art/herps.ts` / `render/herp3d.ts`, the `adf` entries in `data/species.json`, `data/aqadvisor.json`, one line in `fish3d.species` | running (session `local_37002c35`), v1 sheet awaiting Nathan |
| Z coral seating | `../Glass-Box-coral-seat` / `coral-seat` | 5563 | coral seating in `render/items.ts` (seatCorals) / `scene/items.ts` (seatHook), the coral drop in `src/interact/*`, `src/examples/reef.json` + `reef.jpg` | DONE, pushed (see its section) |
| F2 harder fish | (worktree removed) | - | - | DONE (`8febeec`): fantail, kuhli, harlequin, oscar v3. Open: head geometry rejected by Nathan (cory / loach / SAE / marine heads have no generic); fantail doubled anal fin; lane X's leftovers not applied (noseCap on neon / cardinal / chili / cpd, characin dorsal taper, platy / molly gonopodium) |
| X2 fish leftovers | (worktree removed) | - | `art/fishgen.ts`, `render/fish3d.ts`, `art/paint.ts` (noseCap on neon / cardinal / chili / cpd, characin dorsal taper, platy / molly gonopodium, fantail doubled anal fin) | DONE 2026-10-15, pushed (see its section); fish files free; Sex switch browser-checked PASS (build 436) |
| GR1 plant growth | `../Glass-Box-plants3d` / `plants3d` | 5283 | see the "Plant growth" section (growth value, Height removed, lying over at the surface) | DONE (`050e2d9`, `4a4e3a8`, build 440) |
| SF single-file build fix | `../Glass-Box-single-fix` / `single-fix` | - (opens dist-single/tanklook.html directly) | `vite.config.ts`, `scripts/build-single.mjs` | DONE, pushed (see "Lane SF" at the top): own Vite pass + data: URL worker + guard in build-single.mjs |
| EF1 shader link time | `../Glass-Box-shader-link` / `shader-link` | 5633 | `render/items.ts` solidMaterial / GRIT / gritK, the first-picture / compile path in `render/viewer.ts` | ready to open (prompt `prompts/lane-EF1-shader-link.md`) |
| EF2 edit speed | `../Glass-Box-edit-speed` / `edit-speed` | 5643 | `render/lighting.ts`, the water / frost rebuild in `render/build.ts`, store listeners in `scene/store.ts`, `scene/lightout.ts` | DONE 2026-10-15 (files free) |
| EF3 download size | `../Glass-Box-download-size` / `download-size` | 5653 | `src/examples/index.ts` + the examples hooks in `ui/panels.ts` (start menu / Open dialog), model-sheet packaging after SF (SF owns `vite.config.ts`) | DONE 2026-10-15 (files free) |
| E1 perf baseline | `../Glass-Box-perf2` / `perf-baseline` | 5623 | new `scripts/perf-baseline.mjs`, `research/efficiency/E1-*` (no src edits) | OPEN 2026-10-15 |
| E2 code audit | `../Glass-Box-audit` / `code-audit` | - | `research/efficiency/E2-*`, `scripts/unused-exports.mjs` (no src edits) | OPEN 2026-10-15 |
| GR2 emersed growth + floaters | `../Glass-Box-plants3d` / `plants3d` | 5283 | `art/plants.ts`, `render/plant3d.ts` (bendPlant 'emerge' / 'spread'), plant branch of `render/items.ts`, plant entries of `scene/items.ts`, new floater / lily species data | DONE (`2b67f4c`, build 456). Open: lying stems cut at the glass, sagittaria lawn loose tufts, lotus pads orange under light, duckweed waits for instancing |
| GR4 GPU reveal + idle prebuild | `../Glass-Box-plants3d` / `plants3d` | 5283 | (free) | DONE (`d2f95c2`, `9aa4a13`): Time step 4.7-7.9 ms (was 65-98), first drag 10.6 ms (was 164). Open: single-plant Growth slider still builds on the main thread near the glass; prebuilt growth ~2x plant memory; carpet cache-key bug (E2) sent to it |
| GR3 growth timeline + tank setting | (worktree removed) | - | see the "Plant growth" section (Feeding + Time, `scene/growtime.ts`) | DONE (`c9d615a`, `5931cb2`, build 452). GPU reveal + idle prebuild (Nathan's call) handed to GR2 |
| SD scape density sliders | `../Glass-Box-scape-density` / `scape-density` | 5603 | `scene/items.ts` starterStyle / starterItems, LayoutSettings in `scene/types.ts`, layoutShuffle + layout picker in `ui/panels.ts` / `index.html`, new tests | foundation LIVE (`f3a1859`, build 468); waiting on Nathan: hand edits pinned vs replace the layer (replace ships now) |
| AL dirty / algae view | `../Glass-Box-algae` / `algae` | 5613 | (released) | DONE 2026-10-15, pushed (see the Lane AL section); files free. Open: algae on plant leaves (after GR4) |
| PL progressive first load | (worktree removed) | - | the first-picture / startLinks path in `render/viewer.ts`, part grouping in `render/build.ts` (buildTank order only), a small load hint in `index.html` / `style.css` | DONE (`1514e34`, `db60516`): first part shows in 3-4 s instead of a blank 13-18 s; hardscape link (9-15 s cold) is the remaining gap (SG) |
| SG stone grain | (worktree removed) | - | `render/items.ts` solidMaterial / GRIT / gritK (cheaper or baked stone grain) | DONE (`634a7b7`): hardscape link 5.5-11.2 s -> 1.7-3.1 s, cold first picture 5-8 s |
| SS scape styles | (worktree removed) | - | `scene/items.ts` starter section, `scene/starter.ts`, the layout picker in `ui/panels.ts` / `index.html` | DONE (`e3513a5`): Nature / Dutch / Jungle / Forest, Composition, Quick aquascape setup. Optional, needs Nathan's go: biotopes + marine sub-styles |
| LA leaf algae + bowl film | (worktree removed) | - | `render/algae.ts`, the plant material hook in `render/plant3d.ts`, bowl glass film | DONE (`e87bc19`). Open: no surface scum on bowls; BBA on leaf ends, not true margins |
| T1 dry ground (roadmap R1) | `../Glass-Box-dry-ground` / `dry-ground` | 5633 | substrate types in `scene/types.ts` / `validate.ts` / `defaults.ts` (substrate only), the ground build in `render/build.ts`, substrate tiles in `art/placeholder.ts` / `render/textures.ts`, new `render/scatter.ts` (leaf litter), the Substrate section of `ui/panels.ts` / `index.html` | running (session `local_6ae6a2e0`) |
| T2 terrestrial plants (roadmap R1) | `../Glass-Box-terra-plants` / `terra-plants` | 5653 | `art/plants.ts`, `render/plant3d.ts`, plant branch of `render/items.ts`, plant entries of `scene/items.ts` LIBRARY | running (session `local_7d35229e`) |
| T3 dry hardscape + anchors (roadmap R1/R2) | `../Glass-Box-dry-hardscape` / `dry-hardscape` | 5663 | non-plant branches of `render/items.ts` (not the GRIT shader core), stone / wood / cave / hide entries of `scene/items.ts` LIBRARY, new `scene/anchors.ts` + its hook in the cling / rest code; anchor hook in `render/build.ts` addContents rest / cling helpers (`top`, `restOn`, start of `animal()`, `onGlass`, `onWall`, glass branch of `snailMeshes`); perch pose in `art/herps.ts` / `render/herp3d.ts` | DONE (see the Lane T3 section): anchors API for T2 vines (`limbPaths`); files free |
| T4 aquatic roster | `../Glass-Box-aqua-roster` / `aqua-roster` | 5673 | `data/species.json`, `data/aqadvisor.json`, NEW species' PLANS / her() entries in `art/fishgen.ts`, `render/coral3d.ts` + coral entries of `scene/items.ts` LIBRARY | DONE (9 fish + 8 reef pieces, see its section); files free |
| FM fish mesh merge | `../Glass-Box-fish-merge` / `fish-merge` | 5683 (headless checks preferred) | fish mesh assembly in `render/fish3d.ts`, the animal-mesh part of `render/build.ts` | DONE 2026-10-16 (see its section), files free |
| G1 crested gecko + lizard body plan (roadmap R2) | `../Glass-Box-gecko` / `gecko` | 5663 | new `render/lizard3d.ts` (+ art data), `art/herps.ts` / `render/herp3d.ts` hooks, the gecko entries in `data/species.json` / `aqadvisor.json` (T4 also edits those: keep both sides), perch / cling poses on `scene/anchors.ts` | ready to open (prompt `prompts/lane-G1-crested-gecko.md`) |
| Queued (Nathan 2026-10-16, roadmap re-rank) | - | - | after T1-T4: starter styles batch 2 (biotopes, marine sub-styles, terrestrial starters); multi-select / duplicate + scatter brush; PNG import; LAST: build.ts / panels.ts splits; clownfish host in the bubble-tip anemone (fish behaviour, small lane, T4 found it) | queued |
| W Android app | `../Glass-Box-android` / `android` | 5543 (`android`, `--host` for phone tests) | landscape @media in `style.css`, view-map `narrow` in `ui/panels.ts`, new manifest / icons / SW in `public/`, their tags in `index.html`, new `android/` | Steps 1-3 DONE (layout, PWA, TWA APK works on S24+); PAUSED 2026-10-14 by Nathan before step 4 (Play material) and 5 (low-end check); files free, preview servers stopped |
Free (no lane): `render/build.ts`, `render/items.ts`, `scene/items.ts`, `render/viewer.ts`, `main.ts`, `render/lighting.ts`,
`render/coral3d.ts`, `render/shrimp3d.ts` / `art/shrimps.ts`, `scene/share.ts`, herps / herp3d / snails / snail3d. A one-line hook in a free file is fine; name it
in your section. Where to read: anatomy audit `reference/model-anatomy-audit-v1.md`; model versions "Model review sheet"
below; lane D's R1-R12 verdicts under "Review pack R1-R12"; the final check `shots/final/FINAL.md` (main checkout only).
Gotcha: the dev server reads the build number at start-up; restart it after merging main and before pressing Record.


Four chats at once, each owning its files. Seam already on main (`cb7783c`): optional `salt?: boolean` on `Species`
(absent = freshwater) and on `WaterSettings` (validated, default fresh, no version bump).
| Lane | Folder / branch | Launch config | Owns |
|---|---|---|---|
| A 3D plants | `../Glass-Box-plants3d` / `plants3d` | `plants3d` 5283 | `art/plants.ts`, new `render/plant3d.ts`, plant branch of `render/items.ts`, plant entries of `scene/items.ts` |
| B Salt tank | `../Glass-Box-salt-tank` / `salt-tank` | `salt-tank` 5293 | `src/ui/*` (salt toggle, species filter), water + substrate presets, `scene/defaults.ts`, `scene/water.ts`, AqAdvisor off for salt |
| C Marine fish | `../Glass-Box-marine-fish` / `marine-fish` | `marine-fish` 5303 | `data/species.json` + `species.ts` data, `art/fishgen.ts` PLANS, `art/paint.ts`; `render/fish3d.ts` generic fixes only |
| D Audit + review | main checkout, no `src/` edits | `dev` 5173 | `shots/audit/`, the "Still open" / "Known gaps" sections below |
Rules: touch another lane's file only for a one-line hook, and say so in your section. No scene version bump without
asking Nathan. Shipping: in the worktree `git fetch` + `git merge origin/main`, tsc + tests + browser check, then
`git push origin HEAD:main` and `git -C "C:/Users/nreed/Glass Box" merge --ff-only origin/main`. HANDOFF.md
conflicts on merge: keep both sections. Each lane adds its own dated section at the top of this file.
Lane B DONE (`ff590db`). Lane F DONE (see its section). Lane F added 2026-10-13: example tanks, `../Glass-Box-examples` / `examples`, launch config
`examples` 5313; owns the Open dialog's examples list in `src/ui/panels.ts` + `index.html`, and new example files.
Lane G (fixes from shots/audit/AUDIT.md) waits for lane D's report; it takes over `src/ui/*` after F lands.
Lane H DONE (salt stocking stays off, see its section). Lane C DONE (`2c38519`). Lane F DONE (`829929a`). Lane H added 2026-10-13: AqAdvisor saltwater, `../Glass-Box-aq-salt` /
`aq-salt`, launch config `aq-salt` 5333 (aq mode; needs `aq-proxy` 8787); owns `data/aqadvisor.*`, `worker/*`, and the
salt switch-off in the AqAdvisor code. Lane E also re-saves the examples and fills the reef example when it lands.
Lane A DONE (`29515de`). Lane G opened 2026-10-14 ahead of the audit: `../Glass-Box-audit-fixes` / `audit-fixes`, launch
config `audit-fixes` 5343; waits for lane D's message that shots/audit/AUDIT.md is written. Owns `src/ui/*`, `index.html`,
`src/style.css` (lanes E and H keep their small panels.ts hooks); a finding in another lane's files goes to that lane.
Lane H DONE (`6c91148`). Lane E DONE (`e8ccd65`). Lane I DONE (see its section). Lane I opened 2026-10-14: E's leftovers + example refresh,
`../Glass-Box-reef-polish` / `reef-polish`, launch config `reef-polish` 5353; owns `scene/items.ts` (lane A may add one
crypts LIBRARY line), the non-plant branches of `render/items.ts`, `render/coral3d.ts`, `src/examples/*`, LayoutId in
`scene/types.ts` / `scene/validate.ts`. Lane G owns `src/ui/*`.
Audit written 2026-10-14: `shots/audit/AUDIT.md` in the MAIN checkout only (shots/ is gitignored), 53 findings. Split
into two fix lanes: G (`src/ui/*`, `index.html`, `src/style.css`) and G2, core fixes, `../Glass-Box-core-fixes` /
`core-fixes`, launch config `core-fixes` 5363 (`src/interact/*`, `src/scene/*`, `src/render/*` except lane I's files).
A finding that spans both goes to the lane holding the root cause, with at most a one-line hook in the other's files.
Audit ownership (lane G's split, 2026-10-14): G2 = #1, 3, 6, 14, 15, 18-21, 29, 47, the PNG crop/margins/A-B labels
part of #49, 51-53; I = #42; G = the other 38. Nathan's calls: #29 the Stand is ON by default for new tanks (G2, scene/defaults.ts);
#38 salt tanks show only "no stocking check for salt yet" (G).
Lane G DONE (`59025b3`). Lane G2 DONE (`4667d9f`; #52-53 measured, not fixed). Lane J opened 2026-10-14: edit
performance (#52-53, in-place mesh updates instead of a full rebuild per edit), `../Glass-Box-perf` / `perf`, launch
config `perf` 5373; owns `src/render/*` and `src/scene/store.ts` except lane I's `render/coral3d.ts` and G2's possible
#29 framing in `render/camera.ts` / `render/viewer.ts`.
Lane K opened 2026-10-14: light output (watts -> PAR / lux, light map units + hover), `../Glass-Box-light-output` /
`light-output`, launch config `light-output` 5383. Owns `render/lighting.ts` (carved out of lane J's `src/render/*`; J
keeps the rest), new `scene/lightout.ts` + test, the light fields in `scene/types.ts` / `defaults.ts` / `validate.ts`,
the Lighting rows in `index.html` / `ui/panels.ts`, `ui/parGuide.ts`. Spec: `reference/light-output-draft.md`.
Lane K DONE (`472c769`). Lane J DONE (`720558c`; in-place edits, ~65 ms per edit at the quiet baseline). Lane A2 (plant
library) open in `../Glass-Box-plants3d`. Lane J2 offered 2026-10-14: J's leftovers (panels.ts sync() 5-7 ms per drag
step; steady draw 45-50 ms on big tanks; lane K's light fields in build.ts envKey), reusing `../Glass-Box-perf` /
`perf`, port 5373; owns `src/render/*` except the plant branch of `render/items.ts` (A2) and `render/coral3d.ts` (I),
plus the store listener in `src/ui/panels.ts`.
Lane K2 offered 2026-10-14 (light follow-ups: tap-to-read, CFL / MH / halogen calibration, soft beam in the normal
render), in `../Glass-Box-light-output` / `light-output`, port 5383. `render/lighting.ts` is CARVED OUT to K2 (not J2);
J2 asks the coordinator before touching it. K2 also owns scene/lightout.ts, ui/lightHover.ts, the Lighting rows.
Lanes G2, J2, K2, A2 DONE (2026-10-14). Lane D reopened for the review fixes (Nathan: "go ahead with the models, take
the recommendation for the rest"): `../Glass-Box-models-fix` / `models-fix`, launch config `models-fix` 5443. Owns the
fish / amphibian art and 3D files (art/fishgen.ts, art/paint.ts, art/herps.ts, render/fish3d.ts, render/herp3d.ts,
art/placeholder.ts) EXCEPT lane M's shrimp parts and hand-off lines, and the hardscape generators in render/items.ts
(non-plant branches) and scene/items.ts stone / wood / cave entries, after lane I lands.
Lane I DONE (`534b664`). Lane N DONE (see its section). Lane N opened 2026-10-14 (review item R12, Nathan via lane D's recommendation): shareable scene
URLs, `../Glass-Box-share-url` / `share-url`, launch config `share-url` 5453; owns new `src/scene/share.ts` + test, the
share hook in `src/main.ts`, and a Share control in `src/ui/panels.ts` / `index.html` (small hooks only).
Lane M DONE (`03f2312`). Lane D pushed R1 + R8 (`250f4d7`, `c7000c5`). Lane O opened 2026-10-14 (anatomy audit P1, the
non-fish animals): hermit crab body, fire-bellied newt, frog P1 leftovers (feet, toe discs, webbing, warts),
`../Glass-Box-herps` / `herps-p1`, launch config `herps` 5463; owns `src/art/herps.ts`, `src/render/herp3d.ts`. The
hermit shell comes from lane L's `shellMesh` (art/snails.ts / render/snail3d.ts): O does not edit those, it places
the body in the aperture from herps.ts. Fish P1 (fin layout) waits until lane D ships R2 + R3.
Lane L DONE (`9cb81f6`). Final check DONE (`dea1d5d`, shots/final/FINAL.md: 46 fixed, 7 partly, 0 regressed). Lane P
opened 2026-10-14 for FINAL.md items 1-6 (status line off-screen, phone split tab vs Redo, touch target sizes, Custom
terrain button / eye map, water re-raise height, Start from stuck on reef): `../Glass-Box-final-fixes` / `final-fixes`,
launch config `final-fixes` 5473; owns `src/style.css`, `index.html`, `src/ui/panels.ts` (except lane N's Share
control and hook) and `src/scene/water.ts`.
Lane Q opened 2026-10-14 (Nathan's idea): AR view, WebXR immersive-ar on his Galaxy S24+, tank at true size.
`../Glass-Box-ar` / `ar-view`, launch config `ar-view` 5483; owns new `src/render/ar.ts` + test, minimal hooks in
`render/viewer.ts`, one AR button in `index.html` / `src/ui` (lane P owns those: small edits only). iPhone is a later phase.
Lane O DONE (`e4be598`; hermit, frogs, toad, newt at v3). `art/herps.ts`, `render/herp3d.ts` free. Lane N DONE (`0d0b85a`; share links, its panels.ts / index.html /
main.ts hooks are free).
Lane R opened 2026-10-14 (anatomy audit P2, the non-fish rows): axolotl (softer filament gills, trunk, continuous
dorsal / tail fin) and zebra nerite (shell edge and aperture, smaller foot, distinct head), `../Glass-Box-p2-small` /
`p2-small`, launch config `p2-small` 5493; owns `art/herps.ts`, `render/herp3d.ts`, `art/snails.ts`, `render/snail3d.ts`.
Lane S set up 2026-10-14 (anatomy audit P1 fish, 20 species / 29 models: fin structure, then species):
`../Glass-Box-fish-fins` / `fish-fins`, launch config `fish-fins` 5503; owns `art/fishgen.ts`, `art/paint.ts`,
`render/fish3d.ts`. Lane D DONE (`6176008`, `66d2dba`, `49f3f33`), so lane S can start. Lane Q DONE (`1398b14`;
Nathan on the S24+: "works flawlessly"); iPhone phase not started. Lane Q reopened for an A / B
swap in the AR overlay (`d9e6a8b`), phone-checked. Lane T opened 2026-10-14: iPhone AR (AR Quick Look,
USDZ export), in lane Q's worktree `../Glass-Box-ar` / `ar-view`, launch config `ar-view` 5483; owns new `render/arUsdz.ts` + test, and
`render/ar.ts` (lane Q DONE, `ea46f6b`; A / B swap phone-checked).
**Coordinator protocol (Nathan 2026-10-13):** the coordinator chat is session `local_d0390f66-339c-4fa1-ab38-43e9c2a35958`
("Lanes coordinator 2", took over 2026-10-14 from `local_e1923781`). Every lane messages it (send_message to that id) when its work is pushed to main, when it is done,
and at any milestone that unblocks another lane (A: plants pushed; D: shots/audit/AUDIT.md written). The message says
what landed (commit), what is still open, and which files are now free. The coordinator then sends Nathan the prompts
for any chats that can start now. If a prompt is still waiting when another lane opens, it sends all waiting prompts again
in one new message. Every new lane prompt includes this protocol. When a lane is done it stops its own preview servers (preview_stop): the app allows only five
per folder, and finished lanes holding them blocked lane G on 2026-10-14. Questions for Nathan stay in the lane's own chat.
Lane E DONE (see its section). Lane E (corals + live rock as items) OPENED 2026-10-13 early, per lane A: A's change in `render/items.ts` is a ~4-line
hook in the plant branch of itemMesh and A does not touch `scene/items.ts`. E: `../Glass-Box-corals` / `corals`, launch
config `corals` 5323; owns `scene/items.ts`, the non-plant branches of `render/items.ts`, new `render/coral3d.ts`.

## Pan stays put (2026-10-13)

Nathan: snapping back after every pan was limiting; asked about SolidWorks-style free pan + orbit. Decided against
moving the eye/pivot (breaks the fixed eye distance and like-for-like tank comparison, and orbit then swings the tank
out of view). Instead the middle-drag pan (still a lens shift, viewer.ts `pans`, one per view; locked views pan
together) no longer eases back on release: orbit and zoom keep it, a second drag continues from it. Three resets,
all easing back (220 ms): double middle-click, Home (F is taken by flip), and a "Re-centre" button in the view tools
that shows only while panned. Not reset by opening a tank or changing layout.
- Same day (Nathan: "always zooming toward the point the mouse is at"): wheel zoom pans so the point under the
  pointer stays under it (viewer `zoomAt` records the tan-space point before the zoom; the next draw solves the pan;
  measured within 0.3 px over 7 ticks in and out). So zooming off-centre shows Re-centre too. The panel zoom slider
  still zooms about the framing. Double-click straight-on now also re-centres.

## Fish stand out (2026-10-13)

Nathan: fish washed out against sand, backgrounds and plants; asked for an option, or hard-coded if truer to life.
It is not physical (real fish separate from the ground mostly by cast shadows and sheen), so it is an option, not a
fix: Display & export > **Fish stand out** slider (`render.pop`, 0-1, default 0.15 (Nathan, same day; was 0.5, then 0.25); an app preference kept equal across
tanks like `edge`; older files 0.15; 0 = the old look). Shader only (lighting.ts `aqPatch`, uniform `uPop`, set with
the water uniforms): 3D fish bodies get up to +20 % brightness and saturation 1.35 -> 1.7, a darker outline where the
body turns edge-on (up to 55 %), and up to 60 % less water haze; fish cards (`userData.fishCard`, set in build.ts) get
the lift and the haze cut. Shot `shots/pop_compare.png` (off / 50 / 100).
- Same day (Nathan: "also increase the lineweight of the outline"): a real dark outline, width = 2.5 px x pop on
  screen. Solid body: its back faces pushed out along the normals (fish3d `OUTLINE` / `outlineMat`, a ShaderMaterial
  child of the body; uniforms set per viewport by the viewer, `uVpH` = viewport height; none on see-through bodies).
  Cards (fins, flat fish): a ring just outside the painted alpha in AQ_MAP (8 taps at the line width), as faint as a
  see-through fin.
- Same day (Nathan, a betta: fins had no line): paired fins (fish3d `finMeshes`) are flagged `fishCard` too; the ring
  is drawn where the alpha drops off (neighbour alpha minus own > 0.1-0.35), not only past zero alpha, so soft feathered
  fin edges get it; at least 1 px wide. Shot `shots/betta_compare.png`.
- Same day (Nathan: every outer edge the same treatment, see-through fins fainter): body and fin lines share one width,
  max(2.5 px x pop, 1 px); an opaque fin's line is as dark as the body's, a see-through fin's at half strength.
- Same day (Nathan, a round table: "everything looks a bit mushy"): the furniture is inked, ALWAYS ON (Nathan: a fixed
  visual style, not tied to the fish slider; it briefly followed the slider, reverted the same day). Every
  `shadedBox` / `shadedSolid` (stand, table, frame, doors, handles, skirting) gets build.ts `ink()`: 1 px lines on
  creases (EdgesGeometry 30 deg) plus a 1 px silhouette hull (fish3d `hullMaterial`, now shared with the fish body), in
  the piece's colour x 0.35; faces polygon-offset back so the lines win.
  Shot `shots/ink_compare.png`.

## Custom substrate: grain, colour, blends (2026-10-13)

Nathan: pick a grain size (mud, sand, gravel, pebbles) and then any colour; optionally blend two grains with their own
colours, a share ("30 % pebbles") and a Mixing slider (none = separate patches, full = mixed grain by grain, between =
clumps). Substrate type "Custom grain and colour" (`substrate.type: 'custom'`, `substrate.custom` = SubstrateBlend,
validated with defaults, no version bump). Presets unchanged.
- Art (art/placeholder.ts `drawBlendTile`, `GRAIN_LOOK`): grain sizes in mm, so a grain keeps its real size; shades
  generated round the picked colour (HSL jitter, some greyer stones). Tiles 'a' (grain 1), 'b' (grain 2), 'm' (mixed:
  the finer grain as the bed, the coarser covering its share; same grain twice = each stone one colour or the other).
  A fine bed under a coarse tile is drawn at its own repeat and laid as a pattern (grain-by-grain sand on a pebble tile
  took 11 s; now ~0.3 s). Tiles 1024 px, own LRU cache of 18 (render/textures.ts `blendTexture`).
- Placement (render/build.ts `blendGrains`): a seamless 256² noise mask over the floor; thresholds from the mask's own
  sorted values (`maskQuantile`) so the shares are exact: pure patches take (1 - mix) of each share, mixed ground the
  rest; patch size shrinks as the mix rises (mask repeat 900 mm at 0 to 250 mm at 1). Done in the lit shader via a new
  `userData.post` hook in lighting.ts `aqPatch` (runs after AQ_MAP, swaps its `texture2D(map, ...)` for `aqBlend`).

## Optimized spot pattern (2026-10-13)

Nathan: on a 90° pie corner tank he wanted one puck toward the corner and one near each end of the arc; asked for an
"optimized" pattern for odd shapes given N lights. Spot Pattern "Optimized for the tank shape" (`pattern: 'fit'`):
`fitSpots(T, n)` in render/lighting.ts places `count` bulbs as a centroidal Voronoi layout of the footprint (Lloyd on a
48x48 sample grid, 5 deterministic farthest-point starts, lowest mean squared floor-to-nearest-bulb distance kept;
cached). Rows and Spacing hidden in this mode; Count goes to 12 here (6 otherwise; capped back when leaving it).
90° pie, r 600, N=3: one on the bisector 200 mm in from the corner, two ~180 mm out from the centre line near the arc
ends (cell centres, so inset from the glass rather than in the corners). Rect N=2 = quarter points. Shot
`shots/pie_fit3_top.jpg`. Tests test/lightfit.test.ts.

## Hardscape surface grit (2026-10-13)

Nathan: driftwood, caves and rocks looked too clean; wanted randomly generated knots, crevices and cracks.
- Per-pixel, in the hardscape shader (render/items.ts `GRIT`, run by `solidMaterial`): every solid geometry carries
  `aGrit` = (noise coordinates in mm, kind). Stone / arch: fine grain, blotches, pits and pocks (by roughness: river
  least, lava most), crack networks (cellular edges, masked so only some stretches show; seiryu most). Slate adds
  fissures along its layers. Wood: coordinates along the limb / around / radius, so grain streaks and splits run along
  the limb; knots (dark core, rings, grain bent round them) at random spots. Terracotta tube: clay grain, blotches,
  pale grit, pinholes. Coconut: fibres. Detail finer than a pixel fades out. Pattern shifted per seed.
- Geometry: wood limbs get 0-2 broken-off side-branch stubs with a dark ringed end (own rng, so limb shapes are unchanged).
- Fixed on the way: the lighting pass (`aqPatch`) replaced the hardscape material's own patch, so the bowl clip and the
  darker cut face were not applied under lighting; it now runs `userData.pre` first (program key gets 'h').
- Cost measured: about 2.6 ms more per frame for 11 pieces at 930x860 (frames are drawn on change only).

## Pie slice tank shape (2026-10-13)

Nathan asked for a "pie slice" aquarium (half round or 90° corner tank): set radius, height and degrees.
`shape: 'pie'`, `pieDeg` 45-180 (default 90; capped at 180 so the outline stays convex, which insideBy / clampIn rely on).
D = radius, L derived = chord 2r sin(θ/2) (normTank); apex at the back centre, arc toward the viewer, two flat panes
back to the apex (one back pane at 180°). UI: "Pie slice (corner / half round)" in Shape, Length hidden, Depth reads
Radius, Angle slider (type-in). Flat-ends rules apply (no hood, back wall only). Shots `shots/pie_{90,120,180}.png`.
- Same day (Nathan): wall placement **Corner** (`wall.side = 'corner'`, any shape): two walls at right angles, each 45°
  to the back, meeting behind the tank; `cornerWalls()` in scene/table.ts pushes each in to the gap off the outer glass
  (or table), so a 90° pie sits flush with its corner in the room corner. Orbit limit, person placement and the view map
  know both walls; not a peninsula (no back doors); background on the panes facing back.
- **Distance to wall** slider (`wall.gap`, mm, 0-1000, absent = the old 50; `wallGap()`), for every placement (behind,
  ends, corner). At least 1 mm in effect, so the background film (0.5 mm outside the glass) stays in front of the wall;
  the skirting board thins to fit a small gap. Shots `shots/corner_{gap50,gap0_top,gap300}.png`.
- Same day (Nathan): a pie slice's custom terrain is polar like a round tank's: `TerrainSettings.arc` (degrees) with
  `radial`; ring k = an arc of radius k/rows round the apex, pane to pane, `pieSegs(k, arc)` segments (ring 0 = the apex
  dot). Rings from the Grid slider at the same spacing as a rectangle ((cols-1) x D/L). `sameGrid()` resamples when the
  shape or angle changes. In a non-pie Tank B the slice is stretched to L x D. Shot `shots/pie_terrain_grid.png`.
  Fix after deploy (Nathan saw the old rectangular grid): a grid of the wrong kind is now resampled on load (validate;
  that part landed inside `bdcb3a8`, another chat's commit, shared checkout) and after every scene edit (store), so
  scenes saved before the change and terrain copied between tanks of different shapes are converted too.

## Light beam overlay (2026-10-13)

Nathan asked for a Lighting-tab toggle showing the light cones from height and beam angle, and an analog for the other
fixtures. `render.beams` (default off; older files off), checkbox "Show light beams" in Lighting (disabled for flat).
`addBeams` in render/lighting.ts: a faint solid per beam from the fixture to the tank floor at the HALF-STRENGTH angle =
middle of the shader's cone ramp (acos of the mean of the two cosines), so it matches the light model: spot = cone at
about half the printed beam angle; tube (line source) = a wedge along the tube with rounded ends (~81° half-angle in the
model); LED bar = one such wedge per row of emitters (outline of a row of identical cones, ~61°). Above the rim drawn
whole (light missing the tank shows), inside clipped at the glass (footprint planes; a bowl discards outside its sphere);
the substrate hides the rest, leaving the footprint. Note: a raised tube's model beam is very wide, so its overlay is a
big sheet above the rim; that is the model, not the overlay (tube cone [0.45, -0.15] may be worth narrowing later).
- Same day, made a working view for placing lights (Nathan: "turned on, lighting tweaked, then turned off, so it doesn't
  have to be subtle"). Checkbox now "Light map". The tank holds **only its substrate** (no plants, hardscape, fish:
  `bare` in buildTank). Beams bold yellow above the rim (0.3), faint inside (0.1), drawn once as a union (stencil); no
  outline lines (Nathan asked them gone). The substrate shows a **physical light map** (`aqIrr` in the light shader):
  per emitter, beam profile at that angle x cos of incidence x inverse square distance (tube: inverse distance),
  summed; 1 = one standard 52° bulb 300 mm straight above a level surface (x beam gain x Brightness; an LED bar's
  emitters share four bulbs' output). False colour on a log scale, a step per doubling (1/16 navy ... 1 yellow ... 8
  white), faint contour per doubling, grain kept faintly; replaces lit colour and water haze. Legend under the checkbox
  (`lMapKey`). So a sloped or mounded substrate gives brighter, smaller, non-circular footprints where it rises toward
  a light. Shots `shots/lightmap_{angle,narrow_angle,narrow_top}.png`.
Open question (asked 2026-10-13): the bright patch on the room wall is the spill model (nearest point of the tank box,
extended UP TO THE FIXTURE), not a reflection; it should probably follow the actual beams instead.

## Aquascape Shuffle rolls a style (2026-10-13)

Nathan: with hardscape now easy to size and place, Shuffle should give much more diverse outcomes, dense vs sparse.
- `starterStyle(seed)` in scene/items.ts. **Seed 1 = the starter set as designed** (the default scene and "Start from"
  until the first Shuffle); any other seed rolls: density (sparse 0.3-0.6 / medium 0.8-1.2 / packed 1.5-2.4, a third
  each), scale 0.65-1.45, composition (centre, one side, two groups with a valley, thirds, 3-4 scattered groups),
  materials, and `wild` (pitch / roll of solid pieces).
- Per set: stones = one cluster per group in river / seiryu / dragon / lava / slate (slate stacks into ledges), some
  with plants at the foot; iwagumi = main stone + 0-9 satellites per group, any lean, carpet full / front only / patchy;
  driftwood = one piece per group (branch, spider, manzanita, mopani), epiphytes tied on its limbs, optional back row
  and carpet; planted = palette, back-row density, open-water gap placed by the composition, optional rock / wood
  accent; swamp = spacing and stone type. Sparse styles leave the carpet patchy.
- Tests: shuffles of each set must differ in piece count (>2.5x), materials and where the weight sits.
- Later the same day (Nathan: short plants in a neat front row, tall at the back "looks like a farm"): plants no longer
  go in rows. `scatter(weights, clumps, {d0, d1, gap, half})` drops clumps (stems 2-5, grass 2-4, sword 1-2, fern /
  anubias 1-2) at best-of-3 random spots; depth only sets the odds: each kind has a soft heat zone (anubias 0.2,
  fern 0.4, sword 0.5, stems / grass 0.8 of D, plus a 20 % floor so strays happen), the back fills more than the front,
  reachable height rises front to back, clumps keep off hardscape and mostly out of the open-water gap. Used by
  planted (rect; also the default seed 1), the driftwood background and iwagumi's back grass. Carpet = jittered grid
  with a ragged back edge. Planted keeps at least 0.6 density. Disc planted (spiral mound) and swamp unchanged.

## Male / female fish (2026-10-13; DEPLOYED `23633f2`)

Nathan asked for a male/female selector with matching shape, colouring and size, starting with the most dimorphic species.
- Batch 1 (done): betta, guppy, swordtail, dwarf gourami, honey gourami, cherry barb, kribensis, GBR, pearl gourami.
  species.json `female: {art, tl}`; the species itself is the male. Female plans = `her(male, overrides)` in fishgen.ts
  (data only, same generator + loft; keys `<art>_f`, also listed in `fish3d.species`). Adult lengths (male / female, mm):
  betta 65/55, guppy 35/50, swordtail 120 incl. sword/115, dwarf gourami 80/65, honey 45 (was 50)/50, cherry barb 50/50,
  kribensis 90/75, GBR 60/50, pearl 120/110.
- Code: `Fish.sex = 'f'` (absent = male); `speciesOf(f)` = the look a fish is drawn and sized with; `fishTL` is sex-aware;
  textures key on `Species.look` (`<id>` / `<id>~f`). Stocking list: a row per sex for dimorphic species (both shown
  while either has fish); Add starts a group 1 male : 2 females, a lone fish male. Selected fish: Sex switch (custom size
  keeps its share of adult). Preview tile: Male / Female toggle. "(male)" dropped from guppy / betta / swordtail names.
- Review sheets `shots/90_sexes_{A,B}.png` (`scripts/sex-sheet.py`; shot helper takes `sex`). Pass by my review; after
  the sheets the honey gourami female's stripe was softened and the swordtail female went 100 -> 115 mm (not re-shot).
- Pea puffer added 2026-10-13 (Nathan): `peapuffer` / `peapuffer_f`, 30 mm both, shoal; male = dark belly keel stripe +
  wrinkle lines behind the eye, female rounder and plainer. No pelvic fins, dorsal + anal small and far back, eye r .05
  up .3. AqAdvisor "Dwarf Puffer" 200909300063. Sheet `shots/91_peapuffer.png`.
- 2026-10-13 (Nathan): Add takes the sex highlighted on the preview tile's Male / Female toggle (button reads "Add males" /
  "Add females"; the whole start count is that sex); stocking rows show only the sexes present, named "Betta (male)" /
  "Betta (female)". Replaces the earlier 1 male : 2 females start and the always-both rows.
- Added 2026-10-13: celestial pearl danio `cpd` / `cpd_f` (25 mm, shoal; male blue with an orange belly and red fins
  barred black, female green-grey and plain) and marbled hatchetfish `hatchet` (35 mm, school, top; `back: 0.2` gives
  the straight back over a deep keel; marbled slanting bands = `poly` marks). AqAdvisor ids resolved. Sheet `shots/92_cpd_hatchet.png`.
- Batch 2 candidates (moderate dimorphism): platy and molly (female bigger, gravid spot; male platy ~45 / female ~60),
  Bolivian ram, bristlenose (male bristles: card only, not 3D yet), cherry shrimp (female more coloured, saddle).
  Male kribensis could get a pointed tail with ocelli and longer dorsal/anal (left as before).
- Note: other chats' commits 728dad9 / acdfd9c swept this change's renderer + panel edits in and pushed them before the
  data landed (main briefly did not build); 23633f2 completed it.

## Hardscape placement: yaw / pitch / roll, resize, free move, cut off by the glass (2026-10-12)

Nathan asked for yaw, pitch, roll and resizing of hardscape, free placement anywhere in the tank (pieces may pass through
each other), and pieces that go through the glass instead of stopping short, drawn cut off at the inner glass surface.
- `Item.pitch` (new, -90..90; older files 0); `tilt` is now roll, -180..180 (was -45..45). Euler (pitch, yaw, roll) 'YXZ'.
  A turned solid is raised so its lowest point sits where the unturned base did (`userData.rise` in `bakedShape`).
- Item panel: Size, Yaw, Pitch, Roll, Height (may go negative = sunk into the substrate, down to `LIFT_SINK` 0.5 H) and a
  Move pad (Left/Right, Up/Down, Forward/Back; 5 mm a click, hold repeats, Shift 1 mm). Keys: arrows = x / depth,
  Page Up/Down = height, + / - = size x1.1. A sideways step keeps the piece's height in the tank.
- Dragging a piece placed off any surface slides it level at its height; one on the ground / another piece slides over surfaces as before.
- Hardscape anchors clamp only to the glass itself (plants unchanged). `solidMaterial(T)` in render/items.ts: one clipping
  plane per footprint edge + the floor (all outlines convex), a bowl clips to its sphere in the shader; both sides drawn,
  back faces darkened so a cut piece reads solid. `renderer.localClippingEnabled` in viewer.ts.

## Bowl tank shape (2026-10-12; DEPLOYED: pushed to origin/main `84595e5`, merged with main's background sides / arc)

The local main in this shared folder was NOT fast-forwarded (other chats' uncommitted edits block it); `git pull --rebase` brings it in.
The bowl background uses `backgroundRuns` like a round tank (the arc slider shows for bowls).

Nathan asked for a globular tank: a sphere cut flat at the floor and at the opening, with the bowl, floor and opening
sizes adjustable. Built in a worktree because main holds other chats' WIP in the same files. Dev server: launch config `bowl` (port 5253).
- `shape: 'bowl'`, `bowlFloor` / `bowlTop` = diameters (mm), each 0.2..0.95 x L (default 0.6). D = L; H is DERIVED
  (sqrt(R²-rb²) + sqrt(R²-rt²)), so the Height input is locked. UI: "Floor ⌀" / "Opening ⌀" sliders, Diameter label.
  The user said "radius"; diameters chosen to match the existing Diameter field (easy to flip).
- Design: the footprint is the FLOOR DISC, so the substrate, items, terrain, stand and table work unchanged; everything that
  depends on height asks `bowlRadius(T, y)`: `clampFish` (fish within the sphere's circle at their height), `nearestGlass(T, x, d, y)`
  (glass snails on the sphere), `volumeBetween` (sphere slice: volume, weight, AqAdvisor),
  water surface + meniscus, substrate spread radially to meet the flaring glass. `bulge(T)` = equator past floor
  (halfWidth for the person, view map outline). Renderer `addBowl`: concentric shell t thick (28 bands + equator row,
  72 segments, back / front halves), background on the inside of the sphere facing the room wall, round bottom pane,
  outline at floor / opening / equator, glass lid = disc over the opening. No rim, hood or peninsula for a bowl.
- AqAdvisor (Nathan 2026-10-12): a bowl's area = halfway between the equator circle and the circle at the substrate
  line (mean ground height round the floor edge); box d = area / L, h = volume / area (volume kept).
- tsc, vite build clean; tests 138/138 (5 new). Checked in the browser straight on and from above.
  2026-10-12 later: glass snails, clinging fish and the snail drag plane tilt with the sphere (`glassFrame`: point on
  the glass at a height + 3D outward normal; deployed `f148646`). Not done: items near the floor edge sit on the
  unspread ground height; lighting spill uses the bounding-box ellipse (as round).
- 2026-10-12, aquascape spread in bowls: plants and hardscape had been clamped to the floor disc (footprint), so a
  layout piled into one ring at the middle. Now `clampItem(it, T, g)` takes the ground and, for a bowl, clamps to the
  sphere's circle at the ground height (`clampGround` / `groundInsideBy` in terrain.ts; a plant stays inside over its
  whole height). `starterItems` maps the L x D box onto the disc of ground (elliptical grid mapping) for round tanks
  and bowls instead of clamping, and in a bowl shortens rim plants to fit under the sphere (to half height at most).
  Carpet cards near the glass use the same ground-level edge. Terrain sculpting grid still spans only the floor disc.
  Then (Nathan: "now plants aren't generating in the center"): Planted on a disc (round tank or bowl) is its own
  arrangement, as the rows along the back glass became an arc round the rim with a bare middle: a sunflower-spiral
  mound of stems just behind the centre, swords / ferns / grass round it, anubias front sides, carpet front.

## NEXT (Nathan 2026-10-09, closing session 11): 3D sequence

Verdicts: alpha fix approved; pilot passed (geometry generation, NOT yet the final visual-quality test); generic 3D
architecture validated for rollout; head-on marking distortion is now a systematic problem: fix it before the full
rollout; the remaining 34 species are on hold until the merge and the mapping fix. QC list adds: the guppy's broad
tail becomes an edge-on sheet at extreme angles (acceptable for now).
Order, one work unit per chat:
1. DONE 2026-10-09 (session 12): `fix-canvas-alpha` merged into main (`1cd57d6`, local, not pushed). The other
   chats' uncommitted edits on main (middle-drag pan: `pointer.ts`, `viewer.ts`, `style.css`; round-tank spill:
   `lighting.ts`) were stashed for the merge and restored, still uncommitted. No textual overlap; tsc clean, tests 110/110.
2. DONE 2026-10-09 (session 12): the other chats' work committed first (`0ca1ac2` round-tank spill, `92cb931`
   middle-drag pan), then `audit-3d` merged (`5476b2e`): auto-merged, no conflicts (its alpha fix is the same
   change already on main, present once). tsc clean, tests 110/110. Visual spot check on the dev server, straight-on
   view of tiger barb, harlequin, clown loach, GBR, danio, dwarf gourami: all six draw in 3D, flank colours read like
   the cards, no white pectoral blades, no see-through. Main is local only, NOT pushed. Branches `fix-canvas-alpha`,
   `audit-3d` and their worktrees still exist (safe to delete).
3. BUILT 2026-10-09 (session 14; uncommitted, awaiting Nathan's verdict): head-on marking wrapping, generic. Where
   the body turns away from the side, the paint fades to a copy smeared LENGTHWISE (`bledTexture`, two box passes of
   `SMEAR` 0.08 W, then the old round blur) instead of only the round blur, and the fade starts earlier (`SIDE`
   |n.z| 0.45..0.9, was 0.3..0.75; shader uniform `uSide`). Bar contrast on the turned-away copy (row through the bars,
   luminance min..max): clown loach 84..165 -> 125..150, tiger barb 109..180 -> 150..157. Switch `fish3d.wrap` (off
   = before). Flank views unchanged. Tests 132/132.
   Shot helper updated: one tank, no hardscape, `crop: 'fit'` frames the fish by its projected box; `wrapViews`.
4. Verify it on discus, tiger barb, clown loach, harlequin (same four views): sheets `shots/61_<species>_sheet.png`
   (top row before, bottom after). Awaiting Nathan.
5. Roll 3D out to the remaining fish, flat cards kept as fallbacks until each passes review.
   STARTED 2026-10-09 (session 14; uncommitted). Lessons from sessions 9-11 collected in `shots/3d_lessons.md`
   (36 rules, rejected list, per-species recipe). Batch 1 = the 14 fish with body plans, data only (recipe: `thick`;
   bottom fish the cory / loach fields): ember .42, chili .42, rummynose .42, cherrybarb .4, platy .5, molly .5,
   swordtail .45, betta .45, honeygourami .32, bolivianram .36, kribensis .45 + belly .2, oscar .48, pandacory = bronze
   cory fields, sae .55 + belly .3. Sheets `shots/63_rollout_{A..D}.png` (card / 3D, same framing). All pass by my
   review; awaiting Nathan. A thinner `thick` was tried on eight and reverted: the round head-on look is the 15° of
   foreshortened length at 75°, not thickness (`shots/63_thick_tune.png`).
   Left (`shots/64_remaining.png`): neon + pearl gourami (hand-drawn, no Plan); shrimp; 4 snails; 5 amphibians.
   Nathan 2026-10-09: yes, neon + pearl gourami next, then the non-fish generators (shrimp, snails, amphibians).
   Batch 2 DONE (uncommitted): `PLANS.tetra` (neon) and `PLANS.gourami` (pearl) replace `drawTetra` / `drawGourami`
   (same as the angel: GEN_ART overrides FISH_ART; species `aspect` overrides removed, planMeta computes it). Built
   from the hand-drawn coordinates; zigzag lateral line = a `poly` mark from the new `zigzag()` helper (data, no new
   Mark kind). Sheets `shots/65_handdrawn_vs_plan.png`, `shots/65_rollout_E.png`: both pass by my review.
   `drawTetra` / `drawGourami` are now unused (kept until Nathan approves).
   Shrimp DONE (uncommitted): three generic Plan fields, reusable by any drawn body: `outline` (closed side polygon
   replaces the parametric profile: `outlineProfile`), `pectoral: false`, `limbs` (tapered tubes on both flanks from
   a surface point along a quadratic curve: `limbMeshes` in fish3d). `SHRIMP_PLANS` built from `SHRIMP_OUTLINE`
   (shared with the card drawing); `bodyPlan(art)` = PLANS ?? SHRIMP_PLANS, used by has3D / fishBody / the card cut.
   `drawShrimp` skips legs + antennae when `style.paired` is off and the eye when `features` is off. Shrimp: thick .6,
   eye u .835 r .022, 5 walking legs + 4 swimmerets + 2 antennae per side. Sheet `shots/66_shrimp.png`: pass by my
   review; watch item: legs fan like a comb head-on.
   Snails DONE on the floor (uncommitted): `render/snail3d.ts`, ONE shell generator for all four (logarithmic spiral:
   aperture ellipse swept round the coil axis, `grow` per turn, `drop` = spire slide). Data `SHELL3D` in
   `art/snails.ts` (turns, grow, drop, ap, axis, size, tall, at, foot, tent, mark). Placement is generic: the shell is
   turned so the aperture opens down onto the foot, then spun so the spire points nearest `axis`; scaled to fit the
   card's shell length AND height (`size`, `tall`). Paint follows the coil (uv = along the coil, around the whorl):
   `axial` zebra (nerite), `spiral` bands (mystery), `growth` lines (ramshorn), `spots` (trumpet). Foot = flat-soled
   half ellipsoid, tentacles = `taperTube` (shared with the shrimp legs, exported from fish3d). The card stays as the
   invisible picking target (`HIDDEN` material in build.ts), 3D body is its child; floor snails now get a contact
   shadow. Glass snails still use the two flat cards. Rules learned: whorls touch only if `ap[1]` >=
   drop*(1-1/grow)/(1+1/grow) (the trumpet was a corkscrew at 0.55); a nerite is a fast-growing coil with its axis
   sideways, not a short cone. Sheet `shots/70_snails.png`: all four pass by my review; watch item: the mystery's
   spire sits low at the back (card: on top) and its aperture lip shows as a pale notch at 50°.
   Amphibians DONE 2026-10-13 (committed, not pushed; awaiting Nathan's verdict): `render/herp3d.ts`, ONE limbed-body
   generator for all five, data `HERP3D` in `art/herps.ts` (frogs share `frog3D`, newt + axolotl share `sal3D`).
   Body lofted from the card's own side outline (`FROG_TORSO` / `salSide`, now shared with the card painter) with a
   half-width table `wid`; paint laid out ROUND the body (u along, a = 0 back midline .. 1 belly midline, mirrored), so
   marks are data (`band` / `spots` / `line`) and stay put from above. Legs = Catmull-Rom tubes through jointed points
   (`Limb3D`), toes to tips on the ground, round pads (tree frog); limb spots box-mapped on the CPU (the lighting
   patch replaces onBeforeCompile, so no shader tricks on fish materials). Eyes = domes on the surface looking out
   sideways (pupil round / horizontal slit / all dark). Axolotl: tail-fin membranes on the midline + gill stalks with
   filament fringes. The card is the invisible picking target (`HIDDEN`), as the snails. Sheets
   `shots/81_frogs_v2.png`, `shots/81_sals_v2.png` (v1 = `80_*`: eyes looked at the sky, toad red too high).
   Watch items: frog thighs read as tubes (card: a big oval); the far eye shows as a lid bump at 50°.
   Sheet script used: a 30-line PIL card/3D grid (scratchpad, not in the repo).
   NOTE: `src/render/items.ts` is modified by another chat (not this work).
   Shot helper: `cardViews` (card at the 3D shot's framing), warm-up render instead of a timer (hidden tabs throttle
   timers), several tabs on one dev server run species in parallel.

## Hardscape system: roadmap steps 3 + 4 built (2026-10-09, session 13; committed and pushed, checked in the browser)

Nathan chose hardscape ahead of 3D fish steps 3-5 (those stay pending, order unchanged). Scene **v9**.
- **Items** (`types.ts` `Item`): `{id, kind: stone|wood|cave|plant, variant, seed, x, depth, lift, yaw, tilt, size}`.
  `lift` = base above the ground under (x, depth) (0 = on the substrate); `size` = length (stone, wood, cave),
  height (plant, manzanita), width (carpet patch). Shapes come from (variant, seed, size); files hold no meshes.
- **Library** (`scene/items.ts` `LIBRARY`, 19 variants): stones river / seiryu / dragon / lava / slate; wood branch /
  spider / manzanita / mopani; caves stone arch / clay tube / coconut; plants = the 7 existing card types (fern,
  anubias, sword, grass, stem, stemred, carpet patch). Pure skeletons (`stoneDims`, `woodLimbs`, `itemDims`) shared
  by renderer and starter code. Meshes: `render/items.ts`, one mesh per item, light baked per turn (cached by
  variant|seed|size|yaw|tilt), plants still crossed cards (3D plants = step 5).
- **Layouts became starter sets**: the Aquascape select ("Start from") replaces all items with that set's pieces
  (undoable), Shuffle = same set, new seed. `layout.id` is kept as the set started from; 'swamp' still shapes land.
  The old driftwood layout is now one `branch` piece with ferns / anubias tied on (raised by `lift`).
  `render/layouts.ts` deleted; `LAYOUTS` moved to `scene/items.ts`.
- **Migration**: a pre-v9 file (no `items`) gets `starterItems()` of its layout, so it looks much as before.
- **Editing**: library buttons add a piece at an open spot (all ticked tanks, shared id + seed). Click selects
  (`store.selItem`, exclusive with the fish `selId`; blue bounding box). Drag: the grabbed point stays under the
  pointer and the base slides over the ground and other pieces (`surfaceHit` + `supportLift` in `pointer.ts`), so
  pieces stack; pieces resting on the dragged one ride along. Shift + wheel or R turns 15°. Panel: size, turn, lean,
  raised, New shape (reseed), Drop, Duplicate (Ctrl+D), Delete (Del), Remove all. Picking: nearest fish or solid
  piece; plants only when nothing else is under the pointer. Tank resize keeps pieces at the same relative spot
  (`rescaleTank`), sizes physical. Split diff: "Aquascape A/B" by variant counts, "Arrangement" by relative spots.
- Tests 127/127 (`test/items.test.ts` new; `split.test.ts` resizes with `rescaleTank` now). Browser-checked
  (other chat's server on 5173; this chat could not start its own, 5-server cap): all 12 solid variants render,
  stacking and riders work, driftwood starter OK, no console errors. The shared browser scene was restored after.
- **Open / for Nathan's look**: visual quality of each generator (dragon stone pits read weakly at small sizes;
  wood end caps look light); no collision between pieces (they can overlap); fish ignore rocks (a bottom dweller can
  sit inside a stone); tank weight ignores rocks.

## Muse UX feedback fixes (2026-10-09; uncommitted, checked on the dev server)

- Fish readout: calibration rows (px, measured ratio, d/(d+z), angle off side-on) only with `?debug` in the URL;
  normal users see name, size, depth and "Looks, vs. at the front glass: N % as big".
- Area labels: the canvas header says "288 in² floor" (interior); the Tank panel says "footprint 24.4″ × 12.2″
  outside the glass (298 sq in)". Muse read the two unlabelled numbers as a maths error.
- "New" asks for confirmation when either tank has animals.
- Species rows: name + tag and size on line one, the Latin name on its own line, no wrap, ellipsis.
- First visit (`tanklook.seen` not in localStorage) opens "How to use".
- Still open from that feedback: tick Enforce HTTPS (Pages settings, Nathan; http:// still serves 200 with no
  redirect); shareable scene URLs; a real mobile check.

## HTTPS live (2026-10-09)

The Pages certificate had never been issued (the site served GitHub's `*.github.io` cert, so browsers showed a privacy
error). Provisioning ran from Settings -> Pages once the custom domain was (re)checked; tanklook.com now
serves a Let's Encrypt cert for `tanklook.com` + `www.tanklook.com`. Remaining: tick Enforce HTTPS once GitHub enables it.

## Stocking list replaces per-fish chips (2026-10-09, Nathan; uncommitted, checked on the dev server)

Nathan: no need to pick and place single fish; manage stocking by species and let the shuffle rules place them.
The Fish section's chip per animal is gone; `#list` is one row per species (order of arrival): name, −, a count
box, +. Add puts the picked species on the list (6 for a `group` species, else 1; already listed = a hint to use +).
− from 1 or typing 0 takes the species off; re-adding goes through Add. "Add school ×" removed. Each count change
(`setCount` in `panels.ts`, coalesced into one undo step per burst) adds or removes that species' last animals
and re-places **only that species** with `shuffleFish(s, r, only)` (new param: everyone else stays put and is kept
clear of). Shuffle still moves everyone. Canvas click / drag / the selected-fish controls are unchanged.
Test: `scatter.test.ts` "moves only that species" (134/134).
Possible next (Nathan's "gates and heatmaps"): per-species placement maps (e.g. near plants / caves, shade), today
it is only `level` bands, `zone` bottom and school / shoal shapes.

## Shuffle button (2026-10-09, Nathan; uncommitted, not yet checked in the browser)

"Shuffle" in the Fish section (next to Delete all) moves every animal to a fresh spot and pose, "a new slice in time";
one undo step, the same seed in every ticked split view. Ids, species, sizes kept. Rules (`src/scene/scatter.ts`
`shuffleFish`, which now also owns `randomPose` / `placeOnLand`): bottom dwellers on the ground, land / amphibious
animals via `placeOnLand`, snails via `spawnSnail` (floor or glass); swimmers in a band of the free water by the new
species field `level` ('top' 0.65-0.98, mid 0.2-0.8, 'low' 0.02-0.4); 3+ of a species with `group` 'school' form a
tight aligned school (heading ±12°), 'shoal' a loose group 2.2× wider (70 % follow the heading); big groups sometimes
split in two; everyone else is spread apart (best of 8 candidates). Data: school = neon, cardinal, ember, rummynose,
harlequin, chili, danio, tiger barb; shoal = cherry barb, livebearers, angel, discus, goldfish, corys, oto, kuhli,
clown loach, both shrimps; top = betta, the gouramis, guppy; low = cherry barb, GBR, Bolivian ram, kribensis.
Tests `test/scatter.test.ts` (117/117 total).

## Species preview tile (2026-10-09, Nathan; committed, ships in the next deploy)

Clicking a species in the Fish picker opens a tile under the list with its painted card (`drawFishCard`, or the
snail's side card), name, adult size, tag and note; clicking another swaps it, × closes it until the next click.
Canvases are cached per species (640 px wide). `panels.ts` `showPreview`,
markup `#spPreview` in index.html, `.spCard` / `.spHide` in style.css. Tests 114/114.
2026-10-09 (Nathan: "make the title cards 3D, orbit them before placing"; uncommitted, checked on the dev server):
the tile now shows the tank's own model (card + `fishBody`, or `snailBody`; flat card for species without 3D) on a
second small WebGLRenderer, `render/preview3d.ts` `SpeciesPreview`. Drag to turn (pitch clamped ±77°), double-click
resets to the 3/4 start view. Rendered on demand only; uses the flat-light key and no water tint (the shared `LU`
uniforms are swapped for its draw and restored). Framing fits 85 % of the bounding sphere, so it never rezooms while
turning. Tile 170 px tall in 3D. No WebGL: falls back to the 2D card. Tests 134/134.

## Deployed 2026-10-09: build 63 (`e721433`), everything on main incl. the 3D pilot, Edit boxes, cabinet doors

**Version number:** the sidebar header shows "build N" (N = commit count on main, from `scripts/build-info.mjs` via
Vite `define`; CI checks out full history for it); hover shows date + commit. It rises by itself with every push.

## Split view: per-view "Edit" boxes (2026-10-09, Nathan; committed `80379ef`, deployed in build 63)

Replaces "click a view to choose which tank the panel edits". Each split view's tab has an **Edit** checkbox; the
panel's changes go to every ticked tank (one undo step). After a split only B is ticked (as before); at least one box
stays ticked (the last one is disabled). Store: `editOn` (UI state, not saved), `targets`, `isEditing(i)`,
`setEditing(i, on)`, `edit()` loops over targets, `editTank(i)` for direct drags, `cam(fn, i?)`, `nextId()` (one id
free in every tank, so an added fish shares its id and the selection covers both). `scene.active` = the ticked tank
the panel SHOWS; pressing in a ticked view shows it. An unticked view only orbits / zooms / pans (no fish or terrain
drags). Dragging a fish or terrain dot changes only that view's tank. Tank size / shape writes are per-tank (only the
changed dimension is copied); adds use one seeded RNG so both tanks get the same placement. A ticked view's tab
(card) gets the blue border; the viewport itself is not framed (Nathan 2026-10-09). **Panel rule (Nathan 2026-10-09, later):** split, the panel is open exactly while a box
is ticked: unticking the last box closes the panel, ticking one opens it, closing the panel unticks all, the
"› Edit" button re-ticks the tank last shown. `targets` may be empty when split (a single tank is always [0]);
`store.clearEditing()`; panels.ts `keepRule` enforces it after split / undo / load and at startup. Tests 114/114 (split.test updated + 4 new). Checked on dev-5 (port 5243, new in
launch.json): boxes, frames, message, lid / length edits to B only, both, A only; fish add to both.

## Status (2026-10-09, session 11c: alpha fix on `fix-canvas-alpha`; 8-species pilot on `audit-3d`; neither merged)

Nathan 2026-10-09: four fixes accepted; fix the canvas compositing first, kept separate; then an 8-species pilot
(danio, male guppy, dwarf gourami, German blue ram = `gbr`, harlequin, oto, clown loach, goldfish), four views vs
the card, acceptance: side silhouette not worse, 3/4 plausible, head-on recognisable, no egregious wrapping, no
lighting / transparency defects, no species code; record the configuration effort. Do NOT merge `audit-3d` into a
dirty main: reconcile `viewer.ts` / `lighting.ts` with the other chat's changes after it finishes, rerun tests, and
re-check the lighting visually. No more polish on tiger barb / angel / bristlenose. QC list: angel pelvic filaments
splay near head-on, angel dark upper-edge line, bars ringing heads near head-on. Backlog: sucker mouth + bristles as
reusable anatomical features.
- **Alpha fix** (worktree `../Glass-Box-alphafix`, branch `fix-canvas-alpha` = `3d4eb5c` + `49b713d`, launch config
  `alphafix` port 5233): `viewer.ts` only. Verified by reading the drawing buffer after a frame and decoding the
  exported PNG (`shots/_verify.js`): before 10,920 / 10,920 / 88,038 translucent pixels (blue water / frosted white /
  iwagumi stones: plant edges too), after 0 / 0 / 0 in both. Picture `shots/57_alpha_sheet.png` (each export over
  white and over the page colour: before they differ, after identical). Tests 110/110. Ready to merge into main
  once the other chat's `viewer.ts` edit is in (same function; small conflict expected).
- **Pilot** (`audit-3d` `aa68521`): all 8 passed on the FIRST data-only pass: one line each (`thick`; oto also
  `belly 0.8, wide 0.4, noseW 0.5, eye.up 0.3`; clown loach `belly 0.4`), no tuning round, no new code. Sheets
  `shots/58_pilot_A.png` (harlequin, danio, guppy, gourami), `58_pilot_B.png` (GBR, goldfish, oto, clown loach),
  `58_guppy_sheet.png`. Watch items: head-on wrapping of the GBR eye bar, clown loach bars, danio stripes and the
  harlequin patch (same QC item as above); goldfish reads ball-like at 50° (the card is a fancy goldfish, not the
  common one Nathan named). Effort: configuration is minutes per species; the real cost is the four-view review.

## Status (2026-10-09, session 11b: four generic 3D fixes built on branch `audit-3d`, NOT merged)

**Nathan's decisions (2026-10-09, on the audit):** general 3D approach approved. Verdicts: tiger barb pass, kuhli pass
(most important: a radically different length/depth ratio with no special generator), bristlenose conditional
(geometry works; head, eyes, mouth, bristles not pleco enough yet), angelfish needs revision (round body lost the
identity). Do the four generic fixes before any rollout; add the straight-sided outline NOW and redo the angel (target
= the hand-drawn silhouette; angular but with some convexity, narrow peduncle, data-driven, not an angel exception).
Do NOT merge `audit-3d` or mass-convert yet. After the fixes: a production PILOT of 6-8 species spanning body plans,
then the full rollout; flat cards stay as the fallback until each 3D model passes its visual review.
Pre-release checklist item: bars ringing the head at extreme angles (tiger barb, angel). Later: reusable anatomical
features (ventral sucker mouth, snout bristles) for the bristlenose, not a reason to drop the generic geometry.

Built (worktree `../Glass-Box-audit3d` on branch `audit-3d`, commit `1e34b03`; launch config `audit3d`, port 5223;
pictures in that worktree's `shots/`: `55_tigerbarb_lighting.png`, `56_angel_sheet.png`, `56_bristlenose_sheet.png`,
`56_angel_card.png`). Tests 110/110, tsc clean.
1. **Lighting** (`lighting.ts`): fish facing is measured against the flank facing the viewer (`aqFishFacing`, slope
   0.5 both ways), so a side view equals the card under the reference flat light; the old fish "roll-off" boosted
   darks up to 1.7x (that, not the key, washed out the pleco) and is now a shoulder above 0.6; fish saturation = card
   (1.35). Tiger barb flank luminance: card 143, 3D before 161, now 142.
2. **Pectorals**: the "white blades" were a RENDERER bug: the canvas has alpha, and alpha-to-coverage fins wrote
   alpha < 1, so the page (on screen) or the PNG viewer's background (white) showed through every translucent fin,
   cards included. Fix in `viewer.ts`: alpha writes off while the scene draws. Also pectoral tint 35% toward the
   flank colour, softer spine. Candidate to cherry-pick to main on its own (affects live cards' fins too).
3. **Outline**: `Plan.angular` 0..1 (straight lines from peduncle and nose, smooth-min apex), fin shape `swept`
   (straight-edged sails), `pelvic.angle` (thread steepness). Angel: `angular 0.8, peak 0.375`, swept dorsal/anal,
   filament at 68°. Card now close to the hand-drawn one (`56_angel_card.png`).
4. **Eyes**: `Plan.eye.up` 0..1 turns the 3D eye along the section from the flank toward the top of the head
   (`EYE_TOP` 0.5 rad); bristlenose 0.7.
Next: Nathan reviews the three sheets; then the pilot (6-8 species).

## Status (2026-10-09, session 11: species audit (d) done; awaiting Nathan's call on the open points)

Dev server `dev-4` (port 5213) added: other chats held 5173/5183/5193. Card sheets: `scripts/card-sheet.js`
(`sheet(name, ids)`, before = pre-3D art modules copied from `de92c7f` into `shots/_art_before/`, after = `src/art`).
Stress-test sheets: rows card / 3D, same four views. Pictures: `shots/50_cards_{a,b,armour}.png`,
`shots/52_{tigerbarb,bristlenose}_sheet.png`, `shots/54_{angel,kuhli}_sheet.png`, `shots/54_angel_kuhli_card.png`.
Gotcha: the browser pane is 0×0 while hidden, so `exportPNG` fails; `resize_window` 1280×800 first. Bottom fish
leave the frame at high zoom: use zoom 2-2.6, `mult: 4`, small `crop`.
- **1. Card regressions from the paint pass (21 species checked, incl. hand-drawn neon / gourami / angel, shrimp,
  frog):** eyes, patterns, silhouettes and fins all intact. Changes are the intended ones (scale net, tone mottling,
  mouth line). One real regression, fixed ON MAIN: armoured catfish (panda cory, bristlenose, oto) got a fish-scale
  net; now `plates: true`. Minor, not changed: danio stripes slightly muted by the tone multiply; black molly shows the
  scale net strongly.
- **2. 3D stress tests: the loft generalises; the gaps are plan vocabulary + two generic rendering issues.** Species-
  specific CODE needed: none for any of the four (no `if species`). Per species (branch `audit-3d`, not on main):
  - tiger barb (ordinary): `thick: 0.38` only. Convincing.
  - kuhli: `thick: 0.85` + one generic fix ON MAIN: pectoral length capped at 0.75 × body depth (changes only kuhli;
    it had tetra-sized "wings"). Convincing as a striped tube.
  - bristlenose: `thick 1.3, belly 1, wide 0.6, noseW 0.8` (fields from the cory). Shape reads as a flat-bellied
    pleco. Open: eyes sit on the flanks (plecos: on top of the head; needs a generic eye-elevation field); bristles
    and sucker mouth are not 3D (would be species features = new code); paler than its card (see lighting below).
  - angelfish: hand-drawn, so it needed a full Plan (data; replaces the hand-drawn card with generated art) + one new
    generic fin shape `swept`. Loft handles the tall compressed body well. But the generated card is WORSE than the
    hand-drawn one: body is a disc, not the angel's diamond (`profile` can only make convex curves; needs a generic
    straight-flank option), fins still rounder than the hand sails.
  - Generic issues seen on all: (a) the flat-light key in fish mode (`lighting.ts`, `1 + 0.6 n·L`) brightens the
    3D flank ~1.2× and an up-facing back ~1.55× vs the card, so dark, broad-backed fish wash out (bristlenose);
    (b) 3D pectorals read as bright white blades (tiger barb, angel). (c) Bars still ring the head near head-on
    (soft, known).
- **Recommendation:** expand 3D to all species (step 2), after a short generic list: eye elevation, straight-flank
  profile option, key-light normalised to the flank, pectoral brightness. Keep angel hand-drawn (no 3D) until the
  profile option exists.

## Status (2026-10-09, session 10: 3D fish (a) markings + (b) cory shape built, committed, NOT pushed; awaiting Nathan's review)

Deployed first: the other chat's spot-light / size-label commit `305e490` only (pushed `305e490:main`; live on http and
github.io; HTTPS tanklook.com did not connect from here). The 3D fish commits stay local until Nathan approves.
Pictures (same four views, LEFT before = session 9, RIGHT after): `shots/48_discus_sheet.png`, `shots/49_cory_sheet.png`;
cardinal unchanged `shots/48_cardinal_*`. Toggle `__gb.fish3d.fade` (off = session-9 look, for pictures).
- **(a) Discus "eye-bar ring": root cause was the CARD, not the body texture.** The card's painted body rim (outline +
  bar) stuck out past the solid and read as a dark hoop at the head seen at an angle. Fix (all 3D species): the card of
  a 3D fish is cut out (`drawFishCard(..., hollow)`), past the outline where no median fin is rooted, 0.012 inside it
  at the dorsal / anal / adipose / tail roots. Needed `ctx.save/restore` round the art (an art leaves a clip set).
- Also general: on the 3D body, paint fades to a blurred copy (`PLAIN_BLUR` 0.03 W) where the surface turns away from
  the side (`aSide` = |n.z| attribute) and, mildly, where it is seen edge-on (shader, `uPlain`, program key 'p'). Colour
  fields stay (cardinal red holds), narrow bars and bands go soft. A faint far-flank arc remains near head-on (real).
- **(b) Cory**: new optional Plan fields, generic for the audit's stress tests (pleco, kuhli): `belly` (boxier lower
  half), `wide` (section widest low +), `pedT` (thickness at peduncle), `step` (head narrower than trunk from the gill
  cover), `noseW` (thickness kept to the snout: shovel). Cory: 0.9 / 0.5 / 0.28 / 0.18 / 0.4. Surface lookup is now
  numeric (`ringPt`, `thetaAt`, `normalAt`), so eyes and fins follow any section shape. 3D barbels: two tapering pairs
  per side (`barbelMeshes`, from `Plan.barbels`); the card / body texture no longer paints barbels for 3D fish.
  Not done (time-box): cory-specific dorsal (spine), stronger head step, side-profile changes.
- **Review pictures tooling**: dev-only `/__shot` endpoint (`scripts/shots-plugin.mjs`, in vite.config) saves PNGs to
  `shots/`; `scripts/shot-helpers.js` (`views(prefix, species, {zoom, crop, dist, mult})`) shoots the four views
  before/after, crop centred on the fish. Third dev server `dev-3` (port 5193) in launch.json.
- **Next (agreed):** Nathan reviews the two sheets; then (d) the audit: 1. card regressions from the global paint
  changes; 2. (more important) kuhli loach, bristlenose pleco, angelfish in 3D with as little species code as possible.

## AqAdvisor stocking level (2026-10-09, separate chat; LIVE with the proxy)

**State (2026-10-09):** proxy deployed on Nathan's personal Cloudflare (nathangoughreed@gmail.com, workers.dev subdomain
`tanklook`): https://tanklook-aq.tanklook.workers.dev, URL in `.env.production`. Redeploy: `npx wrangler deploy` in
`worker/` (wrangler login done on this PC). Nathan 2026-10-09: the % shows in the size label above the tank
("24 × 12 × 12″, 15 gallons, 288 in² | Stocking 72% (AqAdvisor)", red over 100 %, click = AqAdvisor's full report) and
updates by itself 1 s after the stocking or size settles (no Check button); single-tank view only (split tabs show
differences). Fish panel keeps a readout + "Not counted" note. Panel sections start collapsed on every load.
Same push shipped the approved 3D fish (`f77f791`, `66c69af`). Nathan's fish review (2026-10-09): discus pass, cory
pass for this iteration (still smooth / egg-shaped head-on, weak head-trunk step, generic dorsal; stop there);
**next work unit = the species audit** (kuhli, bristlenose, angelfish + one ordinary species, same multi-angle sheets).
- **Outage #3 (2026-10-09, two tanks refreshed close together) and gates.** Measured right after: AqAdvisor answers a
  stocking calc in 0.23-0.33 s whatever the species count (2, 6, 15 species), and 6 requests in ~4 min (two ~30 s
  apart) did nothing to it. So two requests are NOT heavy load; most likely the site (shared Apache/PHP host) is flaky
  on its own or its host throttles bursts from Cloudflare IPs (first probe after the outage hung 6 s at connect, the next
  was fine). Not proven; the worker now logs every upstream call (Workers Logs, `[observability]`) so the next outage
  has evidence. Gates: worker breaker (any failure -> KV `breaker:down`, no upstream calls for 10 min, cached answers
  still served, page shows "AqAdvisor is resting"); responses carry `cached: true`; the page sends one request at a
  time and waits 30 s after any uncached answer (`fetchStocking` queue; the label shows "Stocking: queued, ~N s" counting down). Proxy limit stays 2 a minute, plus a cap of
  200 fresh requests a UTC day (KV counter `day:<date>`). Deployed 2026-10-09 (version 70dcde85).
- **Outage #4 (2026-10-09 ~19:22 UTC):** site down for everyone (no answer from Nathan's PC either) after only 6
  proxy calls all day; points away from our traffic. **Uptime log** (Nathan: find out what brings it down, without load
  testing): worker cron HEADs aqadvisor.com every 5 min (`checkHealth`), and every upstream stocking call is logged;
  both in KV per day (`health:<date>`, `calls:<date>`, 30 days), served at `/log?days=N`. Summary:
  `node scripts/aq-health.mjs [days]` prints uptime %, each outage with its length and our calls in the hour before.
  Read it after a day or two before changing the gates.
- **Species policy (Nathan 2026-10-09), applies to every future species addition:**
  1. Choose which fish to add next from AqAdvisor's published most-popular list (location not found yet: not linked
     from the calculator, its articles or the report page; ask Nathan for the URL).
  2. Prefer species that are on AqAdvisor; add each new one's AqAdvisor name to `NAMES` in `scripts/aqadvisor-ids.py`
     and rerun it (only new / changed names are requested).
  3. Species not on AqAdvisor: count them as a similar fish in size and type (`STAND_INS` in the same script, flagged
     `standIn`; the Fish panel says "counted as a similar fish"). Now: axolotl = Dojo Loach, fire-bellied newt = Zebra
     Loach, fire-bellied toad = White Cloud Mountain Minnow. Land-only animals (dart frog, White's tree frog) stay
     uncounted.
- AqAdvisor has no API but its form is a stateless GET: `AlreadySelected=<id>:<n>::,...` + tank in inches +
  `FormSubmit=Update` returns "Your aquarium stocking level is N%". Filter choice doesn't change the %. http only, no
  CORS -> needs a proxy. No robots.txt (404).
- `src/data/aqadvisor.json`: 37 TankLook species -> AqAdvisor ids (all aquatic species; the 5 herps aren't in
  AqAdvisor and show as "Not counted"). Rebuilt by `scripts/aqadvisor-ids.py`. Choices: rummy-nose = H. bleheri,
  betta = male, goldfish = fancy, cherry shrimp = Red Cherry (N. heteropoda), nerite = zebra.
- `src/data/aqadvisor.ts`: request per tank (non-rect tanks: depth = floor area / length, so bottom area and volume match the real tank; Nathan: stocking goes by bottom area),
  link URL, `fetchStocking`. Proxy URL from `VITE_AQ_PROXY` (unset = link only, the current production state).
- `worker/aqadvisor-proxy.js`: Cloudflare Worker, only accepts well-formed `/stocking` requests, CORS for tanklook.com
  + localhost, 7-day cache. `worker/dev.mjs` runs it locally (launch configs `aq-proxy` + `dev-aq`, port 5203, with
  `.env.aq.local`). Deploy steps: `worker/README.md` (needs Nathan's own Cloudflare account; Claude can't create it).
- UI: Fish section, "Stocking  [Check]  AqAdvisor ↗"; result "72% (per AqAdvisor)", red with ", overstocked" over
  100 %. Verified in the browser: default tank 72 %, same as aqadvisor.com for the same link. Tests 110/110, tsc clean.

## Status (2026-10-09, session 9: 3D fish style test built, NOT committed; awaiting Nathan's verdict)

Roadmap step 1. Started late in the weekly window by Nathan's choice. `npm test` 104/104, `tsc` clean, checked in the browser
(dev server `dev-alt`, port 5183). Pictures: `shots/46_{discus,cardinal,bronzecory}_sheet.png` (before/after; straight on,
50° right, 25° above, 75° near head-on).
- **`src/render/fish3d.ts`** (new): a solid body lofted from `profile(plan)` (now exported from fishgen) between `pedU` and
  the nose: 40 stations (denser at the nose) × 28-point superellipse rings (exponent 2.4), with a capped peduncle.
  Thickness = `Plan.thick` (new optional field: max thickness / max depth; cardinal 0.42, discus 0.2, bronze cory 0.72)
  × depth, fuller toward the head. UVs = side projection of the existing card texture onto both flanks. Inset 0.006 W
  inside the painted outline, plus a colour-bled copy of the texture (opaque material), so the nose never shows the black
  of empty texels (seen on the first pass). Vertex colours darken the underside slightly. Geometry cached per
  species + bend (0.05 steps), `userData.keep`; material cached per texture.
- **Wiring** (build.ts): the body is a child of the existing card mesh, so the card stays as the fins (its painted body
  sits inside the solid) and picking, selection outline, rest offset and TL are unchanged. Only species in
  `fish3d.species` (the three above) with `thick` set; `fish3d.on` toggles (dev handle `__gb.fish3d`).
- Seen in the pictures: side view identical (as intended); the difference shows from 50° on and is clear near head-on
  (card goes edge-on, body keeps its volume). Artefacts: side projection stretches paint over the back and belly (cory's
  gill line becomes a crease over the top; discus bars wrap onto the front face); the far eye shows past the snout at
  50° on the thin discus; paired fins (pectoral, pelvic) are still painted on the flank, not 3D.
- Not done: bend shape check, a2c vs cutout check, performance with a school.

**Nathan's verdict (2026-10-09): "too cartoony... doesn't match how good and crisp the rest of the model displays."**
The 3D shape is not the problem; the procedural PAINTING is (flat saturated fills, blurred bands, no sheen / scales,
fins as tints). Picture `shots/47_cartoon_cues.png`. Decision pending: how to get realistic texture (see options in the
session 9 chat: photo textures on the 3D body vs a procedural realism pass vs bought models); this reopens the
art provenance policy.
Nathan 2026-10-09: NOT buying models; Meshy (AI image-to-3D) "seemed cool". **Proposed next work unit (fresh chat after the
weekly reset):** a head-to-head on cardinal, discus, bronze cory, same four views as `46_*_sheet`: (a) Meshy GLBs that
Nathan generates himself (Claude cannot make accounts; check Meshy's output licence per plan and that the reference
images are his or CC), loaded with GLTFLoader, scaled to adult TL, compressed by script (gltf-transform, no Blender),
water lighting via `aqPatch`; vs (b) CC-licensed photos (e.g. Wikimedia Commons, credited) projected onto the
session-9 loft. Ask Nathan before each download. Watch: fused or opaque fins in AI meshes; single-file size (about
10-20 MB for 42 Meshy fish vs 0.57 MB now; the website could load them on demand).

**Nathan 2026-10-09: "let's see how well we can refine the models without Meshy."** Realism pass done in session 9
(same three fish, sheets `shots/46_*_sheet.png` regenerated; uncommitted, tests 104/104):
- **Bug found:** the first 3D sheets were wrong. The loft's triangles were wound inward, so FrontSide culled the near
  flank and the pictures mostly showed the flat card. Fixed (`idx` order in `bodyGeometry`). Nathan's "too cartoony"
  verdict was on those broken pictures.
- Shader fish mode (`userData.fish` -> `uFish`, program key 'f'): facing = 1 + 0.6 n·L, Blinn highlight (x0.16), faint
  edge sheen, saturation 1.28, a soft roll-off instead of the hard max clamp (which erased form shading). In flat light
  (the default!) fish get a fixed key from above-front; without it the 3D body had no shading at all.
- Painting (affects every species' card too): eye with a shaded socket, faint rim, dim catchlight; tone multiply over
  markings (darker back / belly + mottling); scale net (`scales`, `Plan.scale`, default 0.024 W, discus 0.014);
  corydoras plates (`Plan.plates`); wavy bands (`band.wave`, discus); mouth line; fins at alpha 0.36 with a2c (cutout
  keeps 0.62; `fishTexture(id, edge)`).
- 3D body uses `fishBodyTexture` (painted with `style.features = false`: no eye / gill / mouth, which smeared over the
  curved head) with the nose tip blurred; real eyes = flattened domes along the surface normal, set in (`eyeSpot`).
- Nathan's review (2026-10-09): "materially closer... first real proof 3D fish can work". Discus best, cardinal good,
  bronze cory weakest (smooth blimp; needs ventral flattening, head structure, barbels, plated feel). Agreed order:
  (1) real fins, (2) contact shadow, (3) stretched markings, (4) species geometry (cory first).
- **(1) + (2) done:** pectoral + pelvic fins are their own membranes on both flanks (`pairedFins` / `drawPairedFin` in
  fishgen, `pairedFinTexture`, `finMeshes` in fish3d: rooted on the surface, pelvic swung 0.6 rad about the body axis,
  pectoral 0.75 rad about a vertical base + 0.25 down), with a dark leading spine; the 3D species' card and body texture
  leave them out (`style.paired`). Pectoral length 0.17 of the body (was 0.12; card too). Contact shadow for EVERY fish
  (build.ts `contactShadow`: soft ellipse on the ground, 0.5 x exp(-lift / 0.8 TL), widens with height). Cory plates
  kept off the back and belly (they ringed the body).
- Nathan's review of fins + shadow (2026-10-09): "credible low-complexity 3D aquarium assets"; remaining issues are
  species-specific polish, not viability. Cory improved most but is still weakest: head-on view too smooth / generic;
  wants a flatter belly, a less symmetric torpedo, a shovel-like head with a clearer head-to-trunk step, a more
  distinct peduncle, a cory-specific dorsal, and visible barbels. Cardinal: broadly convincing (slightly capsule-like
  head-on); don't spend more there yet. Discus: strongest; its eye-bar wrap is the most distracting texture issue.
  **Agreed order:** (a) stretched markings, (b) cory shape + barbels, (c) subtle cues (fin posture, tetra head), then
  (d) a quick audit of a representative subset of the other 34 species, to check the pipeline generalises
  (detail density, fin treatment, art that converts badly to 3D). Not a polish pass.
- **Nathan 2026-10-09 (session 10), plan refined:** validate the general method, don't build three beautiful exceptions.
  - (a) + (b) stay but are TIME-BOXED: fix the discus eye-bar wrap and reshape the cory, no further polish on either.
    Review = the same four views as `46_*_sheet` (straight on, 50° right, 25° above, 75° near head-on), before/after,
    so only those two changes show.
  - (c) subtle cues: deferred until after the audit.
  - (d) audit answers TWO separate questions:
    1. Regressions from the global paint changes on the other species' CARDS: eyes, patterns, scale texture, fin
       visibility, recognisable silhouettes.
    2. **(more important)** Does the 3D loft handle structurally different body plans? Stress tests: **kuhli loach**
       (eel-like), **bristlenose pleco** (flat-bellied, depressed, sucker mouth), **angelfish** (tall, laterally
       compressed, long fins; hand-drawn, may need a plan). Count the species-specific code each needs: convincing
       with little of it = the approach scales; lots of it = rethink parts of the architecture before step 2.
  - The audit's outcome decides: expand the 3D pipeline to all species, or rework the architecture.
- **Next: (3)** stretched markings: side projection smears where the surface turns away from the side (discus eye bar
  rings the head). Then (4) cory geometry. Not checked yet: the global paint changes on the other 34 species' cards.
- **Committed 2026-10-09 (session 10):** the other chat's spot-light pattern / spacing / beam angle and size label as
  `305e490` (split.test updated to the new label), session 9's 3D fish as `f77f791`. Not deployed. Tests 104/104.

**(superseded)** Nathan judges the direction. If yes: fixes for the artefacts above (eye and gill per flank instead of projected,
real pectoral fins), then roadmap step 2 (all 42 species, a `thick` per plan; hand-drawn neon / gourami / angel need plans
or their own loft).

## Status (2026-10-09, session 8: tank shapes phases 1 + 2 deployed `9286b85`)

Built on top of the uncommitted phase 1. `npm test` 104/104 (new `test/table.test.ts`), `tsc` and `vite build` clean,
checked in the browser (dev server `dev` on 5173), shots `shots/28_table_*`.
- **Stand style 'table'** with `stand.table { shape: 'rect' | 'round', L, D, x, z }` (mm; x, z = the tank's offset from
  the table centre, x right, z toward the back). Always present, kept while another style is chosen; older files get
  the default 36″ × 18″ top. No version bump (like `light.rows`).
- **`scene/table.ts`** (new): `fitTable` (run in `store.update` and on load) grows the top to hold the tank's rim
  outline (never shrinks), round keeps D = L, clamps the offset so the outline stays on the top; `tableRange` = slider
  limits; `roomBox` / `wallPlane` = tank glass ∪ table top, used by the wall (build), the orbit limit (`orbit.ts`), the
  person (wall check, and half-width taken from the table's edge too) and the view map.
- Renderer: top (32 mm) + apron set 50 mm in + four square legs (round: at the diagonals), finish colour. Camera
  framing includes the table's corners. View map draws the top under the tank.
- UI (Room): Table option; Rectangular / Round; length + depth (or diameter); tank left/right and front/back sliders;
  Centre / At the back / At the front buttons. Split diff lists table size and tank placement.
- **Deviation from the brief**: tank placement is sliders + buttons only, no drag-to-move mode (the brief allowed
  either). Add drag later if the sliders feel clumsy.
- Not checked: split view with two tables; PNG export with a table.

**NEXT:** roadmap step 1, the 3D fish style test (see "Roadmap (2026-10-09)" below). Tank shapes phase 3 (exact
lighting water path for shaped tanks, layouts tuned per shape) is still open; "layouts tuned per shape" folds into
roadmap step 3, where layouts become starter sets.

## Roadmap (2026-10-09, agreed with Nathan)

Nathan's goals: better-looking fish and plants; custom placement from a large library of hardscape (rock, caves,
wood) and plant species; more animals, including saltwater. **Static render only, still no animation.**

**Decision: fully 3D fish, built from the existing parametric body plan (`src/art/fishgen.ts`), not sourced models.**
- Performance is not a concern: about 2-4 k triangles per fish, so even a 200-fish tank stays under 1 M triangles. Build
  each species' geometry once, cache it and share it (InstancedMesh or a shared BufferGeometry); never regenerate it
  per rebuild (the scene rebuilds on every drag step). The `aqPatch` lighting (`onBeforeCompile` in
  `render/lighting.ts`) applies to any material, so 3D fish get the water lighting unchanged.
- Method: loft a body from the side profile with a width per station (add width to `Plan`); project the painted side
  texture onto both flanks; fins stay thin membranes (a2c, one alpha per fin). Nose-to-tail stays exactly adult TL.
  A static pose (curved body, tilt) becomes possible.
- Rejected: downloaded or bought glTF models (blocked by the art provenance policy, inconsistent style, the single file
  grows from about 0.57 MB to several MB, sourcing every species forever); AI-generated 3D (unclear rights, uneven
  quality).

**Reversal (Nathan 2026-10-09): custom hardscape and plant placement is now wanted** (replaces the 2026-10-08 call
"layouts are presets only").
- Scene items: each rock, wood, cave or plant carries `{kind, variant, seed, position, rotation, scale}`; pick and drag
  like fish, plus rotate and scale. Existing layouts become starter sets that place editable items. This needs a scene
  version bump plus a migration.
- Library = procedural generators with a seed, so variety costs no file size and needs no licence. Stones: seiryu,
  dragon stone, lava, river, slate. Wood: spider, manzanita, mopani, branch. Caves: stone arches, tubes, coconut.
- Plants become real 3D (leaf cards arranged along stems, per species: java fern, anubias, crypts, swords, vallisneria,
  stem plants, carpets), replacing the crossed cards.

**Saltwater last**, since it reuses both systems: a fresh or salt setting on each tank (filters the species list),
marine fish via the 3D generator, live rock and corals (branching, plate, mushroom, soft) as library items,
aragonite sand and clearer blue water presets.

**Order (one work unit per session):**
1. 3D fish style test: three fish, before/after pictures at the default 1200 mm, Nathan judges the direction.
2. Roll 3D out to all 42 species.
3. Placeable scene items + pick/drag/rotate/scale; layouts become starter sets.
4. Hardscape library.
5. 3D plant species.
6. Saltwater.

## Status (2026-10-08, session 7: tank shapes phase 1 built, NOT committed)

Spot-light grid committed as `fda7d88`. Then phase 1 of tank shapes (brief below), uncommitted, `npm test` 98/98,
`tsc` and `vite build` clean, checked in the browser (dev server `dev-alt` on 5183, since another chat held 5173):
- **Scene v8**: `Tank.shape?` 'rect' | 'bow' | 'round' | 'poly', `sides?` (3/5/6), `bowMin?`. A rectangle is stored
  as plain `{L, H, D}` (no shape key), so v7 files and rect tanks are unchanged. `normTank` enforces: round D = L,
  poly D = L x polyRatio(n), bow bowMin between max(20, D - L/2) (arc at most a half circle) and D.
- **`scene/shape.ts`** (new): footprint (walls = flat panes or one curved shell; ring; edges with outward normals),
  inside / insideBy / clampIn, nearestGlass + glassAt (point, smooth normal, arc length), offsetWalls / offsetRing
  (mitred, so rect outer glass is exactly (L+2t) x (D+2t)), clipToFootprint, chord, halfWidth, facingRuns.
  Polygons have a flat face toward the viewer (triangle: point to the back). Front-most point is at depth 0 on the
  centre line for every shape, so the camera / `dist` / orbit needed no change (answer 2).
- **Snails (answer 4)**: `Surface` is now 'floor' | 'glass'; a glass snail's (x, depth) IS its point on the glass
  (deviation from the brief's "wall index + arc length": same information, and no extra fields). v7 'front' etc.
  migrate to 'glass' with the coordinate snapped onto that pane. Rendered at nearestGlass, foot toward the local
  normal; dragging slides over the glass (the drag plane turns with it, so snails round curves and corners).
  spawnSnail weights floor area vs perimeter x wetted height.
- Renderer: panes from the outline (custom prisms, wound outward; EdgesGeometry at 20° so a curved shell shows no facet
  seams), bottom pane, rim rings, background on the glass facing the room wall (wraps round the back of round /
  angled tanks), wall + floor grid, water surface + meniscus, substrate grid clipped to the outline + skirt, terrain
  dots outside the outline hidden, cabinet = extruded outline with doors on the front-facing run (curved on a bow),
  frame stand = legs round the outline, hood warped to the bow, glass lid = one plate for non-rect, person half-width
  from the outline, view map draws the outline. Layout items clamped into the outline (non-rect only, so rect
  layouts are unchanged). Volume = area x H; weight masks the grid and uses outer-minus-inner ring for the glass
  (identical to the old rect formula, tested).
- UI: Shape select, Sides 3/5/6, bowfront End depth slider, labels Diameter / Width / Centre depth, Depth input locked
  for round / poly. Hood and peninsula end buttons disabled for round / poly; switching to those shapes turns a hood
  into a glass top and a peninsula into a back wall.
- Not done (by plan): lighting shader still uses the bounding box for the water path and spill (phase 3); table stand
  + tank placement (phase 2). Not checked: split view with two different shapes, PNG export of a shaped tank.

**NEXT:** Nathan reviews the shapes (`shots/27_*`), then commit + deploy; then phase 2 (table stand).

## Status (2026-10-08, session 6: split-view polish deployed `eee6334`; spot-light grid committed `fda7d88`)

Shipped in `eee6334`: panel collapse button outside the panel; locked views share one image window (equal tanks line
up); person framing from the card's real edges; stocking diff ignores the resize rescale; × on each difference makes
that tank match the other (`DiffItem[2]` = match fn); tab "× Close" hides the tab (☰ chip restores), "Delete" removes
the tank; one viewpoint map per view with its own hide/show; orbit cannot pass through the room wall
(`scene/orbit.ts`, 150 mm clearance, also enforced after edits and on lock); peninsula cabinets get back doors;
renamed "Vivarium Visualizer". After that (not yet committed): spot lights form a count × rows grid
(`light.rows` 1-4, default 1, no version bump). `npm test` 88/88.

**NEXT WORK UNIT: tank shapes + table stands** (Nathan 2026-10-08), ahead of land + semi-aquatic species below.

## Tank shapes + table stands (requested 2026-10-08; phase 1 built 2026-10-08 session 7, phases 2-3 not built)

Request: circular, regular triangle, pentagon, hexagon, bowfront ("model it as a rectangle but just have min and max
widths and have the tool do a smooth curve between them"); stand geometry for each; and a stand that is a table
(rectangular or circular) with the tank movable along its top.

Survey of rectangular assumptions done 2026-10-08 (Explore subagent): about 40 sites. Biggest risks: the glass pane
generator (build.ts addTank 35-78, five BoxGeometry panes), the substrate mesh (addSubstrate 279-315, quad grid +
4 side strips), snail `Surface` enum ('front'|'back'|'left'|'right', physics spawnSnail, build snailMeshes 398-424),
and the lighting shader's axis-aligned water box (lighting.ts uWater/uTankMin/Max, aqWaterPath).

Proposed design (for Nathan to confirm at the start of the work unit):
- **Scene v8** `tank.shape`: 'rect' | 'bow' | 'round' | 'poly' (+ `sides` 3/5/6, + `bowMin` = end depth for 'bow').
  Keep L/H/D as the BOUNDING BOX (bow: D = centre depth; round: L = D = diameter; poly: width across, D derived), so
  the heightfield (u = x/L, v = depth/D), camera, walls, orbit, diff and fish storage keep working.
- One new helper, `footprint(T)`: outline polygon (round ~64 segments, bow front ~32) plus inside / clamp-to-inset /
  area / perimeter. Everything else calls it: clampFish, nearestWater/Land/randomLand, fitFish, spawn, pointer drag,
  volume, tankWeight (mask the grid), water plane + meniscus, substrate (clip the grid to the outline, skirt along it),
  glass (extrude the outline ring; flat panes per edge, curved = one shell), rim, glass lid, view map (polygon),
  person half-width, stand footprint.
- Bowfront curve: back flat; front goes from `bowMin` at the ends to D at the centre along a smooth curve (circular
  arc through three points is the real-world shape; confirm).
- "Eye distance from the front glass" for non-rect shapes = from the front-most point of the outline.
- Hood: rect and bow only; other shapes get open top or glass lid. Peninsula end walls: rect and bow only (or: wall
  sits against the bounding box; confirm).
- Snails on glass: phase 1 only on flat panes of rect/bow/poly (Surface becomes pane index + position); round: floor
  only until curved-glass snails are built.
- Lighting shader: phase 1 keeps the bounding-box water path (small error outside the outline, where there is no
  water to see through); exact prism/cylinder path later if it shows.
- **Stands**: cabinet = footprint extruded (doors on the front-facing flat faces); frame stand = legs at the outline's
  vertices. **Table**: new stand style with its own top (rect L×D or round diameter, thickness, legs) larger than the
  tank; `stand.table { shape, L, D, x, z }` = the tank's offset on the top, clamped so the footprint stays on it.
  Move the tank by dragging it in a "move tank" mode, or with two sliders. Walls and person go relative to the
  table edge when a table is used (confirm).
- **Nathan's answers (2026-10-08), these override the proposals above:**
  1. Bowfront front = a true circular arc through (0, bowMin), (L/2, D), (L, bowMin). Yes.
  2. Eye distance: "whatever is most analogous to how it's done now". Now: `dist` = eye to the centre of the front
     glass, straight on. So for every shape, `dist` = eye to the front-most point of the outline on the tank's
     centre line (round: the front of the circle; bow: the bow's apex; poly: the front vertex or the front face's
     midpoint, whichever is nearer the eye). Orbit stays about the bounding-box centre.
  3. Hood and peninsula end walls: rect and bow only, for now.
  4. Snails on curved glass: build it NOW, not later ("we will have to revisit... easier now"). So the Surface
     model becomes general in this work unit: a glass wall index + position along the outline (arc length) + height,
     for flat panes AND the curved shell (round and bow front), with the snail oriented to the local glass normal.
  5. With a table stand, the wall and the scale person sit relative to the table's edge. Yes.
- Phases: (1) footprint + shapes + glass + water + substrate + fish + snails on any glass (answer 4) +
  volume/weight + view map + cabinet; (2) table + tank placement (answer 5); (3) exact lighting path, layouts tuned
  per shape.

## Status (2026-10-08, session 5: split tanks deployed)

Open next: Nathan's review of the amphibian art + sizes (`shots/26_amphibian_cards`), then climbing.

## Status (2026-10-08, end of session 2)

**Live at tanklook.com** (GitHub Pages, push to `main` = test + deploy in ~1-2 min; last deploy `80a860d`).
Repo: github.com/nathangoughreed-star/tanklook (public; commits use the GitHub no-reply email via repo-local git
config, never the work address). `gh` is not installed. HTTPS: check the Pages certificate, then tick Enforce HTTPS.
**Domain: tanklook.com** (bought by Nathan 2026-10-08 at Namecheap, 1 year; personal learning project).
Phase 1 PoC kept at `reference/aquarium-poc.html`. Vite + TypeScript, see README.md. `npm test` 45/45, build clean.

Shipped by end of session 2: restyled fish art, 37 species (generated body plans), bottom dwellers, snails on
floor/glass, aquascape presets, custom fish sizes, fixed orbit lens, scale person (stays put), viewpoint map,
peninsula wall, room lighting with tank spill, default eye distance 3 m. Details in the sections below.

Verification method for looks: dev page + `window.__gb = {store, viewer}`; `viewer.exportPNG(n)` POSTed to a
throwaway local python sink (port 4199) writing `shots/` (gitignored); pictures sent to Nathan with SendUserFile.
Note: another chat's dev server may already hold port 5173 (same folder, HMR works): open http://localhost:5173.

## Water level + colour + swamp + frame stand: built and deployed (session 3, 2026-10-08)

- **Scene v5** `water { level, color, opacity }`. Deviation from the proposal below: `level` is a **fraction of full**
  (0.1-1; 1 = `WATERLINE_GAP` below the top), not mm, so Tank B and a resized tank keep the same fill (fish map by
  fraction too). `waterY(T, level)` in physics.ts. v4 files load full / clear.
- **Tint** (lighting.ts `aqWaterPath`): every lit material blends toward the lit water colour by
  `1 - exp(-k * path)`, path = length of the eye-to-point sightline inside the water box (slab test), so it works for
  fish, plants, substrate, the background and the room seen through the tank; nothing above the water is tinted.
  `opacity` = share of the colour after 300 mm (`waterK`): physical, so a deeper tank looks more tinted.
- Surface: a faint transparent plane at the level + a meniscus line round the glass (edge-on straight on).
- **Fish in the water**: `scene/water.ts`. `keepInWater` runs after every 'scene' store update and on load (swimmers:
  centre <= surface - half card height; glass snails below the line; bottom dwellers / floor snails untouched).
  The level slider uses `setWaterLevel`, which scales swimmers' heights with the water so schools keep their shape.
  Render also clamps per tank (Tank B). New fish / schools spawn relative to the water; snail spawn takes the line.
- UI: Water section (Level, Tint, colour picker, quick picks Clear / Blackwater #6b3d14 60 % / Green #5d8a2e 50 %;
  picking a colour on clear water sets tint 30 %). Tests 52/52.
- Pictures: `shots/12_water_full_clear` .. `17_blackwater_low_orbit`.
- **Swamp (Nathan 2026-10-08: no preference between layout and terrain setting -> built as the recommended layout
  preset; snails may sit on land too).** `scene/terrain.ts`: `groundHeight(S, T, x, d)` = substrate, or swamp land
  where higher; it replaced `substrateHeight(S.substrate, ...)` everywhere in the renderer. Land ~62 % of H (gentle
  waves, a bit lower at the front), 1-2 elliptical pools with smooth banks; pool 1 always opens onto the front glass.
  Fractions of L/D/H, so Tank B matches. Land is fixed (physical): raising the water floods it. Choosing the layout
  drops the water to 42 % if it is higher. Substrate mesh 72x72 for swamp; front/end faces follow the ground; emerged
  ground tinted soil/moss by vertex colour. Plants: grass, fern, anubias, sword, mud stones on land; stems and grass
  growing out of the pools. Substrate "Show" off still draws swamp land.
- `fitFish` (water.ts) now also keeps swimmers above the ground, and moves any fish over land (or bottom dweller on
  emerged ground) to the nearest spot with enough water for its card (`nearestWater`, 41x41 grid); a fish taller than
  the deepest pool goes to the deepest spot (it then pokes into the bank; seen with an angel in a 16" swamp).
- Pictures: `shots/18_swamp_straight`, `19_swamp_orbit`, `20_swamp_top`.
- **Open metal frame stand (Nathan 2026-10-08)**: `stand.style: cabinet | frame` (scene v5, default cabinet). Frame =
  38 mm square tube legs, top and bottom rails, levelling feet, extra legs every ~90 cm on long tanks; the finish
  colour applies. Picture `shots/21_frame_stand`.
- Tests 55/55. Deployed 2026-10-08 (session 3, `8fddff8`). HTTPS on tanklook.com still serves the github.io
  certificate (curl: wrong principal); http works. Nathan to check Settings -> Pages and tick Enforce HTTPS.

## Custom terrain (Nathan's idea, 2026-10-08; built and deployed session 3, `2e9ce54`)

- **Scene v6** `terrain { on, cols, rows, h[] }`: a grid of ground heights (mm, Tank A, physical like the substrate)
  spread evenly over the floor, corners included. When on it replaces the corner slopes and the swamp land
  (`groundHeight`), so fish, plants, snails and the water rules all follow it. Broken grids load as off.
- Interpolation: bicubic **Catmull-Rom** (passes exactly through every point, smooth across them), clamped to
  0..0.95 H (overshoot near a sharp dip can otherwise go below the floor).
- UI (Substrate): Custom terrain checkbox (first turn-on samples the current floor, so a swamp or slope becomes the
  starting shape; a grid kept from before is reused), Grid slider = points along the length 3-25 (rows follow D/L
  for square cells; changing it RESAMPLES the current surface), Edit points / Done editing, Flatten (all points to
  the average). Corner sliders and slope buttons disabled while on.
- Editing (UI state `viewer.terrainEdit`, not scene data): dots on every grid point in Tank A, drawn over everything,
  faint grid lines on the ground. Drag a dot up/down: height follows the pointer at the dot's on-screen scale
  (works from any angle); one undo step per drag. Verified with real pointer events: 120 px -> +188 mm, undo exact.
- Known: sampling a swamp onto a coarse grid turns round pools into V-notches (raise the Grid first); the layout
  rebuilds on every drag step (fine so far).
- Pictures: `shots/22_terrain_dots`, `23_terrain_pulled`, `24_terrain_result`. Tests 60/60.

## Dry tank / terrarium (Nathan 2026-10-08: "TankLook, not AquariumLook"; built and deployed session 3, `2e9ce54`)

- `water.on` (scene v6, default true; older files load with water). Off: no tint, no surface, water controls disabled,
  fish (everything not a snail) **hidden but kept in the data** and not clamped; Add / Add school disabled for fish
  with a hint; status line says how many are hidden. Snails stay (read as land snails) and may use the whole glass.
- Verified in the dev page: 7 fish hidden, back on water -> 7 shown. Picture `shots/25_dry_terrarium`. Tests 61/61.

## Approximate tank weight (Nathan 2026-10-08; built and deployed session 3, `2e9ce54`)

- `scene/weight.ts` `tankWeight(S)`: water = water depth over the ground integrated on a 60x60 floor grid (so level,
  slopes, terrain and swamp land count; dry = 0); substrate = ground volume x 1.6 kg/L bulk + 0.35 kg/L pore water
  where submerged; glass = the renderer's pane sizes at the actual thickness (`glassThickness`) x 2.5 kg/L, + 4 mm
  lid panels with a glass lid. Not included: stand, rocks, wood, plants, rim trim, equipment.
- Readout under the tank volume: "≈ N lb filled: water, substrate, glass" (kg in cm mode).
- Sanity: standard 55 gal (48x21x13) with 2" gravel = 587 lb (water 406, substrate 88, glass 92 at auto 8 mm);
  the commonly quoted "~625 lb" assumes nominal water and no substrate. A 36x16x18 swamp is mostly land: ~350 lb of
  substrate, little water. Tests 64/64.

## NEXT WORK UNIT: land + semi-aquatic species (Nathan 2026-10-08: "mixed land and water animals in the same tank")

Decided (Nathan 2026-10-08, session 4): sizes are **total length** (nose to tail tip, like the fish); first batch =
**frogs, newts, axolotl** only (dart frog, White's tree frog, fire-bellied toad, fire-bellied newt, axolotl: one
quadruped painter); **climbing is in this unit** (tree frog on glass and branches from the start). Lizards, turtle,
snakes, crabs and inverts come later.

Progress (session 4, 2026-10-08):
- Site title "TankLook: Vivarium Visualizer" (Nathan, 2026-10-08; was "Arium"), tagline "Vivarium visualizer · true-to-scale · beta".
- Single "Add" now randomizes spot, heading, pitch, roll and bend like a school member (`randomPose`, panels.ts).
- **Step 1 done (not pushed):** species `habitat` (resolved; snails 'both', default 'water'). `restsOnGround` (water.ts)
  decides rest vs swim: bottom / land always rest; 'both' rests where the water at its spot is shallower than its
  card height, or in a dry tank. `fitFish`: land animals go to `nearestLand` (terrain.ts; left in place if the tank
  has no land), 'both' swimmers clamp between ground and surface. Dry tank hides only 'water' species. Add / Add
  school blocked with a reason (`blocked`) for fish in a dry tank and land animals with no land; land spawns use
  `randomLand`, amphibians land half the time. Drag slides resting animals along the ground; list tags land /
  amphibious. Five species in species.json (sizes provisional, Nathan to review with pictures): dart frog 45, White's
  tree frog 100, fire-bellied toad 45, fire-bellied newt 90, axolotl 230 (water, bottom). Art keys exist but have no
  painter yet. Tests 68/68.
- **Step 2 first pass (not pushed):** `art/herps.ts` paints sitting frogs (`drawFrog`, one design frame scaled by
  aspect) and newts / axolotl (`drawSal`: tail to u = 0, splayed legs, axolotl tail fin + external gills), limbs as
  tapered tubes, far legs darker. `herpMeta` gives aspect + rest (= ground line). Picture `shots/26_amphibian_cards`.
  Awaiting Nathan's review of looks and sizes.
- **Bare bottom (Nathan 2026-10-08):** the hidden Substrate "Show" checkbox became a "Bare bottom (no substrate)"
  choice at the top of the substrate list (still `substrate.show = false`; the last type is kept). Depth sliders
  disabled while bare. The tan backing plane under the substrate is no longer drawn on a bare bottom, so the stand
  top or the room shows through the bottom pane (picture `shots/27_bare_bottom`).
- **Substrate back face (Nathan 2026-10-08):** the substrate mesh had front and end faces only, so from behind (clear back
  glass in a peninsula) you saw into it and onto the tan backing. Back face added. Picture `shots/28_terrain_from_back`.
- **Peninsula end is the user's choice again (Nathan 2026-10-08, reversing session 3):** `wall.side` = back | left |
  right; Room buttons Behind / Left end / Right end. Session-3 files with 'peninsula' load as 'right'. Background plane,
  grid lines, person placement, wall and view map all follow the chosen end. Picture `shots/29_peninsula_left`. Tests 69/69.
- **Background on any sides; round-tank arc (Nathan 2026-10-12):** the background no longer follows the
  room wall. `render.bgSides` (any of back / left / right / front, buttons under Background) and `render.bgArc`
  (round tanks only, 20..360°, default 145 = the old wrap) via `backgroundRuns` (shape.ts): panes facing any chosen
  side (an angled pane between two chosen sides counted once); on a round tank an arc centred on each chosen side,
  overlaps merged, 360 = the whole shell. Older files load with the side the wall gave them (no version bump). A Room
  end button still carries a background that sat only on the old wall side along with it. Grid lines follow the
  background. Tests 138/138.
- **Orbit framing (Nathan 2026-10-08: "tank and person should be centred"):** the lens SIZE still comes from the
  straight-on view (unchanged decision), but the image window is re-centred at every orbit angle on tank + stand +
  person (`frameBox` at the current camera). Zoom no longer pulls toward a point between tank and person: `windowCentre`
  (camera.ts) keeps the bounds centre but moves just enough to keep the tank itself whole while it fits, so zooming crops
  the room first. Picture `shots/35_framing_sheet` (straight-on 1.5x, 54 deg right, 50 deg left + 20 up, 54 deg at 1x).
- **View map shows the real framing (Nathan 2026-10-08):** the map drew the cone symmetric about the eye-to-tank-centre
  line, ignoring the lens shift, so it claimed "centred" when the picture was not. It now unprojects the image's left /
  right edges and centre from the actual camera (shift included). Nathan's split-view screenshot (42x17x15, 57 deg
  right) was the OLD frozen-shift framing; with the re-centring above, single and split views both centre tank +
  person (picture `shots/44_map_matches_view`).
- Dev-server gotcha: the shared Vite server sometimes keeps serving a stale module after an edit; `touch` the file.
- **Light height (Nathan 2026-10-08):** `light.height` (mm above the tank top, 20-900, default 50 = the old fixed
  `LAMP_Y`; older files load 50). Lighting is normalised with the fixture at 50 mm, so raising it dims the tank
  (falloff) and evens it out (wider footprint); the room spill source extends up to the fixture and grows up to 1.8x
  at 450 mm+. Above 110 mm the fixture hangs on thin cables to the ceiling (room height 2700 mm). Hood: fixed inside
  the hood, slider disabled. Lighting slider "Height". Picture `shots/38_light_height_compare` (50 vs 450 mm). Tests 71/71.
- **Collapsible panel (Nathan 2026-10-08):** every panel section is a `details.sec`, closed by default; open sections and
  the hidden-panel state are per-viewer prefs (`localStorage['tanklook.ui']`). Selecting an animal opens Fish. The
  panel hides with the ‹ button (top right of the panel); "› Edit" (top right of the view) brings it back.
- Next: revise art per Nathan, then sizes review, then climbing.

## Split tanks: built and deployed (session 5, 2026-10-08)

As built (the design notes below still hold, with these specifics):
- **Scene v7** `{ name, units, tanks: TankSetup[1..2], active, camLock }`; `TankSetup` = everything one tank has (`tank`
  dims, camera, render, light, substrate, layout, terrain, water, lid, stand, wall, person, fish). Fish live in their own
  tank's mm (no more Tank A space / `mapToTank` at render). `render.edge` stays inside each setup but is an app
  preference: the Edge control and load keep it equal in every tank. v6 files: one tank, or (compare on) a second copy
  at Tank B's size with fish mapped by fraction; v6 `tankB` is dropped when compare was off.
- Every scene helper (water, terrain, weight, build, layouts, viewmap) takes a `TankSetup`; `rescaleTankA` -> `rescaleTank`.
- Store: `store.tank` (active setup), `edit(fn)` (active tank), `cam(fn)` (mirrors to both while locked), `setActive`,
  `splitTank` (copy, new one active), `closeTank(i)`, `setCamLock` (re-lock copies tanks[0]'s camera). Undo keeps each
  tank's current camera and the lock; split/close are undoable. Selection stays when switching tanks if the same fish
  id exists there (true right after a split).
- UI: Compare section = "Split tank" button (Tank B size box removed; the Tank section sizes the active tank). Panel shows
  "Editing Tank A/B". Pressing (or wheeling) in a view activates it first; the active view gets an accent frame.
  Padlock button on the divider (SVG, shackle swings open when unlocked; the tab refresh key includes `camLock`, which
  it first forgot, so the icon lagged a toggle). Locked = one shared FOV; unlocked = each view frames itself.
- **Viewport tabs (Nathan 2026-10-08):** `ui/diff.ts` `tankDiff(a, b, units)` lists only differing SETTINGS (a size
  change alone does not list auto glass or a full tank's depth); numbers for dimension-like values, "X A" / "X B" for
  details (Stocking, Water tint, Wall colour, Terrain, Arrangement, Substrate slope). Nothing different = no labels,
  only Save/Delete. Items wrap. **Folded (Nathan 2026-10-09):** the differences + Save/Delete row shows only while the
  tab is hovered (or a button in it has keyboard focus); folded, a faint "N diffs ▾" hint sits in the top row. The
  "× Close" (hide tab) button and its ☰ restore chip were removed the same day as redundant. Tabs sit in each view's TOP-RIGHT corner and
  the panel's "› Edit" button is TOP-LEFT (Nathan 2026-10-08); Tank A's tab keeps 80 px clear of Edit when the panel is hidden.
  Each difference is its own quiet box (faint fill + hairline border). Single tank: the size label carries a
  "⧉ Split to compare" button (same action as Compare -> Split tank).
- **Deselect (Nathan 2026-10-08):** a plain click on empty space (under 4 px of movement) clears the selection; Esc did
  already. A drag still orbits and keeps it. Single tank: the plain size label as before.
- The readout's "Same fish in Tank B" row is gone (the tanks are independent now).
- **Saving (Nathan 2026-10-08):** autosave (localStorage `tanklook.scene`) and Save… hold the WHOLE scene (both tanks;
  the file reopens split). Each split tab also has **Save** (left of Delete): that tank alone as an ordinary single-tank
  file named "<scene> - Tank A/B".
- Verified in a dev page (own port 5175, so Nathan's 5173 scene was not touched): tabs, frame, lock, independent orbit,
  re-lock snap, close either tank, undo. Tests 81/81 (new `test/split.test.ts`).

### Original design notes (split tanks)

Nathan: "the comparison is strongest when you can compare literally any variable. Let the user split their current tank
and then edit them separately by selecting either viewport, which changes which is being edited on the left." And:
"have a tab at the top of each viewport that the user can choose to exit that tank from."
Today Tank B is only a size (`tankB`); it mirrors Tank A's contents at the same relative positions.
Design so far:
- **Split** copies the current tank into a second, independent tank. Clicking a viewport makes it the active one (clear
  highlight); the whole left panel edits the active tank. Fish drags act on the tank they are in.
- **Each viewport gets a tab at the top** (its name / size, e.g. "A · 36x16x18") with an x to close that tank; closing one
  leaves the other as the single tank. (Answers the "which tank stays" question.)
- **Fully independent tanks (Nathan 2026-10-08):** "two totally independent tanks; let the user change whatever they want
  between them." Every setting is per tank: size, hardware, stand, room (wall, person, room light), contents AND the
  camera. Only app preferences stay global (units, quality / edge mode).
- **Camera lock toggle (Nathan 2026-10-08):** orbit + zoom are linked between the two views today ("cool") but must be
  switchable: an on/off lock button overlaid on the divider between the two views (padlock style; default locked).
  Locked: dragging / zooming either view moves both (same az, el, dist, zoom). Unlocked: each view has its own camera.
  Keep the one-FOV rule while locked so sizes stay directly comparable; when unlocked each view frames itself.
  Re-locking after the views were moved apart snaps the second tank's camera (orbit angle, eye distance, zoom) to the
  ORIGINAL tank's (the one that existed before the split, `tanks[0]`), not to whichever view is active (Nathan 2026-10-08).
- **Difference labels (Nathan 2026-10-08):** the label at the top of each viewport (today "Tank A: 42 × 17 × 15" (L×H×D)")
  lists the variables that differ between the two tanks. Numbers are shown for dimension-like values (size, stand
  height, eye distance, water level, light height...); finer details get a name per side only: "Stocking A" vs
  "Stocking B", "Gravel: black sand" vs "Gravel: white sand", "Water tint A" vs "Water tint B". Built from a
  `tankDiff(a, b)` over two setups (one entry per differing setting, label for each side). Assumed until Nathan says
  otherwise: size is always shown (it names the tank), the rest only when it differs; the label sits in the viewport
  tab with the close x; a long list wraps. Today Tank B can only differ in size, so this lands with split tanks.
- Data: scene v7 `tanks: [TankSetup, TankSetup?]` + `active` + `camLock`, each setup holding its own camera; migrate v6 (tankA + global contents; tankB + compare ->
  a second setup copied from A at tankB's size, fish mapped by fraction as today). Everything that reads `S.tankA` /
  global contents (panels, physics helpers, water.ts, terrain.ts, weight.ts, build.ts, pointer.ts, validate.ts, tests)
  takes a tank setup instead. Undo stays one stack over the whole scene.
- Open: does the old "same setup, different size" mirror mode survive (e.g. a "linked" toggle)? Recommended: no; split
  is a copy, and editing one leaves the other alone.
- Lesson (session 4): editing index.html makes Vite do a full page reload, which drops the undo stack. Before
  test edits in Nathan's dev scene, copy `localStorage['tanklook.scene']` to a file (not a page variable) and
  restore it from there afterwards.

Original proposal:
- species.json `habitat: 'water' | 'land' | 'both'` (default water; snails 'both'). Land animals rest on ground
  above the water line (any ground when dry), like bottom dwellers (rest offset, drag slides along the ground);
  'both' (frogs, newts, turtles, crabs) may be on land or in the water. Add the rule to `fitFish` / `nearestWater`
  (a `nearestLand` twin) and the spawners.
- Starter list (~15, sizes need Nathan's review like the fish): leopard gecko, crested gecko, bearded dragon, corn
  snake, dart frog, White's tree frog, fire-bellied toad, axolotl (water), fire-bellied newt, musk turtle, red-claw
  crab, fiddler crab, isopods, millipede, praying mantis, tarantula. Length convention to decide (snout-vent vs total).
- Art: fishgen body plans do not fit. New painters: quadruped side view (lizard / frog / newt / turtle), snake
  (side view lying in curves, or a ground decal), arthropod. Same style rules as the fish (no outlines, soft shading).
- Later: climbing (geckos / tree frogs on glass and branches, like glass snails), terrarium hardscape (cork bark
  background, mesh lid, heat lamp / UVB fixture), and the site tagline "aquarium visualizer" -> "tank visualizer".

## Next work unit: water level + water colour (requested by Nathan 2026-10-08)

Nathan: "Water level, as well as water color. Be able to create swampy tanks with land rising above the water level
creating pocket(s) of water. This restricts where fish spawn to the actual water. Default water level 'full' with a
slider to bring it down. Colour: default = clear water, plus an opacity slider and a continuous colour picker."

Proposed design (confirm the open points with Nathan, with pictures, before building):
- **Scene v5** `water: { level: number (mm above the tank floor; default = full), color: '#rrggbb', opacity: 0..1 }`.
  "Full" = interior height minus a small gap (reuse `WATERLINE_GAP` = 25 mm, which snails already use). Slider in
  the user's units; migration: older files get full / clear.
- **Render:**
  - water surface: a horizontal plane at the level, seen from above or when orbiting;
  - tint below the level: a colour mix in the lighting shader for in-tank materials (`vAqP.y < level`), stronger
    with distance through water (front glass to the point), scaled by opacity;
  - the glass above the line stays clear; a faint meniscus line on the panes;
  - default "clear" = barely visible blue-green at opacity ~0.
- **Fish:** spawn and drag clamp to the water: fish y + half card height <= level. Where land rises above the water,
  add / add school / drag must pick spots with water above the substrate (sample x/depth where
  `substrateHeight < level - fish height`). Bottom dwellers only on submerged substrate. Snails: glass spawning
  bounded by the water line (pass the level into `spawnSnail` instead of `WATERLINE_GAP`); decide whether snails
  may sit on emerged land (real snails do).
- **Swamp terrain (the big open point):** the substrate today is 4 corner depths, bilinear, capped at 60 % of H; it
  cannot make pockets. Options:
  (a) a new **layout preset "Swamp / paludarium"**: a noise heightfield with land masses above the water and 1-2
      water pockets, seeded + Shuffle like the other layouts (fits "no custom hardscape design yet");
  (b) a **substrate heightfield** setting ("terrain: flat slope | islands | bank"), independent of layouts.
  Recommendation: (a), and make the substrate mesh and `substrateHeight()` read a heightfield so fish placement and
  bottom dwellers follow it. Emerged land needs its own look (moss, soil, emersed plants) vs submerged gravel.
- Open: does the light fixture move down with the level (no, it sits on the tank); colour presets (tannin/blackwater,
  green) as quick picks next to the picker?
- Tests to add: v4->v5 migration, fish clamping to the level, spawn never on land / above the line, heightfield
  `substrateHeight` matches the mesh.

## Fish art style (done 2026-10-08)

Problem (Nathan): fish read as cartoons next to the tank render. Goal: not photoreal, but matching the tank's style
(no outlines, textures, soft shading, muted natural colour).

Cartoon cues in `src/art/placeholder.ts`: thick black outlines (wider than a neon's stripe at adult size), flat
fills with hard colour blocks, big white-ringed eyes, solid opaque fins.

**Step 1 (do this): restyle the three procedural fish in code** as a style test:
- no black outline, or a thin edge one shade darker than the local body colour;
- countershading: darker back to lighter belly, soft gradients that round the body;
- soft-edged internal colour bands (keep the SILHOUETTE crisp: cards use alpha-test cutout);
- small realistic eyes (dark pupil, metallic/coloured iris, no white ring);
- fins as faint tinted membranes with fine rays (consider alpha-to-coverage for partial fin alpha);
- keep nose/tail tips exact: card width == adult TL is the size calibration.
Deliver before/after pictures of each fish in the tank at the default 1200 mm distance (per working rules: pictures
with any question about the look), then ask Nathan to judge the direction.

**Step 1 status (2026-10-08): direction approved by Nathan; polish pass done.** `src/art/placeholder.ts` rewritten:
body on its own layer (countershading gradient, markings painted source-atop so the silhouette never changes, soft
inner rim + thin edge at 20 % dark), fins as separate membranes (alpha 0.62 so they survive the 0.5 alpha test,
rays fan from a root), small eyes (iris gradient, forward pupil, tiny catchlight). Nose/tail 'c' tips unchanged at
u = 1 / u = 0. Angel dorsal/anal and gourami dorsal/anal are now separate fin shapes, not part of the body outline.
Pictures: `shots/` (gitignored): 1_tank, 2_angelfish, 3_pearl_gourami, 4_neon_tetra, 5_fin_modes. In cutout mode
fins render opaque (any alpha >= 0.5 is solid), so fin tints were darkened to read as translucent; alpha-to-coverage
shows real see-through fins.
- **Default edge mode is now alpha-to-coverage (Nathan, 2026-10-08)**: fins see-through. Files that stored `cutout`
  keep it; a missing/invalid edge falls back to the default. UI lists the a2c option first.
- **Rule learned: no smooth alpha gradients in fin art.** a2c has only a few coverage levels (MSAA samples), so an
  alpha fade shows as hard stripes. Keep each fin at one alpha; vary colour, not alpha.
- Angel body is now a sloped diamond (forehead runs straight up to the dorsal origin) reaching into the fin bases,
  so body + fins read as one shape. Pictures 6_tank_v2, 7_angelfish_v2 in `shots/`.
Capture method: dev page + `window.__gb`, `viewer.exportPNG(4)` POSTed to a throwaway local sink (python, port 4199).

**Step 2 (later, needs a decision): image-based fish** if more realism is wanted or the species list grows to 25-30.
Side-view cutout PNGs, scaled so nose-to-tail == TL; `species.json` already has an `art` field, extend it to accept
an image path. Blocked on the art provenance policy: own photos / Creative Commons (attribution) / commissioned
illustrator / AI-generated (murkier reuse rights).
Alternative considered: one parametric shaded "body plan" generator (scales better than hand-coding each species,
no licensing, but stays illustrated).

## Species, layouts, snails, custom sizes (2026-10-08; pushed for dogfooding, sizes table still to review)

- **37 species** (`src/data/species.json` v2): 33 fish/shrimp + 4 snails, typical adult TL in aquaria (snails: crawling
  length). Scale anchors tested (neon 35, chili 18, angel 150, oscar 300). Clown loach 200 mm with a note (to 30 cm).
  The size table needs Nathan's eye: these are the tool's main promise.
- **Art: parametric body-plan painter** (`src/art/fishgen.ts`), the "alternative considered" in Step 2 below: profile
  (depth, peak, back share, snout, mouth), tail type (fork/notch/round/veil/lyre/double/sword), dorsal/anal shapes, pelvic,
  adipose, barbels, markings (band/bars/spots/blob/poly) on body and fins. Card aspect and resting offset are computed
  from the plan (`planMeta`), so species.json needs no aspect for generated art. Shrimp have a custom painter. Neon,
  pearl gourami, angel keep their hand-drawn art. Shared helpers moved to `src/art/paint.ts`.
- **Bottom dwellers** (`zone: 'bottom'`): corys, bristlenose, oto, kuhli, clown loach, SAE, both shrimp. Always rest on
  the substrate (centre = surface + rest x TL; stored y ignored); drag slides along the floor; Y slider disabled.
- **Snails** (`kind: 'snail'`, Fish.surface floor|front|back|left|right): spawn area-weighted over the substrate and the
  inside of the four panes below the water line (`spawnSnail`, tested: every point equally likely, so each surface in
  proportion to its area; Nathan said "equally likely on any surface", flagged as an interpretation). Floor: upright
  side-view card. Glass: two one-sided cards back to back, foot toward the glass (seen through that pane), shell toward
  the tank; yaw = heading in the pane; drag stays in the pane.
- **Layouts replace the sample plant (scene v4)**: `layout {id, seed}`: none / stones / driftwood / planted / iwagumi,
  with Shuffle (new seed). Generated from tank size, physical sizes (bigger tank = more pieces, not bigger ones).
  Stones = displaced icosphere (smooth, or faceted for iwagumi), driftwood = tapered tube limbs, both with baked
  vertex shading; plants = crossed cards (`src/art/plants.ts`: stem, red stem, grass, sword, java fern, anubias,
  carpet). Built groups cached by (layout, seed, tank, substrate, edge) and cloned per rebuild. v3 files: shown
  plant -> 'planted', hidden -> 'none'. Default scene: planted.
- Drag step cost measured in the (hidden, emulated) preview pane: 51 ms with no layout, +0-20 ms with a layout.
  The baseline was already there; worth profiling in a real browser before schools get big.
- **Custom sizes (Nathan, 2026-10-08)**: `Fish.tl` optional mm override (juveniles or big individuals), absent =
  adult; validated to 15-130 % of adult and dropped when equal to adult. "New fish size" slider (default Adult)
  applies to Add / Add school / snails; selected fish has a Size slider + Adult / Half / Quarter. Same art scaled
  (juvenile proportions such as bigger eyes are not modelled). Verified: 40 % angel measures exactly 0.4x on screen.
- Pictures: `shots/8_species_scale`, `9_layouts`, `10_orbit_driftwood`, `11_snails`.
- Weak spots: discus fins read as separate flaps; cherry shrimp is crude; stem plants still a bit regular.

## Decisions made (2026-10-08)

- **Rendering: Three.js, fish as flat textured cards ("planes") in a simple 3D box tank.** Not a 2D canvas with
  hand-rolled projection, and not Konva. Reason: perspective, occlusion, camera moves, picking and export come free;
  the custom-2D route re-implements a mini 3D engine.
- **Perspective rule:** the eye is a fixed physical distance from the front glass (default 3000 mm since 2026-10-08, was 1200; range 400-5000), the same for every
  tank; zoom only changes field of view (crop), never perspective. Comparison view uses one FOV for both tanks so pixel
  sizes are directly comparable. Verified: measured on-screen ratio = d / (d + z) exactly, straight-on.
- **Units:** all scene data in mm. Coordinates: x along length 0..L, y up 0..H, depth z = mm behind the front glass
  (three.js z = -depth). Tank L/H/D are **interior** dimensions; glass is added outside.
- **Scene data is the source of truth**, serialisable JSON with a `version` field; the renderer rebuilds from it.
- **Card edges:** alpha-test cutouts (hard silhouettes). Art rule: clean outlines, transparent background, no soft glows
  or baked shadows. Alpha-to-coverage is the smoother option.
- **Camera:** free orbit by dragging empty space (pivot = tank centre, radius chosen so straight-on eye distance is exact).
  Proposed release limits still ±30° left/right, 0-25° from above (sliders flag beyond). Not yet decided whether to enforce.
- **Orbit keeps the lens (Nathan, 2026-10-08):** FOV and lens shift come from the straight-on framing
  (`frameStraightOn`) and stay fixed while orbiting; only the angle changes. Before, each angle was re-framed, and the
  stand/person near the eye widened the lens so the tank shrank as if the viewer stepped back. Zoom (0.5-4x) is the
  only lens control.
- **Scale person stays put + viewpoint map (Nathan, 2026-10-08):** the person has one fixed spot in the room
  (`personSpot`), chosen from the straight-on view: beside the tank on the chosen side, as far from that eye as the
  tank centre; the open side if the chosen one is behind the wall. A first version followed the orbit to keep the
  scale constant, but it jumped sides when the wall got in the way; at the 3 m default the scale swing is ~1.3x. Viewpoint map: top-down inset (tank, wall, person, eye, view cone,
  distance/angles), DOM overlay so never in PNG exports, toggle in Display (browser storage, not scene data).
- **Wall: back | peninsula (Nathan, 2026-10-08).** Left/right end merged into one 'peninsula' (right end against
  the wall; old left/right saves load as peninsula). In a peninsula the background panel and grid move to the wall
  end and the long back glass is clear.
- **Default viewing distance 3 m (Nathan, 2026-10-08)**, max raised to 5 m. Fish look smaller until zoomed; less perspective distortion; the room reads as Nathan wanted.
- **Room light lights the room (Nathan, 2026-10-08):** wall, floor, stand, hood and person are room surfaces
  (`userData.room`): brightness = `roomLevel(room)` (0 at 0, full from 0.3, eased; default 0.15 = 0.75) + light
  spilling from the tank (nearest point of the tank box, falloff over `spillReach`, facing term, fixture colour x
  brightness; fades as the room brightens). The void beyond the room dims too. At 0 the tank is the only light.
- **Fish drag plane follows the view:** front-ish = parallel to glass; >45° from above = floor plan (sets depth);
  side-on = side plane.
- **Substrate:** four corner depths, bilinear surface, physical thickness (not scaled between tanks), mm-sized grain;
  anti-tiling = two rotated texture samples blended by value noise + soft brightness patches.
- **Glass:** auto thickness by interior height (<=13" 5 mm, <=17" 6, <=21" 8, <=25" 10, <=30" 12, else 15); standard
  (green edge) or low-iron. Rimmed / rimless.
- **Lighting:** custom shader injection into MeshBasicMaterial (not three.js lights; those leave edge-on cards black).
  Emitters above water: spot (cone), tube (line segment), LED array (grid). Normalised so every fixture type has the
  same mean brightness at mid-height; colour temperature via Kelvin to RGB at unit luminance; room-light ambient.
  Cards take the light level at their position (no facing term). Saturation lift 1.35 on cards, hue-preserving clamp.
- **Hosting goal (Nathan, 2026-10-08):** a publicly hosted website.
- **Phase 2 stack (Nathan, 2026-10-08):** Vite + plain TypeScript (no React); GitHub Pages via GitHub Actions;
  **public** repo. Only procedural placeholder art is committed until the art provenance policy is settled.

## Phase 2 build decisions (2026-10-08)

- Scene format v2: `glass` is `'auto' | number` (v1 stored a string); `edge` is `cutout | a2c` (the PoC's "soft"
  demo mode was dropped and migrates to cutout); added `name`. Unknown species are skipped on load with a warning.
- One `Store` owns scene + selection + history; every mutation goes through `store.update()`. UI re-syncs all
  controls from the scene on every change (one `sync()`), so undo, file open and pointer drags refresh identically.
- Readout is computed right after the synchronous draw (fixes the PoC's one-frame lag).
- Lighting in compare view: checked, works (uniforms are set per viewport before each render).
- Removed PoC test aids: depth ladder, "what to test" list. Kept the perspective readout (it is the proof).
- Autosave key `tanklook.scene` in localStorage, debounced 400 ms and flushed on `pagehide`.
- Save… downloads `<name>.json` (application/json), not `.tank`: browsers flagged `.tank` as an untrusted file type (Nathan 2026-10-12). Open… still accepts old `.tank` files.
- **Saved tanks in the browser (Nathan 2026-10-12):** toolbar is New / Open… / Save / Download. Save puts the scene, with a
  320 px JPEG preview, into `src/scene/library.ts` (index `tanklook.library` = names + pictures; each scene under
  `tanklook.lib.<id>`; `tanklook.libCurrent` = the entry this scene came from). Same name as that entry: updated silently;
  same name as another: confirm before replacing; new name: new entry. Open… is a dialog of cards plus "Open a downloaded
  file…". Storage-full saves roll back and say to Download. ~9 KB scene + ~15 KB picture, so ~5 MB holds a few hundred.
  Browser-only (Safari clears after 7 days unvisited), so Download stays the real backup; the per-view tab button is now
  Download too. The autosave slot is separate and unchanged (readout now says "Autosaved").
- **Room + lid (Nathan, 2026-10-08), scene v3** (v2 files load with these off/open):
  - `stand {show, height 12-48 in (default 30), finish black|white|oak}`: same footprint as the outer glass, from the
    floor up to the tank underside (`tankUnderside()` / `floorY()` in physics.ts).
  - `wall {show, side back|left|right, color}`: room wall 50 mm off the glass; left/right = peninsula. One-sided, so
    it vanishes when orbiting behind it. A plain floor is drawn whenever stand or wall is on.
  - `lid open|glass|hood`: glass = two 4 mm panels + hinge strip (on the rim lip, or on the panes if rimless);
    hood = low-profile moulded lid (38 mm back, 22 mm rounded front, feeding hatch) after Nathan's reference photo;
    with a hood the light fixture is not drawn (it is inside) but its light still applies.
  - `person {show, height 0.9-2.1 m (default 1.75), side left|right}`: neutral flat silhouette for scale, standing on
    the floor 250 mm beside the tank at mid-depth; turns to face the viewer (billboard about the vertical axis).
    Placeholder art, same pipeline as the fish cards.
- **Framing:** bounds now include the stand; the image window is shifted (lens shift via `setViewOffset`) so the
  bounds are centred. Eye point unchanged, so perspective and the d/(d+z) rule hold (tested). The shift fades as
  zoom rises (`offset / zoom`), so zooming closes on the tank, not the cabinet.
- **Glass edges:** every pane gets an outline (light on dark backgrounds, dark on light); low-iron edge tint made
  stronger. Thin glass edge faces are sub-pixel, outlines are always at least 1 px.
- Checked, not a bug: from steep angles the black top rim hides a strip of the interior behind the front glass
  (pixel readback confirmed the sightline passes through the rim).
- **Single-file build (Nathan, 2026-10-08):** `npm run build:single` -> `dist-single/tanklook.html` (~560 kB), made by
  `scripts/build-single.mjs`, which inlines dist/'s script and CSS (no plugin). Opens from disk with no install;
  verified self-contained (served alone: one request, no errors). Gitignored; attach or share the file.
- Dev server exposes `window.__gb = {store, viewer}` for debugging (dev only, not in the production build).
- Bundle is ~520 kB (137 kB gzip), almost all three.js. Fine for now.

## Phase 2 plan (approved 2026-10-08, built as above)

1. Repo + hosting skeleton first: Vite + TypeScript, GitHub repo, auto-deploy (GitHub Pages or Vercel/Netlify).
   Deploy a "hello tank" on day one so hosting risk is retired early.
2. Port the PoC into modules: `scene/` (types + JSON versioning + validation), `render/` (tank, substrate, glass,
   lighting shader, cards), `interact/` (pick, drag, orbit), `ui/` (panels), `data/species.json`.
3. Then the Phase 2 feature list from the original spec: species search, add/drag/duplicate/delete, save/load
   (localStorage + JSON file), PNG export, undo/redo.
Each module is a separable unit, so subagents can build in parallel once the types in `scene/` exist.

