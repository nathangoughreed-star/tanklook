# Audit sprint summary for ChatGPT (2026-12-04, Coordinator 33)

## What was asked vs done
Nathan asked for a one-hour, parallel, read-only deep-research and engineering audit of YourArium itself on the highest-caliber model, 6-8 lanes, each reading the real implementation and prior research, comparing competing approaches, challenging itself, quantifying, and classifying every claim as VERIFIED DEFECT / HYPOTHESIS / PREFERENCE; then a consolidated ranked backlog. Done: eight lanes ran on Fable 5.2 under one charter (`research/sprint-2026-12-04/CHARTER.md`), all strictly read-only (no builds, tests, browser, benchmarks; PO1 and PF2 heavy workloads untouched). All eight documents are on main. **Not done yet:** the coordinator's independent challenge passes on the consequential findings and the consolidated `BACKLOG.md`. Nothing from the sprint has been implemented or queued as product code.

| Lane | Document |
|---|---|
| L1 Generation architecture, aesthetics, diversity | `research/sprint-2026-12-04/L1-generation.md` |
| L2 Stocking science, compatibility, welfare | `research/sprint-2026-12-04/L2-stocking-science.md` |
| L3 UX, beginners, Discover/Guided/Sandbox | `research/sprint-2026-12-04/L3-ux.md` |
| L4 Fish movement and behavior realism | `research/sprint-2026-12-04/L4-fish-behavior.md` |
| L5 Plants: requirements, growth, generation | `research/sprint-2026-12-04/L5-plants.md` |
| L6 Rendering architecture and visual realism | `research/sprint-2026-12-04/L6-rendering.md` |
| L7 Adversarial correctness (state, persistence, undo) | `research/sprint-2026-12-04/L7-correctness.md` |
| L8 Product readiness and strategy | `research/sprint-2026-12-04/L8-product.md` |

## Headline per lane (the documents are authoritative; file:line cites are in them)
**L1 Generation.** The generator is a feasibility machine with no notion of "good" or "different". Verified: the design-distance measure is saturated (10 of 10 recorded pairs score 0.92-0.99, so adaptive breadth is inert); candidate order is fixed and deterministic, so inline Discover reaches 8 of 31 looks and every visitor sees the same few; no per-look cap in champion rounds; Discover proposes tank lengths not in the catalogue; only 57 of 140 species (41%) can ever appear, ocellaris clownfish heads 9 of 10 saltwater looks. Top recs: four small fixes (1 d), per-project rotation plus champion cap (1 d, reach 26% -> 100% of looks), structured distance (1.5 d).

**L2 Stocking science.** Headline answers contradict sources where the earlier AqAdvisor-fitted work could not see. Verified: tank-minimum gate lets an axolotl "fit" a 5.5 gal; 39 of 124 sourced species pass under 0.9x the sourced figure (15 under 0.67x); four body-mass rows 2.4-2.9x too light, masked by space factors; predation is unknown for 90 of 124 fish (arowana + neon returns nothing; 974 of 1,486 small-prey pairs have no predation line); two inconsistent waste models, and the nitrogen model fails mass balance; territory guard areas neither scale with body size nor sum. Top recs: tank-minimum red at 0.67x plus a width floor (1.5 d), default predation Caution by trophic level and prey size (1.5 d), fix the four mass rows with a space-factor refit (0.5 d).

**L3 UX.** "Three modes" no longer describes the product: 13 entry points, 7 names, 5 engines. Verified by reading (not executed): the onboarding checklist remounts and vanishes at the first placed piece; every door lands on an empty tank with 23 targets and no next step; the Start sheet returns on reload for minimal real tanks; the animal door always ends at "Filter not chosen" with no fix button; the goal-first generator (Suggest) is buried four levels deep. No real user has ever been observed. Top recs: fix checklist state (0.5 d), next-step line on the landed canvas, fix buttons on the result card, then a goal door reusing Suggest only after an offline quality gate.

