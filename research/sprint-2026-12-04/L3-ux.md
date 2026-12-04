# L3: UX, beginner accessibility, and the Discover / Guided / Sandbox decision architecture

Sprint 2026-12-04, lane L3. Read-only research. Code read at `5289def4d` (origin/main, build 4441). Nothing was run: no build, test, server or browser. Every code claim below was derived by reading and is cited `file:line`.

**The five findings that matter most**

1. The setup checklist (the approved replacement for the Guided flow) loses its state on every app render. It disappears as soon as the first rock, plant or animal is placed, and it re-folds on any store event. VERIFIED by reading, 85% confident (not executed). Section 2, V1.
2. After any door, a first-time visitor lands on an empty box with 23 unlabeled-as-next targets and no cue. Two fixes that were each recommended (land on the tank; dock the checklist in the panel header) cancel each other. VERIFIED, 95%. Section 2, V2.
3. "Three modes" is no longer the real architecture. There are 13 ways to get a tank made or changed for you, under 7 names, on 5 engines. The one that answers a beginner's actual question ("what can I build for $200 on this shelf?") is the deepest of all: rail item 7, fifth group, folded by default, titled "If it does not all fit". VERIFIED inventory; the "this hurts beginners" part is a HYPOTHESIS, 70%. Section 2, A1 and Section 5.
4. Every tank made by the "From an animal I want" door lands incomplete (filter never chosen, by construction), and the card that says so offers no fix; its primary button opens Tank settings. VERIFIED, 90%. Section 2, V4.
5. Recommended architecture: keep the Start sheet Nathan chose, and make every door end in the same loop (living tank, result card, one visible next step), plus one goal-first door that reuses the existing Suggest engine. This is cheap (routing, not engines) but depends on Suggest's output quality, which nobody has evaluated. HYPOTHESIS, 60%. Sections 5 and 7.

---

## 1 Scope and what I read

**Code (whole files unless noted):** `src/main.ts`; `src/shell/boot.tsx`, `App.tsx`, `start.tsx`, `files.tsx`, `checklist.tsx`, `result.tsx`, `discover.tsx`, `kits.tsx`, `prefs.tsx`, `constraints.tsx`, `sectionWs.tsx`, `workspace.tsx`, `lazy.tsx`, `ideasButton.tsx`, `animals.tsx` (1-280), `tank.tsx` (1-140, 378-418), `drawers.tsx` (1-120), `view.tsx` (1-80); `src/shell/logic/start.ts`, `checklist.ts`, `result.ts`, `sections.ts`, `checks.ts`, `files.ts`, `discover.ts`, `discoverLite.ts`, `fit.ts`, `settings.ts` (1-30), `workspace.ts` (1-80), `animals.ts` (30-128); `src/scene/freshScene.ts`, `defaults.ts`, `lifeSupport.ts`, `pickerKind.ts` (offeredIn), `tech.ts` (filterState); `src/ui/startScreenLogic.ts`, `projectStart.ts`, `newTank.ts`, `suggest.ts` (makeItMine), `logic/animalPicker.ts` (1-60); `src/scope.ts`; `src/examples/index.ts`; `shell.css` (dialog, rail, checklist rules). Tests read, not run: `test/nt1.test.ts`, `test/s10-discover.test.ts` (checklist parts).

**Prior research (digested by a Sonnet subagent with file:line, then spot-checked by me):** `research/design/` (start-flow, guided-sandbox-plan, guided-flow-plan, guided-setup-rev03 and its reconcile, sandbox-start-and-single-home, discovery-architecture-plan and handoff, discovery-v2-handoff, discover-redesign proposal and evaluation, quick-prefs handoff, ui2-screen-map), `research/plan-guided-start-kits.md`, `research/plan-path1-animal-first.md`, `research/feature-ideas.md`, `research/minutes-a-week.md`, `research/competitors/` (SUMMARY, dogfood-sheet, per-competitor first-run notes), `research/decisions.md`, `research/requests.md`, HANDOFF.md (EV1 section, lines 202-207). I read in full myself: `research/fable/2-first-visit-answer.md` (2026-11-25) and `research/eval-2026-11-29/1-first-visit/REPORT.md`.

**Screenshots viewed (already in the repo):** `research/screens/EV1/after-desktop-2-door-blank.jpg` (current post-door state). The subagent confirmed eight more, including `research/screens/FD/landing-desktop.jpg` (the reverted landing) and `research/fable/2-first-visit/11-discover-modes-getstarted-overlap.png`.

**Published research:** a second subagent fetched and read primary or authoritative sources; Section 5.3 lists each with what was actually read versus what was not. I cite only the READ items.

**What already exists and I do not repeat.** Two first-visit walkthroughs (Fable from 20 stills, 11-25; a live Sonnet eval, 11-29) and the EV1 lane (11-30) that acted on them. They established: the landing shows no living tank; doors used to land on a settings form; no owner door; verdict and list overpromised (since fixed by HV/EV2/EV4). Nathan reverted the FD landing on 11-27 ("I dont like this new start screen for a new tank, revert to what it was before", commit b32ebfbb; no further reason recorded), and Coordinator 27 kept the revert.

**What this document adds.** (a) Two defects introduced by the fixes themselves (V1, V2); (b) the first inventory of the generator entry points as a decision architecture, and the observation that the goal-first engine already exists but is buried; (c) a quantified reading-load, click and time model per path, with a drop-off model whose assumptions are explicit; (d) an architecture choice that respects the 11-27 revert; (e) a zero-tooling experiment plan with pass thresholds.

**No real user has ever been observed using this product.** `research/decisions.md:38` says Nathan "is the only user"; both prior walkthroughs were agents. Every statement here about what beginners do is therefore a hypothesis until Section 7's experiment E1 is run.

---

## 2 Verified defects

Classification follows the charter: reproducible by reading code or data, with file:line. None was executed, so each carries the residual risk that I misread runtime behavior; where that risk is material I say so.

### V1 The setup checklist forgets its state on every app render (HIGH)

