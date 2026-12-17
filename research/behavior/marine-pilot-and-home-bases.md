# Marine pilot proposal and staged persistent home bases (R409; DF05 / DF12; 2026-12-17)

Research and planning only. No code, no default, no gate changed. Extends R326 (program 1), R208 / R210, R322. Source for the stocking: the owner's report (held privately); the saved design itself was NOT available to this lane, so tank size and the exact cardinalfish are unconfirmed.

## 1. Owner's tank, mapped to catalog ids (src/data/species.json, origin/main 71edab992)
| Owner's fish | Catalog id (live row, art) | tl mm | level | Note |
|---|---|---|---|---|
| Tailspot blenny | `tailspotblenny` (art tailspotb) | 65 | low | |
| Royal gramma | `royalgramma` (royalgrammab) | 80 | low | |
| Firefish goby | `firefish` (firefishb) | 90 | low | |
| Yellow watchman goby | `watchman` (watchmanb) | 120 | zone bottom | |
| Two cardinalfish | UNCONFIRMED: `banggai` (Banggai, `group: shoal`, `pair`) or `pajamacardinal` (Pajama, level mid) | 80 / 85 | | Do NOT use `cardinal` / `cardinalc`: those are Cardinal tetra (freshwater). Ask the owner which one. |

Tank size and configuration: not available. Needed: the saved design or its dimensions.

## 2. Which species first (recommendation, not an approval)
1. **Yellow watchman goby (home / burrow pilot).** It is the owner's own example, it is the clearest "has a home" species of the five, and its main verifiable behaviors (stay near an entrance, retreat on alarm, sentinel posture) fit the existing `home: owned` + `hover` machinery with a new place tag. It also exercises the hardest case (partner shrimp), so it should be the second slice, not the first; do the home mechanics first on the species that need nothing else.
2. **Royal gramma (cave-bound territorial, first marine slice).** Closest to what `mind.ts` already does for peacock gudgeon / kribensis (owned cave-mouth or crevice, a range, dart back when startled), mid-water excursions, and a documented odd pose (orients to the nearest surface, so upside down under a ledge) that is a visible, checkable behavior. Lowest new-code cost, best test of the existing system outside freshwater.

Proposed order: gramma (reuse owned `crevice` / `cave-mouth`, add `surface-relative` pose) then watchman goby (burrow place + sentinel; shrimp optional). Firefish (hover over a burrow, retreat), blenny (perch on rock, graze) and cardinalfish (group, retreat into branching structure) follow on the same place kinds. Nathan decides the order; this is a recommendation.

## 3. Source-grounded ethograms
Source method: pages actually fetched and read are marked READ; items known only from a search result summary are marked SNIPPET (not read in full, treat as a lead). No percentages, rates or time budgets are given because none were found; all numbers below are exactly those the source states.

### Yellow watchman goby (Cryptocentrus cinctus)
Sources: READ https://en.wikipedia.org/wiki/Yellow_prawn-goby ; READ https://www.aquariumofpacific.org/onlinelearningcenter/species/watchman_goby ; READ https://reefbuilders.com/2015/12/11/the-hardy-colorful-nano-friendly-yellow-watchman-goby ; SNIPPET (search summary only) Karplus and Tsurnamal film analysis of tactile communication in Cryptocentrus steinitzi + Alpheus (https://cris.huji.ac.il/en/publications/film-analysis-of-the-tactile-communication-between-cryptocentrus-/ returned 403, not read), and the review Karplus and Thompson 2011, "The partnership between gobiid fishes and burrowing alpheid shrimps" (not read; a lead to verify).
- Habitat: sandy bottoms, coastal reefs, lagoons, mangroves, tide pools, to about 82 ft (25 m); shares a burrow with an alpheid shrimp (Wikipedia, Aquarium of the Pacific).
- WHO DIGS: the shrimp. Aquarium of the Pacific: the alpheid shrimp "dig and maintain" the burrow; Reefbuilders: the shrimp digs, the goby does not. The SNIPPET adds that the goby is not as effective a digger, which is not established by a page we read. So: a goby with no shrimp must NOT be shown excavating by default; a visible dug entrance and sand pile belongs to the shrimp (stage 4, optional, and only if a shrimp partner is stocked).
- Division of roles: the goby stands guard at the entrance; the shrimp keeps an antenna on the goby and reads its body language (Reefbuilders; Aquarium of the Pacific: they communicate by antenna touch). Tail-flick warning is SNIPPET-level.
- Night: groups of one or two gobies and one or two shrimp retreat into the burrow, shrimp close the entrance (Aquarium of the Pacific).
- Without the shrimp: higher predation risk (Aquarium of the Pacific); so a goby with no burrow should be shy and stay near any cover.
- Food: small invertebrates (amphipods, copepods, bivalves, worms) and algae (Aquarium of the Pacific); sinking food can be target-fed into the burrow (Reefbuilders).
- Social: relatively peaceful to most species; not with other shrimp gobies except a mated pair (Reefbuilders). Spawns in the burrow, male guards and fans eggs (Aquarium of the Pacific); breeding is out of scope.
- Captive: good jumper (Reefbuilders); 20 gallons minimum, sand and rubble (Reefbuilders, Wikipedia).
- NOT found: time spent at the entrance vs away, excursion distance, startle thresholds. Unknown; do not invent. Needs a research request (next RR-BV).

