# L5 Plants: suitability, environmental requirements, growth, generation integration

Audit sprint 2026-12-04, lane L5. Read-only research at commit `5289def4d` (origin/main). No product change is proposed for queueing; every recommendation waits for Nathan's objective approval.

**The short version.** The plant model is three half-joined systems: an older advice table that drives everything live, a newer sourced table that drives nothing a user can reach, and a growth timeline that knows about neither. The requirement numbers are mostly reasonable, but the product checks light and CO2 only. Temperature, water hardness, the animals that eat or dig up plants, and the real substrate product are either dead code, wrong, or absent. The five findings that matter most:

1. **Plants and animals are never checked against each other.** Goldfish, silver dollars, oscars, Jack Dempseys, convicts, electric blue acaras and redclaw crayfish eat or uproot plants (sources in 2.1), yet the scape picker tells the user "nothing in it clashes with them" for any style.
2. **The plant "fits this tank" gate reads the substrate wrong for every real product.** All 27 brand substrates, including ADA Amazonia and every sand, are treated as plain gravel; terrarium coco soil is treated as aqua soil (2.2).
3. **Two requirement tables disagree in 27% of cases**, and six more hand-kept tables repeat parts of them. Several entries contradict the sources (2.3, 2.4).
4. **Light verdicts are sharper than the light model can support.** With the model's own ±40% per-fixture error, 18-37% of fit / does-not-fit decisions reverse (2.6). The gate should not wait for a better light model; it needs a "borderline" state.
5. **The plant nitrogen credit ignores plant size, light and health**, and it feeds the stocking percentage directly (2.7).

## 1. Scope and what I read

**Code (read in full unless noted):** `src/scene/lightneeds.ts`, `plantfit.ts`, `lightcheck.ts`, `growtime.ts`, `growcheck.ts`, `substrateCheck.ts`, `finish.ts`, `scapes.ts` (1-200), `scapeground.ts` (ground table), `nitrogen.ts` (plant parts and budget), `shade.ts` (header), `propagate.ts` (header), `items.ts` (library rows, `starterItemsRaw` helpers `plant` / `carpet` / `scatter`, the `fitItems` call); `src/data/plantCare.ts`, `substrateTraits.ts`, `substrateBrands.ts` + `.json`, `grazers.ts`, `careNeeds.ts`; `src/ui/logic/plantGate.ts`, `src/shell/logic/plants.ts`; `src/art/plants.ts` (growth speed and `BREED` only); `src/render/algae.ts` (header). Not read: `plant3d.ts` geometry, `epiphytes.ts`, `roots.ts`, `scatter.ts` (rendering detail, outside the questions asked).