**What the code says it should do.** "placing a piece does not take it away" (`src/shell/checklist.tsx:18`); "`started`: it was already showing, so the first piece placed does not make it vanish" (`src/shell/logic/checklist.ts:52`). The rule is `!off && (forced || started || isNewTank(T)) && !checklistOf(T).all` (`logic/checklist.ts:53`), with `isNewTank` = no items and no fish (`logic/checklist.ts:30`).

**What it does.** Since commit 7362c7928 (FD unit 2.4, 2026-11-26) the card is not in App's tree. `ChecklistDock` runs a `useLayoutEffect` with no dependency array (`checklist.tsx:41-49`): after every render it removes every `.gsslot`, creates a new `div`, and calls `render(<GetStarted/>, slot)` into it. A new root means a new component instance, so `folded` (`checklist.tsx:14`, initial `true`) and `started` (`checklist.tsx:15`, initial `isNewTank(tank)`) are re-initialised each time. `ChecklistDock` re-renders whenever `App` does, and `App` re-renders on every store event, including camera moves and selection (`App.tsx:75-81`, `setN` before the `view`/`select` early return).

**Reproduction (by reasoning).** New tank, open Animals, pill reads "0 of 5 setup steps done". Add neon tetras. The store fires, App renders, the slot is rebuilt, the new `GetStarted` mounts with `started = isNewTank(tank) = false`, `showChecklist` returns false, the pill is gone. It returns only through the "..." menu's "Setup steps" (`files.tsx:198`, `forced`). Second symptom: unfold the five steps, orbit the camera, and the list folds again.

**Consequence.** The only progress the checklist can ever show is "0 of 5", "1 of 5" (tank picked) or "2 of 5" (tank plus equipment, no animals). It vanishes at exactly the step where a beginner needs "what next". The Guided flow was retired on the strength of this checklist (ui2-screen-map decision 4, `checklist.tsx:1`).

**Why tests miss it.** `test/nt1.test.ts:44-51` and `test/s10-discover.test.ts:97-113` exercise the pure `showChecklist` with `started` passed by hand. Nothing mounts the dock.

**Fix.** Move `folded` and `started` out of the remounted component into the module-level `hide` object that already survives remounts (`logic/checklist.ts:43-51`), keyed by `epoch`; or keep one stable root and re-`render` into it instead of destroying it; in both cases give the layout effect real dependencies. Two files, half a day, plus one mounted test.

**Test sketch (not run).** With `preact` and jsdom: render a harness that mirrors `App`'s use (a `.panel .sec-head` node plus `<ChecklistDock on tank={T} .../>`), assert the pill exists; mutate `T.fish.push(...)`, re-render the harness with the new tank, assert the pill still exists and reads "1 of 5"; click the title, re-render, assert `aria-expanded="true"` survives.

### V2 The landing state after any door has no next step (HIGH)

EV1 made every door land on the tank with the panel folded: `newTank` and `openSaved` dispatch `LANDED_EVENT` (`files.tsx:70,115,125`), App folds everything (`App.tsx:248`), and a first visit starts with `section = null` (`App.tsx:234`, `boot.tsx:42`). FD unit 2.4 moved the checklist into the open panel's header, so it draws only when a section is open: `on={!result && !!section && !more}` (`App.tsx:321`), and the dock returns early when neither `.panel .sec-head` nor `.wsbar` exists (`checklist.tsx:44`).

Together: after "Blank tank" then "Freshwater", after "Just look around", after Esc, and after a click on the dimmed backdrop (`files.tsx:207`), the visitor sees what `research/screens/EV1/after-desktop-2-door-blank.jpg` shows: an empty glass box on the floor, a grey mannequin, a 10-item rail, four status chips, and a toast. I count 23 clickable targets (10 rail items `sections.ts:8-19`; project name, 4 checks, undo, redo, Save, file menu `App.tsx:98-112`; about 4 view-cluster icons) and no element that says which comes first. The toast says "New project. Undo brings the previous one back." (`files.tsx:115`), which on a first visit refers to a project that never existed.

The Start sheet is the only onboarding and it is consumed on render: `markWelcomed()` runs when the sheet draws (`start.tsx:17`), so a stray backdrop click in the first second spends it.

Each piece was a reasonable response to a prior finding (the 11-25 review asked for both "land on the tank" and "dock the checklist in the panel header"). The composite contradicts the checklist's own contract, "Shown over the viewer on a new tank" (`checklist.tsx:2`), and NN/g's empty-state guidance that an empty state must provide "direct pathways for key tasks" (READ, Section 5.3 item 8).

**Fix.** A single next-step line on the landed canvas while `isNewTank` and no section is open. To respect R162/R167 (Nathan did not want the card floating over the tank), put it where the toast already sits (bottom centre, over the floor, per the screenshot): replace the first-visit toast with a persistent, dismissible line "Empty tank ready. Next: pick a tank size" plus one button that opens the first undone checklist step. It reads `checklistOf` and so cannot disagree with the dock. Files: `App.tsx` (one branch), `checklist.tsx` (a `NextStep` export), `files.tsx:115` (toast wording by `landing.welcome`). Half a day to one day.

### V3 The Start sheet returns on every reload for legitimately minimal tanks (MEDIUM)

`shouldWelcome` shows the doors again when a restored scene is `nearEmpty` (`logic/start.ts:12`), defined as at most one fish individual across all tanks and no items (`logic/start.ts:16-20`). The stated intent is "the bare box again". The predicate ignores the tank model, equipment, substrate, water type and brief. So a visitor who picked a 5 gallon tank, a filter and a heater and added one betta (the most common beginner tank there is) gets the "Start a tank" modal over their tank on every reload. So does anyone who completed checklist steps 1 and 5 and came back later. This contradicts `logic/start.ts:9` ("By itself the sheet shows once").

A related inconsistency: a first visit that only orbits the camera autosaves (`boot.tsx:59` saves on every non-select event, including `view`), so the next visit has a restored near-empty scene and shows the doors with no panel; a first visit that touches nothing has no autosave, so the next visit shows no doors and opens the Tank workspace (`App.tsx:234`). Same user intent, two different second visits.

**Fix.** Define near-empty with the existing `hasWork` (`src/ui/newTank.ts:9-14`), which already counts a chosen product, changed dimensions and a brief: `nearEmpty = !hasWork(scene)` plus "no equipment chosen". One file and its test (`test/ss1-start.test.ts`), a quarter day. This changes behavior Coordinator 27 chose in EV1, so it is listed under "Needs independent challenge".

