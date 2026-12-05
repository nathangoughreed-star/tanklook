# R302 Consolidated backlog from the 2026-12-04 audit sprint (Coordinator 34, 2026-12-05)

**Status (updated 2026-12-05):**
- **Tier 1 is approved as an objective** (Nathan: "Approve Tier 1"; R303 for B-1 to B-4 and B-6 to B-9, R304 for B-5). Lanes SG1 and SG2 are running; SG3 (B-5) starts after SG1.
- **The four owner decisions are taken:** Nathan, "I take your rec on those 4 open quetsions". See the owner-decision section.
- Everything else is still a proposal: nothing outside Tier 1 is approved, started or queued.
- ChatGPT has reviewed this backlog twice: PR #3 comments 7423703350 and 7444356570. The second review's changes are folded in below.

**Previously:** Each tier, or each item, needs Nathan to approve it as an objective first (research/workflow.md). Product code was not touched to write this.

**Inputs:**
- The eight lane documents `L1-*.md` to `L8-*.md` (charter: `CHARTER.md`).
- The summary `research/chatgpt/SPRINT-audit-summary-writeup-2026-12-04.md`.
- ChatGPT's review: PR #3 comment 7423703350 (revision 299cc2d5).
- C34's independent challenge passes: `CHALLENGE.md` in this folder.

Item ids keep the lane's own numbers (for example L7-R2) so every claim can be traced to its evidence. "B-n" is this backlog's rank.

## How it is ranked

- **Primary order:** ChatGPT's four-stage order, which C34 accepts after the challenge passes:
  1. Protect saved work.
  2. Stop implying unverified compatibility.
  3. Restore first-minute continuity, then test with real users.
  4. Diversity and cadence, measured on fixtures.

  Realism, pricing expansion and new formats come after these.
- **Within a tier:** expected improvement to the product a visitor uses, divided by effort, weighted by confidence. Items with higher regression risk move down unless the risk is fenced (behind a flag, or text only).
- **Severity:**
  - **S1:** loses or corrupts a user's work, or blocks the app.
  - **S2:** tells a user something false that could cost an animal or money.
  - **S3:** a wrong or missing behavior a user notices.
  - **S4:** polish, hygiene or a record gap.
- **Evidence:**
  - **V-code:** a defect verified by reading code or data (file:line in the lane document).
  - **V-run:** reproduced by running something. **No item has this yet.** Nothing in the sprint was executed.
  - **H:** a hypothesis with its experiment.
  - **D:** waits on an owner decision.
  - **C:** checked by C34's challenge pass; the result is in the challenge column.
- **Owner:** the lane type that would take the item once approved:
  - "lane" means a new Sonnet lane in a worktree.
  - "PO1" means the existing perf harness lane.
  - "Nathan" means a decision.

  Each acceptance test is the lane's own criterion, tightened where ChatGPT asked for an end-to-end check through the real shell.

## Tier 1: protect saved work (about 4 engineer-days in all; first regression set)

ChatGPT's verdict on this tier: "persistence is the strongest source-confirmed finding". The first regression set has to go through the real shell (boot -> store -> autosave). A forced quota failure and a two-tab conflict must be in it.