**Research:** `research/plant-response-matrix.md` (all), `plant-growth-vs-spread.md` (all), `research/light/lm1-check.md` and `lm1-notes.md` (LM1 results; calibration itself is LM2's and held, not redone here). Skimmed titles only: `plant-propagation*.md`, `plant-patch-density.md`, `habitat-model.md`, `research/climate` (animal climate, not plants), `research/substrates`.

**Light scripts (node 24 on copies of the two pure modules, a few hundred milliseconds each; no build, test, browser or benchmark):** a cell-by-cell comparison of the two requirement tables, the plant palette each light / care level leaves, the swap table's actual results, the verdict sensitivity to light-model error, and a three-way comparison of growth classes. Scripts are in the session scratchpad, not committed; the method is stated with each result so it can be rerun.

**Sources.** Three Sonnet subagents opened the pages listed in section 8 on my behalf and returned values with URLs. I did not open those pages myself. Anything a subagent got only from a search-result summary is excluded from evidence or marked unverified. Flowgrow is a hobby database, Tropica and Seachem are sellers, Seriously Fish and Practical Fishkeeping are hobby references, and Pedersen et al. 2013 is peer-reviewed.

## 2. Verified defects

Each is reproducible by reading the cited lines or data.

### 2.1 No plant-animal interaction check; the scape picker asserts there is none

**VERIFIED DEFECT.** `rankStyles` (`src/scene/scapes.ts:70-91`) scores a style only by the share of animals in its usual stock and by flow. For animals in no style's stock it writes (line 78): "None of your animals is in this style's usual stock, but nothing in it clashes with them". No code compares animals with plants. The roster has no plant-eating or digging field (`src/data/species.json` keys: id, name, sci, tl, art, aspect, group, note, female, level, albino, zone, cling, cat, salt, kind, pair, hosts, creep, habitat, body).

What the sources say about animals that are in the roster:

| Animal (roster id) | Effect on plants | Source read |
|---|---|---|
| Goldfish (`goldfish`, `comet`) | eats and digs up: "munching on or digging up"; "bovine-scale appetite for greenery" | Aquarium Co-Op goldfish-plants; Practical Fishkeeping "Gorgers of the greenery" |
| Silver dollar (`silverdollar`) | eats: "an avid plant-eater!" | Seriously Fish, Metynnis hypsauchen |
| Oscar (`oscar`) | uproots: "tendency to dig into the substrate"; "definite plant-uprooter" | Seriously Fish, Astronotus ocellatus; Practical Fishkeeping answer |
| Jack Dempsey (`jackdempsey`) | uproots: rooted plants "likely to be uprooted by the digging" | Seriously Fish, Rocio octofasciata |
| Convict (`convict`) | uproots: "avid diggers" | Seriously Fish, Amatitlania nigrofasciata |
| Electric blue acara (`electricblueacara`) | uproots: "an avid digger", rooted plants a poor choice | Seriously Fish, Andinoacara pulcher |
| Redclaw crayfish (`redclaw`) | eats: "destroys all plants" | Aquariadise crayfish page |
| Green spotted puffer (`greenspotpuffer`) | nibbles: "soft-leaved plants may be chewed" | Seriously Fish, Dichotomyctere nigroviridis |

Eight species, nine roster ids (goldfish and comet are one species). The same sources agree on what survives: anubias and Java fern tied to wood or rock, and floating plants, which cannot be uprooted. Dwarf crayfish (CPO), mystery snails, rams, Apistogramma, mollies and Siamese algae eaters are stated safe, so the rule must be per species, not per family.

What the product does today: `careNeeds.ts` carries an unchecked text line for the silver dollar ("Plants: eats live plants...", line 92) and the Jack Dempsey ("digs in sand and uproots plants", line 98). Goldfish, comet, oscar, convict, electric blue acara and redclaw have no plant line at all. Nothing reaches the verdict, the plant library or the generator.

Honest limit on impact: none of these animals is in any style's stock list (my parse of `STYLES` in `items.ts:628`), so every freshwater style ties at score 0 and `finishTiers` takes the first in key order, `stones`, which draws only anubias and fern. Generated finishes for these animals are therefore fine **by accident of key order**, not by rule. The defect bites in the scape picker (all styles offered with the false "nothing clashes" line), in any forced style (`forceStyle`), and whenever the user adds plants by hand.

A related missing interaction: Seriously Fish says the elephantnose needs dim light ("dim lighting is required") and the glass catfish prefers dim conditions under floating plants; Practical Fishkeeping says axolotls "prefer dark tanks". The finish tiers raise the light by 1.3x and 1.8x for plants (`finish.ts:41-42`) with no check against the animals. `careNeeds.ts` has the text for the elephantnose and the glass catfish; nothing computes it.

### 2.2 The fit gate's substrate input is wrong for every real substrate

**VERIFIED DEFECT.** `substrateOf` (`src/scene/plantfit.ts:154-160`) maps `soil` and `layered` to aqua soil, `aragonite` / `coral` / `tsand` to sand, a custom blend by its first grain, and everything else to gravel. But in `SubstrateType` (`src/scene/types.ts:32-37`) `soil` and `layered` are the **terrestrial** grounds (soil / coco fibre, clay-ball drainage layer) and `tsand` is terrarium sand. Real aquarium substrates are brand ids (`sb-...`), which `substrateOf` never looks up. Result for the 27 products in `src/data/substrateBrands.json`:

| Product group | Count | Gate reads it as | Should be |
|---|---|---|---|
| Aqua soils (ADA Amazonia, Fluval Stratum, UNS Controsoil, Eco-Complete x2) | 5 | gravel | soil (feeds roots) |
| Flourite Red / Dark (porous clay, `nutrient: inert`) | 2 | gravel | fine gravel, tabs needed |
| Freshwater sands (CaribSea Peace River, Flourite Black Sand, play sand, Black Diamond) | 4 | gravel | sand |
| Marine sands (Arag-Alive x3) | 3 | gravel | sand |
| Gravels and pea gravel | 12 | gravel | gravel |
| Crushed coral (brand) | 1 | gravel | coarse, raises pH |

So 14 of 27 products are misread. Consequences inside `plantFit` (lines 133, 137-138): on ADA Amazonia a carpet "needs sand, fine gravel or soil to root in" and every root feeder "needs root tabs in plain gravel". Meanwhile generic crushed `coral` (sharp, 0.1-0.2 in grains, raises pH) counts as fine sand that carpets root in.

The generator has the same gap from the other side: the carpet styles' default ground is `blend('gravel', SOIL)` (`src/scene/scapeground.ts:23-24, 28` for planted, iwagumi, dutch), a custom blend whose grain is `gravel` coloured like soil. The grain vocabulary (`mud | sand | gravel | pebble`) has no aqua-soil concept, so the generator's own iwagumi carpet sits on a bed the gate calls unfit for carpets.

Impact today: none visible. I found no caller of `setPlantsFit` or `setPlantsOpen` outside `src/shell/logic/plants.ts`, so a user cannot switch the PG1 gate on; `layout.gateFit` can only arrive in stored state. This is a blocker for turning the gate on, which is the stated plan (R228).

### 2.3 Two requirement tables that disagree, and six more that repeat parts of them

**VERIFIED DEFECT.** `NEEDS` + `MIN_PAR` (`lightneeds.ts:65-132`) drive all live advice: item verdicts, the tank summary line, the starter filter, finished-tank settling and the struggle look. `RESPONSE` (`lightneeds.ts:182-207`) is the newer table that the PG1 lane sourced page by page; it drives only the unreachable gate. `plant-response-matrix.md` section 5 says the differences were "to apply once the rows are sourced; nothing changed yet". The rows were sourced on 2026-11-30 and the old table was left in place.

Measured: over 24 aquatic plants x 11 light levels (10 to 150 PAR) x 3 care levels (792 cells, substrate set to sand to favour agreement), the live rule (`fits`) and the gate (`gateFits(plantFit)`) give opposite answers in **216 cells, 27.3%**. Examples at the generator's own nominal light levels:

- Stem plant, ludwigia, rotala at 25 PAR: live says "needs 30+ PAR" (excluded); the sourced table says it grows, plainer (fits).
- Crypt, balansae, sword, ozelot, vallisneria, dwarf sagittaria, tiger lotus at 25-65 PAR low-tech: live says fits; the sourced table says struggles (needs root tabs).
- Rotala at 40 PAR low-tech: live says "needs regular fertiliser"; the sourced table says thrives.
- Anubias, fern, buce, moss at 65 PAR without CO2: live says fits; the sourced table says algae on the leaves.

Both reasons are joined into one tooltip when both gates are on (`src/shell/logic/plants.ts:41-42`), so a plant could be greyed by the rule the sourcing pass overturned.

The same facts are also kept by hand in: `PLANT_CARE` (`data/plantCare.ts`, difficulty), `PLANT_DEPTH` (`data/substrateTraits.ts`, rooting depth), `PLANTS` and `ROOT_FEEDERS` (`scene/nitrogen.ts:95, 104-109`, growth class and root feeding), `PLANT3D[].grow.speed` (`art/plants.ts`, growth class again), `SWAP` / `GATE_SAFE` (`plantfit.ts:70-85`), and `ZONE` / `CAP` (`items.ts:825-830`, placement). Eight hand-kept tables keyed by the same 24 ids, with no test that they agree.

They do not agree on growth rate. Of the 20 rooted or tied plants, the art table and the nitrogen table give a different class for 7:

| Plant | Art (`grow.speed`, drives the Time slider) | Nitrogen (`PLANTS`, drives ammonia uptake) | Flowgrow |
|---|---|---|---|
| dwarf sagittaria | fast | slow | fast |
| tiger lotus | fast | slow | fast |
| vallisneria | fast | medium | fast |
| balansae | medium | slow | medium |
| Java moss | medium | slow | medium |
| ludwigia | medium | fast | fast |
| red stem | medium | fast | medium (Alternanthera) |

Sagittaria and lotus are two classes apart inside the product, a 6x difference in the uptake rate (`RATE_100G`: 0.001 against 0.006 g N a day per 100 g). Flowgrow also rates the Amazon sword and 'Ozelot' fast (both tables say medium) and Cryptocoryne wendtii medium (both say slow).

### 2.4 Requirement entries that contradict the sources

**VERIFIED DATA DEFECTS** (the code value is at the cited line; the source is what a subagent read).

| # | Entry | Code says | Source says | Effect |
|---|---|---|---|---|
| a | Hornwort heat limit, `lightneeds.ts:195` `warmF: 82` | suffers above 82 °F | Flowgrow Ceratophyllum demersum: tolerance 39-86 °F, **optimum 50-86 °F** | wrong; 82 °F is inside the optimum |
| b | Anacharis and liquid carbon, `lightneeds.ts:196` (no `liquidCarbon` flag) | not sensitive | Seachem FAQ: "Anacharis is a particularly sensitive species... also sensitive to Flourish Excel", dose every other day | missing harm flag |
| c | Vallisneria and liquid carbon, `lightneeds.ts:192` `liquidCarbon: true` gives state `harmed` (hidden by the gate) | always harmed | Seachem FAQ: "Large doses... can sometimes cause some melting"; "normally tolerate the regular maintenance dose with no problem"; damage temporary | overstated: should be a caution, not a hide |
| d | Shade plants "too bright", `plantfit.ts:46, 53` with `FRESH_RANGE.low` = 0-50 | anubias, fern, buce, moss, marimo, crypt, balansae **struggle** above 70 PAR | Flowgrow lists anubias, Java fern, Java moss, C. wendtii as light "low to high"; balansae "prefers medium to high"; Bucephalandra "best medium-high" | wrong state; see 2.5 for what it triggers |
| e | Anacharis light floor, `lightneeds.ts:128` `MIN_PAR.anacharis: 0` | lives at any light | PG1's own sourcing set the floor to 10 (`RESPONSE`, line 196); Flowgrow rates Egeria "medium to high" | the live table never got the correction |
| f | Light floor 0 for anubias, fern, hornwort (`MIN_PAR`, and `RESPONSE` floor 0 for anubias, fern, hornwort) | never too dim | Every photosynthetic plant has a compensation point above zero; Pedersen et al. 2013 give compensation irradiance rising three- to eightfold from single leaves to closed stands | a tank with almost no light is never flagged for these |
| g | Growth classes | see 2.3 | Flowgrow | sagittaria, lotus, sword, ozelot, crypt wrong in one or both tables |

Claims the sources support: marimo's cool preference (Flowgrow optimum 59-75 °F, tolerance to 82 °F; the code's 77 °F limit is a fair reading), anacharis disliking heat ("Low tolerance of higher temperatures", optimum 68-75 °F), red root floaters rotting under drip ("reacts sensitively to dripping water that forms under covers", Aquasabi), C. wendtii as a low-light plant (Tropica: "Light demand: Low"), and HC 'Cuba' as the demanding carpet (Tropica: High light, High CO2, "Advanced").

