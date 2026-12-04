# L2 Scientific validity of stocking, compatibility, crowding, territoriality, bioload and welfare

Sprint 2026-12-04, lane L2. Read-only audit at origin/main 5289def4d. Nothing in `src/` was changed. Every number marked "script" came from a light node script that imported the pure modules (`care.ts`, `stocking.ts`, `nitrogen.ts`, `animalfit.ts`, `tankfit.ts`, `tankMin.ts`, `territory.ts`) and called them; no build, test, browser or benchmark was run.

## 1 Scope and what I read

**Code and data (read in full unless noted):** `src/scene/stocking.ts`, `nitrogen.ts`, `animalfit.ts`, `territory.ts`, `tankfit.ts`, `tankMin.ts` (lines 1-140), `src/data/care.ts`, `bodymass.json` (all 124 fish rows through a script), `spacefactor.ts` (rows cited), `tankmin.json` (rows cited), `ui/stockSummary.ts` lines 149 and 205-213.

**Prior research:** read myself: `research-stocking.md`, `territory-caps.md`, `temperament-cap-sketch.md`, `hv-pair-severity.md`. Digested by a Sonnet reader, with line references: `aggression-predation-audit.md`, `expert-calibration.md`, `expert-stockings.md`, `chem-audit.md`, `audits/stocking-summary.md`, `audits/unknown-compat.md`, `species-length-audit.md`, `tank-minimum-sources.md`, `research-herp-stocking.md`, `length-bonus.md`. Not read: `animal-care-table.md`, `tank-minimum-first-principles.md`, `reasonableness.md`, `audits/invariants.md` (time).

**What the earlier work already established, which I do not repeat:** the Space number is fitted to AqAdvisor and 37 hobby lists and Nathan refused to tune it to AI "experts" (expert-calibration L406); 9 of the 37 lists are capped by temper, not room (stocking-summary P3); pH and GH gaps were demoted to Caution for lack of sources (hv-pair-severity); the angelfish, yoyo loach, goldfish and pea puffer predation edits are proposed and open (aggression-predation-audit L18-32); 23 predator rules are all `assumption` (unknown-compat L97).

**What none of it covered, and this lane does:** a check of the body-mass table against FishBase's own method; what the planner actually answers as the smallest tank for each species; the size of the "never researched = silent" predation hole; a nitrogen mass balance on the waste model; ammonia toxicity against pH; and what peer-reviewed evidence exists for group size, tank size and aggression.

**External sources.** Pages were fetched by Sonnet agents whose fetch tool summarizes pages, so quotes are as that tool returned them. I list each as read (R), abstract only (A) or not reached (N). Nothing marked N is used as evidence.

| Source | Status | Used for |
|---|---|---|
| FishBase summary pages: *Chindongo demasoni*, *Labeotropheus trewavasae*, *Labidochromis caeruleus*, *Petitella rhodostoma*, *Hemigrammus erythrozonus*, *Corydoras panda*, *C. aeneus*, *Carassius auratus*, *Osteoglossum bicirrhosum*, *Pterapogon kauderni* (fishbase.se/summary/Genus-species.html) | R | D2, D3, P3 |
| Froese, Thorson & Reyes 2014, J. Appl. Ichthyol. 30:78, accepted manuscript (fishbase.de/rfroese/BayesianLWR_Final.pdf), Table 1 | R | D2 |
| Seriously Fish profiles: clown loach, glass catfish, yoyo loach, *Corydoras habrosus*, *C. trilineatus*, *Melanotaenia praecox*, glowlight, angelfish, demasoni, silver arowana, blue acara (seriouslyfish.com/species/slug/) | R | D1, D3 |
| Oldfield & Murphy 2024, Animal Welfare 33:e1 (pmc.ncbi.nlm.nih.gov/articles/PMC10936361) | R (abstract and part of body) | H4, section 4 |
| Saxby et al. 2010, Appl. Anim. Behav. Sci. 125:195 (research-portal.uws.ac.uk record; group sizes and tank volume from a Practical Fishkeeping write-up) | A | H3 |
| Sloman et al. 2011, Appl. Anim. Behav. Sci. 135:160 (same portal) | A | H3 |
| Oldfield 2011, J. Appl. Anim. Welf. Sci. 14:340 (commons.case.edu/facultyworks/1229) | A | H4 |
| Pauers et al. 2008, Biol. Lett. 4:156 (pmc.ncbi.nlm.nih.gov/articles/PMC2429924) | A | H5 |
| Sen Sarma et al. 2023, Front. Behav. Neurosci. (10.3389/fnbeh.2023.1204021) | A | H4 |
| Clarke & Johnston 1999, J. Anim. Ecol. 68:893 (nora.nerc.ac.uk/503085) | A | section 5c |
| Un-ionized ammonia table (aquatext.com/tables/unionised ammonia.htm), a secondary table with no stated origin | R | H2 |
| CWEA "How alkalinity affects nitrification" (cwea.org/news/how-alkalinity-affects-nitrification/) | R | H2 |
| Practical Fishkeeping news summary of Camargo et al. 2005 (nitrate) | R (secondary) | H1 note |
| Camargo et al. 2005; Timmons & Ebeling TAN formula; Emerson et al. 1975; biofilter areal rates; Scharf et al. 2000 and other gape papers; Pleeging & Moons 2017; zebrafish ammonia excretion | N | nothing (section 8) |