| B | Item | Sev | Evidence | Effort | Conf | Risk | Owner | Acceptance test |
|---|---|---|---|---|---|---|---|---|
| 1 | **L7-R1** Guarded storage getter. `localStorage` is read inside a guard in `saveLocal`, `loadLocal` and `loadLocalChecked`. `main.ts:23` gains a `.catch` that shows a plain message. | S1 | V-code; ChatGPT confirmed the getter is evaluated before the inner try | 0.1 d | high | very low | lane | With the `localStorage` getter throwing, `bootShell()` resolves and `body.dataset.ui2 === 'ready'`. One manual load in Chrome with site data blocked (the browser half of L7 C4). |
| 2 | **L7-R2** Quarantine unreadable saves and show resume warnings. On a parse error the raw text is copied to `tanklook.scene.unreadable` before the first write, with a Download offer. `loadLocalChecked` returns warnings and boot shows them. | S1 | V-code; ChatGPT confirmed boot schedules a write after a failed restore. C: survives. A current-version save warns only when data is actually dropped (`validate.ts:263-264`, `:459-460`), and `test/examples.test.ts:17-18` already pins the house examples at zero warnings, so this is no nag. | 0.5 d | high | low | lane | After an error boot and 10 edits, the quarantine slot is byte-identical to the original. **Quota case (ChatGPT 7444356570):** if the quarantine write fails while overwriting the original slot would succeed, the original bytes survive in place until recovery is confirmed or the user explicitly replaces them. A dropped animal on resume shows one warning line. Every house example resumes with **zero** warnings (the nag guard). |
| 3 | **L7-R3** Honest save status. `saveLocal` returns a boolean, and `ui2:saved` fires only on true. On false the dot reads "Not saved: storage is full" with Download. A boot sweep removes orphaned `tanklook.img.*` keys. | S1 | V-code (ChatGPT confirmed) | 0.5 d | high | low | lane | With `setItem` throwing (forced quota), the header never shows the saved state. The sweep keeps every image id referenced by the autosave or any saved tank (test with 3 saved tanks). |
| 4 | **L7-R5** Stale-tab protection. The autosave skips its write when `designKey` is unchanged since load or the last write. A `storage` listener pauses autosave and offers Reload / Keep mine. **Camera framing is kept separately**, so the fix does not discard it (ChatGPT). Remembered cameras are part of the recorded return-visit spec (`HANDOFF-archive.md:624`), so dropping them is not an option. Two ways to keep them: a camera key per tank (about 15-25 lines, because the camera lives inside the scene), or writing camera-only changes on `pagehide` only after checking the other tab's write. | S1 | V-code; C: D4 confirmed (one key `tanklook.scene`; no `storage` listener, BroadcastChannel or Web Locks anywhere in `src`); D2 confirmed (`store.ts:404-406`, `boot.tsx:58`, `App.tsx:275`) | 1-1.5 d | high | low (rule); medium (prompt) | lane | Two-tab test: tab A edits and tab B only orbits. Tab A's design survives B's activity, and B is offered Reload. **Two editing tabs (ChatGPT 7444356570):** cover a pending debounce write and a `pagehide` write that happen before the `storage` event is handled; neither tab loses committed edits silently. Reopening restores the last camera angle; a per-tab camera key counts only if it does. |
| 5 | **L7-R4** Growth preview cannot leak. The preview is resolved before Save, Share, leaving the panel or reload; it is never serialized. Undo marks become sequence numbers, which fixes the break at 200 undo steps (D6). | S1 | V-code; **D** (owner decision 2 below) | 1 d | medium-high | medium (undo internals; nets: `growtime`, `iv1`, `dx5` tests) | lane, after Nathan decides | D5 and D6 sketches pass. The 205-edit test leaves `canUndo` true. Save, Share and leave with an open preview follow the single rule Nathan picks. |
| 6 | **L7-R6** Parser reads every written field (`stemsMax`, `densMax`, `bundled`). A generic all-fields round-trip test guards future fields. | S2 (deal prices change on reload) | V-code | 0.5 d | high | low | lane | The generic test fails when a field is added to `types.ts` without a parser line. A deal scene's set-up cost is identical before and after `parseScene`. |
| 7 | **L7-R7** Compare view: undo cannot leave the panel editing the hidden tank. | S3 | V-code | 0.1 d | high | very low | lane (batch with B-1) | D8 sketch passes. |
| 8 | **L7-R8** Close both holes in the "no silent wipes" guard: clear `landing.untouched` on a history load, and define `hasWork` by `designKey`. | S1 (rare) | V-code | 0.3 d | high | low | lane | Both D9 sketches pass. A first visit still replaces the untouched landing tank without asking. |
| 9 | **L7-R10** Four small traps: glass units on construct and restore, `ask()` queued, id overflow, duplicate ids. | S4 | V-code | 0.3 d | high | very low | lane (batch with B-1) | A cm scene reports cm when constructed fresh. Two overlapping `ask()` calls both resolve. No duplicate ids after parse. |

B-1, B-7 and B-9 are safe as one batch. B-2 to B-4 belong in one lane with the real-shell regression set. B-5 goes in its own lane after the decision.

## Tier 2: stop implying unverified compatibility (advice honesty)

The cross-lane theme is **silence that reads as safe**. ChatGPT's rule: make silence distinguishable from a checked pass first (an explicit unknown state, and sourced positive warnings). Validate any default rule against plausible and implausible pairs before adopting it. Put the generator and the validator under one regression matrix.