Not confirmed either way: that vallisneria does poorly in very soft water (Flowgrow gives KH 2-21, pH 6-8, no statement), and that iron reddens red root floaters (Flowgrow ties colour to light). As PG1 already found, no page gives a PAR number: every PAR threshold in both tables is an estimate.

### 2.5 Temperature and water chemistry are not checked for plants

**VERIFIED DEFECT.** `plantFit` has a heat rule (`plantfit.ts:127`) that needs `tempF`, but `fitInputs` (`plantfit.ts:161-164`) never sets it, so the rule is dead code. The live path (`whyNot`, `outcomeOf`) has no temperature term at all. No plant table has a cold limit, a pH range or a hardness range, although `RESPONSE` records which plants use carbonate (`carbon: 'carbonate'`) and the tank's target temperature already exists (`src/scene/tech.ts:564`, derived from the animals).

What that leaves unchecked, using Flowgrow tolerance ranges (hobby database; I use only the outer tolerance, not the optimum, to stay conservative):

| Tank | Water | Plants outside Flowgrow tolerance |
|---|---|---|
| Discus, top of range (Seriously Fish: 79-86 °F) | 86 °F | Bucephalandra (max 79 °F), dwarf hairgrass (81 °F), marimo (82 °F), Ludwigia repens (82 °F), HC 'Cuba' (82 °F): 5 of 24 |
| German blue ram (81-86 °F), low end | 82 °F | Bucephalandra, dwarf hairgrass: 2 of 24; 12 of 24 are above their optimum |
| Axolotl (Practical Fishkeeping: 61-68 °F) | 61 °F | Amazon sword (min 64 °F), Bucephalandra (68 °F), HC 'Cuba' (64 °F), red root floater (64 °F): 4 of 24 |
| Hard alkaline cichlid tank (frontosa line in `careNeeds.ts`: pH 8-9), low end | pH 8 | pH maximum 7 to 7.5: Bucephalandra, 'Ozelot', Alternanthera, HC 'Cuba', Monte Carlo, dwarf hairgrass, Ludwigia repens: 7 of 25 rows |
| Blackwater, acid and very soft | pH 5.5 | pH minimum 6: balansae, hornwort, vallisneria, marimo: 4 of 24; several more list a KH minimum of 2 |