### V4 The animal door always lands on an incomplete tank, and the card offers no fix (MEDIUM-HIGH)

`animalScene` sets `T.stockFirst = true` and copies only the light from `withNeedGear` (`logic/discover.ts:67,74`). `filterState` reads `'unset'` for a stock-first tank until a filter is added (`src/scene/tech.ts:263-270`), so `lifeSupportOf` always returns "Filter not chosen" (`src/scene/lifeSupport.ts:41`), plus "Heater not chosen" for any species whose range sits above the assumed room (`lifeSupport.ts:32-40`). The result card prints those lines as plain list items (`result.tsx:17`) with no action, although one-click fix plans exist and the Habitat drawer uses them (`logic/checks.ts:66`, `drawers.tsx:73`). The card's primary button, "Make it mine", opens the Tank section (`App.tsx:320`, `pick('tank')`), which is a full-screen workspace of glass, lid and background settings (`logic/workspace.ts:27`), not the missing filter.

The door's own copy promises "We plan the smallest real tank that holds the whole list, and build it around them" (`discover.tsx:221`). What it builds is a tank that its own check marks Caution. This is the door the 11-25 review called "the most natural beginner door".

**Fix.** (a) Render each missing item on the card with its `FixPlan` button (the data is already in `model.habitat.cats[].items[].fix`); (b) "Make it mine" opens the first undone checklist step rather than `tank`. Optionally (c) have `animalScene` add the generic filter and heater the species need, so the plan lands Compatible; that is a product decision (it changes the price shown) and belongs to Nathan. (a)+(b): `result.tsx`, `App.tsx:320`, half a day to one day.

### V5 Smaller verified items

| # | Defect | Where | Note |
|---|---|---|---|
| a | "Land" chip offered in the animal door while the product is aquarium-only; choosing it yields an empty list ("No animals for this kind of setup yet.") | `animals.tsx:97,148`; pool is `scopeSpecies(...)` at `logic/animals.ts:71` | Reported 11-25 (`fable/2-first-visit-answer.md`, defects table); still open nine days later |
| b | Checklist step "Shape the hardscape / Rocks, wood and substrate" is ticked only by a non-plant item; choosing a substrate never ticks it | `logic/checklist.ts:16,21` | The hint names something that does not count |
| c | File menu "New" hint says "Start an empty tank" but opens the Start sheet | `logic/files.ts:15` vs `files.tsx:90` | Copy |
| d | First-visit toast refers to a previous project | `files.tsx:115` | Folded into V2's fix |
| e | The word "Guided" now names a Settings toggle that greys picker rows (`logic/settings.ts:13-17`, default from `brief.ts:197`), not guidance; "Sandbox" names its off state | — | Vocabulary debt from the retired modes; see A1 |

### A1 Verified inventory: the real decision architecture

The charter asks whether the three-mode architecture helps or fragments. Reading the code, the three modes do not exist as modes. Guided and Sandbox were dissolved on 2026-10-27 and again on 11-09 and 11-13 (design/start-flow.md:3-6; discovery-architecture-handoff.md:12; ui2-screen-map decision 4). What a visitor meets instead is this:

| # | Entry point | Name on screen | Depth from first screen | Engine | Lands complete? |
|---|---|---|---|---|---|
| 1 | Start sheet door | Example tanks | 2 clicks | 6 static scenes (`examples/index.ts:24-40`) | Yes (EV1 made them pass) |
| 2 | Start sheet door | Bundles and sales | 2 clicks | static catalog (`files.tsx:99-104`) | Tank and gear only |
| 3 | Start sheet door; also checklist link | From an animal I want | 3+ clicks | `animalScene` (`logic/discover.ts:62`) | No (V4) |
| 4-6 | Rail 8 > mode list | Explore / Remix / Refine | 3 | breadth presets | Proposal, needs Apply |
| 7 | Rail 8 > mode list | Fill only the gaps | 3-4 | `finishSetup` | Proposal |
| 8 | Rail 8 > mode list | Whole tank | 3 | breadth explore, gallery of 3 | Proposal |
| 9 | Rail 8 > mode list | This or that | 3+ | A/B pairs | After several rounds |
| 10 | Section header button | Ideas for Tank / Hardscape / Plants / Animals | 2, then the six modes again | scoped Discover (`logic/discoverLite.ts:10-17`) | Proposal |
| 11 | Rail 6 | Surprise me | 2, then the six modes | opens Discover (`prefs.tsx:27`) | Proposal |
| 12 | Rail 7 > group 5 (folded by default, `constraints.tsx:21`) | If it does not all fit > Fill in what I left open > I like this one | 4 | Suggest (`logic/fit.ts:20`, `ui/suggest.ts:59`) | Unknown (not evaluated) |
| 13 | Check drawers | Fix it / one-click fixes | 2 | fix plans | Repairs one issue |

Thirteen entry points, seven names for "make or change it for me" (Example, Bundle, From an animal, Discover and its six modes, Ideas for, Surprise me, Fill in what I left open), five engines. The rail itself has ten sections (`sections.ts:8-19`).

Two structural observations follow from the table, both verified:

- **The goal-first generator exists and is the hardest thing to find.** `runFit` reads budget, monthly cost, time, space, owned gear, "No new equipment" and experience from the brief and returns complete priced proposals (`logic/fit.ts:19-26`). That is exactly the "I have $200 and a 30 inch shelf, what can I build?" job. It sits under the section named "Constraints", in the fifth group, which starts folded, under a title that presumes you already have a design that failed ("If it does not all fit").
- **Discover's first screen is a second mode picker.** Opening Discover, pressing any "Ideas for" button, or pressing "Surprise me" all land on the same list of six modes (`discover.tsx:110-120`), whose hints assume an existing design ("Very different directions from what you have", "Shuffle within your style", `logic/discover.ts:21-28`). On an empty tank four of the six have nothing to work from. R69 already proposed six into three (requests.md:200); it was a discussion row and the code still has six.

The single-home rule (sandbox-start-and-single-home.md:30-42: "a shortcut may OPEN the home; it may not hold its own copy") is honored for settings. For generation there are three homes (Discover, Suggest, the animal recipe) and no stated rule for which a given question belongs to.

