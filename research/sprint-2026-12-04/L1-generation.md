# L1: Aquarium generation: architecture, aesthetics, diversity, constraint satisfaction

Sprint 2026-12-04, lane L1. Read-only research. Code read at `origin/main` 3d247d070 (build 4441). Nothing in the product was changed.

**The short version.** The generator is a careful feasibility machine with almost no notion of where it is in the space of possible tanks. Every check it runs asks "is this allowed?"; none asks "is this good?" or "is this different from what the person has already seen, in a way a person would notice?". The one number meant to answer the second question (the design distance) is pinned between 0.92 and 0.99 for every catalogue design on record, so the machinery built on it (adaptive breadth, target distance, the pair chooser) has nothing to work with. Combined with a fixed try order and no randomness anywhere, the result is that every new person sees the same few looks, the inline Discover panel can reach at most 8 of the 31 looks, and a recorded four-round session offered Dutch Garden as the challenger three times.

Classification used throughout: **VERIFIED DEFECT** (reproducible from code or recorded data, path given), **HYPOTHESIS** (plausible, with the experiment that settles it), **PREFERENCE** (taste, labelled).

---

## 1. Scope and what I read

**Implementation (read in full unless noted):** `src/scene/discover.ts`, `candidates.ts`, `pairGen.ts`, `breadth.ts`, `designAxes.ts`, `constraints.ts`, `scorePolicy.ts`, `pairFacts.ts`, `sizeTiers.ts`, `starter.ts`; `src/explore/pool.ts`, `rank.ts`, `candidate.ts`, `gate.ts`, `constants.ts`, `aspects.ts` (features and vocabulary); `src/scene/recipes.ts` (stops, tweaks, `recipeBase`, seed search), `items.ts` (composition: `starterStyle`, `DESIGNED_FOCI`, `rolledStyle`, `STYLES`), `archetypes.ts` (registry, measured by script), `ui/discovery/animals.ts` (`rosterPlan`), `ui/discover/logic.ts` (the inline Discover call), `reeval.ts` `adaptToTank`, `physics.ts` `rescaleTank`, `scope.ts`, `quickPrefs.ts` `readQuickPrefs`.
Not read: `blend.ts`, `brief.ts`, `builds.ts`, `combine.ts`, `defaults.ts`, `discoverySession.ts` beyond their use at the call sites above; `hardgen.ts`, `scapes.ts`, `placement.ts` (the piece-level drawing). See section 8.

**Research:** `research/design/discovery-algorithm-audit-2026-11-11.md` (the P1-P4, G1-G2, L1-L2, I1-I3 findings that DQ1-DQ5 fixed), `research/design/explore-cost-spike.md` (pool timings and survivor counts), `research/screens/DQ1/axes-by-look.txt` (the four design axes for 36 looks), `research/screens/DQ2/example.json` (a recorded four-round A/B session with pool metrics and full snapshots), `research/starters-after-se2.tsv`, `research/sr-starter-full.md`, `research/roster-expansion-plan.md`, `research/plan-guided-start-kits.md`, `research/plan-path1-animal-first.md`, `research/research-sims.md`, `research/decisions.md`, `research/taste-tree/` (file list only).

**Measurements (light scripts, node over data files and the pure registry; no build, no test run, no browser):**
1. Registry census: import of `src/scene/archetypes.ts` (type-only imports, so Node 24 runs it directly).
2. Look order: a 30-line replica of `pairGen.lookOrder` over the real registry.
3. Recorded session: token sets and distances recomputed from the snapshots in `research/screens/DQ2/example.json` with a copy of `tokensOf` / `contentDistance`.
4. Axis statistics over `research/screens/DQ1/axes-by-look.txt` (saturation, covariance eigenvalues, nearest neighbours).
5. Species exposure: `STYLES` pools parsed from `src/scene/items.ts` against `src/data/species.json`.
The scripts were scratch files and are not committed; each is small enough to rewrite from the description beside its result.

**What earlier work already settled (not re-derived here):** preferred ranges must rank and not filter (P1), Avoid must stay reachable (P2), features must be read from the design (P3), first-four-found (G1), stocking philosophies (G2), cache versus taste (I1). The 11-11 audit's own conclusion was "the architecture is right; the behaviour is incomplete". Section 5 says where I disagree with that.

### 1.1 How the generator actually searches (as built)

```
nextPair / nextCandidates
  gatherPool: a fixed sequence of sources, stopped by a clock or by "coverage"
    1. propose(): 5 producers x 3 variants on the CURRENT scene (regenerate plants / hardscape / animals / both, resize tank)
    2. one catalogue look at a time, in lookOrder: explorePool(only: [look]) -> rosterPlan/stockTier -> recipeBase -> gate
    3. (first pair only) the looks again at 3 sizes; then 3 more propose rounds
  every design -> ingest(): confine -> fitGear -> checkProposal -> equipment rules -> experience gate
                  -> verdictOf -> scoreScene + firm gate -> hard quick prefs -> verdictOf again -> finalCheck
  pool -> rankEligible -> (first pair only) diversify -> choosePair / chooseChallenger
```