The product's own heat list covers three plants and one of the three is wrong (2.4a); the plants that actually fall out at discus temperatures (Bucephalandra, hairgrass, ludwigia, HC) are not on it. The ranges are conservative: above pH 8 Flowgrow's listed range excludes even anubias and vallisneria, which are standard in such tanks, so chemistry should be a caution at most. The Malawi style is safe because it draws only anubias and fern (`items.ts:1444-1446`); that is a style author's knowledge, not a rule.

### 2.6 Light verdicts are finer than the light model's error, and shade is ignored where it matters

**VERIFIED (arithmetic on the code's thresholds and LM1's published error).** LM1 found about ±40% per fixture from watts alone (`research/light/lm1-notes.md`; the code carries it as `unc: 0.4`, `lightout.ts:148`). The freshwater tiers are 15 / 30 / 50 / 80 PAR (`lightneeds.ts:19-25`), so adjacent bounds are 1.6x to 2x apart, while a ±40% estimate spans 1.4 / 0.6 = 2.33x. One estimate covers more than a whole tier.

Measured on the code: for each rooted or tied plant at 40 light levels spread evenly on a log scale from 8 to 150 PAR, does the fit / does-not-fit answer change anywhere between PAR x (1 - e) and PAR x (1 + e)?

| Light error e | Live rule, low-tech | Live, ferts | Live, CO2 | Gate, low-tech | Gate, ferts | Gate, CO2 |
|---|---|---|---|---|---|---|
| ±10% | 10% | 10% | 11% | 4% | 9% | 4% |
| ±15% | 13% | 14% | 15% | 6% | 14% | 7% |
| ±20% | 18% | 19% | 20% | 8% | 18% | 9% |
| ±30% | 26% | 28% | 30% | 13% | 28% | 14% |
| ±40% | 36% | 38% | 41% | 18% | 37% | 19% |

At the model's stated error, over a third of the live rule's decisions and 18-37% of the gate's reverse. Counting the gate's five states instead of fit / no-fit, 35 of 100 cells change at low-tech and 64 of 100 with CO2 (the `algaeOver` thresholds, which PG1 says are all unsourced estimates, cause most of it).

Three structural points compound this:

1. **Shade is off for every decision.** `lightEnvCached` applies the scape's shadow only when the Light map's toggle `mapShade` is on (`lightout.ts:578`), default off. So `itemLights`, the verdict, the struggle look and `settle` in finished tanks judge a fern under a frogbit mat as if it stood in open water. `whyNot` keeps shade plants up to 80 PAR on the stated assumption that "they go under floaters and canopy, where the light is far less" (`plantfit.ts:28-29`), and `settle` then judges them unshaded.
2. **"Too bright" makes plants artificial.** `outcomeOf` returns `struggle` above 1.4x the range top (`plantfit.ts:53`): 70 PAR for the seven shade plants. `settle` (`finish.ts:75-85`) replaces every struggling live plant with a silk or plastic one, or drops it. So wherever a finished tank's light reaches 70 PAR at the plant's base, its anubias, ferns, buce, moss and crypts turn artificial, in the tiers that raise the light 1.3x and 1.8x. The path is verified; how often it fires is hypothesis H1. The state itself contradicts the sources (2.4d).
3. **PAR is read at the plant's base plus 0.16 in** (`lightcheck.ts:51`), right for a carpet or a rosette crown, pessimistic for a 20 in stem whose growing tips sit far closer to the lamp. Corals are already read at 80% of their height on the same line.

There is also no photoperiod anywhere (no hours field in `types.ts`, `lightout.ts`, `lightneeds.ts`), so every threshold silently assumes one day length.

### 2.7 The plant nitrogen credit ignores size, light and health, and moves the stocking number

**VERIFIED DEFECT (mechanism); impact size is hypothesis H4.** `plantUptake` (`nitrogen.ts:121-134`) gives each plant item a fixed fresh weight by variant ("guesses at the item's default size", line 103) times a class rate, times `light = 0.7`, a constant (line 123). It does not read the item's `size`, `stems`, `growth`, the light's power, the PAR at the plant, or its struggle state. `nitrogenBudget` subtracts that uptake from the animals' ammonia, capped at 60% (40% with no filter), and `stocking.ts:327` takes the result as `filtrationPercent`, which is half of `loadPercent`.

Arithmetic. One stem-plant item: 40 g x 0.006 / 100 g x 0.7 = 0.00168 g N a day, x 0.7 after die-off = **0.00118 g N a day**, whether it is a 1.6 in cutting or a 35 in bush (library range 40-900 mm). One small tetra (0.25 g assumed for illustration) at 77 °F makes 0.00035 x 0.25^0.75 + 0.02 x 0.01 x 0.25 = 0.00017 g N a day. So twenty of them make 0.0035 g, the 60% cap is 0.0021 g, and **two stem items of any size, under any light or none, reach the cap** and cut the filter load shown by 60%. Three anubias give about 0.0004 g, roughly 10%, so slow plants do scale sensibly by class; the defect is that a class is all that scales.

The per-weight rates themselves look plausible: 0.006 g N a day per 100 g fresh weight is about 2% a day relative growth at typical tissue nitrogen, below the peak rates already recorded in `research/plant-growth-vs-spread.md` (anacharis about 6% a day, frogbit about 12% a day). In light too weak to grow the plant there is no net uptake, which the constant cannot express. A filterless tank trusts the plants with 40% of the ammonia on this number.