---

## 3 Hypotheses

Each has the experiment that would settle it. E-numbers refer to the plan in Section 7.

| # | Hypothesis | Why I believe it | Confidence | Settled by |
|---|---|---|---|---|
| H1 | On the Blank path a true beginner does not reach a first fish inside 60 s; on the Example path they reach a living, priced, checked tank inside 60 s | Section 5.2 arithmetic: Blank needs at least 4 targeted clicks plus roughly 95 words and an unguided search of 23 targets; Example needs 2 clicks and about 70 to 190 words | 75% | E3 timed think-aloud |
| H2 | Beginners pick "Blank tank" disproportionately because it is first and reads as the default way to start | Defaults move choices strongly when options are endorsed (Jachimowicz 2019, d = 0.68, READ). Position is not the same as a default, so this is an analogy, not evidence | 50% | E2 first-click test with door order rotated |
| H3 | A stranger cannot say what the product does after five seconds of the Start sheet | The sheet has a three-word title and feature-named doors, no promise sentence (`start.tsx:26-36`); the 11-25 review proposed this exact test and it was never run | 70% | E1 five-second test |
| H4 | Novices cannot match an intent to the right Discover mode better than about half the time | Six abstract labels; three (Explore, Remix, Refine) differ only in degree; hints presuppose a design | 65% | E4 matching test |
| H5 | Fewer than one in five can find the budget-and-space generator unaided | Depth 4, folded group, title framed as failure recovery | 80% | E3 task T4 |
| H6 | On the first open of a workspace in a session the checklist pill is absent until some later store event | `SectionWorkspace` and `ScapeWorkspace` are lazy (`App.tsx:34-35`); `lazy.tsx:10-15` re-renders only the wrapper when the chunk lands, so `ChecklistDock`'s effect has already run without a `.wsbar`. The workspace's own mount effect usually fires a camera event (`sectionWs.tsx:22`) that would rescue it, hence hypothesis | 55% | Add to V1's mounted test: lazy-resolve after first render, assert pill |
| H7 | Beginners read the animal-door result as finished and do not notice the missing filter | The card has a primary "Make it mine" and the gaps are plain text (V4) | 60% | E3 task T3: do they end at Compatible? |
| H8 | A three-field goal door ending in Suggest's cards would beat every existing path on time to first valid tank for the "what should I build" visitor | The engine exists; the path would be 4 clicks. Depends entirely on Suggest's output being good, which is unverified | 60% conditional | E5 offline quality gate, then E3 with a prototype |
| H9 | A per-step cue (V2 fix) recovers most of the Blank path's loss without changing the Start sheet | Empty-state guidance (NN/g, READ); the cost is one line of UI | 65% | E2 before/after on the same screenshot with the cue drawn in |

---

## 4 Preferences

Labelled as taste. None should be acted on without Nathan.

- **P1 Rail wording.** "Hardscape" could be "Rocks and wood"; "Constraints" could be "Budget and limits"; "Discover" could be "Ideas" (matching the "Ideas for" buttons, which already use the plainer word); "Preferences" could be "Looks I like". NN/g heuristic 2 is "speak the users' language" (READ), but I found no study quantifying jargon cost, so this stays a preference.
- **P2 Settings "Rules: Guided / Sandbox"** could read "Grey out animals that would cause a warning: on / off". The current words are residue of modes that no longer exist (V5e).
- **P3 Return visits land on the tank**, not in the Tank workspace. `App.tsx:234` opens `'tank'` for a desktop return visit; since WS3 that is a full-screen settings workspace (`logic/workspace.ts:27`). EV1's rule was "doors land on the tank"; a return is arguably the most-used door. I rank this a preference because opening on Tank predates WS3 and was a screen-map decision.
- **P4 Start sheet door order.** If the sheet stays as it is, I would put "Example tanks" first and "Blank tank" last. This touches the screen Nathan restored on 11-27, so it is his call entirely.
- **P5 The checklist opens unfolded** on a brand-new tank (`checklist.tsx:14` starts folded). The 11-25 review asked for the same.
- **P6 US spelling** in UI strings ("colour", "fertiliser" were flagged 11-25; I did not re-audit).

---

## 5 Competing approaches and decisions

### 5.1 Three architectures for the first minute

**A. Door picker up front (today).** A modal asks how to start; each door is a different mechanism. Strength: one sheet, many ways in, already built, and it is what Nathan chose on 11-27. Weakness: the visitor must choose a mechanism before seeing the product, with no information to choose by; the outcome quality differs by a factor of several across doors (Section 5.2); NN/g's popup guidance is "never show a popup before users can glean value" (READ; that page reports no user-impact data, so treat it as expert guidance, not a measured effect).

**B. One canvas, progressive disclosure.** No modal. The visitor lands in a tank and the interface reveals the next step in place. Strength: zero decisions before value; matches NN/g progressive disclosure ("helps novices avoid mistakes and saves experts time", READ) and the mobile-tutorial study in which the tutorial group did no better (task success 91% with the tutorial versus 94% without, p = .443; perceived ease 4.92 versus 5.49 of 7, p = .047; 70 participants, four iPhone apps; READ). Weakness: a living default tank behind the sheet is precisely what FD built and Nathan rejected; an empty default tank is V2. NN/g also warns that more than two disclosure levels "typically have low usability" (READ), and today's rail > workspace > group > picker is already three to four.

**C. Goal-first wizard.** Ask what the visitor wants or has (budget, space, a fish, a look), then generate. Strength: it is the only architecture that starts from the beginner's actual question; NN/g says wizards suit "novice users or infrequent processes" (READ), and setting up a tank is both. Weakness: NN/g lists more clicks, lost work on quit, and expert frustration (READ); discovery-v2-handoff.md:566 says "Don't: Reintroduce ... a lengthy up-front questionnaire"; and the product went through four intake designs between 10-19 and 11-09 before dissolving them.

**Scoring.** Weights reflect the stated vision (anyone, every level; plan, evaluate, inspire) and the recorded decisions. Scores are my judgment, 1 to 5; the arithmetic is shown so a reviewer can change a weight and recompute.

