# B-21: sources for the biological compatibility flags (lane RF1, R307, 2026-12-05)

Nathan's request (12-05): "Research and source the biological compatibility flags and distinguish sourced facts from estimated
numeric thresholds." Scope: the four `KEEP_RED` fields in `src/ui/stockSummary.ts` (temper, nip, slow, prey), which keep a red
Problem line with the tag "(our judgment: no source on file)". Research and data only. No rule value, warning text or UI code
changed. The visible "Source" link is a later step that needs its own approval.

## Result

Counts are field rows in `src/data/ruleStatus.json` for the 99 species that had a judgment status in these fields. "Sourced" means
the status is cited, derived or researched; "judgment" means claimed, assumption or unsourced.

| Field | Rows | Judgment before | Judgment after | Newly sourced | Estimate (numeric) |
|---|---|---|---|---|---|
| temper | 167 | 80 | 39 | 41 | - |
| nip | 8 | 5 | 0 | 5 | - |
| slow | 5 | 3 | 2 | 1 | - |
| **flags total** | 180 | **88** | **41** | **47** | - |
| prey (flag) | 40 | 40 | 40 (see below) | flag stated for 36 | **40 of 40 `prey.mm` (+1 `prey.young`) labelled "estimate: size rule"** |

Of the 47 newly sourced flags, 34 rest on a tier-1 page (Seriously Fish, FishBase, Animal Diversity Web, a public zoo, aquarium,
university or government page) and 13 on a tier-2 page (a named specialist publication: TFH, Reef Builders, Practical
Fishkeeping, Fishkeeping World, Aquarium Source). Wikipedia, forums and shop or dealer pages were not used.

**Acceptance: "at most 15 flag rows remain judgment": not met (41 remain).** The reasons are below. None of the 41 can be
sourced honestly without changing a value:

| Why it stays judgment | Rows |
|---|---|
| The page contradicts the app's value (section "Contradictions") | 10 |
| Nathan's earlier "kept" decision wins over a later batch | 3 (angel temper, kribensis temper, betta slow) |
| The page points to a different level than ours (softer or harsher), or only to fighting within its own kind | 14 |
| No acceptable page states it (mostly land invertebrates, marine fish, an anemone) | 14 |

So 24 of the 41 are value questions, not sourcing gaps (10 contradictions and 14 pages that point to a different level). The
remaining sourcing gap is 14 rows, 14 of 88 (16 %).

## Follow-on R310 + R311 (Nathan 2026-12-05, "Approve all three"; second entry)

**R310: the 10 contradicted temper values now take the source's value** (`src/data/care.ts`; each row in `B21.json` carries
`was`, the new `ours`, and the decision):