## 2 Verified defects

Each is reproducible from the code or data path given.

### D1 The planner's "smallest tank that fits" undercuts the sources' own minimums; an adult axolotl "fits" a 5.5 gallon

- **Reproduce:** `tankFor([{ species: 'axolotl', n: 1 }])` (`src/scene/tankfit.ts:281`) returns the 5.5 gal (16 x 8 in floor) with `fails: []`, `cramped: true`, Space 99 %. The animal is 300 mm (12 in) long; the tank is 213 mm (8.4 in) front to back, 0.71 body lengths. `herpCheck` on that setup returns no line. The product's own care row says 110 L (29 gal) (`src/data/care.ts:129`).
- **Mechanism (three rules compounding), `src/scene/tankMin.ts`:**
  1. The gallon figure is never a gate, only a yellow note (`:113`, Decision 2).
  2. A red line derived from a gallon figure keeps only its length for swimmers (`:84`, Decision 5), so "90 gal" becomes "48 in long" and a 55 gal passes.
  3. Width is only held when the page states one, the line is not derived, and the fish is 150 mm or more or a floor dweller (`:85`). The axolotl's red line is a length alone (`src/data/tankmin.json:1719`, Axolotl.org "45 cm"), and the 10 % slack lets a 16 in tank meet an 18 in line.
- **Size (script over all 136 judged aquatic species):**
  - 124 species carry a sourced gallon figure. In **39** of them a single animal passes in a tank under 0.9x that figure; in **15** under 0.67x.
  - Against the care table's own `minL`, **77** (species, group) answers are under 0.9x.
  - Worst cases, single animal unless noted:

| Species (adult length) | Planner's smallest tank | Source figure in tankmin.json | care.ts minL |
|---|---|---|---|
| Axolotl (12 in) | 5.5 gal | 10 gal (Axolotl.org) | 29 gal |
| Comet goldfish x2 (10 in each) | 30 gal breeder, Space 88 % | 30 gal (Fishkeeping World) | 79 gal |
| Yellow tang (8 in) | 55 gal | 90 gal | 100 gal |
| Mandarin | 30 gal breeder | 30 gal | 70 gal |
| Livingstone's cichlid (10 in) | 55 gal | 124 gal | 124 gal |
| Boxfish (18 in) | 125 gal | 203 gal | 203 gal |
| Blue tang (12 in) | 125 gal | 180 gal | 180 gal |
| Synodontis njassae x3 (7.5 in each) | 20 gal long, 10.7 g of fish per gallon | 28.5 gal | 29 gal |
| Angelfish (6 in, 8 in tall with fins) | 30 gal breeder, 12 in tall | SF: "A tall tank of at least 50 cm" | 53 gal |

- **Second inconsistency inside the same defect:** `care.ts` minL for species added since 2026-11-25 is "the mean of N minimums" (comments at `care.ts:93-120`), while `tankmin.json` takes "the lowest credible minimum, never averaged" (tank-minimum-sources). Two methods, and the gate uses the more lenient one whenever a line exists.
- **Read sources that disagree with the planner:** Seriously Fish clown loach "180 x 60 cm ... is the absolute minimum required to house a group" (planner: 125 gal, 72 x 18 in, for 5); Seriously Fish arowana "Needs a tank at least 2 m long" (planner: 240 gal, 96 x 24 in, 0.66 body lengths wide).
- **Severity:** high. This is the product's headline answer on path 1 ("an animal I want") and the generator's size floor. `cramped` is set on all of them, so the UI may soften it; I did not trace how `cramped` is worded on screen (section 8).