### Royal gramma (Gramma loreto)
Source: READ https://en.wikipedia.org/wiki/Royal_gramma
- Depth 3-60 ft; stays more toward the bottom but feeds from mid-water (page).
- Stakes out territories across rocks and crevices, has favorite hiding places, darts back into holes when startled (page).
- Orients parallel to the nearest surface: may swim vertically or upside down under ledges; normal (page).
- Defends territory; gape display as a warning; chases small fish; may be aggressive in nano tanks (page).
- Kept singly or in pairs; groups need a crevice per fish (page). Planktivore, also cleaner (page).
- Tends to stay in one area (page). No daily pattern given. NOT found: numeric excursion range.

### Firefish goby (Nemateleotris magnifica)
Source: READ https://en.wikipedia.org/wiki/Nemateleotris_magnifica
- Reef, 20-230 ft; usually hovers just above the bottom facing into the current, waits for prey; adults in sandy burrows alone or in pairs; retreats to the burrow when threatened; monogamous; sometimes jumps (aquarium note) (page).
- NOT found: how far from the burrow, how long a retreat lasts. Unknown.

### Tailspot blenny (Ecsenius stigmatura)
Sources: READ https://www.aquariadise.com/tailspot-blenny-care/ (a retail care page, weak); SNIPPET search summary of several care guides; https://en.wikipedia.org/wiki/Ecsenius_stigmatura READ (only a colour-change note: pink marking when threatened; nothing on habitat).
- Spends most of its time outside its burrow foraging rockwork for algae and small invertebrates; scoots across the bottom; may establish and defend a sizeable territory; wants mature rock for hiding; jumper (aquariadise). Rock perching is SNIPPET-level.
- NOT found: primary ethology for this species. Weakest source base of the five.

### Cardinalfish (species unconfirmed)
- Banggai: READ https://en.wikipedia.org/wiki/Banggai_cardinalfish: hovers above and retreats into long-spined urchins and branching coral; stable groups of about 9, lagoon groups to 500; fairly sedentary with homing back to the group when disturbed; diurnal; paternal mouthbrooder; pairs defend spawning territories.
- Pajama: READ https://en.wikipedia.org/wiki/Pajama_cardinalfish: schooling, strict hierarchy in small groups without dominating aggression; socially monogamous mouthbrooders. Wikipedia gives no shelter or activity pattern; NOT found.
- Two fish is below the group sizes reported; behave as a pair; no source here gives pair behavior in a tank.

### Source quality
All READ pages are encyclopedic or hobby sources. None gives time budgets. The goby/shrimp primary literature (Karplus) is a lead only. Recommend a ChatGPT research request (RR-BV-7) per species in the house format, asking for primary or ethology citations; the answer is then integrated into `research/bio/`, like RR-BV-1.

## 4. Staged persistent-home-base plan (extends, does not duplicate)
What exists (read in source, origin/main 71edab992; not re-validated live):
- `src/behavior/mind.ts` `MindSpec.home`: `kind none | shared | owned`, `tags`, `range` (body lengths), `pose`, `roam`; behavior `home` chosen by `w.home`.
- `src/behavior/affordance.ts`: `Place` has `tag, p, n, cover, capacity, owner, users`; `claim(p, fish, owned)` / `release(p, fish)` (exclusive owner; shared capacity). PlaceTag set: cave-in, cave-mouth, overhang, crevice, root-mass, stem-thicket, open-sand, open-gravel, glass, surface, perch.
- `src/behavior/species.json`: owned homes for peacockgudgeon (cave-mouth/overhang, range 10, hover), kribensis (range 5), bristlenose (cave-in, ceil); kuhli shared. No marine row.