| B | Item | Sev | Evidence | Effort | Conf | Risk | Owner | Acceptance test |
|---|---|---|---|---|---|---|---|---|
| 10 | **Generator-vs-validator regression matrix** (new, from ChatGPT). A fixture set, pinned as a test, of about 40 tanks: house examples, recorded starters, and the problem cases named by the lanes (axolotl in 5.5 gal, arowana + neon, goldfish + rooted plants, oscar in 20 long, carpet on pea gravel, all-mbuna, discus at 86 F). Each fixture records what the generator proposes and what the verdict surface says. Every Tier 2 change lands as a reviewed diff of this matrix. **Intended outputs are tracked separately from the recorded baseline, because the baseline includes known wrong answers** (ChatGPT). | S2 (enabler) | ChatGPT review | 1 d | high | none (test only) | lane | The matrix runs in CI. Every item from B-11 on shows its diff table in its PR. The axolotl, arowana and goldfish cases are present and their current (wrong) outputs are recorded as the baseline. |
| 11 | **L2-R2, stage 1: explicit "not researched" predation state.** When neither species has prey data, the pair line says "predation not researched for X" instead of nothing. **Each predator-to-prey direction is checked separately:** one checked species does not establish safety for the other (ChatGPT). No new Caution yet. | S2 | V-code (`animalfit.ts:32-39`; 90 of 124 fish without prey data; ChatGPT confirmed silence equals pass) | 0.5 d | high | low (text) | lane | Arowana + neon shows a "not researched" line. A pair where both species are `preyChecked` shows none. In the B-10 matrix no checked pair changes. |
| 12 | **L5-R1** Plant-eater and uprooter table and checks. 8 species (goldfish, silver dollar, oscar and others) currently get "nothing in it clashes". | S2 | V-code; Challenge A covers sources | 1.5-2 d | high | low | lane | For each of the 8 species, no style returns the "nothing clashes" sentence with a rooted plant present. Exactly one Plants advisory appears. Generated finishes for them contain only anubias, fern and floaters. CPO, mystery snail, rams and mollies get no advisory. |
| 13 | **L5-R2** Substrate identity mapping. 14 of 27 products are misread, and the plant gate has no UI caller. ChatGPT ranks this above a borderline light state. | S2 | V-code (`plantfit.ts:154-163`) | 0.5 d | high | none today (gate unused) | lane | A table test over all 27 products. ADA Amazonia reads soil. A carpet on Amazonia at 65 PAR with CO2 returns `thrives`; a carpet on pea gravel returns `struggles`. |
| 14 | **L8-R3** Show held-back animals with reasons, when the user searches. The default filter stays on. A held-back match appears greyed with its computed reason and a "tanks that fit" action. | S2 | V-code (the reason is computed but never shown); C: no recorded reason for hiding, and no Nathan quote. Because "Fits this tank" is a switchable filter that defaults on (R48: "N held back ... reads as intended"), greying matches on a typed search contradicts nothing. | 1.5 d | medium-high | low-medium | lane | Searching "oscar" in a 20 gal long shows the oscar greyed, with a reason naming adult size or minimum tank, and a working "tanks that fit" action. Every held-back row has reason text. Which animals Add accepts is unchanged. |
| 15 | **L2-R1, stage 0: reproduce the tank-minimum cases end to end** before any threshold change (ChatGPT). Run `tankFor` and the verdict surface, including width and the cramped flag, for axolotl, two comets, yellow tang and oscar. Hand Nathan one table. | S2 | V-code; **D** (owner decision 1) | 0.5 d | high | none (measure only) | lane | The table exists, with each species' smallest passing tank, the sourced minimum, the width, and what the verdict surface shows. Nathan rules on decision 1 using it. |
| 16 | **L8-R7** Per-line price override. A parallel cost-correctness item that does not wait on the stocking fixtures (ChatGPT). It needs its own checks: totals, undo, Save/reload and a Share round-trip. It meets Nathan's standing rule "every price: a sourced guess plus an override" (memory 2025-11-25); L8 V7 shows it is unmet for gear and animal lines. | S2 (money) | V-code | 2.5 d | high | medium (cost engine inputs) | lane | Every priced line can be overridden. The total uses the override and marks the line "your figure". Undo restores the guess. |
| 17 | **L2-R3, corrected by the challenge.** Fix the body-mass rows and refit their space factors in the same change. demasoni, labeo and scarletbadis get the family or 3D-volume mass. rummynose gets about 0.75-1.0 g at 50 mm, not the family row, which would overshoot. pandacory stays as it is. | S2 | V-code; C: survives for demasoni (1.69 g vs 4.86 g) and labeo (9.06 vs 24.4 g), both on the FishBase generic default, which `bodyvolume.json` corroborates at 1.8-2.9x; scarletbadis is a confirmed fifth row. Weakened for rummynose (only 1.28x light) and pandacory (its row is a sub-family estimate, not the default) | 0.5 d | high | low if together | lane | The new `body-mass.mjs` condition-factor check passes. Each fixed row is within 1.3x of its `bodyvolume.json` mass. Each one-tank Space reading stays within 10 %. |
| 18 | **Nitrogen reconciliation (L2-R6 + L5-R6 + L2 H1, merged).** One waste model on a feed-nitrogen budget, and a plant credit scaled by plant size and light. Measure first; ChatGPT: "reconcile nitrogen mass balance before exposing stronger numerical guidance". | S2 | V-code + H; C: the mass-balance failure survives (TAN/N fed is 1.0 for a 0.2 g fish, 0.43 at 100 g, about 0.37 for a 900 g oscar). The big-fish "2x" is weakened: against Timmons & Ebeling's 0.092 × protein (read only via a search summary), a 100 g fish is about 1.3x low. The plant-credit arithmetic survives (a stem item gives 0.00118 g N/day whatever its size or light; two stems hit the 60 % cap at about 20 small tetras), but its impact is weakened: filtration bound in only 2 of 37 expert lists (`research/audits/stocking-summary.md:74`). It still moves the nitrate and water-change advice. | 3-4 d incl. starter re-bless | medium | high (every stocking number moves) | one lane (L2 owns it) | TAN over nitrogen fed is 0.6-0.95 for every species at every feeding level. An unlit tank's `ammoniaPercent` equals `plantFreeAmmoniaPercent`. A before/after `loadPercent` table for every example, each change explained, reviewed by Nathan before merge. |
| 19 | **L2-R2, stage 2: default predation Caution by trophic level and size.** Only after B-11, validated on the matrix plus a hand-checked list of new lines. | S2 | H; ChatGPT: validate before adopting | 1.5 d | medium | medium | lane | Arowana + neon and arowana + cherry shrimp give a Caution. Common pleco + neon and yellow tang + chromis give none. Fewer than 250 new Caution pairs. In a hand review of 40 random new lines, at most 1 in 5 is called wrong; otherwise retune or drop. |
| 20 | **L5-R3 + R4** One sourced plant trait table, with temperature and chemistry cautions. Per-consumer migration and expected-output comparisons come before any old table is retired (ChatGPT). | S2 | V-code (216 of 792 cells disagree); C: data defects survive. Flowgrow gives hornwort 4-30 C (39-86 F), so the 82 F limit is wrong. Seachem: anacharis "is also sensitive to Flourish Excel". For vallisneria only large doses cause temporary melting, so it should be a caution, not "harmed". The Java fern, moss and wendtii pages were not opened. | 3.5-4.5 d | high (structure) | medium (live advice changes) | lane | One evaluation function, so advice and gate disagree in 0 cells. Before the switch, Nathan reads a before/after table of every plant at 25/40/65 PAR × 3 care levels. At 86 F exactly the five sourced plants are flagged. Hornwort is not flagged at 82 F. |
| 21 | **L8-R2, split by the challenge.** (a) Cite the temper and predator **flags**: these are cheap, since 8 of 10 sampled rows had a reputable source (Seriously Fish) within minutes. (b) Label the numeric `prey.mm` thresholds plainly as "size rule, our estimate": 0 of 10 had a source for the number. Show a "Source" link on the warning line. | S3 (trust) | V-code (54.8 % of rule fields are judgment); C: weakened. "Judgment" is fair for the numeric thresholds but overstates the flags; only 10 of the 20 sampled rows were opened | 2-3 d | medium-high | low | lane | At most 15 of the 127 flag rows stay unsourced. Every numeric prey threshold carries the estimate label. No predation or aggression Problem among the 20 most common community species shows "no source on file". The method page has an outbound link per rule family. |
| 22 | **L2-R4, R5, R7** Guard areas that scale and sum, pH-aware ammonia and blackwater notes, and evidence notes on the group, betta and nitrate lines. | S3 | V-code | 1.5 d | medium | low (text and warnings) | lane | As in L2 section 7 (the Jack Dempsey guard exceeds the kribensis guard; the ammonia note fires for all-mbuna and reef and not for neon + cory; the nitrate line cites a paper that was actually read). |
| 23 | **L5-R5** Borderline light state, with shade always applied for decisions. **Deferred** below B-13 and B-20: ChatGPT says not to gate on disputed PAR. Stage 1 only: stop "too bright" replacing shade plants. | S3 | V-code + H; C: survives. `plantfit.ts` marks shade plants as struggling above 1.4x the top of their range (70 PAR), and `finish.ts` `settle` replaces them with artificial plants or drops them; Flowgrow gives anubias "low to high" light | 0.5 d (stage 1) | high | low | lane | In the H1 script, shade plants replaced by artificial ones for brightness = 0. |