It is **rejection sampling in a fixed order under a clock**: no step predicts whether a look can pass before paying for it (apart from the cheap bare-build screen inside `explorePool`, `src/explore/pool.ts:120-122`), no step chooses what to generate next from what the pool lacks, and the only stochastic-looking parts (seeds) are fixed functions of the project. `grep Math.random` returns nothing in `pairGen.ts`, `discover.ts`, `candidates.ts`, `src/explore/*`, `recipes.ts`, `sizeTiers.ts`, `ui/discovery/animals.ts`.

Size of the space, measured: 87 archetypes, 47 with a recipe, 42 after brackish is withheld, **31 in the live aquarium scope** (21 freshwater, 10 saltwater) drawn from 15 layout ids. Seven saltwater archetypes share the single layout `reef`. At up to 3 tank sizes each, the whole catalogue space is about 93 rows.

---

## 2. Verified defects

### V1. The design distance is saturated, so adaptive breadth and the pair chooser have no signal (explore regime)
- **Code.** `dist = max(fingerprint distance, content distance)` (`src/scene/pairGen.ts:378`). Content distance is `1 - Jaccard` over tokens, and every item contributes a token that includes its position in 60 mm bins (`src/scene/pairFacts.ts:130-136`, `:142`). Two designs that do not share item positions therefore share only a handful of tokens, whatever they look like.
- **Recorded data.** In `research/screens/DQ2/example.json` (5 distinct designs, 10 pairs) every pairwise content distance is between **0.921 and 0.992** (median 0.968). Pairs of the *same look* at different sizes (Dutch Garden 20.7 vs 42.5 vs 78.8 gal) score 0.921-0.961, almost the same as Dutch Garden against Iwagumi (0.990). The `pairDistance` the engine itself recorded (0.992, 0.941, 0.958, 0.968) equals my recomputed content distance to three decimals in all four rounds, so the content term is the maximum every time. The fingerprint term cannot exceed 0.75 inside one world (`src/explore/candidate.ts:43-47`: the 0.2 world and 0.05 water terms are zero), so it never wins.
- **What depends on it.**
  - `targetDistance` is 0.20 to 0.45 (`src/scene/breadth.ts:83`). `chooseChallenger` scores `-|d - target|` (`pairGen.ts:404`). With every catalogue candidate at 0.92+, that term reduces to "take the smallest d", and the breadth number (structure, learned confidence) no longer changes how far the challenger sits. Adaptive breadth (lane AB5) is inert whenever the challenger comes from a catalogue look.
  - `choosePair` maximises `d` (`pairGen.ts:392`) over values that differ by a few hundredths; the differences are token-count artefacts (a 175-item scene has more tokens than a 48-item one), not looks.
  - The weights are also inverted against what a keeper cares about: replacing the whole animal community moves the fingerprint by at most 0.20 (`candidate.ts:46`) and a planted scene's content distance by about 0.08 (3 fish tokens of about 76), while the same look redrawn in a different tank size moves it by 0.92+.
- **Scope of the claim.** Single-layer variations of one scene (an animals-only or plants-only regenerate) do land in the usable 0.05-0.5 range, so the mechanism works in the refine regime. It is the explore regime, where the candidates are catalogue looks, that has no dynamic range. n = 10 pairs from one recorded session; the structural reason (position-binned tokens) makes the result general, and H1 tests the remaining case.