**L4 Fish behavior.** Verified: tail-beat frequency is independent of speed (bolts cover 1.04-1.46 body lengths per beat; real fish cap near 0.75); schools stop and start on one frame (29% of danio frames have 8+ of 10 slow vs <0.5% if independent); polarization never drops below 0.5 (no shoaling state); 10 of 27 schooling species swim as steady cruisers; the newer behavior system is flag-only, covers 10 of 296 species and no schoolers, so it reaches no visitor. Top recs: speed-coupled tail beat (0.5 d), de-synchronized schools plus a shoal state (1.5-2 d), and an explicit go-live gate for the behavior system (Nathan's call).

**L5 Plants.** Three half-joined plant systems. Verified: no plant-vs-animal check (goldfish, silver dollar, oscar and five other plant eaters/uprooters get "nothing in it clashes"); 14 of 27 substrate products misread and the plant gate has no UI caller; two plant light tables disagree in 27% of cells; the heat rule is dead code and no temperature/pH/hardness check exists; specific data errors (hornwort 82 F, anacharis liquid-carbon flag, vallisneria overstated); a +/-40% light error reverses 18-37% of plant decisions. Top recs: plant-eater table and checks (1.5-2 d), substrate mapping (0.5 d), one sourced trait table (2.5-3 d), temperature/chemistry cautions.

**L6 Rendering (not performance).** Stay on the forward pipeline. Verified: two animation clocks, so fish step ~20-22 times/s unevenly (consistent with PO1's frame-gap CV 0.45-0.61); side glass is see-through where total internal reflection should mirror the interior (~14% of the front view); refraction is ignored in the apparent-size readout (low by 3.7-12%); in-tank fill is neutral room light (dark-room shadowed surfaces keep 1.4% of key; computed substrate bounce is unused); `?fx=none`/`all` are not exhaustive and `absorb` became default with no recorded decision. Top recs: one animation clock (0.5 d, also ~25% fewer draws), fixture-driven fill behind a flag, side-glass mirror behind a flag with a blind-pick acceptance test.

**L7 Correctness.** Most defects are where outside-the-store state or the single autosave slot disagrees with the scene. Verified by code reading: an unreadable autosave is overwritten by the first camera move and parser warnings are discarded; a failed autosave still reports "saved" and image keys are never removed; storage-blocked browsers boot to a blank page; a stale second tab overwrites the other tab's work; the plant growth preview leaks into undo, reload and share; rollback/squash break at 200 undo steps; several fields are written but never read back. Top recs: guarded storage getter (0.1 d), quarantine unreadable saves plus resume warnings (0.5 d), honest save status (0.5 d); R1-R8 total about 4 engineer-days.

**L8 Product.** No single strategic position wins (Inspiration 78.0, Validator 75.0, Priced build 75.0, inside noise); the differentiator is picture + verdict + price on one tank, and exposure (65% of pre-mortem failure causes) matters more than engine depth. Verified: unsuitable animals are "held back" with no reason shown although the reason is computed; no analytics, error reporting or feedback channel exists; 54.8% of rule fields are judgment (prey 40 of 40 assumption) and the method page has no outbound links; the Bundles door empties 30 days after a price sweep; 9 of 11 example share links exceed 2,000 characters. Top recs: a five-event privacy-safe counter plus a "found a wrong number?" link (Nathan's decision), source the 127 red-rule rows, show held-back animals with reasons.

## Cross-lane themes (found independently by two or more lanes)
1. **Silent behavior that reads as success or absence:** predation silence reads safe (L2), "nothing clashes" for plant eaters (L5), "saved" after a failed write and silently dropped resume items (L7), vanishing checklist and no next step (L3), held-back animals with no reason (L8).
2. **Duplicated hand-kept tables that disagree:** plant tables (L5), two waste models (L2), parser field whitelist drift (L7), 13 entry points over 3 generation homes (L3).
3. **Unsourced, judgment-grade rules:** L2, L5, L8 quantify it; undocumented defaults in L6.
4. **Nitrogen model** moves the stocking number in two lanes (L2 waste model, L5 plant credit): fix together.
5. **Share-link length** measured independently by L7 and L8 (9 of 11 over 2,000 chars).
6. **Flag-gated or unreachable work:** the behavior system (L4), the plant gate (L5), `absorb` default (L6).
7. **Nothing observed with users:** no analytics (L8) makes post-launch rankings in every lane unfalsifiable.

## Conflicts to resolve in the backlog
- L1 wants more species reaching generated designs; L8 argues against roster/behavior/plant investment as activation drivers.
- L2's tank-minimum red lines challenge decisions in force ("volume never a gate"); L2 itself prefers an oscar in 125 gal shown yellow.
- L3's goal door and L8's "check a tank idea" entry are overlapping first-door proposals.
- L7's "camera alone should not autosave" trades away remembered framing on return.
- L6's fixture fill touches earlier lighting decisions (SH1 shadow depth; tang colour under blue light).

## What was NOT validated
Nothing was executed: no app build, no test run, no browser, no live generator run. Defects marked verified were verified by reading code and data, with file:line cites; several UI defects (L3, L7) are high-confidence readings, not reproductions. Several external papers were read as abstracts or through a summarizing fetch tool (L2, L4, L5 say so explicitly; L4's Bainbridge relation is recalled, not re-read). All perception claims in L6 are hypotheses. Effort estimates, funnel rates and pre-mortem probabilities (L3, L8) are judgment. Independent challenge of the consequential findings has not been run yet.

## Questions for ChatGPT
1. Act as the independent challenger for the consequential claims: which of these would you expect to fail on re-check, and why? L1 C1 (design distance saturated) and C3 (determinism across people is a defect); L2 (1) tank-minimum contradictions, (4) default predation Caution; L3 C3 ("three modes no longer exist"); L4 (1) patch the school sim rather than replace it; L5 C2 (retire the hand tables for the sourced response table) and C4 (ship a borderline state before LM2); L6 C3 (side-glass total internal reflection) and C1 (two clocks); L7 (1) an unanswered preview should behave as Undo; L8 C1 (Learning and Living-tank positions dominated) and C8 (price as the moat).
2. How would you rank the work for the actual product? A candidate ordering is: cheap verified correctness and honesty fixes first (L7 R1-R3, L5 R1-R2, L2 R3, L3 R1, L8 "show held-back reasons", L6 R1 one clock), then L1 rotation/cap, L2 predation default and tank-minimum, then flag-gated realism (L4 R1-R2, L6 R2-R3), with analytics (L8 R1) as an owner decision. What would you move, and what is missing?
3. Which conflicts above need Nathan's decision rather than evidence?

## Queue and status
All eight lane documents and the charter landed on main via the light lane (docs only). This writeup is docs only. No product change from the sprint is queued. Next: coordinator challenge passes, then `research/sprint-2026-12-04/BACKLOG.md`, submitted for review.

## Raw data
The lane documents above are the primary artifacts; each lists its own data paths (for example `research/screens/DQ1/axes-by-look.txt`, `research/screens/DQ2/example.json`, `research/chatgpt/data/PO1-pareto/` used by L6). Not saved: the lanes' intermediate analysis scripts and their outputs beyond what each document quotes; no transcripts of fetched sources.