| Criterion | Weight | A today | B canvas | C wizard | D doors + common loop + one goal door |
|---|---|---|---|---|---|
| Time to first living, valid tank | 0.30 | 2 | 4 | 4 | 4 |
| Reading and decision load for a novice | 0.20 | 2 | 5 | 3 | 3 |
| Serves all three jobs (plan / evaluate / inspire) | 0.15 | 4 | 2 | 3 | 4 |
| Does not obstruct experts | 0.10 | 4 | 4 | 2 | 4 |
| Build effort (5 = least) | 0.15 | 5 | 2 | 2 | 4 |
| Consistent with recorded decisions (11-27 revert, no questionnaire, no beginner mode) | 0.10 | 5 | 1 | 2 | 4 |
| **Weighted total** | 1.00 | **3.25** | **3.30** | **2.95** | **3.80** |

Arithmetic (score × weight, in column order): A = 0.60+0.40+0.60+0.40+0.75+0.50 = 3.25. B = 1.20+1.00+0.30+0.40+0.30+0.10 = 3.30. C = 1.20+0.60+0.45+0.20+0.30+0.20 = 2.95. D = 1.20+0.60+0.60+0.40+0.60+0.40 = 3.80.

**Decision: D.** Keep the Start sheet as the frame (A's strength, and the decision in force). Take from B the rule that the canvas always shows one next step (V1, V2, V4 fixes). Take from C one optional door that asks at most three things on one screen and hands them to the existing Suggest engine. B alone loses on the recorded decisions; C alone loses on effort and on the "no questionnaire" rule; pure A leaves the outcome dependent on which door a beginner happens to pick. D beats A by 0.55. D leads A by two points on time and one on load, ties on jobs and experts, and trails by one point each on effort and decisions, so D stays ahead of A under any weights where 2 × w(time) + w(load) exceeds w(effort) + w(decisions); with the weights above that is 0.80 against 0.25. B edges A by only 0.05, which is inside the noise of my scoring: I do not claim B is better than today.

### 5.2 Quantified load per path (model, not measurement)

Inputs. Clicks and words are counted from the code. Keystroke-Level Model operator times are from the Wikipedia KLM article (READ; the original Card, Moran and Newell text was not read): mental preparation M = 1.35 s, point P = 1.1 s, button press and release 0.2 s. So one deliberate click is 2.65 s for an error-free expert; KLM does not model novices, so these are lower bounds. Reading speed is my assumption of 4 words per second (about 240 words per minute); I did not read a source for it this session.

Hick's law is deliberately not used for the door choice. It predicts logarithmic time for practiced choices among familiar alternatives and does not apply to unfamiliar options scanned one by one, where time is linear (Wikipedia, READ). For a first-time visitor the doors are unfamiliar text, so reading time is the right model.

| Path | Clicks to first living, valid tank | Words that must be read | Expert floor (clicks × 2.65 s) | Novice estimate (floor + words / 4 + search) | What they have at the end |
|---|---|---|---|---|---|
| Example tanks | 2 (`start.tsx:20`, `kits.tsx:19`) | 57 (sheet) + 13 to 127 (one card to all six) | 5.3 s | 5 + 14 + 3 to 32 = **22 to 51 s** plus scene load | Stocked, lit, priced tank that passes its own check, with a result card |
| From an animal | 3 to the plan (door, one species, Plan); about 8 to Compatible (Make it mine, back, Habitat chip, two fixes) | 57 + 26 (door hint) + tile names | 8 s to plan; 21 s to valid | **35 to 60 s** to the plan; **90 s or more** to valid, if they notice it is not (H7) | Bare tank with their animals, Caution |
| Blank, shortest | 6 to 7 (Blank, Freshwater, Animals, Add, Habitat chip, one or two fixes) | 57 + 37 (water step) + rail and chips | 16 to 19 s | 19 + 24 + unguided search of 23 targets. I estimate **90 to 150 s** | Default 15 gallon bare box with one species, Compatible |
| Blank, with a tank chosen | 11 to 12 (adds Tank, Change, row, Choose, and a re-open) | as above + picker | 29 to 32 s | **150 s or more**; the 11-29 live eval counted 8 clicks to first fish and 12 to a price on this path | Chosen tank, one species, no substrate or plants |
| Just look around / Esc / backdrop | 4 to 5 after the dismissal | none offered | 11 to 13 s | Unbounded: nothing indicates a start | Same as Blank |

The spread between the best and worst door is roughly 5 to 1 in time and 6 to 1 in clicks, and the worst door is listed first.

**Drop-off model.** No analytics exist, so I model rather than estimate. Assume each interaction that produces no visible payoff is survived with probability p. Dwell-time research supports the shape, not the number: abandonment hazard is highest in the first seconds and falls with time (Liu, White and Dumais 2010, Weibull "negative aging"; NN/g: the first 10 seconds are critical; both READ, neither gives a percentage). Unrewarded interactions before the first fish: Example 2, Animal 3, Blank with tank 8.

| p per unrewarded step | Example (p^2) | Animal (p^3) | Blank (p^8) | Example : Blank |
|---|---|---|---|---|
| 0.85 | 0.72 | 0.61 | 0.27 | 2.7 : 1 |
| 0.90 | 0.81 | 0.73 | 0.43 | 1.9 : 1 |
| 0.95 | 0.90 | 0.86 | 0.66 | 1.4 : 1 |

The conclusion that does not depend on p: for any p below 1 the Blank path loses more visitors than the Example path, by a factor between 1.4 and 2.7 across a wide range. With an illustrative door mix of Blank 40%, Example 30%, Animal 20%, other 10% (invented; E2 measures it) and p = 0.90, about 0.40×0.43 + 0.30×0.81 + 0.20×0.73 + 0.10×0.53 = 0.61 of visitors reach a first fish. If the V2 cue cuts Blank's unrewarded steps from 8 to 4 (0.90^4 = 0.66), the total becomes 0.40×0.66 + 0.30×0.81 + 0.20×0.73 + 0.10×0.66 = 0.72, an 11 point gain from one line of UI. That figure is a planning estimate with two invented inputs; it tells you the direction and rough size, nothing more.

**Choice overload.** I do not claim four doors are "too many". The 24-versus-6 jam result (Iyengar and Lepper 2000: of those who stopped, about 30% bought from 6 jams versus 3% from 24; READ) did not replicate as a general effect (Scheibehenne et al. 2010, 50 experiments, mean effect "virtually zero"; abstract READ). Chernev et al. 2015 (abstract READ) found the effect appears under four moderators: choice set complexity, decision task difficulty, preference uncertainty and decision goal. A beginner at the Start sheet has high preference uncertainty and a hard task, and at Discover's six modes or the rail's ten sections has complexity as well. So the risk is not the number of doors; it is asking an uncertain person to choose among mechanisms. That is an argument for doors named by goal and for collapsing the six modes, not for fewer doors.

**Working memory.** The checklist has five steps and the rail ten sections. Cowan 2001 puts the capacity limit at about three to five chunks under controlled conditions (READ). This supports keeping the visible "next" to one item and is not evidence against a ten-item rail, since the rail is visible and needs recognition, not recall (NN/g heuristic 6, READ).

### 5.3 Sources actually read (by the literature subagent, via fetched pages)

READ: Wikipedia, Hick's law and Keystroke-level model; lawsofux.com/hicks-law; Iyengar and Lepper 2000 (author PDF, faculty.washington.edu); Scheibehenne, Greifeneder and Todd 2010 (abstract, edoc.unibas.ch/48789); Chernev, Böckenholt and Goodman 2015 (Kellogg abstract page); nngroup.com/articles/ paradox-of-the-active-user, mobile-tutorials, progressive-disclosure, wizards, modes, popups, empty-state-interface-design, how-long-do-users-stay-on-web-pages, error-message-guidelines, slips, ten-usability-heuristics, recognition-and-recall, why-you-only-need-to-test-with-5-users, measuring-perceived-usability; Liu, White and Dumais 2010 (microsoft.com PDF); Jachimowicz et al. 2019 (Cambridge, Behavioural Public Policy); Cowan 2001 (author PDF); Kalyuga 2007 review; humanfactors.com "enough is enough" (secondary, for Faulkner 2003 and Spool and Schroeder 2001); Think with Google mobile page speed PDF (Feb 2017).

NOT read and therefore not relied on: Johnson and Goldstein 2003 percentages; Carroll and Rosson's own definitions of production and assimilation bias; Bailey and Wolfson first-click rates; the SEQ benchmark; the original KLM text; Faulkner and Spool/Schroeder directly; any vendor data on starter content and activation. Note that fetched pages were summarized by a small model, so the short quotations above are faithful paraphrases unless the underlying PDF text was extracted (Iyengar and Lepper, Cowan, Liu et al., Google).

### 5.4 Smaller decisions

- **Where the next-step cue lives.** Floating card over the viewer (rejected by R162/R167), a header line (the header's middle is taken by the checks on desktop, `App.tsx:305`), or the toast position. Chosen: toast position, persistent until the first edit, because the 11-30 screenshot shows that area is floor, and the component already exists.
- **How to fix V1.** Module state versus a stable root. Chosen: module state, because `hide` already lives there, the fix is smaller, and it also survives the legitimate remount when the user moves between sections.
- **Six Discover modes.** Keep six; collapse to R69's three (Ideas / Fill the gaps / This or that); or collapse to intents with a "how different" control (near to far replaces Refine, Remix, Explore). Chosen: R69's three as the cheaper, already-discussed option, gated on E4 showing the problem is real.

---

## 6 Self-challenge

**V1, strongest counter-argument:** "You did not run it. Preact might reuse the instance, or the vanish might be intended." Response: `render(vnode, newDiv)` into a freshly created element cannot reuse a component instance; there is no prior tree on that element. The cleanup also calls `render(null, slot)` and removes the node (`checklist.tsx:48`). The intent is stated twice in comments and once in the rule's parameter. What remains uncertain is only whether some path keeps App from re-rendering after an edit, and `App.tsx:80` shows it always re-renders. **Survives, 85%.** The residual 15% is the general risk of unexecuted reasoning; the mounted test in V1 settles it in minutes.

**V2, strongest counter-argument:** "Nathan saw the stocked landing and rejected it; Coordinator 27 kept the empty canvas on purpose. You are re-litigating a decision." Response: the recorded objection is to "this new start screen", and the revert restored the sheet's look. Nothing recorded says he wants no next-step cue; the checklist is his approved decision 4 and it is simply unreachable in this state. The proposed cue does not touch the sheet. **Survives as a defect of reachability.** It does not survive as an argument for restoring the living landing, and I do not make that argument. There is one tension worth surfacing: R222's text (requests.md:106, Nathan "Yes, draft them", 11-29) includes "open on a living, stocked, lit tank", two days after the revert. I cannot tell which is his current view.

**A1 (fragmentation), strongest counter-argument:** "Many entry points into one project is the design (discovery-architecture-plan.md:14). Ideas-for and Surprise me are shortcuts into Discover, exactly what the single-home rule allows." Response: correct for entries 10 and 11, and I withdraw them as evidence of fragmentation. The claim narrows to: three separate generation homes (Discover, Suggest, the animal recipe) with different completeness guarantees, and a second mode picker inside Discover. **Survives in the narrower form.** Whether it costs beginners anything is H4 and H5, untested.

**Goal door (H8, recommendation R5), strongest counter-argument:** "The team built and dissolved four intake designs in three weeks. The decision record says no up-front questionnaire. The tutorial evidence you cite says front-loaded help does not help." Response: the difference is that this is one optional door among five, one screen, three optional fields, and it produces a tank rather than instructions. But the argument has real force: if Suggest's proposals are mediocre, the door sends beginners to the weakest content first. The 11-25 review made the same point about Discover and nobody has run the check since. **Survives only conditionally**, behind gate E5, and is flagged for independent challenge.

**Drop-off model, strongest counter-argument:** "p is invented; real funnels are not geometric; rewarded steps also lose people." Response: all true. The model is used only for an ordering that holds for every p below 1 and for a rough size. I would not defend any single number in it. **Survives as an ordering argument only.**

**Experiment plan, strongest counter-argument:** "Five users is folklore." Response: NN/g's own formula gives about 85% of problems at n = 5 with L = 31%, only for homogeneous users (READ); Faulkner's resampling found five users ranged from about 55% to 100% of problems, and ten reached 95% with a floor of 82% (READ via secondary source). The plan therefore uses five per persona for three personas and treats pass/fail thresholds as go/no-go signals, not statistics.

---

## 7 Recommendations

Ranked by expected improvement to what a first-time visitor experiences, per day of work. "Valid tank" means: Habitat pill tone ok, `lifeSupportOf` empty, at least one animal, a cost shown. TTFVT is time to first valid tank; TTFF is time to first fish.

| Rank | Change | Benefit | Effort | Confidence | Regression risk | Needs Nathan? |
|---|---|---|---|---|---|---|
| R1 | Fix checklist state loss (V1) | Restores the only guidance the product has, at the moment it is needed | 0.5 day, 2 files + 1 test | 85% | Low | No (bug) |
| R2 | One next-step line on the landed canvas (V2) | Removes the dead end after 4 of 5 ways out of the Start sheet; model says roughly +10 points reaching a first fish | 0.5 to 1 day, 3 files | 65% | Low | Yes, wording and placement |
| R3 | Result card: fix buttons, and "Make it mine" opens the next undone step (V4) | Animal door goes from about 8 clicks to valid down to 5 | 0.5 to 1 day, 2 files | 80% | Low | No for the buttons; yes if the plan should pre-add gear |
| R4 | `nearEmpty` uses `hasWork` plus equipment (V3) | Stops the modal reappearing over real minimal tanks | 0.25 day, 1 file + test | 90% | Low, but changes an EV1 choice | Coordinator |
| R5 | One goal-first door that reuses Suggest | Serves "what should I build?" in about 4 clicks; the only path that starts from the beginner's question | 1.5 to 2.5 days after gate E5 | 60% | Medium (first impression rides on Suggest quality) | Yes, objective |
| R6 | Discover: six modes into three (R69), with empty-tank-aware hints | Removes the second mode picker | 1 to 2 days | 50% until E4 | Medium (muscle memory, tests) | Yes |
| R7 | Small items: Land chip scope (V5a), substrate ticks the hardscape step (V5b), copy (V5c, d) | Polish; V5a has been open since 11-25 | 0.25 day | 95% | Low | No |

### R1 Checklist state (implementation-ready)

- **Files:** `src/shell/logic/checklist.ts` (add `started` and `folded` to the module state next to `hide`, reset in `resetChecklist`), `src/shell/checklist.tsx` (read them through the existing `subscribeHide`; give `useLayoutEffect` dependencies `[p.on, p.open]` and re-`render` into the existing slot when it is still attached).
- **Acceptance:** (1) the mounted test in V1 passes; (2) on a new tank, after adding one species and one rock, the pill reads "2 of 5 setup steps done" (animals, hardscape) and stays until all five are done or it is hidden; (3) an unfolded list stays unfolded through ten camera moves.
- **Experiment:** none needed beyond the test; it is a bug.

### R2 Next-step line

- **Files:** `src/shell/App.tsx` (render when `!section && !more && !result && isNewTank(store.tank)`), `src/shell/checklist.tsx` (export `NextStep`, reading `checklistOf`), `src/shell/files.tsx:115` (first-visit wording).
- **Acceptance:** E2 first-click test on the landed screen: at least 4 of 5 novices click a productive target (the cue, Tank or Animals) within 10 s, against a baseline taken on the current screenshot first. If the baseline already passes, do not build it.
- **Experiment:** E2, before and after, using a mocked-up screenshot for "after" so nothing is built until the baseline is known.

### R3 Result card

- **Files:** `src/shell/result.tsx:14-22` (map `model.habitat.cats[].items` that carry `fix` to buttons calling the same `onFix` the drawer uses), `src/shell/App.tsx:320` (`onMine` opens `checklistOf(store.tank).steps.find(s => !s.done)?.section ?? null`).
- **Acceptance:** from the Start sheet, "From an animal I want" then neon tetra then Plan reaches a valid tank in 5 clicks or fewer, counted by hand; the card never shows a "not chosen" line without a button beside it.
- **Experiment:** E3 task T3 measures whether novices end at Compatible (H7).

### R4 Near-empty predicate

- **Files:** `src/shell/logic/start.ts:16-20`, `test/ss1-start.test.ts`.
- **Acceptance:** unit cases: default box with nothing, true; chosen catalog tank with nothing else, false; default box with one betta plus a chosen filter, false; default box with one fish and nothing else, true.

### R5 Goal door (only after E5, only with Nathan's yes)

- **Shape:** a fifth door, "Suggest a tank for my budget and space". One screen: budget (dollars), widest spot (inches), experience (three buttons), all optional, plus "Show me tanks". Results are the existing `FitCard`s (`constraints.tsx:122-130`); "I like this one" calls `makeItMine` (`ui/suggest.ts:59`), then lands through the same result card as examples.
- **Files:** `src/shell/logic/start.ts` (door), `src/shell/start.tsx` (the screen, reusing `setCap`, `setSpaceDims`, `setAllLevels` from `logic/constraints.ts` and `demand/experience.ts`), `src/shell/files.tsx` (result kind). No engine change.
- **Acceptance:** median novice TTFVT 45 s or less and 4 clicks or fewer in E3; every proposal shown passes its own Habitat check with life support present (E5).
- **Why this is not the reverted FD landing:** it changes no existing door, adds no headline or pictures, and puts nothing behind the sheet.

### R6 Discover modes

- **Files:** `src/shell/logic/discover.ts:21-31`, `src/shell/discover.tsx:110-131`, `test/s10-discover.test.ts`.
- **Acceptance:** E4 matching score at least 80% correct on first try (n = 10), against the baseline measured on today's six.

### The experiment plan (no heavy tooling, no code)

All five use screenshots already in the repo or the live site and a stopwatch. None touches PO1, PF2, builds or the heavy lock.

| ID | Method | Material | n | Measures | Pass threshold |
|---|---|---|---|---|---|
| E1 | Five-second test | `research/eval-2026-11-29/1-first-visit/01-desktop-start-sheet.jpg` | 10 strangers | "What does this site do? What would you click?" | 7 of 10 say design or plan an aquarium and name a door |
| E2 | First-click test | Start sheet (door order rotated across participants) and `research/screens/EV1/after-desktop-2-door-blank.jpg` | 15 | First click and time to it; door shares (feeds the model in 5.2) | Landed screen: 4 of 5 click a productive target inside 10 s |
| E3 | Timed think-aloud on the live site | Tasks T1 "you want a first fish tank, get one you would be happy to buy"; T2 "you own a 20 gallon and a filter"; T3 "you want a betta"; T4 "you have $200 and a 30 inch shelf" | 5 per persona × 3 personas (never kept fish; kept fish, new to the tool; aquascaper) | TTFF, TTFVT, clicks, door chosen, errors and recovery time, a 1 to 7 ease rating per task | Median TTFVT: Example 30 s, goal door 45 s, Blank 120 s. Recovery: from a missing-heater Caution, 4 of 5 reach Compatible inside 30 s unaided |
| E4 | Intent-to-mode matching | A one-page form: six intents, six mode names | 10 | Percent correct first try | 80%; below 50% confirms H4 |
| E5 | Offline Suggest quality gate | Run `suggestFromBrief` over about 20 briefs (budget $100 to $1,000 × space 20 to 48 in × three experience levels) with a small node script once a lane with a built checkout can run it | — | Share of proposals with zero welfare gates, life support present, price inside budget; a human look at five | 100% pass their own check; Nathan likes at least 3 of 5 |

**Comprehension check** (end of E3, after the first task): (1) what does this site do; (2) is this tank all right for these fish, and how do you know; (3) what would it cost to set up. Pass is two of three correct for at least four of five participants.

Participants: since there are no users yet, E1, E2 and E4 can run on friends or a hobby forum post with a screenshot and a form; E3 needs five people per persona on a call. Agent "personas" are a weak proxy and were already used twice; they should not be counted toward any threshold.

---

## 8 What I could not check

- **Runtime behavior.** Nothing was executed. V1 and H6 rest on reading Preact semantics; V4 rests on reading `filterState`'s comment and return path, not on a generated scene.
- **The live build.** HANDOFF.md:207 says EV1 was "Not yet seen on a live build" at the time of writing. I did not open the site. If live trails main, visitors may still see the pre-EV1 landing.
- **Suggest and Discover output quality.** This is the single largest unknown for the architecture recommendation, and it was already the largest unknown in the 11-25 review. L1's lane may cover the generator; R5 should wait for it.
- **Phone.** I read the phone branches (`App.tsx:91-96,324-326`) but viewed no current phone screenshot beyond the subagent's confirmation of `EV1/after-phone-2-door-blank.jpg`. V2 applies there too (no checklist with no section open); touch behavior is unknown.
- **Load time.** HANDOFF records a cold phone at 26.6 s to the first tank part. If that is still true it dominates every number in Section 5.2 on phones; PO1 and L8 own that.
- **Real users.** None exist. Every behavioral claim is a hypothesis.
- **How many species the default 15 gallon tank offers with "Fits this tank" on.** I could not run the fitter; `src/data/species.json` does not carry the scope category, so I did not count.
- **Why Nathan rejected the FD landing.** Only "I dont like this new start screen" is recorded. Whether the objection was the stocked tank, the docked panel, the pictures, or the headline changes what is safe to propose.

---

## Needs independent challenge

**C1. The checklist remount (V1).** Claim: `ChecklistDock` destroys and recreates its Preact root on every `App` render, so `started` and `folded` reset and the checklist vanishes at the first placed piece. Evidence: `checklist.tsx:14-15,41-49`; `App.tsx:75-81,321`; commit 7362c7928; tests cover only the pure rule. Question for the reviewer: reading the same lines, is there any path by which the `GetStarted` instance or its state survives an `App` re-render? If not, this is a regression shipped on 11-26 that silently disabled the Guided replacement, and it invalidates any later observation that "a dismissible setup checklist" works (the 11-29 eval lists it under fixed).

**C2. The architecture recommendation (D, and the goal door R5).** Claim: the right first-minute architecture is the existing Start sheet, a common post-door loop, and one optional goal door that reuses Suggest. Evidence: Section 5.1 scoring; A1 inventory; `logic/fit.ts:19-26`. Questions: (a) does a one-screen, three-optional-field door violate "no lengthy up-front questionnaire" (discovery-v2-handoff.md:566) or the spirit of the 11-27 revert; (b) are the weights in 5.1 defensible, in particular 0.10 for "consistent with recorded decisions"; (c) is Suggest's output good enough to be the first content a beginner sees? If (c) is no, R5 should be dropped and R1 to R4 stand on their own.

**C3. "The three modes no longer exist; the real problem is three generation homes."** Claim: Discover / Guided / Sandbox is not the live architecture, and the charter's question should be re-asked as "which generator answers which question". Evidence: A1 table; `logic/settings.ts:13-17`; design/start-flow.md:3-6. Question: is consolidating generation behind Discover (moving "Fill in what I left open" out of Constraints) consistent with the single-home rule, or does Suggest belong with the limits it reads? This would change where L1's generator work surfaces in the UI.

**C4. The near-empty rule (V3, R4).** Claim: `nearEmpty` is broader than its stated intent and re-shows the Start modal over real minimal tanks. Evidence: `logic/start.ts:12,16-20`. Question: Coordinator 27 chose this behavior in EV1; was "one fish, no scape" meant to include a tank the visitor deliberately chose and equipped?

**C5. The drop-off model (Section 5.2).** Claim: a per-unrewarded-step survival model is a fair basis for ranking R2 above R5. Evidence: the arithmetic shown; two invented inputs. Question: is the ordering robust if rewarded steps also lose people, or if door shares are far from the illustrative mix (for example Blank at 15%)? At Blank 15% the gain from R2 falls to about 5 points (0.15 × 0.23 + 0.10 × 0.13), and R3 may overtake it.

**Overlaps for the coordinator.** L7 (state): V1's module-versus-component state and the `landing.untouched` flag. L1 (generation): E5 and C2(c). L8 (product): the owner door and the goal door are the same strategic question seen from two sides; the 11-25 review's owner door remains unbuilt.