### D2 Four body-mass rows are 2.4 to 2.9 times too light; three of them carry FishBase's generic body-shape default

- **Data:** `src/data/bodymass.json` rows `demasoni` (line 299), `labeo` (313), `rummynose` (37): a = 0.00389, b = 3.12. `pandacory` (391): a = 0.00741. `scarletbadis` (986) has the same a and b as the first three; I did not read its FishBase page, so it is a probable fifth, not counted.
- **Evidence read:** FishBase's pages for *Chindongo demasoni*, *Labeotropheus trewavasae* and *Petitella rhodostoma* give exactly "a=0.00389 (0.00180 - 0.00842), b=3.12 ... based on all LWR estimates for this body shape". Froese et al. 2014 Table 1 lists that value as the geometric mean for the **elongated** shape class (eel-like 0.00102, elongated 0.00389, fusiform 0.0112, short and deep 0.0200). The sister mbuna *Labidochromis caeruleus* has "a=0.01445 ... based on LWR estimates for this (Sub)family-body shape", and the congener glowlight tetra has a = 0.01259. So three rows are a class default for the wrong shape, not a species estimate. *Corydoras panda* has a = 0.00741 against *C. aeneus* 0.02291 ("this species & (Sub)family").
- **Arithmetic (mass = a x TL_cm^b):**

| Species | Table mass | With its family or genus row | Ratio | Waste (mass^0.75) under by | Condition factor now vs kin |
|---|---|---|---|---|---|
| demasoni, 70 mm | 1.7 g | 4.9 g (a 0.01445, b 2.99) | 2.9x | 2.2x | 0.49 vs 1.41 |
| labeo, 120 mm | 9.1 g | 24.4 g | 2.7x | 2.1x | 0.52 vs 1.41 |
| rummynose, 50 mm | 0.6 g | 1.7 g (a 0.01259, b 3.05) | 2.9x | 2.2x | 0.47 vs 1.27 |
| pandacory, 46 mm | 0.9 g | about 2.2 g at the cory kin's condition factor | 2.4x | 1.9x | 0.92 vs 2.2-2.6 |

- **Why nobody saw it:** the Space number was fitted to AqAdvisor afterwards, and the fit absorbed the error. `spacefactor.ts:111` gives demasoni 1.89, the largest fish factor ("AqAdvisor 99% vs ours 52%"), and `:14` gives rummynose 1.47; both are labelled "tiny body" and take the under-2 g `TINY_EXPERT` discount, which they would not at their real mass. So Space is roughly right by compensation, and the nitrogen load (which has no fitted factor) is half what it should be for the four species.
- **Also:** `bodymass.json` flags 29 rows where the 3D body disagrees with the table by more than 1.6x (its own `doc` line). demasoni and labeo are among them. The flag was built to catch exactly this and nothing reads it.
- **Severity:** medium. demasoni, labeo and rummynose are sold and kept in large groups, where a 2x waste error matters most.

### D3 "Predation never researched" renders as silence: 90 of 124 fish, including a 3 ft surface predator