## Tier 3: first-minute continuity, then a real-user test

| B | Item | Sev | Evidence | Effort | Conf | Risk | Owner | Acceptance test |
|---|---|---|---|---|---|---|---|---|
| 24 | **L3-R1** Checklist state survives App re-renders (the 11-26 remount regression). | S3 | V-code (mechanism accepted by ChatGPT; C: confirmed. `ChecklistDock`'s `useLayoutEffect` has no dependency array, so every App render remounts `GetStarted`; only `hideState` persists) | 0.5 d | high | low | lane | A mounted regression test. After one species and one rock, the pill reads "2 of 5 setup steps done" and stays. An unfolded list stays unfolded through ten camera moves. |
| 25 | **L3-R3** The result card gets fix buttons for every "not chosen" line, and "Make it mine" opens the next undone step. | S3 | V-code | 0.5-1 d | high | low | lane | Start sheet -> "From an animal I want" -> neon -> Plan reaches a valid tank in 5 clicks or fewer. No "not chosen" line appears without a button. |
| 26 | **L3-R4, narrowed.** `nearEmpty` treats a deliberately chosen catalogue tank as work, so the Start modal stops reappearing over real minimal tanks such as a 5-gal betta setup. Equipment alone does **not** count. | S3 | V-code; C: weakened. EV1's recorded intent (`prompts/lane-EV1-first-minute.md:39`) came from a saved tank with a heater and one angelfish, so L3's "equipment counts" case contradicts the brief. A deliberately chosen tank was never considered. | 0.25 d | medium | low | lane | L3's cases 1, 2 and 4 pass. Case 3 changes: default box + one betta + a chosen filter stays **true** (EV1). A chosen catalogue tank with nothing else is false. |
| 27 | **L3-R7** Small items: Land chip scope (open since 11-25), substrate ticks the hardscape step, and copy. | S4 | V-code | 0.25 d | high | low | lane (batch with B-24) | As listed in L3 V5. |
| 28 | **Real-user test E1-E3** (L3 experiment plan). This is the first observation of real people the product has ever had. ChatGPT: test one guided path with real users before adding any door. | S3 (enabler) | H | Nathan's time: 5-15 sessions; no code | n/a | none | Nathan (recruiting), coordinator (script) | E3 medians recorded for TTFF and TTFVT. Recovery: from a missing-heater Caution, 4 of 5 reach Compatible unaided within 30 s. The comprehension check passes 2 of 3 for 4 of 5 people. |
| 29 | **L3-R2** Next-step line on the landed canvas. **Only if** the E2 baseline fails (4 of 5 novices click a productive target within 10 s). | S3 | H | 0.5-1 d | medium | low | lane, after E2 | E2 before/after on a mocked screenshot. |

## Tier 4: diversity and cadence, measured on matched fixtures

| B | Item | Sev | Evidence | Effort | Conf | Risk | Owner | Acceptance test |
|---|---|---|---|---|---|---|---|---|
| 30 | **L6-R4** fx harness hygiene: `?fx=none` and `?fx=all` cover every flag, and record or revert the `absorb` default. It makes every later A/B mean what it says. | S4 | V-code; Challenge C, claims 4-5 | 0.25 d | high | low | lane | A unit test asserts `parseFx('none')` turns every boolean off and `'all'` turns every one on. A `decisions.md` line for `absorb`, or `absorb` returned to off. |
| 31 | **L1-R3** Four small generator correctness fixes: the no-answer branch, catalogue-first in Explore, distance by type and model, catalogue tank sizes only. | S3 | V-code; C: V4 survives by trace (`gatherPool` runs `fromPropose` first, `candidates.ts:47`; with no preferences every score is 0 and the stable sorts keep propose entries first) | 1 d | high | low | lane | 0 of 100 tank candidates off-catalogue. The first Explore result on a stocked project with no answers is a catalogue look. No three consecutive looks share a world. |
| 32 | **Coverage replay before rotation** (ChatGPT, L1 C1-C3). An offline node replay over at least 20 briefs × locks × world types records pairwise distance, look coverage@k and repetition. Rotation (L1-R2) and structured distance (L1-R1) are built only if the replay shows the saturation is global. C: L1 C2 is inconclusive. The pair-session path already has no 8-look slice. About one look is drawn per round and a third to a half of challengers are new, so a session reaches 6-9 distinct looks: borderline. Time budgets read `performance.now()`, so the replay needs a stubbed clock (or a huge `budgetMs`), a fixed chooser and a checkout with `node_modules`. | S3 | H | 1-1.5 d | medium | none | lane | Per-brief distance IQR, coverage@5 and reach are reported. A written go/no-go for L1-R1 and R2 follows from the pre-set thresholds (ChatGPT 7444356570: IQR alone is a screening trigger at most. A go needs (a) how often candidates sit on the same side of the active target, plus whether sweeping the target changes the chosen contender, and (b) for rotation, a repeatable coverage@5 or repetition deficit in predeclared representative strata, with the improvement reported at a matched real-time budget. A stubbed clock diagnoses ranking, not latency). |
| 33 | **L6 D1 cadence benchmark inside PO1** (not a rewrite). Fish pose updates and frame gaps are recorded separately. One clock (L6-R1) is built only if the benchmark confirms uneven fish steps. PO1's `cad` variant already measures nearby ground. | S3 | V-code + H (ChatGPT: perceptual benefit not shown) | 0.5 d in PO1 | medium | none | PO1 | Per-scene fish-pose-update interval CV and draw-gap CV from `po1-bench`. Screening trigger only (ChatGPT): CV over 0.3 can come from a few stalls, and a steady slow cadence can have a low CV. A go needs median and p95 pose gaps, the long-gap rate and matched steady-state repeats, then a visible or measured improvement without worse frame gaps or render work. |
| 34 | **L4-R1, narrowed by the challenge.** Speed-coupled tail beat in the **live sim only** (`swimSim.ts:901`); `tailSim.ts:567` already scales the beat 0.7-1.5x with speed. Use Bainbridge, U/L = 0.75(f − 4/3), confirmed through the 2006 JEB commentary. The relation applies to body/caudal-fin swimmers only. Exempt median/paired-fin swimmers (angelfish, betta, puffers) except in caudal bursts, and anguilliform swimmers (kuhli); that exemption rests on recalled literature. Never apply it at hover (the fit gives about 1.33 Hz at zero speed). | S3 | V-code; C: weakened. Survives for `swimSim`, refuted for `tailSim` | 0.5 d | high (defect) | low | lane, behind flag | Distance per beat at most 0.75 body lengths (BL) in 100 % of moving frames. Every burst holds at least 1.5 beats. Cruise frequency changes by under 10 %. A same-seed strip goes to Nathan. |
| 35 | **L4-R2** Reversible school patch: personal delays and a shoal state (patch, not replace; ChatGPT). | S3 | V-code (29 % synchronized frames vs under 0.5 % expected) | 1.5-2 d | high | low-medium | lane, behind flag | 10 danios, 2 seeds: synchronized-slow frames under 8 %; polarization below 0.5 in 10-30 % of frames; nearest-neighbor distance 1.0-1.6 BL. |

## Tier 5: behind evidence (do not start until Tiers 1-4 report, or a named trigger fires)

| Item | Why held | Trigger to reconsider |
|---|---|---|
| L1-R1 structured distance, L1-R2 rotation and caps | B-32 must show global saturation first | B-32 go |
| L1-R4 roster variety | Touches welfare; L8 doubts its activation value. C: the question was mis-framed. Non-pool species already rank after pool species in `buildPlan`, and compatibility is guarded by `whyAnimal`, `fitIn` and `welfareProblem`. The pools encode **look coherence**, which nothing else checks. With predation silent for 90 fish, widening could pass arowana + neon. | B-10 matrix in place, plus B-11 and B-19 landed |
| L1-R5 composition variants, L1-R6 critic, L1-R7 axes, L1-R8 pool table | Need the H3 review strip and Nathan's ratings; R8 only if coverage is still clock-bound after R1-R3 | B-32 results |
| L6-R1 one clock | B-33 | B-33 go |
| L6-R2 fixture fill light | Touches SH1 shadows and "plants keep vivid colour"; perceptual hypothesis. C: the defect survives (0.08 × (1 − 0.82) = 1.4 %). There is no hemisphere, ambient or environment light in `src`. `bounce()` feeds only the PAR/light-map overlay, never the picture. The rim and water-veil terms scale with the lit level, so they are not independent fill. | Flagged A/B stills plus Nathan's pick |
| L6-R3 side-glass mirror | ChatGPT: depends on camera, angle, pane and waterline; keep experimental | Matched-view blind pick |
| L6-R5 caustics follow flow, L6-R6 refraction | Small or decision-bound; R6 is "as built vs as it looks filled" | Owner question (secondary list) |
| L4-R3 glide/schoolers, R5 height levels, R6 local-neighbor prototype, R7 behavior shows the verdict | After B-34 and B-35 | B-35 metrics |
| L4-R4 behavior-system go-live gate | C: **already decided, never built.** `research/behavior/bh1-first-slice.md:71, :82, :105` plans a per-species gate through `behaviorLive.json` (step S6), and Nathan answered "per species, as each is approved ('as we go')". `HANDOFF-archive.md:70` repeats it. S6 was never built and the file does not exist. No new decision is needed: build S6 (about 1 d) when a behavior objective resumes; L4's gate numbers can be its acceptance test. | Next behavior objective |
| L5-R7 local-light placement, L5-R8 growth | After L1's generator decisions and B-20 | B-20 landed |
| L7-R9 / L8-R5 compact share link (merged, see duplicates) | Second permanent format; ChatGPT wants real generated links and target-client checks first | Measured link lengths from real users, or decision 3 picks "check a tank idea" |
| L8-R4 price-pillar durability | ChatGPT: price is a hypothesis until coverage, accuracy and demand are shown | Telemetry (decision 4) shows price-link use |
| **Third-party content before publicity** (L8 C7; challenge D). Add an "AqAdvisor" credit link and email its author. Replace hotlinked retailer photos (about 120 Amazon, plus Bulk Reef Supply, That Pet Place, Petco, Walmart, Chewy) with plain links or official affiliate images; never self-host them. | Risk medium to medium-high for the images; the terms could not be read automatically | Part of L8-R6's launch gates; Nathan reads the retailers' terms in a browser |
| L8-R6 launch gates with dates | Not code; adopt when Nathan sets a launch objective | Nathan |
| L8-R1 event counter | Owner decision 4 | Nathan |
| L3-R5 goal door, L3-R6 Discover modes | Owner decision 3 and the B-28 results | Nathan + E-tests |

## Duplicates resolved

| Merged item | Sources | Resolution |
|---|---|---|
| Nitrogen reconciliation (B-18) | L2 D5/R6/H1 (waste model), L5 2.7/R6 (plant credit) | One lane, measure first. L2 owns the model; the plant credit is part of the same budget. |
| Share-link length | L7 H1/R9 (compact v2 of the full scene), L8 V6/R5 (lossy plan link of the stocking only) | One question: is a second format worth it? Held in Tier 5. If built, take L8's smallest-format question (reproduce the verdict exactly) and L7's requirement (reuse `parseScene` validation and versioning). |
| Silent advice | L2 predation silence, L5 "nothing clashes", L8 held-back reasons | Tier 2 items B-11, B-12 and B-14 share one principle (no silence that reads as a pass) and the B-10 matrix. |
| Checklist and landing state | L3 V1 (remount), L7 D9 (`landing.untouched` guard) | Separate fixes (B-24, B-8) in one shell area: do them in one lane or sequence them, to avoid conflicts. |
| Plant tables | L5 2.3 (`NEEDS`/`MIN_PAR` vs `RESPONSE`), L5 R3 | B-20 only. |
| Flag-gated work | L4 behavior system, L5 plant gate, L6 `absorb` | B-13 gives the plant gate a caller; B-30 records `absorb`; the behavior gate is a secondary owner question. |
| Animation cadence | L6 D1 (two clocks), PO1 `cad` variant | B-33 runs inside PO1's harness; no separate lane. |

## Conflicts, and how this backlog resolves them

| Conflict | Resolution | Needs Nathan? |
|---|---|---|
| L1 wants more species in generated designs; L8 says roster, behavior and plant depth do not drive activation | Neither is settled without users. L1-R4 is held in Tier 5; plant **honesty** (B-12, B-13) stays in Tier 2 because it is a correctness issue, not a depth investment. | No (evidence first) |
| L2's tank-minimum red lines vs the decision "volume is never a gate" | Reproduce first (B-15); then owner decision 1 | **Yes** |
| L3's goal door vs L8's "check a tank idea" first door | Owner decision 3, after B-24 to B-28 | **Yes** |
| L7: "camera alone should not autosave" vs remembered framing | Resolved without trade-off: camera gets its own per-tab key (B-4), as ChatGPT suggested | No |
| L6 fixture fill vs earlier lighting decisions (SH1 shadow depth, tang colour under blue light) | Held in Tier 5 behind a flag; must not change `CAST_DEPTH`/`KEY_SET` in the same step | Only at the pick |
| L4: replace the school sim vs patch it | Patch (B-35); a replacement only as a node prototype (L4-R6) | No |
| L5: ship the borderline light state now vs wait for LM2 | Wait; substrate identity first (B-13). Only stage 1 of B-23. | No |

## Owner decisions (with C34's recommendation)

**All four DECIDED 2026-12-05.** Nathan: "I take your rec on those 4 open quetsions". The recommendations below are now decisions, with ChatGPT's refinements from 7444356570:
1. Validate which body plans justify the width floor, and its value, before it becomes a red line.
2. Cancel stays in the preview; reload restores the last committed design.
3. Test one coherent first-minute path before choosing a door.
4. Specify the event allowlist and the treatment of request metadata before calling the counter anonymous. Note that it measures totals only, not return cohorts or user-level funnels.

They are recorded in `research/decisions.md`.

**1. Stocking-gate policy.** L2 shows the decided rules let an axolotl "fit" a 5.5 gal; 15 species pass under 0.67x their sourced minimum.

*Options:*
- (a) Keep "volume never a gate" as is.
- (b) Add a width floor as a red line (1.0x adult length, for animals that must turn), and keep volume advisory, shown as Caution below 0.67x the sourced figure.
- (c) Make volume a red line at 0.67x as well.

*Recommendation: (b), after B-15 reproduces the cases.* A width floor is a physical turning constraint, not a volume rule, so it stays inside the spirit of the decision. A Caution keeps an oscar in 125 gal yellow (L2's own preference) without blocking the long shallow tanks the decision protects.

**2. Preview Save semantics** (the growth Time preview).

*Options:*
- (a) An unanswered preview is undone on leave or reload, and Save/Share ask "keep the grown tank?" first.
- (b) Walking away keeps the growth (today's "outside edit keeps the preview" rule), with Save/Share saving what is shown.
- (c) Save the ungrown design silently (L7's original proposal; ChatGPT calls this misleading).

*Recommendation: (a).* What is saved always matches what the user confirmed, and nothing is lost silently. It costs one question at Save/Share, and only when a preview is open.

**3. The first door** (L3 goal door, "suggest a tank for my budget and space", vs L8 "check a tank idea").

*Recommendation: neither yet.* Fix continuity (B-24 to B-27) and run E1-E3 (B-28) first; both doors depend on the same continuity, and no real user has been observed. Then pick by E3 task results:
- the goal door if T4 ("$200 and a 30 in shelf") fails on today's doors;
- "check a tank idea" if people arrive with a tank in mind.

**4. Telemetry and privacy.**

*Options:*
- (a) No telemetry; watched sessions only.
- (b) A disclosed, anonymous five-to-seven-event counter on the existing Cloudflare Worker (no cookie, no identifier, no scene content, build number only), plus a "found a wrong number?" link.
- (c) A third-party analytics product.

*Recommendation: (b), after Tier 1.* It keeps the "no account, no tracking of your tank" promise. It needs no new vendor or paid service. Without it every post-launch ranking in this backlog stays opinion. The disclosure goes on the method page.

### Secondary owner questions (not blocking Tiers 1-2)

- **First-ever visit** (L8 H6/C6). Was the 11-27 revert ("I dont like this new start screen for a new tank, revert") meant to cover a first-ever visit too? Nathan 12-05: "postpone, will be done later". No default change.
- **Same first pair for everyone** (L1 C3). ChatGPT: determinism is useful for repeatability. Recommendation: keep it until B-32 shows repetition hurts; then rotate per project, not per visit.
- **`absorb` default** (L6 C5, B-30). The challenge found no approval. Commit 559173402 (12-03) flipped it on, and the VW writeup says the experiment "was meant to stay flag-off", with no check on moving water or caustics. Recommendation: either Nathan approves it as is, or it goes back to off until a moving-water check.
- **Refraction** (L6 C4). Low priority. C: the visible size readout ("Looks ... N% as big") uses the measured projection, which matches the render. The formula without the refractive index shows only under `?debug`. The open question is camera-model accuracy ("as built" vs "as it looks filled"), not a wrong number shown to users.
- **L8 stop list.** No learning-as-content, quizzes, care text, paid assistant or roster growth for its own sake. It restates decisions already in force; confirm.

## Challenge passes (summary; detail in `CHALLENGE.md`)

There were 21 open claims, checked by four read-only challengers. **Confirmed or surviving: 8** (counting "resume warnings would not nag"). **Weakened, corrected or partly supported: 10. Inconclusive: 3:**
- L1 C2 needs the B-32 replay.
- L8 C2 needs the rest of the sample.
- L8 C3 leans toward surviving.

What changed in this backlog because of them:
- **B-17:** pandacory left alone; rummynose gets a smaller fix.
- **B-18:** the big-fish "2x" softened to about 1.3x. The plant credit rarely decides the verdict.
- **B-21:** split. The flags are cheap to cite; the numeric thresholds are labeled as estimates.
- **B-26:** narrowed to EV1's recorded intent.
- **B-34:** the live sim only, with exemptions for fin-driven and eel-shaped swimmers.
- **B-4:** keeps the remembered camera, which is in the recorded spec.
- **Behavior go-live:** Nathan already decided it ("per species, as we go"), so it is no longer an owner question.
- **Refraction:** demoted. The visible readout is right.
- **New launch-gate item:** third-party content.

ChatGPT's high-confidence persistence findings were all confirmed again.

## What this backlog does not establish

- No item has been reproduced by running the app; every "V-code" item is a reading of code and data. The first lane on each tier must turn its top item into a failing test before fixing it.
- Effort figures are the lanes' estimates (judgment), unmeasured. Funnel and drop-off figures (L3, L8) are illustrative.
- Rankings across tiers follow ChatGPT's order and C34's judgment, not measured user impact. B-28 and decision 4 are how that changes.