### 2.8 Growth over time ignores light, temperature and plant health, and has no time unit

**VERIFIED (model gap).** `growRate(type, feed)` (`growtime.ts:14-24`) depends on the growth class and the feed tier only. A plant flagged as struggling in light too dim for it reaches "overgrown" on the same schedule as a thriving one; marimo in 86 °F water grows like marimo at 68 °F. The file's header says so on purpose: "No calendar units (growth depends on light, CO2 and ferts)", yet light is not an input. Feed spans 1x to 2.5x for a fast plant and 1x to 1.5x for a slow one. The only measured light x CO2 study the subagent located (Andersen and Pedersen 2002, Riccia) reports relative growth from 0.011 to 0.138 a day across its matrix, about 12x, but only from search summaries, so treat that as unverified (H3).

Spread exists (`propagate.ts`, `BREED` in `art/plants.ts:460-468`): runners for sagittaria, vallisneria, hairgrass, swords; offsets for crypts. `research/plant-growth-vs-spread.md` section 4 already proposes per-group start delays and exponential floaters. `BREED` has a `from` delay, used only for swords and bromeliads; crypts, which the same research says start spreading after 2-3 months, breed from growth 0.3 like everything else. I did not re-derive that work; it stands and is not yet applied.

## 3. Hypotheses