| Species | Was | Now | Source (tier) | Status now |
|---|---|---|---|---|
| Denison barb | 1 | 0 | Seriously Fish (1): "Generally peaceful making it an ideal resident of the well-researched community aquarium" | cited |
| Emperor scorpion | 1 | 0 | Animal Diversity Web (1): "emperor scorpions are rather timid by nature" | cited |
| Redclaw crayfish | 2 | 1 | SRAC fact sheet 244, Mississippi State (1): gregarious, adults non-aggressive, juveniles more aggressive | researched (quote is in a PDF the checker cannot read; NSW DPI's HTML page returns 403) |
| Orange dwarf crayfish (CPO) | 1 | 0 | TFH (2): "Compared to many other crayfish, C. patzcuarensis is quite a peaceful species." | cited |
| Axolotl | 0 | 2 | Aquarium Source (2): "Axolotls can actually get quite aggressive with fish and other animals in the tank." Aggressive toward most tankmates = 2 on our scale (the first report suggested 1; 2 is the page's level) | cited |
| Snowflake moray | 1 | 0 | TFH (2): "attractive, peaceful, and smaller than most other morays" | cited |
| Bicolor blenny | 2 | 0 | Reef Builders (2): "relatively peaceful, though it may squabble with perceived resource competitors, such as other blennies or species that are very similar" (TFH: "usually well behaved in the mini-reef") | cited |
| Naso tang | 1 | 0 | TFH (2), genus level: "the most peaceful genus of surgeonfish" | cited |
| Yellowtail blue damsel | 1 | 0 | TFH (2): "one of the more peaceful species in this genus" | cited |
| Tailspot blenny | 0 | 1 | Practical Fishkeeping (2): "Territorial towards other similar fish including conspecifics". Name confirmed: the page lists "Scientific name: Ecsenius stigmatura" and "Tailspot blennies display a dark round mark on the caudal peduncle" | cited |

The emperor scorpion and pink-toe `solo` questions were not approved and are unchanged.

**R311: predation lines with a sourced flag.** The `prey` rule now carries the predation flag's status apart from the size cut-off:
`provenance.ts` `Rule.flag` (set by the behaviour-only branch: cited when a quote was found on the page), copied into
`ruleStatus.json` as `preyFlag` by the generator in `test/hvNoRedAudit.test.ts`. A red "would eat it" line whose only judgment is
the cut-off now reads "(eats smaller fish (sourced); size cut-off is our estimate)", or "animals" for a predator that is not a
fish or takes only invertebrates (crayfish, axolotl, herps, spiders, the copperband). It is still red and still `keptRed`. Same
text in the habitat tile's compatibility line (`territory.ts compatLine`). `preyFlag` is sourced for 37 of 40 predators; CPO,
Cajun dwarf crayfish and pink-toe tarantula keep "(our judgment: no source on file)".

**Counts after both entries:** temper judgment 80 → 29, nip 5 → 0, slow 3 → 2; flags total **88 → 31**. Prey size cut-offs:
40 of 40 estimate (unchanged by design); predation flag sourced 37 of 40.

**Diff (RM1 matrix):** `node scripts/matrix-baseline.mjs` regenerated `test/fixtures/matrix/baseline.json` with **no change**.
None of the 40 fixture tanks shows a predation red line or holds a re-rated species in a pair that fires. So the effect was
measured with a pair sweep instead: every pair of catalogue species in which one is a re-rated species or a predator (2,786
pairs, the same tank set-up as `hvNoRedAudit`), behaviour lines before (the first entry + RM1) and after:

| Change | Lines | Driven by |
|---|---|---|
| Retag: "(our judgment...)" → "(eats smaller fish/animals (sourced); size cut-off is our estimate)" | 1,003 | R311, every "would eat it" / "may eat its small ones" line of the 37 predators with a sourced flag |
| "too aggressive for it" removed | 198 | bicolor blenny 2→0 (81), redclaw 2→1 (82), axolotl as a victim (18), tailspot blenny as a victim (17) |
| "too aggressive for it" added | 188 | axolotl 0→2 (84); the six species now 0 become targets of temper-2 fish (about 17 each: Denison, CPO, snowflake moray, naso tang, yellowtail blue, bicolor blenny) |
| "would harass its long fins" removed / added | 30 / 10 | six species 1→0 stop harassing long fins (5 each); tailspot blenny and axolotl start (5 each) |
| harass lines that lost the judgment tag | 2 | redclaw now researched |
| pea puffer "best kept in a species-only tank" (Caution) | -5 / +1 | follows the tankmate's temper |

The new wording appears on predation lines only (0 elsewhere). The colour of every retagged line is unchanged.

### Tank minimums quoted in provenance.ts follow R309 (C34 addition, same entry)

TW1's R309 (48f6626dd) stopped averaging tank minimums in `tankmin.json`. Each species now uses the lowest figure that two counted pages accept. Fifteen provenance `says` quotes still ended in the old average. They now quote the figure `tankmin.json` uses. The page list is kept and only the averaged figure is replaced. These are audit text only, so nothing in the app changes.

| Species | Old quote (averaged) | Now (tankmin.json) |
|---|---|---|
| Kole tang | 81.2 gal | LiveAquaria 70 gal |
| Foxface | 85.0 gal | guides 100 gal |
| Flame angel | 56.6 gal | That Pet Place 45 gal |
| Lawnmower blenny | 41.7 gal | several guides 40 gal |
| Orchid dottyback | 27.5 gal | Bulk Reef Supply 20 gal |
| Domino damsel | 35.0 gal | That Pet Place 30 gal |
| Flame hawkfish | 36.7 gal | Salt Water Aquarium Blog 40 gal |
| Copperband butterfly | 86.7 gal | Wikipedia 75 gal |
| Snowflake moray | 62.1 gal | Freshmarine 50 gal |
| Naso tang | 204.1 gal | SaltwaterFish 180 gal |
| Powder blue tang | 136.4 gal | SaltwaterFish 120 gal |
| Pajama cardinal | 26.0 gal | Reefapp 26 gal |
| Yellowtail blue damsel | 28.0 gal | LiveAquaria 30 gal |
| Tailspot blenny | 12.2 gal | LiveAquaria 10 gal |
| Bichir | 117.5 gal | Aquarium Source 90 gal |

`test/provenanceTankmin.test.ts` checks two things:

- No rule may quote an averaged tank minimum.
- Every quoted "tank minimum (R309, tankmin.json)" must match that species' `tankmin.json` site and gallons.

Planting a wrong figure (kole tang 71 gal) makes it fail. The copperband figure's source is Wikipedia; that is `tankmin.json`'s choice (TW1), not this lane's.

## How it was done

- The existing per-value sourcing pipeline (`research/sourcing/brief-care-tl.md`, `src/data/provenance.ts` SOURCING block) was
  used unchanged. New batch: `research/sourcing/B21.json` (99 species, 128 field rows), with the agents' notes and a `lean` field
  where a page points to a different value than ours.
- Five research agents (Sonnet) read the pages, plus one second pass for 19 unsourced rows. Every quote was then checked on the
  live page by `scripts/verify-quotes.mjs` (`research/sourcing/B21.verify.json`): 105 of 121 quotes were found exactly or
  compactly, 13 were found but carry no temperament word (the checker's "label-only", so not cited), and 3 are in PDFs the checker
  cannot read (redclaw only). A field is cited only when its verdict is `agrees`, its value is unchanged, and a quote was found
  on the page. The agents' WebFetch summaries were never trusted on their own.
- Temperament scale (`care.ts`): 0 peaceful, 1 territorial / semi-aggressive / fin-nipper, 2 aggressive. A quote had to name the
  level. "Aggressive toward its own kind only" was not taken as support for 1 or 2 toward other species. One per tank is the
  separate `solo` field.
- 15 new source sites were registered in `src/data/sources.json`. Following the registry's convention, the id is the page's host;
  the per-species URL and quote live in `B21.json`.
- `src/data/ruleStatus.json` was regenerated with the same build as `test/hvNoRedAudit.test.ts` (its all-pairs sweep was not run;
  see "Not verified"). `research/source-coverage.md` and `research/source-baseline.json` were regenerated by
  `GEN_SOURCES=1 npx vitest run test/sources.test.ts`. The unsourced count is unchanged, so the ratchet holds.

## Prey: flags versus numeric thresholds

`prey` has one leaf the audit can see, the numeric `prey.mm` (plus `prey.young` for the German blue ram). The predation flag is
the existence of that rule. A page sources the flag ("not to be trusted with tankmates it can fit in its mouth"), but not one of
the pages read gives a prey length. Seriously Fish, FishBase, the zoos and Animal Diversity Web say "much smaller fishes",
"fits in its mouth", or name prey types. The only figures are the British Tarantula Society's "half their own body length or less"
and the leopard gecko's "pinkie or nestling mice"; neither is a tankmate length.

- The flag is now stated with a checked quote for 36 of 40 predators (`verdict: behaviour-only`). Not found: German blue ram
  (no page says it eats shrimp or small fish), Mexican dwarf crayfish (FWS: "omnivorous-polytrophic"), Cajun dwarf crayfish
  (FWS: "probably opportunistic, mostly detritus"), and pink-toe tarantula (only a dealer page).
- Every numeric threshold (40 `prey.mm` and 1 `prey.young`) stays `assumption`, and its `why` now starts "estimate: size rule".
  That is the existing status, so no new status value and no test change were needed.
- So `ruleStatus.json` still reads `prey: assumption` for all 40, and predation Problem lines keep the "(our judgment...)" tag.
  **Decided (R311, Nathan 2026-12-05):** a predation line whose flag is sourced but whose size cut-off is our estimate now says so (see the R311 section). The original question was: should such a line
  lose the tag? Doing so needs a code change (`ruleStatus.ts` would have to read the flag apart from the threshold), which is
  outside this lane's scope.
- Partial flags: the clown loach, pea puffer and green spotted puffer pages source eating snails or shellfish. Our green spotted
  puffer rule also takes fish (`prey.mm` 60, no category limit); no page read says it eats fish. Flamehawk: FishBase names
  crustaceans, TFH adds small fish.

## Contradictions (page against the app's value; changed by R310, see above)

| Species | Field | App | Page says | Source (tier) |
|---|---|---|---|---|
| Denison barb (*Sahyadria denisonii*) | temper | 1 | 0: "Generally peaceful making it an ideal resident of the well-researched community aquarium"; the look-alike *S. chalakkudiensis* is the belligerent one | Seriously Fish (1) |
| Emperor scorpion | temper (and solo) | 1 | 0: "social animals ... colonies of up to 15 individuals"; cannibalism rare | Animal Diversity Web (1) |
| Redclaw crayfish | temper | 2 | about 1: "relatively gregarious", "nonaggressiveness is a critical adaptation"; juveniles more aggressive. USGS NAS (403, not read) reportedly says aggressive: mixed | SRAC, Mississippi State (1) |
| Orange dwarf crayfish (CPO) | temper | 1 | 0: "quite a peaceful species" | TFH (2) |
| Axolotl | temper | 0 | 1-2: "can actually get quite aggressive with fish and other animals in the tank" (TFH: tankmates nipped or eaten) | Aquarium Source (2) |
| Snowflake moray | temper | 1 | 0: "attractive, peaceful, and smaller than most other morays" | TFH (2) |
| Bicolor blenny | temper | 2 | 0: "usually well behaved in the mini-reef" | TFH (2) |
| Naso tang | temper | 1 | 0: "the most peaceful genus of surgeonfish" (genus level) | TFH (2) |
| Yellowtail blue damsel | temper | 1 | 0: "one of the more peaceful species in this genus" (relative) | TFH (2) |
| Tailspot blenny | temper | 0 | 1: "Territorial towards other similar fish including conspecifics" (the page's common name is "goldstreak blenny"; match unverified) | Practical Fishkeeping (2) |

Also questioned, but outside these four fields: pink-toe tarantula `solo` (dealer page: "can be kept communally ... with its own
kind") and emperor scorpion `solo` (above).

## Pages that point to a different level (not cited, value unchanged)

| Species | App temper | Page leans | What the page says |
|---|---|---|---|
| Green spotted puffer | 2 | 1 | belligerent toward its own kind, spiteful with age (Seriously Fish) |
| Jack Dempsey | 2 | 1-2 | quick facts "peaceful", text "pugnacious", aggressive to its own kind and similar fish (Seriously Fish) |
| Rainbow shark | 2 | 1-2 | territorial, high aggression toward similar-looking species, keep singly (Seriously Fish) |
| Paradise fish | 2 | 1 (tier 1) / 2 (tier 2) | males territorially aggressive (Seriously Fish); picks on and may kill smaller tankmates (Aquarium Source) |
| Blue damsel | 2 | 1 | large males "a little feisty" (TFH) |
| Peacock gudgeon | 1 | 0 | a little territorial with its own kind, suits peaceful communities (Seriously Fish) |
| Electric blue acara | 1 | 0-1 | peaceful for a cichlid; male defends spawning site (Seriously Fish) |
| Bleeding heart tetra | 1 | 0 | generally peaceful (Seriously Fish) |
| Agassiz's apistogramma | 1 | 0 | quick facts: peaceful (Seriously Fish) |
| Croaking gourami | 1 | 0 | peaceful unless breeding (Seriously Fish) |
| Copperband butterfly | 1 | 0 | treated as the target of tangs and angels (TFH) |
| Bumblebee goby | 0 | 1 | males territorial, not an ideal community fish (Seriously Fish) |
| Lawnmower blenny | 0 | 1 | moderately peaceful, fights its own kind and similar species (Reef Builders) |
| Mexican red-knee tarantula | 0 | 1 | "often aggressive toward rogue spiders" (Animal Diversity Web) |

## No acceptable page states it (stays judgment)

Swordtail temper (only male-male contests), bamboo shark temper, boxfish temper, bubble-tip anemone temper, discus slow,
orchid mantis temper (only generic mantid sheets about cannibalism), pink-toe tarantula temper (dealer page only), purple pincher
temper (mixed), Cajun dwarf crayfish temper, giant African millipede, zebra isopod, powder blue isopod, Indian stick insect and
Asellus temper. For the last five the pages state only a harmless diet (detritivore or herbivore, "weak jaws"). Reading that as
"peaceful" is our inference, so they were not cited.

## Earlier "kept" decisions still in force (new evidence for Nathan)

- Angel temper 1 and kribensis temper 1: Nathan 2026-10-20 kept them semi-aggressive (pilot-01). B21's quotes agree with 1, but
  the later batch decides, so they stay assumption.
- Betta slow: Nathan 2026-10-21 kept it as "no opened page states it" (R4). A page now states it. Practical Fishkeeping: "The
  long finnage of most males is also too tempting for other fish to try and nibble". Re-deciding it is Nathan's call.

## Effect on what users see

Not a code change, but visible: red pair lines whose fields are now all sourced (47 field rows, mostly temper) drop the
"(our judgment: no source on file)" tag. Their level is unchanged; KEEP_RED kept them red already. A regression matrix that
records warning text (lane RM1) will see the tag disappear on those lines. No line changes colour.

## Not verified

- The all-pairs sweep in `test/hvNoRedAudit.test.ts` was not run (lane rule: only `test/sources.test.ts`). `ruleStatus.json` was
  regenerated with an identical copy of its `build()`, and the merge queue runs the full suite.
- The 3 PDF quotes (redclaw) and the tier-2 pages rest on the agents' reading plus the checker. Tier-2 sources are marked in
  `B21.json` (`tier`).
- Name matches not confirmed: tailspot blenny (the page says "goldstreak blenny"); red-knee pages are for *B. smithi* (the species
  *B. hamorii* was split from).
- Scale mapping (page wording to 0 / 1 / 2) is our reading, recorded per row in `B21.json`.

## Files

- `research/sourcing/B21.json`: per row the verdict, URL, verbatim quote, tier, note, `lean`. This is the list of every URL read and
  used. `research/sourcing/B21.verify.json` holds the live-page check.
- `src/data/sources.json`: 15 new hosts (georgiaaquarium.org, aquarium.org, reefbuilders.com, ufl.edu, animaldiversity.org,
  bgsu.edu, uga.edu, fao.org, thebts.co.uk, si.edu, gov.uk (Belfast Zoo), keepinginsects.com, ucdavis.edu, iucngisd.org, fws.gov).
- `src/data/provenance.ts`: the "estimate: size rule" label on the prey-length `why` texts only. No status or path changed.
- `src/data/ruleStatus.json` (regenerated), `research/source-coverage.md`, `research/source-baseline.json` (regenerated).
- Second entry: `src/data/care.ts` (R310 tempers), `src/ui/stockSummary.ts` / `src/scene/territory.ts` / `src/ui/logic/habitat.ts` (R311 wording), `test/hvNoRedAudit.test.ts` (preyFlag), `src/data/provenance.ts` (Rule.flag, 15 tank-minimum quotes), `test/provenanceTankmin.test.ts`, `public/how-we-calculate.html` (regenerated). The RM1 matrix baseline (`scripts/matrix-baseline.mjs`) is unchanged.