- **Reproduce:** `whysAnimal(arowana, Infinity, 3, [neon])` returns `[]`; so does arowana with cherry shrimp. One silver arowana with 20 neon tetras and 20 cherry shrimp in the planner's own 240 gal gives `compatRisks(...) === null`. The care row says so in its comment (`src/data/care.ts:98`: "prey is not set and predation is not marked as researched").
- **Read sources:** Seriously Fish, silver arowana: "Peaceful with anything too large to swallow". FishBase: trophic level 3.4. Seriously Fish, blue acara: "can be combined with other species that are too large to swallow". Seriously Fish, angelfish: "may eat small fish such as tetras". Seriously Fish, clown loach and yoyo loach: botiids "prey on aquatic snails".
- **Size (script):** `preyKnowledge` (`care.ts:61`) is `predator` for 18 fish, `harmless` for 16, `unknown` for **90**. Nothing reads it (its own comment). Counting pairs in the same water type where the smaller animal is at most a quarter of the fish's length: 1,486 pairs, of which 974 have no predation line and **838 have no blocking behaviour line of any kind**. By larger fish: arowana 94, common pleco 63, comet 45, elephantnose 44, bala shark 41, goldfish 38, clown loach 38, Synodontis 30, blue acara 27, three-spot gourami 27, yoyo loach 25.
- **Not all 838 are wrong.** Plecos, elephantnoses, tangs and SAEs do not hunt fish. That is the point: the data has no diet field to tell the arowana from the pleco, so both are silent.
- **Specific silent pairs confirmed by script:** arowana + neon, arowana + cherry shrimp, goldfish + white cloud, comet + cherry shrimp, blue acara + ember tetra, angelfish + cardinal tetra (angel `prey.mm` 30 is under the cardinal's 45), clown loach + mystery snail and + nerite (loach `prey.mm` 30, snails 51 and 32), yoyo loach + ramshorn, betta + cherry shrimp.
- **Relation to earlier work:** the angel, yoyo loach and goldfish rows were proposed in aggression-predation-audit and are still open. New here: the arowana (added the day of that audit), the count, and the structural point that the fix is a default rule rather than 76 more per-species research passes.
- **Severity:** high for the arowana class (certain loss of the small fish), medium overall.

### D4 Two waste models that disagree with each other

- `animalLoad` (`src/scene/stocking.ts:282`) multiplies by `MET_CLASS` (`:48`): messy 1.5, active 1.2, sedentary 0.7. It sizes the starters through `litresPerAnimal` (`:286`).
- `tanOf` (`src/scene/nitrogen.ts:39-43`) is what the verdict reads (filtration percent, nitrate, water changes). It applies a class factor only to grazers and invertebrates; messy, active and sedentary are ignored.
- **Script:** a goldfish (messy, 102 g) and an angelfish (sedentary, 104 g) differ 2.1x in the starter's load units (48.1 vs 22.7) and not at all in TAN (31.6 vs 32.1 mg a day).
- **Consequence:** the generator budgets one way and the plan sheet judges another, so a starter can be "full" by its own budget and read differently in the verdict, and the "goldfish are messy" rule that the comments describe never reaches the ammonia or nitrate lines.
- **Severity:** low to medium (filtration rarely binds; the nitrate line is a Caution).

### D5 The waste model breaks nitrogen mass balance in both directions

- `nitrogen.ts:37`: `BASE = 0.00035` g TAN per g^0.75 per day fasted, plus `TAN_PER_FEED = 0.02` g TAN per g of feed, with feed at 1 % of body weight for every size (`FEED_PCT`, `:34`).
- **Check (script).** Nitrogen eaten = feed x protein x 0.16 (the standard protein-to-nitrogen conversion; 45 % protein assumed, typical of flake and pellet labels; both are my assumptions, not read sources). TAN made as a share of nitrogen eaten at "normal" feeding: ember tetra **1.05**, neon 0.81, goldfish 0.43, angelfish 0.43, oscar **0.37**. At "light" feeding the ember makes about 1.9 times the nitrogen it eats.
- **Reading:** a non-growing adult cannot excrete more nitrogen than it eats, and what it does not excrete as ammonia leaves as feces that decay to ammonia in the same closed tank. So for the **nitrate** budget nearly all nitrogen fed should arrive, less what plants, gravel cleaning and filter cleaning remove. The model says a 1 lb oscar's tank receives 37 % of it.
- The two errors come from one cause: a flat 1 % ration. Small fish eat a larger share of body weight than large fish; the fasted term hides that for a 0.2 g fish and nothing hides it for a 900 g fish.
- **Severity:** medium. It sets the water-change line (`ui/stockSummary.ts:209-212`) and the `fixFilter` advice. Direction: big-fish tanks are told about half the water change the arithmetic supports (H1).

### D6 Breeding-pair `guard` areas do not scale with the fish, and are never summed

- `care.ts` guard values in body lengths squared (script): German blue ram 36, kribensis 14.9, cockatoo 12.5, angelfish 10.7, convict 8.0, firemouth 4.3, blue acara 2.9, **Jack Dempsey 2.0, frontosa 1.0**. A 10 in Jack Dempsey pair (`care.ts:113`, 1200 cm2, 186 sq in) is given less floor than a 4 in kribensis pair (1800 cm2).
- `territory.ts:57-63` tests each species alone (`area >= 2 * g`). Two or three pair-forming cichlid species on one floor are each judged as if the others were absent. 11 species carry `guard`, so 55 species pairs are affected.
- Also confirmed by script: Jack Dempsey + kribensis returns no line at all (temper 2 against temper 1 never fires, `animalfit.ts:82` needs 2 against 0), and demasoni + afra returns none.
- **Severity:** low to medium; warning-only feature, but the numbers are plainly inconsistent.

### Checked and found sound (so nobody re-audits them)

- **Fresh and salt water together:** `whysAnimal` has no guard (417 of 3,663 salt x fresh pairs return no reason), but `ui/stockSummary.ts:149` and `ui/stockPlanLogic.ts:193, 253, 417` catch it. The gap unknown-compat reported is closed at the UI layer; only direct callers of `compatRisks` lack it.
- **Betta:** minimum 5 gal, one male per tank. Oldfield & Murphy 2024: "at least a 10-L aquarium is required to ensure full expression of swimming behaviour" and "even the use of very large aquaria cannot guarantee peaceful cohabitation between two males". The product is on the safe side of the only controlled study.
- **Metabolic exponent 0.75:** Clarke & Johnston 1999 (abstract): mean within-species scaling exponent 0.79 (SE 0.11) over 69 teleosts. 0.75 is inside that.
- **Group minimums exist for every schooling fish** (script: 56 of 58 tagged school or shoal have a minimum; the two without are angelfish and pea puffer). Seriously Fish's figures for glass catfish (6), yoyo loach (5 or 6), *C. habrosus* (4 to 6), *C. trilineatus* (6), *M. praecox* (6 to 8) and glowlight (6) match the data's 6, 5, 5, 6, 6, 6.

## 3 Hypotheses

**H1 The nitrate and water-change line is about 2x low for fish over about 50 g.** From D5. Competing explanation: the 0.02 figure is right for growing farmed fish on lower-protein feed and I am over-applying mass balance. Experiment (no code): one tank, weigh all feed for four weeks, log nitrate weekly, no plants; compare the rise with `nitrateMgNPerWeek`. Desk version: read Timmons & Ebeling's TAN-per-feed formula in the primary text (not reached today) and recompute.

**H2 Ammonia headroom should depend on pH, and filter capacity on pH below about 6.8.** `HEADROOM = 0.7` (`nitrogen.ts:51`) is constant; marine fish get a flat 1.5 (`:42`); Malawi tanks at pH 7.6 to 8.6 get nothing. The read table gives un-ionized ammonia at 24 to 26 C as 0.52 to 0.60 % of total at pH 7 and 7.65 to 8.71 % at pH 8.2: **about 14.5 to 14.7 times** more of the toxic form for the same total. At the other end, CWEA: "rates of nitrification will decline significantly at pH values below 6.8", and the catalogue has species whose preferred pH tops out at 6.5 (green neon, strawberry rasbora, dwarf rasbora). Competing view: in a cycled tank total ammonia is near zero at any pH, so headroom is moot. Both are true; the difference is what a missed feeding, a dead fish or a filter outage costs. Experiment: none needed for the chemistry; the product question is whether to say it (R5).

**H3 Group-size evidence supports "10" better than "6" for neon tetras and white clouds, and does not support "a bigger group stops tiger barbs nipping".** Saxby et al. 2010 (abstract): neons and white clouds "displayed reduced aggression and darting and spent more time shoaling in larger groups"; for angelfish and tiger barbs aggression and darting did not fall; angelfish showed "no clear link between welfare and group size". The secondary write-up gives group sizes 1/2/5/10 (neon, white cloud), 1/5/8 (tiger barb) in 10 L tanks; I could not read those in the paper. The data has neon 8, white cloud 6, tiger barb 8. Experiment: read the full paper; if 10 beat 5 on the welfare index, raise white cloud's "good" band to 10 and cite it; reword the tiger barb message so it does not promise less nipping.

**H4 "More room per fish means less fighting" is not supported at home-tank scale.** Oldfield 2011 (abstract, Midas cichlid): aggression "was not associated with small-scale differences in group size" or space, and was lower only "in a large aquarium with a complex habitat". Sen Sarma et al. 2023 (abstract, zebrafish): "Fish kept at the lowest density (1 fish/L) showed a significantly higher level of aggression than fish kept at 3 or 6 fish/L". The territory steps in `groups.ts` (for example dwarf gourami +5 gal per fish, from two retail pages) assume the opposite. Competing view: lab tanks are tiny and bare, so this does not transfer. It may not; but it is the only controlled evidence, and it points at cover and sight breaks (`coverAdvice`, two species kinds today) rather than gallons. Experiment: none cheap; treat the territory steps as judgment and say so (they already are warning-only).

**H5 Look-alike aggression should reach the mbuna.** Pauers et al. 2008 (abstract): male mbuna "directed more aggressive behaviours ... towards similarly coloured opponents". The engine has `fam` rivals for sharks, tangs and blennies only; demasoni + afra (both blue-barred) returns nothing. `species.json` has a `look` field. Experiment: script the temper 1 and 2 cichlid pairs sharing colour pattern; if under about 20, add a Caution.

**H6 The fancy goldfish is too light.** The `goldfish` row is drawn deep-bodied (aspect 0.761 against the comet's 0.545) but uses wild-type *Carassius auratus* length-weight (FishBase: fusiform, a = 0.01148). Its condition factor is 1.22, the same as a neon tetra. If fancy goldfish are near FishBase's "short and deep" class (a = 0.0200), the mass is about 1.7x low. Experiment: three published or keeper weights at known length.

## 4 Preferences (labelled as taste)

- **P1** The Space percent should be described as "how full by keeper consensus" wherever it is explained, never as a welfare measure. At 100 % it ranges from 0.3 g of fish per gallon (ember tetra) to 37 g per gallon (common pleco) by design (script); there is no welfare literature behind either end.
- **P2** The oscar needs a 180 gal by the planner because Seriously Fish's 150 x 60 cm has no catalogue match under it. I would show a 125 gal as yellow, not red. Others may reasonably hold the line.
- **P3** A short "think twice" flag for animals that outgrow any home tank or have a conservation problem: clown knifefish (36 in), silver arowana (36 in), bamboo shark (fails every catalogue tank today), bala shark (planner: 240 gal for five), common pleco; and the Banggai cardinalfish, which FishBase lists as IUCN Endangered (assessed 2007), with "buy captive-bred" as the advice. This is planning information, not a care guide.

## 5 Competing approaches and decisions

**a. Tank minimum.** (1) Today: lowest single hobby source, geometry only, volume advisory. (2) Make the sourced gallon figure a red line with slack. (3) A first-principles floor from body length (width at least one adult length; length at least some multiple). I recommend (2) at 0.67x plus (3) for width at 1.0x, both red, keeping (1) for everything else. Reason: (2) removes all 15 worst cases with one rule and uses data already in the file; (3) alone catches only 3 species (axolotl, arowana, clown knifefish; script) but they are the indefensible ones. I reject "mean of sources" as the gate: it is what `care.ts` drifted into, it rewards averaging a bad page with a good one, and Nathan already decided against averaging.

**b. Unknown predation.** (1) Research each species (the current path: 76 were unresearched in October, 90 are unknown now because the catalogue grew faster than the research). (2) A default rule: a fish that eats animals, with a tankmate under some share of its length, gets a Caution marked "size rule, not researched". (3) Size only. I recommend (2), with diet from FishBase's trophic level (one number per species, already the source for mass) and the share set from the product's own 18 predator rows (script: median `prey.mm`/length 0.30, range 0.09 to 0.49 excluding two outliers). Size-only (3) would add about 838 lines, most of them wrong (plecos, tangs). I could not reach the gape literature, so the share is a stated judgment until someone reads it.

**c. Waste model.** (1) Keep both. (2) Put the class factors into `tanOf`. (3) Rebuild on feed: nitrogen in equals nitrogen out, ration falling with size. (3) is the only one that passes a mass balance and it removes `BASE`, `TAN_PER_FEED` and half of `MET_CLASS`; it also moves every starter. I recommend (3) but only behind a measured check (H1), because the Filtration bar is shelved and the nitrate line is a Caution: the user-visible gain is modest and the re-bless is large.

**d. Aggression.** (1) Pairwise temper tiers (today). (2) Add territory sums and look-alike rules. (3) Stop refining and label it judgment. The peer-reviewed evidence (H4) does not support fine gallon-per-fish steps, so I recommend small, cheap consistency fixes (D6, H5) and no new machinery.

## 6 Self-challenge

- **D1, strongest objection:** Nathan decided on 2026-10-21 that volume is never a gate and that derived lines give one measure; this "defect" is his decision working as designed, and `cramped` already marks these tanks. Response: the decision was made on principle before anyone listed its outputs. A 12 in axolotl in a 16 x 8 in tank, or a yellow tang passing at 62 % of the only figure its source gives, are outputs I do not think he would defend, and the care table in the same repo contradicts them. It survives as a defect in outcome; whether the remedy is my rule or a different one is his call, hence "Needs independent challenge".
- **D2:** FishBase is the declared source and the rows match it exactly, so the table is "correct". Response: the pages themselves say the value is a body-shape default, and the paper defining it says which shape. The product's own cross-check flagged two of the rows. Survives. Weak point: my replacement masses use the family row, which is also an estimate with a wide interval (0.0067 to 0.031).
- **D3:** silence is honest: the product does not claim safety, and a size rule will cry wolf. Response: a null result under a green "Compatible" is read as safe (stocking-summary already found this for behaviour). With a diet gate the rule fires on a few dozen species, not 838 pairs. Survives, but the false-positive rate must be measured before shipping (acceptance criterion in R2).
- **D5 and H1:** aquaculture practice uses about 3 % of feed as TAN, close to the code's 2 %; I may be the one who is wrong. Response: that figure, as I recall it, is for growing fish that keep nitrogen as flesh, and I could not read it today, so I do not lean on it. The ember result (more nitrogen out than in) is wrong under any reading. The big-fish half is a hypothesis, and I filed it as one.
- **H4:** two abstracts on a cichlid and a lab minnow cannot overturn a century of keeper experience. Agreed. I use them only to say the fine steps are unsupported, not that crowding is good.
- **Overall:** every external quote passed through a summarizing fetch tool. I kept only claims where the returned text was specific and unambiguous, and I marked abstract-only sources. A reviewer should open the FishBase pages for D2 (five minutes) before anything is changed.

## 7 Recommendations, ranked

Effort is engineer-days for a lane, including test re-bless. Nothing here is started; all need Nathan's objective approval.

| # | Change | Benefit | Effort | Confidence | Regression risk |
|---|---|---|---|---|---|
| R1 | Tank-minimum floor: gallon figure and width become red lines | Removes the planner's worst answers (15 species) | 1.5 d, 2 files | High on the defect, medium on the thresholds | Medium: planner and starter sizes move up for about 40 species |
| R2 | Default predation Caution from diet and size | 90 unknown species stop reading as safe | 1.5 d, 3 files + data | Medium-high | Medium: new Caution lines |
| R3 | Fix four mass rows (check scarletbadis) and refit their space factors together | Waste right for 4 group fish; closes a hidden compensation | 0.5 d, 2 data files | High | Low if done together, high if mass alone |
| R4 | Guard areas rescaled; sum across pair-forming species | Consistent pair warnings | 0.5 d, 2 files | Medium | Low (warning only) |
| R5 | pH-aware ammonia note; blackwater filter note | Truthful resilience advice for Malawi, marine, blackwater | 0.5 d, 1 file | Medium | Low (text only) |
| R6 | One waste model on a feed nitrogen budget | Mass balance holds; nitrate line right for big fish | 2-3 d, 3 files + starters re-bless | Medium (needs H1 first) | High |
| R7 | Evidence notes on group, betta and nitrate lines | Trust; replaces "no source on file" in three places | 0.5 d | Medium | None |

**R1.** `src/scene/tankMin.ts`: in `measureLines`, add the gallon figure to the red checks at 0.67 of its value (keep the full value as the green note, `:113`); in `checksOf` (`:78`), add a width check of 1.0 x adult length for animals not `turnExempt` (`src/scene/turnclear.ts:12`) regardless of whether the page states a width. Acceptance: (a) `tankFor` for one axolotl returns a tank at least 12 in front to back; (b) the count of species whose smallest passing tank is under 0.67x the sourced gallon figure goes from 15 to 0; (c) the 37-list median reading is unchanged (the lists do not use this gate). Experiment: rerun the section 2 script before and after and diff the 136 answers; hand the diff to Nathan as one table.

**R2.** `src/data/care.ts`: add `troph?: number` (FishBase trophic level) for the 90 unknown fish. `src/scene/animalfit.ts:35` `preyRisk`: when a species has no `prey` and no `preyChecked`, `troph >= 3.2`, and the other animal is at most 0.25 of its length, return `'young'` (the existing Caution path), worded "may eat it: size rule, not researched". Acceptance: arowana + neon and arowana + cherry shrimp give a Caution; common pleco + neon and yellow tang + chromis give none; zero new lines for the 16 `preyChecked` species; total new Caution pairs reported and under 250. Experiment: the pair script, before and after, with the list of new lines reviewed by hand for false positives.

**R3.** `src/data/bodymass.json` rows demasoni, labeo, rummynose (family or genus a and b, `src: 'fishbase-family'`), pandacory, scarletbadis; `src/data/spacefactor.ts:14, 36, 111, 115` refit so each species' one-tank Space reading moves under 10 %. Add a check to `scripts/body-mass.mjs`: fail when a fish's condition factor is outside 0.5x to 2x of its genus median without a note. Acceptance: that check passes; TAN for the four rises 1.9x to 2.2x; Space within 10 % of today.

**R4.** `src/data/care.ts` guard: set from one rule (for example 10 body lengths squared, floored at 900 cm2) and record it as an estimate; `src/scene/territory.ts:57-63`: compare the floor with twice the **sum** of the guards of pair-forming species present. Acceptance: Jack Dempsey guard exceeds kribensis guard; a kribensis pair plus a convict pair in a 30 gal breeder raises the concern.

**R5.** `src/scene/nitrogen.ts` or the plan sheet text: when any stocked species' preferred pH floor is 7.5 or more, or the tank is salt, add one line ("at this pH about 10 times more of any ammonia is in its toxic form than at pH 7: keep spare filter capacity and never skip cycling"); when every species' preferred pH ceiling is under 6.8, add the blackwater line. No number changes. Acceptance: fires for an all-mbuna tank and a reef, not for a neon and cory tank.

**R6.** Only after H1's measurement. `nitrogen.ts:34-43`, `stocking.ts:48, 282-286`. Acceptance: TAN over nitrogen fed between 0.6 and 0.95 for every species at every feeding level; goldfish and angelfish differ the same way in the starter budget and the verdict.

**R7.** Text only: neon and white cloud group lines cite Saxby et al. 2010; the betta lines cite Oldfield & Murphy 2024; the nitrate line (`ui/stockSummary.ts:210` says "no cited source") cites Camargo et al. 2005 once someone has read the paper itself.

## 8 What I could not check

- How `cramped` is worded and coloured on the planner screen (no browser allowed). If it already reads as a clear warning, D1's severity drops one step for the non-axolotl cases.
- The gape and prey-size literature (Scharf et al. 2000, Mittelbach & Persson 1998, Hambright 1991): not reached. The 0.25 share in R2 is a judgment.
- Timmons & Ebeling's TAN-per-feed formula, biofilter areal rates, Emerson's ammonia equation, Camargo's nitrate review: not reached in primary form. I therefore make no claim about `MEDIA_RATE`, `SURFACE_RATE` or the 40 ppm target beyond "unverified, and the Filtration bar is already shelved".
- Full texts of Saxby 2010, Sloman 2011, Oldfield 2011: abstracts only; tank volumes and group sizes for Saxby come from a news write-up.
- Oxygen. The engine has no dissolved-oxygen budget; I found solubility figures only on a non-authoritative page and no consumption rates, so I did not build the case.
- Temperature bands, pH and GH values per species: not re-audited (chem-audit and the climate lane cover them).
- Land animals, marine invertebrates and plants: out of my time box.
- `groups.ts` territory rows individually; four listed research files (section 1).

## Needs independent challenge

1. **Claim:** the tank-minimum gate's two decided rules (volume is never a gate; a gallon-derived line keeps only its length) produce answers the sources contradict for 15 to 39 species, and should gain a volume red line and a width floor (D1, R1). **Evidence:** section 2 D1 table; `tankMin.ts:84, 85, 113`. **Question for the reviewer:** rerun `tankFor` for one axolotl, two comets and one yellow tang. Are those outputs acceptable under decisions MX1-MX9 as Nathan understood them, and does a 0.67x volume line break any case the decisions were written to protect (for example a long shallow tank that is short on gallons but right for the fish)?
2. **Claim:** the demasoni, labeo and rummynose masses are a wrong-shape default and the fitted space factors are silently compensating (D2). **Evidence:** FishBase page text "based on all LWR estimates for this body shape"; Froese et al. 2014 Table 1; `spacefactor.ts:14, 111`. **Question:** open the three FishBase pages and the sister-species pages; is the family row the right replacement, or should the 3D-body volume (`bodyvolume.json`) set these masses instead?
3. **Claim:** the waste model fails nitrogen mass balance and understates big-fish nitrate by about 2x (D5, H1). **Evidence:** the TAN over nitrogen-fed ratios in D5; `nitrogen.ts:34-43`. **Question:** is 45 % protein with 16 % nitrogen the right intake basis for aquarium feeds, and does the recirculating-aquaculture literature (Timmons & Ebeling) put TAN per gram of feed nearer 0.02 or 0.04 to 0.06 for fish that are not growing?
4. **Claim:** a default size-and-diet predation Caution is better than waiting on per-species research (D3, R2). **Question:** on the 124 fish, how many of the new lines at trophic level 3.2 and a 0.25 length share would an experienced keeper call wrong? If over one in five, the thresholds or the approach should change.