### V2. Champion rounds have no per-look cap; the same look returns in other sizes while most looks are never drawn
- **Code.** The stratified pool (`diversify`, with `FAMILY_CAP = 2`) runs only for first and fresh pairs: `strat = first && ...` (`pairGen.ts:473-474`). In champion rounds the pool is the raw usable list, and "already shown" is matched by content key only (`pairGen.ts:453`, `:466`), so the same archetype in another tank size is a new candidate.
- **Recorded data.** In `research/screens/DQ2/example.json` the challengers of the four rounds are Dutch Garden 20.7 gal, **Dutch Garden 42.5 gal**, Iwagumi 42.5 gal, **Dutch Garden 78.8 gal**: one look in three of four rounds, all tagged strategy `out-of-family`. `looksTried` goes 3, 1, 2, 3: after four rounds no more than 3 looks had been drawn in either pool (today's catalogue has 31 in scope).
- **Why it happens.** V1 (the smallest `d` wins, and same-look-other-size is marginally the smallest) plus V3 (the order restarts at the head of the registry).
- The record is from DQ2 (2026-11-11). The lines cited are from current `main`; the mechanism is unchanged.

### V3. The try order is fixed and the generator is fully deterministic: every new person gets the same looks, and 8 looks is the ceiling of the inline Discover panel
- **Order (replicated over the real registry, no card answers, aquarium scope):** 1 dutch-garden, 2 iwagumi-stone-garden, 3 blackwater-creek, 4 lps-coral-garden, 5 stone-wood-sculpture, 6 reef-arches, 7 blue-glow-reef, 8 clownfish-anemone, 9 silk-plant-natural, ... 21 castle-coloured-gravel, 26 themed-scene, 31 axolotl-den (`pairGen.ts:287-313`).
- **No randomness.** Seeds come from `orig.layout.seed` (`src/scene/discover.ts:188`), rosters from a fixed hash of `archetype|species` (`src/ui/discovery/animals.ts:103`, `:160`), compositions from the first seed of a fixed list that passes the progression test (`src/scene/recipes.ts:515`, `:533`). Two people with the same answers see the same first pair and the same sequence after it.
- **Ceiling.** Inline Discover asks for `n: 1` (`src/ui/discover/logic.ts:292-293`) and cuts the look list to `round(1 + breadth x 7)` (`src/scene/candidates.ts:100`, `:139`): **8 looks for Explore (26 % of 31), 4 for Remix (13 %)**, one size each (`sizesAtFirst: true`, `bigPass: false`, `candidates.ts:153`). When those are used up the panel says "Only N designs fit, and you have seen them all" (`logic.ts:296`) with 23 looks never tried. For a person with no card answers the 8 are always the list above.
- **Positions 6, 7 and 8 are three reefs in a row**, an artefact of the splice at `pairGen.ts:309`. Four of the eight Explore looks are saltwater, which the cost spike priced at $1,636 and up and which "never appears under $600" (`research/design/explore-cost-spike.md`, headline table). A budget-limited beginner's Explore universe is therefore the 4 freshwater looks at positions 1, 2, 3 and 5.
- **Dead branch.** The DS3 rule "a broad first pool holds a decorative family: the third freshwater look is the castle" is guarded by `lp ? undefined : ...` (`pairGen.ts:308`), where `lp = c.prefs?.arch`. On both live paths `prefs` is always set and `arch` is always an object (`quickPrefs.ts:180`, `pairGen.ts:514`, `candidates.ts:135`), so the branch never runs: the castle is at position 21, not 3. It runs only when `lookOrder` is called without prefs, which is how a unit test would call it.

### V4. In the Explore preset, the first results are variations of what the person already has
`gatherPool` generates the current-scene proposals first (`candidates.ts:47`). With no stated or learned preference every score is 0 (`scorePolicy.ts:44-69` has only preference terms), `diversify` sorts stably (`pairGen.ts:352`), and inline Discover returns `pool.slice(0, 1)` (`candidates.ts:155`). So "Explore: Very different directions" (`breadth.ts:99`) first returns a regenerate of the current scene, then a second one (`PROPOSE_CAP = 2`, `pairGen.ts:348`), and only then a catalogue look. Applies to any non-empty project without card answers. Verified by reading; not executed (section 8).

### V5. `propose()`'s own diversity selector cannot discriminate
- The "tech" axis is the **length** of a JSON string in base 36 (`discover.ts:161`): two different lights with equal-length JSON are "the same", one light at 6500 K versus 10000 K is "different".
- `distance` adds 1 whenever the sources differ (`discover.ts:163`), and every source string is unique (`"plants #1"`, `"plants #2"`, `discover.ts:198`), so the minimum distance is always at least 1 and the stop "nothing meaningfully different left" (`bd < 1`, `discover.ts:243`) can never fire.
- The `style` and `sizeClass` axes cannot differ among regenerate variants of one project (the layout id and the tank do not change).
- The sort for `explore` ends in `a.size - b.size` (`discover.ts:238`): among equals the **smallest** change wins, against the comment on line 236 ("explore / solve prefer spread").
Net effect: the selection among a project's own variations is by verdict, then by least change.

### V6. The tank producer proposes tanks that are not products
`{ ...w.tank, L: Math.round(w.tank.L * f) }` with `f` in 1.25, 0.8, 1.5, 1.1 (`discover.ts:154`). Only the length scales; depth and height stay. A 36 x 18 x 16 in tank (the 44.9 gal in the recorded session) becomes 45, 28.8, 54 or 39.6 in long. None of the four is a length in `src/data/tanks.json` (146 rows: the catalogue has nothing between 36.4 and 47.3 in, or between 48.8 and 59 in, and its nearest to 28.8 is 29.5). The same line carries a spread whose two arms are both `{}`. Whether the stale catalogue model then misprices the candidate is H5.

### V7. The aesthetic descriptors carry about 2.7 dimensions, one of them "is it a reef", and none describes composition
From `research/screens/DQ1/axes-by-look.txt` (36 looks):

| axis | saturated at +1 or -1 | distinct values | what it actually separates |
|---|---|---|---|
| natural | 34 of 36 (all at +1.00) | 3 | the two artificial looks; duplicates `plantMode` |
| lush | 16 of 36 | 17 | planted versus not; no resolution above 24 pieces per sq ft |
| colourful | 10 of 36 | 17 | reef versus not: reef family mean 0.98 (n = 10), others -0.17, 10 of 26 at the -0.75 floor |
| ordered | 2 of 36 | 31 | the only continuous axis |

Covariance eigenvalue shares 0.43, 0.41, 0.11, 0.04; participation ratio **2.70 of 4**. **16 of 36 looks have a twin within 0.15 on every axis**; all seven `reef`-layout archetypes fall into three twin clusters (reef-arches, reef-skyline, mixed-reef, reef-islands are within 0.07 of each other). The looks occupy 16 of 81 coarse cells.

What `designAxes` cannot see at all (`src/scene/designAxes.ts:36-60`): piece **sizes** (so no focal point and no scale hierarchy), piece **heights** against depth (no foreground / midground / background), the **distribution of mass along the tank** (no negative space, no side-weighted versus centred), **direction** (line 55 counts any tilt as disorder, so an iwagumi whose stones all lean the same way, which is the convention, scores as less ordered than one with upright stones), and the **animals** (line 22 says so: the fish, the main colour in most freshwater tanks, are not read).

Related fact, not a defect on its own: **no term anywhere scores quality.** `scorePolicy.scoreBreakdown` has stated, learned and feedback terms only; `discover.ts:164` scores a proposal by its count of issues. "Good looking" exists only as construction rules inside the recipes: rock size tiers (`recipes.ts:446-448`), plant height following the groups (`items.ts:582`), complement backgrounds (`recipes.ts:110`), the density progression test (`recipes.ts:533`). Those rules apply to catalogue looks at their tuned seed. The current-scene producers draw with `rolledStyle` (`items.ts:583`: piece scale 0.65 to 1.45, one of five group patterns, random lean) and nothing checks the result.

### V8. Stocking exposure: 41 % of the animals can appear, and one fish leads 9 of 10 saltwater looks
Static count from the look pools (`items.ts:628` onward) and the named headliners (`recipes.ts:194`), against the 140 aquarium-scope species with full rows in `src/data/species.json`:

| category | in any pool or headliner | never pooled |
|---|---|---|
| freshwater fish | 41 of 95 | 54 |
| saltwater fish | 9 of 29 | 20 |
| freshwater invertebrates | 3 of 12 | 9 |
| saltwater invertebrates | 4 of 4 | 0 |
| **all** | **57 of 140 (41 %)** | **83** |

A species outside the look's pool can enter a roster only after every pool species has been tried: pool species rank at -50 and below, the rest at 0 and above (`animals.ts:160`), under a cap of 14 tries (`animals.ts:180`) and at most 4 kinds. The headliner is the first pool animal that fits (`recipes.ts:203-211`) and is always kept (`animals.ts:193`): the modal headliner is **ocellaris clownfish for 9 of 10 saltwater looks**, and neon or cardinal tetra for 10 of 21 freshwater looks. Nerite snails are in the pool of 20 of 31 looks.
**The art is there and unused:** of the 81 species that are in no look's pool at all (land looks included), **71 have an approved build-B model** in `src/data/fishLive.json` (122 approved in total; 51 of the 59 pooled species have one). Seventy-one finished fish models can reach a generated design only by the fallback path below.
This is an upper bound on exposure (41 % can appear; fewer do). The roster expansion plan (`research/roster-expansion-plan.md`, target 150-170 species, "choose additions by how many good designs they enable") adds species to the data; unless they are also added to a pool they will not be generated. That link is missing from the plan.

---

## 3. Hypotheses (each with the experiment that settles it)

**H1. A plants-only reseed of one scene in the same tank already scores 0.8 or more.** Reasoning: about 70 plant tokens, each `(variant, x bin, depth bin)` over roughly 15 x 8 bins; a reseed keeps few. If true, V1 extends to the refine regime for planted tanks. *Experiment:* with `?debug`, run Refine on a planted project and read `pairDistance` from the pool metrics (`PoolMetrics.pairDistance`, already emitted). 5 minutes. Decisive either way.

**H2. Catalogue compositions are left-handed.** At seed 1 a look uses its designed groups (`items.ts:545-567`). Of the 20 designed layouts, **17 put the main group at x = 0.25 to 0.38 of the length, 1 on the right (arid), 2 centred or symmetric**; of the 13 in aquarium scope, 11 are left and none right. Seeds other than 1 pick a side at random (`items.ts:588`), and 3 of the 5 recorded designs were at seed 1. *Experiment:* over the debug pool dump, compute the size-weighted centroid of the hardscape for each catalogue candidate; the hypothesis holds if more than 65 % sit left of 0.47. *If true,* a mirrored twin of every look is free variety (R5).

**H3. Shuffled compositions are visibly weaker than tuned ones often enough to matter.** `rolledStyle` draws scale, group pattern and lean independently, with no check. *Experiment:* one strip of 40 images (20 catalogue looks at their tuned seed, 20 current-scene shuffles, unlabelled and interleaved), Nathan marks each good / fine / poor. The hypothesis holds if the "poor" rate of shuffles is at least twice that of tuned looks. This strip is also the calibration set for R6.

**H4. A kept plant can end up floating or buried after a hardscape-only candidate.** `confine` checks only that parents exist and pieces are inside the glass (`discover.ts:116-120`); no step on the candidate road tests one piece against another (a search of `discover.ts`, `pairGen.ts`, `proposal.ts`, `gearFit.ts`, `finalCheck.ts`, `verdict.ts` for overlap or collision handling finds only id renumbering). With Plants switched off and Hardscape on, the plants come back at their old positions and lifts over new rock. *Experiment:* an audit function over the debug pool: for each kept plant with `lift > 0`, is there a hard piece under it within its footprint; for each kept piece, does a new hard piece's box contain its centre. Count per 100 candidates.

**H5. A tank-resize candidate is judged on its old catalogue model.** `adaptToTank` and `rescaleTank` change `S.tank` only (`reeval.ts:55-80`, `physics.ts:122-127`); `product` is not among the tank properties (`locks.ts:25-29`), and `handOff` sets it by hand for that reason (`reeval.ts:215`). `tankModelOf` prefers `S.product.model` (`pairFacts.ts:40-41`), so the estimate's gallons, footprint and the size and space gates would use the old tank while the card's gallons use the new dimensions (`pairFacts.ts:116`). *Experiment:* in `?debug`, open Tank in Discover on a project made from a catalogue look and compare the card's gallons with `estimate.gal` for a `tank #n` candidate.

**H6. Under a firm budget, affordable looks exist outside the 8 the inline panel tries.** The cost spike found 0 to 7 survivors of 130 under a firm $300 (`explore-cost-spike.md`); their positions in the order are not recorded. *Experiment:* list the survivors' archetype ids from the spike's pool mode against the order in V3. If any sits past position 8, the panel reports "nothing more fits" while something does.

---

## 4. Preferences (taste, labelled as such)

- **P1.** Dutch Garden as the first look everyone meets. It is a high-effort style (recorded at $1,082 for 20.7 gal and $2,876 for 78.8 gal) and the least like what most people picture as "a fish tank". I would lead with an approachable planted community. Nathan's call.
- **P2.** The composition rules I would encode (main group near a third or 0.38 / 0.62 of the length rather than centred; one dominant piece; tallest at the back; a single lean direction; a contiguous open area of a quarter to a half of the floor; accent colour as a minority) are common aquascaping teaching, not measurements. I did not read sources for them in this sprint, so they are offered as candidate features to test against Nathan's ratings (H3, R6), not as rules.
- **P3.** Fish should count toward "colourful". A school of cardinals in a green tank is the colour. This needs a per-species colour datum that I did not look for.
- **P4.** A person should be able to get "the same look, mirrored" and "the same look, other composition" on request. Today a look has exactly one drawing per tank and roster.

---

## 5. Competing approaches and decisions

### 5.1 Search architecture

| | A. Today: ordered rejection sampling under a clock | B. Constraint propagation (bounds first) | C. Archetype grammar (compose axes) | D. Precomputed pool table, select then validate |
|---|---|---|---|---|
| What it is | generate in registry order, validate each, stop on coverage or time | compute cheap lower bounds per look and size (minimum gallons, bare-build cost, footprint), prune and order before drawing | a look = skeleton x composition x mirror x planting x stocking philosophy x size, generated on demand | every look x size x stocking row built once per release with its descriptors; at run time pick a diverse, preference-matched set from descriptors, then validate only the picks |
| Space considered before choosing | 3 of 31 looks in the recorded first pair (7 designs in 1.66 s) | same looks, fewer wasted draws | larger space, same blind order | **all 93 rows** (selection costs microseconds) |
| Diversity | accidental (order) | accidental | high in principle, unmeasured | chosen explicitly (MMR over descriptors) |
| Latency | 0.4 s per candidate at the median, reef scenes 1 to 3.6 s mean (`explore-cost-spike.md` 1.1) | saves the rejected draws only | worse (more to draw) | validation only: about 65 ms per design (1,660 ms - 3 x 0.4 s, over 7 designs, one recorded round) |
| Constraint handling | exact, after the fact | exact plus early pruning | exact, after the fact | bounds in the table prune; exact validation unchanged |
| Cost | 0 | 2 days | 3 to 5 days plus art review | 3 to 4 days; a CI step of 40 to 220 s |
| Main risk | sameness (V2, V3) | none, but small win alone | untuned compositions look worse (H3) | table drifts from code; does not cover owned-tank or hard-exclusion contexts |

**Decision: D as the selector, with B's bounds stored in the table, and a small part of C (mirror and composition) as extra rows once a critic exists.** Reasons: (1) the measured problem is not that validation rejects too much (recorded yield 1.0 with no limits) but that selection sees 10 % of the space; only D changes that. (2) The cost spike already recommended memoised rosters and "a small generated table" on 11-02 (its points 2 and 4); the runtime memo was built, the table was not. (3) A fully learned ranker is not available: votes live in each person's brief, and I found no cross-user data source in the code I read.
**Where I disagree with the 11-11 audit:** it judged the architecture right and asked for "stratified sampling ... within a measured latency budget". Stratifying what a clock happened to let through is still sampling the head of a fixed list. Selection has to happen before generation, which needs the descriptors up front.
Fallback: any context the table does not cover (a Required tank, hard species exclusions) uses today's path unchanged.

### 5.2 Distance and diversity

| | Token Jaccard (today) | Structured perceptual distance | Learned embedding |
|---|---|---|---|
| Range on recorded catalogue pairs | 0.92 to 0.99 | designed to span 0 to 1 | unknown |
| Explains itself | no | yes (per-term breakdown, like `scoreBreakdown`) | no |
| Data needed | none | none; calibrate on about 30 rated pairs | far more than exists |

**Decision: structured distance**, a weighted sum of bounded terms: world (0.25), layout id (0.15), composition class and handedness (0.10), animals (0.20: Jaccard weighted by each species' share of visible body length, so the centrepiece counts more than the snails), size class (0.10), plant density class (0.10), palette class (0.10). Token Jaccard stays only as the exact-duplicate key (`keyOf`), where it is right. Selection by MMR (score minus lambda x nearest-chosen similarity) replaces the threshold pruning in `diversify`; it degrades smoothly where thresholds either keep or drop.

### 5.3 Aesthetic model

| | Construction rules only (today) | Hand-built critic over the scene | Ranker learned from votes |
|---|---|---|---|
| Covers shuffles and user edits | no | yes | yes |
| Risk | unchecked output | encodes my taste, not Nathan's | too little data; none shared across people |

**Decision: a critic, built experiment-first** (R6): compute candidate features, keep only those that separate Nathan's own good / poor ratings, use it first as a debug readout, then to reject the bottom of the shuffles. It never outranks a stated preference and never becomes a default without his yes (variants never silently become defaults).

### 5.4 Determinism versus variety
Keep reproducibility (tests, the cache, a shareable result) but key it to the project, not to the registry: one integer derived from the project id rotates the look order inside each preference tier and picks composition and mirror. Same project, same sequence; a different project, a different one. Chosen over `Math.random` (irreproducible, breaks the cache signature) and over today's fixed order (V3).

---

## 6. Self-challenge

| Finding | Strongest argument against | Survives? |
|---|---|---|
| V1 distance saturated | Ten pairs from one session three weeks old; refine-regime variations do land mid-range, and breadth was designed mainly for refinement. | **Yes, narrowed.** The claim is the explore regime. The cause is structural (position tokens), not sample noise. H1 could widen it. |
| V2 same look repeated | "Size is a real design variable" (lane AB5) was a deliberate choice; showing Dutch Garden at 20, 42 and 79 gal is that feature working. | **Yes.** `FAMILY_CAP = 2` on first pairs shows the intent was to bound repeats; champion rounds simply never got the cap. Three of four rounds with 28 looks unseen is not what "out-of-family" promises. |
| V3 fixed order, 8-look ceiling | Card answers reorder the list, so an engaged person steers it; 8 looks was a latency choice. | **Yes.** The cards are optional by product decision, so the no-answer path is a main path. The ceiling is a slice of a fixed list, not a time bound: 23 looks stay unreachable however long the person keeps asking. |
| V4 variations first | With one liked card, a catalogue look scores +0.6 and leads. Unexecuted. | **Probably.** It holds exactly when the score is flat, which is the default state. Needs one run (section 8). |
| V7 axes thin | The axes were calibrated for card matching, not as an aesthetic model, and the file predates four newer looks. | **Yes for the data** (saturation is arithmetic). The "no quality term" part is a fact; that one is needed is H3. |
| V8 species exposure | Pools are curated on purpose: habitat fit, and fish whose models are approved. Widening risks odd pairings. | **Partly.** Habitat and welfare gates (`worldHas`, `suits`, `sound`) already exist outside the pools, so widening slots 2 to 4 through them is safe; headliners should stay curated. Model approval is not what the pools protect: 71 of the 81 never-pooled species already have an approved model. |
| Architecture D | A table adds a second path and a staleness risk for a personal project; the simpler fixes (R1 to R3) may be enough. | **Open.** R1 to R3 fix what a person sees first and are cheap. D is worth it only if, after them, coverage is still bounded by the clock. Ranked accordingly, and sent for challenge. |
| Critic (R6) | Taste is Nathan's; the project rules record a painted fish style and a muted plant tone pass that he rejected. | **Only as an experiment.** No gating until features are validated on his ratings. |

---

## 7. Recommendations (ranked)

Metrics used below, all computable from the existing `?debug` hooks (`PoolMetrics`, `ScoredRow`) plus a short offline script:
- **Look coverage@k:** distinct archetypes among the first k designs shown in a session with no preferences.
- **Catalogue reach:** share of the 31 in-scope looks that can ever be shown in a given entry point.
- **Distance spread:** interquartile range of pairwise distance over a pool dump.
- **Invariant violations per 100 shown designs:** non-catalogue tank dimensions, product model not matching dimensions, floating or buried kept pieces (the H4 audit).
- **Quality proxy:** the share of rounds answered "Like neither" (already stored on each comparison).

| # | Recommendation | Benefit (measured baseline to target) | Effort | Confidence | Regression risk |
|---|---|---|---|---|---|
| R1 | Structured distance replaces token Jaccard for choosing | distance spread on catalogue pairs 0.05 to at least 0.30; breadth becomes effective | 1.5 d, 3 files | high | medium: every threshold moves |
| R2 | Per-project rotation of the look order; look cap in champion rounds; lift the 8-look ceiling | coverage@5 3 looks to 5; reach of inline Explore 26 % to 100 %; no look more than twice in 12 rounds | 1 d, 2 files | high | low |
| R3 | Four small correctness fixes (V3 dead branch and reef run, V4, V5, V6) | removes known-wrong behaviour; violations to 0 for tank dimensions | 1 d, 3 files | high | low |
| R4 | Stocking variety: rotate headliners, let non-pool species compete for slots 2 to 4 | species that can appear 41 % to at least 65 %; no fish leads more than 40 % of a world; puts 71 finished models in play | 1.5 d, 2 files | medium | medium: needs L2's welfare read |
| R5 | Mirror and composition as generated variants of a look | compositions per look and tank 1 to as many as pass review (up to 10) | 1.5 d, 2 files | medium | medium: untuned compositions (H3) |
| R6 | Aesthetic critic, experiment first | "poor" shuffles removed before showing; a quality readout in debug | 1 d experiment, then 2 d | low to medium | low while it is a readout |
| R7 | Rebuild the design axes | saturated axes 2 of 4 to 0; twins 16 of 36 to at most 6 | 1 d, 2 files | medium | low: ranking only |
| R8 | Pool table: select from descriptors, then validate | space considered before the first choice 10 % to 100 % | 3 to 4 d, new script plus 3 files | medium | medium: staleness, second path |

**R1. Structured distance.** *Files:* new `designDistance(a, b)` in `src/scene/pairFacts.ts` with a per-term breakdown; `pairGen.ts:378` (`dist`), `:128` (`MIN_PAIR`), `candidates.ts:149` (the 0.06 near-duplicate), `breadth.ts:83` (`targetDistance`). Terms and weights as in 5.2; `keyOf` unchanged for exact duplicates. *Experiment:* dump one pool of at least 60 designs with the debug hooks, compute old and new distance offline, and have Nathan rate 30 pairs "same / similar / different / very different". *Acceptance:* (a) same look at another size: median 0.35 or less (today 0.92 to 0.96); (b) different world: 0.80 or more; (c) interquartile range over the dump 0.30 or more; (d) Spearman correlation with the 30 ratings 0.6 or more; (e) in a replay of the recorded session, the challenger's distance to the champion tracks `targetDistance` within 0.15 in at least 3 of 4 rounds.

**R2. Rotation, caps, ceiling.** *Files:* `pairGen.ts` `lookOrder` (rotate each preference tier by `hash(project id)`; keep liked first and Avoid's reserved slot), `pairGen.ts:473-474` (apply a "this archetype was already shown n times" penalty and a cap of 2 in champion pools), `candidates.ts:139` (replace the hard slice with "continue down the order while unseen looks remain and the person keeps asking"; keep 8 as the per-call work bound, not the universe). *Experiment:* a node replay of the order for 50 project ids; a 12-round scripted session. *Acceptance:* over 50 ids every in-scope look leads a first pool at least once (today 1 fixed list); in 12 rounds with no preferences at least 9 distinct looks appear and none more than twice (recorded today: 2 catalogue looks in 4 rounds); inline Explore reaches all same-world looks before saying "you have seen them all".

**R3. Small fixes.**
- `pairGen.ts:308`: test "no liked or avoided card" (`!lp || (!lp.interested.length && !lp.avoid.length)`) instead of `lp`; `:309`: interleave the remainder so no three consecutive looks share a world. *Acceptance:* with no answers the castle (or the themed scene) is in the first three freshwater looks, and positions 1 to 8 hold at most one run of 2 saltwater looks.
- `candidates.ts:144-155`: in the `explore` objective with looks available, order catalogue looks ahead of current-scene variations when scores tie. *Acceptance:* first Explore result on a stocked project with no answers is a catalogue look.
- `discover.ts:161-163`, `:238`: compare lights and tech by their type and model fields; drop the source term from `distance`; for `explore` break ties by larger change. *Acceptance:* a unit case where two variants share a source family and differ only in stocking bucket yields distance 1; `bd < 1` fires when all remaining candidates match a chosen one.
- `discover.ts:154`: resize to the nearest catalogue tanks above and below (`catalogueSizes`), set `product` to that model, drop the empty spread. *Acceptance:* 0 of 100 tank candidates with dimensions that match no catalogue model; H5's check passes.

**R4. Stocking variety.** *Files:* `recipes.ts:203-211` (`focalAnimals`: when the look has no named animal, choose among the pool animals that fit by `hash(project id | archetype)` instead of the first), `ui/discovery/animals.ts:160` (give a non-pool species that passes `worldHas` and `suits` a rank inside the pool's range for slots 2 to 4, with a small novelty bonus). Welfare is untouched: every roster still passes `sound` and the strict gate. *Experiment:* static recount (the script in 1) plus a full `rosterPlan` run over the pool on an idle machine. *Acceptance:* species appearing in at least one roster 65 % or more of the 140; no species heads more than 40 % of a world's looks (today 90 % for saltwater); welfare rejection rate unchanged. Coordinate with L2 before building.

**R5. Mirror and composition variants.** *Files:* `recipes.ts` `recipeBase` (accept `comp` and `mirror`; mirror is `x -> L - x` and yaw negated, applied in `finish`), `explore/pool.ts:87-91` (`sceneOf` key includes them). The composition picker already exists (`items.ts:529`). Per-archetype allow-list, since `TWEAKS` fixes the composition where it defines the archetype (reef-arches is `v`). *Experiment:* H2 first; then a review strip per look. *Acceptance:* hardscape centroid left of centre in 40 to 60 % of catalogue candidates (H2 baseline expected above 65 %); at least 3 compositions per look approved by Nathan for at least 10 looks. Depends on H3 or R6 for unreviewed combinations.

**R6. Critic, experiment first.** *Step 1 (1 day, no product change):* compute for the H3 strip: dominance (largest hardscape volume over second largest), main-group position, open-floor share on a 12 x 6 grid and its largest connected part, height-against-depth rank correlation, circular variance of lean directions, accent share. Keep a feature only if it separates Nathan's "good" from "poor" with AUC 0.65 or more. *Step 2:* `src/scene/critic.ts`, shown in `?debug` beside the score breakdown. *Step 3 (needs his yes):* drop current-scene shuffles in the bottom decile inside `propose`. *Acceptance for step 3:* on a fresh strip the filter removes at least half of his "poor" and at most a tenth of his "good".

**R7. Design axes.** *Files:* `designAxes.ts`, `scorePolicy.ts` (the `AXES` list). Remove `natural` as an axis (keep `plantMode`); rescale `lush` and `colourful` by pool quantiles so no more than a quarter of looks sit at an end; read direction coherence instead of raw tilt in `ordered`; add the animals to `colourful` once a colour datum exists (P3). *Acceptance:* on a regenerated `axes-by-look.txt`: no axis with more than 25 % at +1 or -1 (today 94 % and 44 %), participation ratio 3.3 or more of the remaining axes scaled to 4, twins at 0.15 at most 6. The onboarding cards that write these axes need their weights rechecked in the same change.

**R8. Pool table.** *Files:* new `scripts/build-pool.mjs` (the `moved-numbers.mjs` pattern: load the pure modules, write `src/data/pool.json` with, per row, archetype, tank, roster, stocking philosophy, the R1 descriptors, the R7 axes, lower-bound set-up cost and minimum footprint; scenes stay generated on demand); `candidates.ts` and `pairGen.ts` (choose rows by MMR over descriptors and preference score, then `ingest` only those); a CI check that the table matches a fresh build. *Experiment:* build the table once and replay the recorded brief offline: how many rows pass the bounds, how far apart the chosen 12 are. *Acceptance:* the first choice is made over at least 90 % of in-scope rows; first-pair time at or under the recorded 1.66 s; under a firm $300 the first pool contains every survivor the exhaustive pool finds (H6). Do after R1 to R3, and only if coverage is then still bounded by the clock.

**Suggested order:** R3, R2, R1 (about 3.5 days, all high confidence, all visible to a person in the first minute), then the H3 strip (feeds R5, R6), then R4 and R7, then decide R8.

---

## 8. What I could not check

- **Nothing was executed against the live generator.** PO1 and PF2 were running benchmarks, and a full pool costs 95 to 219 s of CPU (`explore-cost-spike.md`). V4, V5 and V6 are from reading; V1 and V2 rest on one recorded session from 2026-11-11 plus current code. A single `?debug` session on an idle machine confirms or refutes V4, H1 and H5 in about ten minutes.
- **Real rosters.** V8 is the static upper bound from the pools. The actual species frequency needs `rosterPlan` run over the 93 rows.
- **The piece-level drawing** (`hardgen.ts`, `scapes.ts`, `placement.ts`, `starterItems`): I did not read how pieces avoid each other inside one draw, so H4 is limited to what `confine` does afterwards.
- **`blend.ts`, `builds.ts`, `combine.ts`, `defaults.ts`, `brief.ts`:** read only at their call sites. Combine's repair loop (`pairGen.ts:568-604`) looked sound and is not assessed.
- **Terrarium and paludarium paths** are outside the live scope and were only counted.
- **Aquascaping sources** for P2 were not read; the conventions are stated from general knowledge and marked as preference.
- **`axes-by-look.txt` is from 2026-11-11** and lacks the four looks added since (castle, themed scene, white sand, big fish).
- **Whether a unit test covers the dead branch in V3** (I inferred it from the code comment "DS1 test G"; I ran no tests).

---

## Needs independent challenge

**C1. The design distance is saturated and adaptive breadth is inert for catalogue candidates (V1).** Consequential: it means the tuning done in AB5 and DQ2 on `targetDistance`, `MIN_PAIR` and the challenger strategies was tuning noise in the explore regime. *Evidence:* `pairGen.ts:378`, `pairFacts.ts:130-142`, `breadth.ts:83`; 10 of 10 recorded pairs at 0.921 to 0.992 in `research/screens/DQ2/example.json`, the engine's own `pairDistance` matching content distance in 4 of 4 rounds. *Question for the reviewer:* in a fresh `?debug` session of at least 8 champion rounds, is the challenger's `pairDistance` ever below 0.8 when it comes from a catalogue look, and does it move at all as `breadth` falls from 1.0 toward 0.55? If either answer is yes, V1 is wrong as stated.

**C2. Selection must come before generation (5.1, R8).** Consequential: it contradicts the 11-11 audit's "the architecture is right" and proposes a build-time artefact. *Evidence:* 3 of 31 looks drawn before the recorded first choice; the fixed order in V3; 0.4 s per candidate. *Question:* after R1 to R3, with per-project rotation and no 8-look slice, does a 12-round session still fail the coverage target (9 distinct looks)? If it passes, R8 is unnecessary and should be dropped rather than built.

**C3. Determinism across people is a defect, not a feature (V3, 5.4).** *Evidence:* no `Math.random` on the generation path; fixed registry order; fixed hashes. *Question for Nathan through the coordinator, not a routine one:* is "two people with the same answers see the same first pair" intended? If yes, R2 reduces to the cap and the ceiling fix and the rotation is dropped.

**C4. Widening rosters beyond the look pools (R4).** Touches stocking, which is L2's ground. *Question for L2:* are `worldHas`, `suits` and `sound` sufficient guards for a non-pool species in slots 2 to 4, or do the pools encode compatibility knowledge that those checks lack?

**C5. V4 (Explore shows variations first)** is from reading only and affects the first impression of the main entry point. *Question:* on a stocked project with no card answers, preset Explore, is the first inline result's source a `propose` variation? One click settles it.