| # | Hypothesis | Experiment that settles it |
|---|---|---|
| H1 | In CO2 tiers (light x1.3 and x1.8) a material share of shade plants are turned artificial by the 70 PAR rule (2.6 point 2) | Node script over `finishTiers` for the recorded starters: count live shade plants before and after `settle`, by tier. Light, no build. Expect over 20% lost in the lush tier if true |
| H2 | The sourced table over-warns on root tabs: it marks 7 classic beginner plants (crypt, balansae, sword, ozelot, vallisneria, sagittaria, lotus) as struggling in plain gravel without tabs, shrinking the low-tech palette from 18 to 13 of 24 at 25 PAR. Fish waste feeds root feeders in an established tank (the ChatGPT review's point 3 in `plant-response-matrix.md`) | Re-source just the `root` column for those 7 with the question "declines without tabs" versus "grows slower". Flowgrow says nutrient-rich substrate only for 'Ozelot' and tiger lotus. Likely outcome: `needed` for sword, ozelot, lotus; `helps` for the other four |
| H3 | Light limits growth far more than the feed tier does (about 12x across light x CO2 against the model's 2.5x) | Read Andersen and Pedersen 2002 (Hydrobiologia 477:163-170) in full, through a library or the Tropica article in the Wayback Machine |
| H4 | The plant credit changes a stocking verdict in a meaningful share of planted tanks | Script over the example tanks and recorded starters: `ammoniaPercent` against `plantFreeAmmoniaPercent` (already computed, `nitrogen.ts`), and how often `filtrationPercent` exceeds `spacePercent` in each case |
| H5 | A light raised for plants conflicts with dim-light animals (elephantnose, glass catfish, axolotl) in generated finishes | Same script as H1: flag finishes that hold one of those species with mean PAR over a chosen cap |
| H6 | The floater shade values (`shade.ts`: 10-20% of light passed) are roughly right | A sourced measurement of PAR under a closed floating mat; the subagent found none it could open |
| H7 | Archetype recipes (`archetypes.ts`) pair plant-eaters with planted looks | Parse each archetype's species and `recipe.looks` and join with the table in 2.1. L1 owns the file; I did not finish the parse |

## 4. Preferences (taste, labelled as such)

- **PREFERENCE:** split "Carpet patch" into HC 'Cuba' and Monte Carlo. Tropica rates them High / Advanced and Medium / "much easier", and the product has to pick one requirement for both. The same lumping blurs "Red stem plant" (Alternanthera, Rotala macrandra, Ludwigia 'Super Red').
- **PREFERENCE:** give the Time slider approximate weeks ("about 2-3 months"), with a stated range, instead of a bare 0-100%. The growth research has enough inches-per-week figures for a rough scale.
- **PREFERENCE:** word light problems by consequence ("more algae on its leaves", "stays green, not red") instead of by PAR number, since no source gives PAR and the estimate is ±40%.

## 5. Competing approaches and decisions

**Q1. How should the two requirement tables be reconciled?**
(a) Keep both, wire the gate on later. (b) Patch the old table to match. (c) One trait table, one evaluation function, every consumer reads it.
Chosen: **(c)**. (a) ships contradictory reasons (27% of cells). (b) leaves eight tables to drift again. (c) costs a few days once and makes "advice and gate agree" true by construction. Risk: the live advice changes on the day of the switch; that is the point, and it needs a before / after table for Nathan.

**Q2. How should the gate cope with light-model error?**
(a) Wait for LM2 to tighten the model. (b) Coarsen the tiers. (c) Evaluate at both ends of the error band and show a third "borderline" answer.
Chosen: **(c)**. (a) cannot get there from watts: LM1's ±40% is fixture-to-fixture spread, removable only by product PAR data or a meter reading. (b) throws away true distinctions for users who do enter a reading. (c) says exactly what is known, and automatically sharpens when a PAR override is entered (error near ±10%: 4-9% borderline instead of 18-37%).

**Q3. How should generation honor requirements?**
(a) Tank-wide palette swap at a nominal light level, then make strugglers artificial (today). (b) Same, with the unified table and shade on. (c) Pick each clump's species by local light, shade and substrate at its spot. (d) A constraint solver over the whole scape.
Chosen: **(b) now, (c) next**. (a) is why the low-light palette collapses: at 25 PAR all four stem kinds become hornwort and both carpets become dwarf sagittaria (script A3). (c) fits the existing `scatter`, which already weights species by depth zone; multiplying that weight by a fit score at the clump's spot is a small change that puts shade plants in shade and stems under the lamp. (d) is more machinery than 24 plants justify. L1 owns the generator's architecture; this is the plant-side input to it.

**Q4. What should happen to plants with plant-eating animals?**
(a) Text advisory only. (b) Advisory plus style ranking and palette restriction (epiphytes on hardscape and floaters for diggers; artificial offered for eaters). (c) Block.
Chosen: **(b)**. The product's rule is advice, never blocking, so (c) is out; (a) leaves the generator free to plant a carpet under an oscar.

**Q5. How should growth respond to conditions?**
(a) Keep the feed-tier multiplier. (b) Limiting-factor model: rate = class rate x the smallest of the light, carbon and nutrient factors, x a temperature factor. (c) A full mass-balance simulation.
Chosen: **(b)**, as `plant-response-matrix.md` point 5 already proposes. It reuses the trait table's floor and thrive numbers, and the same factor can scale the nitrogen credit (2.7), so the two models stop contradicting each other. (c) is unsupported by the data: there are no per-species curves to feed it.

## 6. Self-challenge

**2.1 plant-eaters.** Strongest objection: the generator never actually pairs these animals with soft plants, two species already carry warning text, and beginners with goldfish mostly use the `stones` default. It survives in reduced form. The safe default is an accident of key order; the picker's "nothing clashes" sentence is false for every style that plants rooted or soft plants; and "it warned me before I bought plants my goldfish would eat" is exactly the product's promise. I have lowered the claimed impact accordingly: this is a missing check and a false sentence, not a generator that plants salad for goldfish.

**2.2 substrate.** Objection: the gate is unreachable, so no user is harmed. True, and stated. It survives as a blocker: the gate is the approved direction, and it would be switched on with a substrate input that is wrong for every product a user can pick.

**2.3 / 2.4 tables.** Objection: the old table is deliberately conservative and Nathan reviewed its tiers; the sourced table has its own over-warning (H2), so "retire the old one" swaps one set of errors for another. Partly lands. The answer is not "the new table is right" but "one table, with the root-tab column re-sourced first". I have put this in the challenge list. On 2.4d: Flowgrow's "low to high" means a plant survives high light, not that it looks good there; algae on slow leaves in bright light is real. So "too bright" should become a caution about algae without CO2 (which the sourced table already has), not vanish, and not be a struggle that swaps the plant for plastic.

**2.5 temperature.** Objection: Flowgrow tolerances are hobbyists' entries, not measurements, and plants in discus tanks at 84 °F are common. It survives for the outer tolerance only, which is why the table uses tolerance and not optimum, and why the recommendation is a caution, not a struggle. The hornwort entry is wrong regardless.

**2.6 sensitivity.** Objection: LM1's in-water median error is +1% to +10%, so ±40% overstates it. The median is bias across fixtures; one user's tank has one fixture, and the spread is what they get (Chihiros +34%, Twinstar -36% in LM1). Even at ±20% the table shows 8-20% reversals. Survives.

**2.7 nitrogen.** Objection: a deliberately simple credit with a cap is defensible, the rates are plausible, and stocking takes the larger of space and filtration, so the credit may rarely decide a verdict. That is why impact is H4, not a verified claim. The mechanism finding survives: a cutting and a bush count the same, and an unlit tank gets the credit.

**2.8 growth.** Objection: the Time slider is a visual preview, labelled as having no units; realism there is taste. Largely fair, so it ranks last. It matters only because the same missing factor would fix 2.7.

## 7. Recommendations, ranked

Effort is engineer-days for an agent lane including tests. "Risk" is regression risk to what users see today.

| Rank | Change | Benefit | Effort | Confidence | Risk |
|---|---|---|---|---|---|
| 1 | Plant-animal interaction table and checks | Closes a false statement and a missing "saved me a mistake" check for 8 species | 1.5-2 d | high | low |
| 2 | Substrate mapping fix | Unblocks the gate; 14 of 27 products read correctly | 0.5 d | high | none today |
| 3 | One plant trait table; fix the sourced data defects | Removes 27% contradiction; one place to maintain | 2.5-3 d | high (structure), medium (root-tab column) | medium: live advice changes |
| 4 | Temperature and water chemistry in plant fit | Catches 2-7 of 24 plants in discus, axolotl, hard-water tanks | 1-1.5 d | medium | low |
| 5 | Borderline state from light uncertainty; shade always on for decisions | Stops 18-37% of decisions being coin flips; stops shade plants turning artificial | 1-1.5 d | high | medium: finishes change |
| 6 | Nitrogen credit scaled by size and a light factor | Honest filter load in planted tanks | 1 d + re-bless | medium | high: stocking numbers move |
| 7 | Local-light placement in `scatter` | Wider low-light palette, fewer artificial swaps | 2-3 d | medium | medium: every scape changes |
| 8 | Light- and temperature-limited growth, approximate weeks | Plausible Time preview | 2 d | low-medium | low |

**R1. Plant-animal interactions.**
- Files: new `src/data/plantEaters.ts` (species id to `eats | uproots | nibbles`, with URL per row, seeded from 2.1); `src/scene/scapes.ts` `rankStyles` (penalise styles whose plant list has rooted or soft plants, replace the line-78 sentence with the real reason); `src/scene/verdict.ts` (one advisory on the Plants tab naming the animal and the plants at risk); `src/scene/finish.ts` (for `eats` and `uproots` alike: live plants limited to anubias and fern tied to hardscape plus floaters, with artificial plants offered for the rest; for `nibbles`: an advisory only). Add a dim-light flag for elephantnose, glass catfish and axolotl that caps `lightK` at 1.
- Experiment: before and after counts over the recorded starters and a hand list of the 8 species.
- Acceptance: for each of the 8 species, no style returns the "nothing clashes" sentence when its plant list holds a rooted plant; a tank with that species and a rooted soft plant shows exactly one Plants advisory; 0 generated finishes for those species contain a live rooted plant outside anubias, fern and floaters; safe species (CPO, mystery snail, rams, mollies) produce no advisory.

**R2. Substrate mapping.**
- Files: `src/scene/plantfit.ts` `substrateOf`: look up `brandOf(type)`; `type === 'soil'` (the picker's aqua-soil group) with `nutrient` active or fertilized gives soil; inert products by `mm[1]`: up to 0.1 in gives sand, up to about 0.25 in gives fine gravel, above that gravel; generic `coral` and `pea` give gravel; the terrestrial `soil` / `layered` count as aqua soil only when the tank holds no water. Add a `soil` grain or flag so `scapeground.ts` can give the carpet styles a real aqua-soil bed.
- Acceptance: a table test over all 27 products and every generic type; ADA Amazonia reads soil; a carpet on Amazonia at 65 PAR with CO2 returns `thrives`; a carpet on pea gravel returns `struggles`; the iwagumi default ground passes the carpet substrate rule.

**R3. One trait table.**
- Files: `src/scene/lightneeds.ts` (one row per plant: floor, thrive, algae-over, carbon, CO2, liquid, root, substrate, harm, temperature tolerance and optimum, pH and KH range, growth class, rooting depth, difficulty, source URLs); `plantfit.ts` (`whyNot`, `outcomeOf`, `fits` become views of `plantFit`); `lightcheck.ts` `tankSummary`; `nitrogen.ts` and `art/plants.ts` read the growth class; `substrateTraits.ts` `PLANT_DEPTH` and `plantCare.ts` fold in. Apply 2.4 a-g. Re-source the root-tab column first (H2).
- Experiment: rerun the 792-cell comparison; produce a before / after table of every plant's state at 25, 40 and 65 PAR for the three care levels for Nathan to read before the switch.
- Acceptance: one evaluation function, so advice and gate disagree in 0 cells by construction; a test fails if a library aquatic plant lacks a row or a row has fewer than two source URLs; growth class appears once; "too bright" never yields `struggle` for a plant whose sources say "low to high" light.

**R4. Temperature and chemistry.**
- Files: the trait table (ranges from Flowgrow, section 8); `plantfit.ts` `fitInputs` passes the tank's target temperature (`tech.ts:564`) and the water's pH / KH where the tank has them; outside tolerance gives a caution with the range, never a block.
- Acceptance: at 86 °F the five plants in 2.5 are flagged and no others; at 61 °F the four; hornwort is not flagged at 82 °F; the generator's swap list drops out-of-tolerance plants.

**R5. Borderline state and shade.** This is what plant requirements need from the light model (LM2):
1. An error figure per estimate that the fit function can read (it exists: `unc`), falling to about ±10% when the user enters a PAR reading.
2. Scape shade applied to every plant decision, not only when the map toggle is on.
3. PAR at the growing height for stems (top third), at the base for carpets and rosettes.
4. Day length, so thresholds can become a daily light total later.
5. No tighter global calibration is needed for plants; LM1's in-water median is already within 10%.
- Files: `plantfit.ts` (evaluate at PAR x (1 - unc) and x (1 + unc); same answer at both gives that answer, otherwise `borderline` with "a PAR reading would settle it"); `lightout.ts:578` (shade on for `itemLights` and `settle` regardless of the display toggle); `finish.ts` `settle` (only a plant that fails at both ends is replaced, and never for brightness).
- Acceptance: no hard fit / no-fit answer reverses under a ±40% change of the PAR input (0% by construction, against 18-37% today); borderline share reported and under 40%; with a PAR override the borderline share is under 10%; in the H1 script, shade plants replaced by artificial ones for brightness = 0.

**R6. Nitrogen credit.**
- Files: `nitrogen.ts` `plantUptake`: weight scales with the item's size (and `stems`), and uptake is multiplied by a light factor from the plant's fit state (0 when no light power is set or the plant is below its floor, partial when plainer, full when thriving) instead of the constant 0.7.
- Experiment: H4's script first. If the credit never decides a verdict, drop this to a documentation note.
- Acceptance: uptake rises monotonically with size; an unlit tank's `ammoniaPercent` equals `plantFreeAmmoniaPercent`; a before / after table of `loadPercent` for every example tank, each change explained; coordinated with L2, which owns the nitrogen model.

**R7. Local-light placement.** Files: `items.ts` `scatter` (multiply each kind's zone weight by a fit score at the clump's spot when the light is known) and the `fitItems` call. Acceptance: the count of plants swapped or made artificial after generation falls by at least half on the recorded starters; at low light and low-tech the generated palette holds at least 8 distinct aquatic kinds across a 20-seed sample (script A3 shows all stems collapsing to hornwort today).

**R8. Growth.** Files: `growtime.ts` `growRate` gains the same light factor as R6 and a temperature factor from the trait table; the panel shows approximate weeks from `plant-growth-vs-spread.md`. Acceptance: a plant below its floor never reaches growth 1; a thriving fast stem reaches it at least 3x sooner than the same plant at its floor; floaters follow the doubling-time curve that research already specifies.

**Suggested order:** R2 (half a day, no user-visible risk), R1, then R3 with R4 and R5 folded into the same table work, then H4 before deciding R6. R7 and R8 after L1's generator decisions.

## 8. What I could not check, and sources

**Not checked.**
- How often the 70 PAR rule fires in real finishes (H1), how often the nitrogen credit decides a verdict (H4), and the archetype pairings (H7): each needs the light model or the generator run over the recorded starters. They are light node scripts, but they import most of `src/scene`, and I kept to copies of the two pure modules to stay clear of the running benchmarks.
- Whether any UI reaches the PG1 gate. I found no caller of `setPlantsFit` outside its own module; I did not trace the DOM.
- Terrarium and riparium plants. They are `{ band: 'land' }` with no requirement of any kind (light, humidity, temperature, wet roots). `research/climate` covers the animals. This is a real gap I did not size.
- `plant3d.ts`, `epiphytes.ts`, `roots.ts`, `scatter.ts` rendering, and the propagation price research.
- Primary literature the subagent could not open: Andersen and Pedersen 2002 (Riccia light x CO2), Sand-Jensen and Madsen 1991 (minimum light), Madsen and Brix 1997 and Barko and Smart 1981 (temperature), and any measurement of light under floating mats. Tropica pages for vallisneria, Eleocharis and Ceratophyllum were rate-limited.
- Common pleco, bristlenose and red swamp crayfish on plants: every care page tried returned 404 or was a stub. They are left out of 2.1 on purpose.
- Fish masses in 2.7 are an illustrative assumption, not the product's `bodymass.json` values.

**Sources opened by the subagents (not by me).**
- Flowgrow aquatic plant database, `https://www.flowgrow.de/db/aquaticplants/<slug>`: anubias-barteri-var-nana, microsorum-pteropus, bucephalandra-sp-kedagang, taxiphyllum-barbieri, aegagropila-linnaei, cryptocoryne-wendtii-green-gecko, cryptocoryne-crispatula-var-balansae, echinodorus-grisebachii-bleherae, echinodorus-ozelot, vallisneria-spiralis, sagittaria-subulata, nymphaea-lotus-rot, ceratophyllum-demersum, egeria-densa, hygrophila-polysperma, ludwigia-repens, rotala-rotundifolia, alternanthera-reineckii-kleines-papageienblatt, alternanthera-reineckii-rosanervig, hemianthus-callitrichoides-cuba, micranthemum-tweediei, eleocharis-acicularis, phyllanthus-fluitans, salvinia-molesta, limnobium-laevigatum, pistia-stratiotes.
- Tropica plant pages: Cryptocoryne wendtii 'Green' (`tropica.com/en/plants/plantdetails/Cryptocorynewendtii(109)/4562`), Egeria densa (`.../Egeriadensa(058BDT)/4506`), Hemianthus callitrichoides 'Cuba' (`.../4477`), Micranthemum 'Monte Carlo' (`.../22880/22880`).
- Aquasabi: `aquasabi.de/Micranthemum-tweediei-Montecarlo-3_1`, `aquasabi.de/Phyllanthus-fluitans_1`.
- Seachem FAQs: `https://seachem.zendesk.com/hc/en-us/articles/115000426233` (vallisneria), `https://seachem.zendesk.com/hc/en-us/articles/115000426133` (anacharis); `seachem.com/flourish-excel.php`.
- Pedersen, Colmer and Sand-Jensen 2013, "Underwater photosynthesis of submerged plants", Frontiers in Plant Science: `https://pmc.ncbi.nlm.nih.gov/articles/PMC3659369` (compensation and saturation light; bicarbonate use in about half of 80 tested freshwater angiosperms, absent in mosses and ferns; CO2 raising photosynthesis about 9x in single leaves of CO2 users and about 2x in bicarbonate users).
- Maberly and Madsen 2002, abstract only: `https://connectsci.au/fp/article/29/3/393/14794/Freshwater-angiosperm-carbon-concentrating`.
- Seriously Fish species pages, `https://www.seriouslyfish.com/species/<slug>/`: metynnis-hypsauchen, astronotus-ocellatus, rocio-octofasciata, amatitlania-nigrofasciata, andinoacara-pulcher, dichotomyctere-nigroviridis, gnathonemus-petersii, kryptopterus-vitreolus, symphysodon-aequifasciatus, mikrogeophagus-ramirezi, apistogramma-cacatuoides, and the cichlid, loach and barb pages listed as "not stated".
- Practical Fishkeeping: "Gorgers of the greenery", "Can I grow plants with this mix of cichlids", "Which plants would work with an axolotl", "A complete guide to caring for axolotls". Aquarium Co-Op blog: goldfish-plants, mystery-snail, siamese-algae-eater, tiger-barb. Aquariadise: crayfish overview and the Cambarellus patzcuarensis caresheet. The Shrimp Farm: mystery snail care.

**In-repo evidence:** `research/plant-response-matrix.md` (sections 5 and 7), `research/plant-growth-vs-spread.md` (section 4), `research/light/lm1-check.md`, `research/light/lm1-notes.md`, `src/data/substrateBrands.json`.

## 9. Needs independent challenge

| # | Claim | Evidence | Question for the second reviewer |
|---|---|---|---|
| C1 | The plant nitrogen credit should depend on plant size and light; today two stem items of any size under any light cut the shown filter load by up to 60% | 2.7; `nitrogen.ts:103-134`, `stocking.ts:327` | Is the worked arithmetic right, including the fish mass assumed, and in how many real tanks is `filtrationPercent` the binding term? Should the credit stay simple with a lower cap instead? |
| C2 | Retire `NEEDS` / `MIN_PAR` and make the sourced `RESPONSE` table the only one | 2.3; 216 of 792 cells disagree | Is the sourced table's root-tab `needed` for crypt, vallisneria, sagittaria and balansae correct, or does it over-warn beginners (H2)? Which table should win on each of the four example disagreements? |
| C3 | "Too bright" must stop being a struggle for shade plants, and `settle` must stop replacing them | 2.4d, 2.6; Flowgrow "low to high" for anubias, Java fern, moss, wendtii | Does "low to high" justify removing the struggle state, or only softening it? What is the right wording for bright light without CO2? |
| C4 | The plant gate should ship with a borderline state now and not wait on LM2 | 2.6 table; LM1's ±40% | Is ±40% the right error to assume for one user's fixture, and is two-point evaluation the right test (against, say, a probability)? |
| C5 | Hornwort's 82 °F limit is wrong; anacharis needs a liquid-carbon flag; vallisneria's should be a caution | 2.4 a-c; Flowgrow, Seachem FAQs | Open the three pages and confirm the quotes; one hobby database row against one retailer page is thin for (a) |