Stages (each default-off behind `?bhsp=<id>`, one species at a time, no gate flip):
- **S0 (data only, no code):** add `gramma` marine rows to `species.json` (home owned, tags crevice / cave-mouth / overhang, range, pose). Verify the existing system accepts a catalog id that is not a freshwater pilot (bodyOf, PILOTS wiring in `species.ts`). Expect small code to map marine catalog ids to a body kind.
- **S1 persistence:** the home must outlive state changes: store claim per fish id in the sim (already `owner`), re-claim after a map rebuild by nearest-matching place (same item, nearest `p`) instead of by place id, since ids are positional (`places.length`). Edits invalidate: rebuild the map only on an item add/move/remove (debounced), not per frame; re-evaluate homes of fish whose place vanished.
- **S2 selection:** choose by tag preference, capacity, size fit (fish body vs `width` / hollow opening), cover (>= species minimum), and clearance; exclusive claim; losers pick the next or go homeless (behave as `shared` / roam). Species without a home (`none`) never claim.
- **S3 behavior around the home:** hover / perch at the entrance (existing `pose`), excursions within `range`, retreat to the home on startle (existing `escape.tags`), night retreat only if a day/night clock exists (out of scope per BH1: no day/night; do NOT add one here).
- **S4 (optional, watchman only, needs Nathan and a shrimp):** a shrimp partner entity that digs; a localized, state-changed entrance mound (one small mesh per home, updated only on state change). The goby never digs. Requires: a shrimp species row with `forage.kind: 'dig'` semantics, a terrain-edit hook, and Nathan's approval; none of it exists.

### Validation cases (all node sim unless stated)
1. Two fish, one home: exactly one owner; the other homeless without a teleport (speed bound per step, max step under 0.3 BL like the L4-R4 gate).
2. Three fish, two homes; five fish, none (no homes: no crash, falls back to explore/rest).
3. Home removed or moved while owned: fish relocates by swimming (continuous pose), claim released.
4. Home added later: a homeless fish may adopt it at its next pick, not instantly.
5. Tank edit rebuild: claims survive by item identity (S1); no double owner after rebuild.
6. Path and mesh clearance: entrance approach path does not cross rock/glass; clip-frame rate under 0.2 % and floating under 0.5 % (house bar, `behaviorCrawlerWatch` style probe).
7. Persistence across save/reopen: a home is derived, not stored, unless Nathan wants it saved; decide (genuine question below only if it matters).
8. Real elapsed time: sim step uses dt; run 1 h of sim time and compare behavior shares across frame rates (30 vs 60 vs tab-throttled).
9. CPU cost: report two numbers separately, legacy sim vs gated behavior sim, per fish and per frame (node `behaviorCost.test.ts` style, plus one in-page). Prior light figure: mixed sim adds about 0.03-0.05 ms with 4 corys (BV1, 2026-12-06).
10. Glass and other animals: fish body envelope (not center) vs glass; two homes not within one body length.

### Affordances a future procedural-hardscape lane must expose
For each rock/wood/cave piece: (a) hollow volumes or pockets with an opening point `p`, outward normal `n`, opening width/height, depth and clearance (so size-fit and path checks work); (b) tags `cave-in`, `cave-mouth`, `overhang`, `crevice`, plus a new `burrow-mouth` for sand-substrate entrance; (c) a stable item id and a regeneration event (seed or edit) so claims survive or invalidate; (d) capacity per opening; (e) collision proxy that matches the mesh (bounded, no per-frame rebuild); (f) cover value; (g) a ground-contact point and substrate surface height at the entrance (for the optional mound); (h) plant/moss attach points not overlapping openings. Current source reads these from `affordance.ts` builders for placed caves, rock piles (R212 pockets) and wood roots; a procedural lane must emit the same fields, not a parallel structure.

## 5. D04 note
The apparent yellow-fish tail past the glass (D04) is unverified. A watchman is 120 mm tl (4.7 in); check the body/fin envelope against glass in the saved tank with deterministic telemetry before concluding. Not diagnosed here. D07 (fin attachment) is a separate model question.
