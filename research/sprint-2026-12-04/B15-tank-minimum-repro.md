# B15 Tank-minimum cases reproduced end to end; width floor and volume Caution measured

Lane TW1, R306, BACKLOG B-15, 2026-12-05. Sections 1 to 6 are the investigation, run before any rule changed (Nathan 12-05: "Do not change the stocking rules yet"). **Nathan then approved all three proposals as R309 ("Approve all three", 12-05); section 7 is the implementation and its before / after.**

## Short version

- **Reproduced.** One adult axolotl (11.8 in) passes in a 5.5 gal tank that is 8.1 in front to back (0.68 body lengths). Nothing on screen says the size is wrong. The Tank minimum bar reads "Meets minimum" in amber, the Tank minimums category reads Compatible, and the only size line is a yellow warning: "below the recommended size: Reptile Centre recommends 628 sq in of floor, this tank has 129 sq in". The pill reads Problem, but that comes from the open lid and the nitrate line, not from the size.
- **The generator never proposes those tanks.** Each archetype's own `minGallons` keeps it out: the axolotl den starts at 20 gal high. The 5.5 gal answer reaches people through `tankFor`, which sets the planner's "smallest tank that fits", the guided Animals step, and the demand model's tank.
- **Volume figures (Caution at 0.67x).** 14 species pass the planner's gate, one animal alone, in a tank under 0.67x their sourced gallon figure (15 if the tank's real volume is used instead of its rated size). At each species' group minimum the count is **10**, and **9** once the axolotl width fix is in.
- **Width floor.** A 1.0x adult-length width floor would change the planner's answer for very few species:
  - axolotl: 5.5 gal becomes 15 gal;
  - silver arowana and clown knifefish: no catalogue tank remains, because the widest is 30 in and they are 36 in long;
  - boxfish: 125 gal becomes 180 gal, only if the floor has no 10 % slack.

  It removes no pass from the long shallow shapes the decisions were written to protect: the 36 x 20 in kuhli tray, 48 x 12 x 12 in and 30 x 12 x 12 in. It does fail Decision 3's own counter-example, a 60 x 6 in tank, for 11 fish 6.7 to 11.8 in long.
- **Recommendation per body plan** (section 3). Hold 1.0x as a red line for fusiform cruisers and deep-bodied fish. For bottom dwellers it is harmless but never binds today. Exempt eels. For knifefish it is open. For the axolotl, use the width its own source states (25 cm, 9.8 in) rather than 1.0x: 1.0x at the catalogue's 300 mm would fail Axolotl.org's own accepted 10 gal minimum. There are no turtles in the catalogue.

## Method

- **Script:** [`scripts/b15-tankmin-repro.mjs`](../../scripts/b15-tankmin-repro.mjs), run from the repo root with `node scripts/b15-tankmin-repro.mjs`. It takes about 100 s.
  - [`scripts/lib/bundle-src.mjs`](../../scripts/lib/bundle-src.mjs) bundles the real `src/` modules with rolldown into a temporary folder; the entry is [`scripts/lib/b15-entry.ts`](../../scripts/lib/b15-entry.ts). rolldown is found in `./node_modules`, `GB_NODE_MODULES`, or the shared checkout's node_modules.
  - There is no vite build, no vitest and no browser.
  - [`scripts/lib/ts-register.mjs`](../../scripts/lib/ts-register.mjs) and `ts-resolve-loader.mjs` are a lighter loader. They work for `tankfit.ts` alone but not for the shell's `checks.ts`, which pulls in render code that Node's type stripping cannot run. Kept as tooling.
- **Commit benchmarked:** `06c2dc354de78c438edf1842a112986dc0fd994d` (origin/main at the start). Node v24.19.0, Windows 11.
- **What is called, all the engine's own functions:**
  - `tankFor` / `tankOptions` / `fitIn` for the smallest passing tank and the full fit (Space, filtration, minimum, length, depth);
  - `gearedSetup(tank, animals, 'balanced')` and then the shell's `habitatView(S, 'in')` for the verdict surface: the pill, the Tank minimums category, the Tank minimum bar and the warnings, exactly as the Habitat drawer gets them;
  - `speciesMinimum` / `geometryOf` for the gate on a geometry;
  - `rosterPlan` over every aquarium archetype at the tanks `explore/pool.ts tanksFor` tries: the archetype's `minTank`, then the sizes nearest 2x and 4x it, at 2, 3 and 4 kinds. This tells which tanks the generator puts each species in.
- **Self-check:** a geometry-only gate, used for hypothetical shapes, was compared with `fitIn`'s minimum, length and depth fails over 144 aquatic species x 30 catalogue tanks. It agreed on **4,320 of 4,320** pairs.
- **Width** is the gate's own `widthMm`: the outer bounding box's shorter side. A bowfront's centre depth overstates its width; see what was not checked.
- **"Sourced minimum"** is `tankmin.json` `vol.gal`, the advisory gallon figure, plus its red-line footprint. `care.ts minL` is shown beside it because L2 mixed the two.
- **Raw data** is in [`research/sprint-2026-12-04/data/B15/`](data/B15/):

| File | Contents |
|---|---|
| `meta.json` | commit, counts, gate validation |
| `cases.json` | headline and L2-table cases, full verdict surface |
| `all-species.json` | all 144 aquatic species, one animal each |
| `width-evidence.json` | per species: body plan, narrowest passing tank among all 132 aquarium models, the hypothetical shapes |
| `width-floor-effect.json` | the planner's answer under each floor variant |
| `volume-caution.json` | the volume Caution counts |
| `axolotl-width.json` | the axolotl in every tank up to 40 gal |
| `generator.json` | species to archetype, tank and count |

## 1 Reproduction

### Headline cases (Nathan's four)

| Species (adult length) | Smallest passing tank (outer, in) | Width front to back | Sourced minimum (tankmin.json) | care.ts minL | Verdict shown | Generator |
|---|---|---|---|---|---|---|
| Axolotl x1 (11.8 in) | **5.5 gal** (16.3 x 8.4 x 10.5) | **8.1 in = 0.68x body** | 10 gal, Axolotl.org; red line 17.7 in long only | 29 gal | Pill Problem (lid + nitrate, not size); Tank minimums Compatible; bar "Meets minimum" (amber); line "below the recommended size: Reptile Centre recommends 628 sq in of floor, this tank has 129" | never below 20 gal high (axolotl-den) |
| Comet goldfish x2 (9.8 in) | 30 gal breeder (36 x 18 x 12) | 17.5 in = 1.78x | 30 gal, Fishkeeping World (ratio 1.0); red 35.5 x 17.5 derived | 79 gal | Pill Caution; bar "Meets minimum"; line "recommends 18 in tall, this one is 11.8 in" | never (no archetype puts comets in) |
| Yellow tang x1 (7.9 in) | 55 gal (48.8 x 13.2 x 21.3) | 12.8 in = 1.63x | 90 gal, Saltwater Aquarium Blog (**0.61x**) | 100 gal | Pill Compatible; bar "Meets minimum"; line "recommends 72 in long, this one is 48.3" | 60 gal breeder (seahorse-garden) |
| Oscar x1 (11.8 in) | 180 gal (72 x 24 x 24) | 23.2 in = 1.97x | no gallon figure; red 59.1 x 23.6 in, Seriously Fish | 143 gal | Pill Compatible; bar "Meets minimum"; line "recommends 23.6 in front to back, this one is 23.2" | 180 gal (big-fish-showcase) |

`cramped` is true for all four, which is why the bar is amber and the yellow "below the recommended size" line appears. In no case does size produce a Caution or Problem category item, or change the pill.

### L2's other table rows, rerun

| Species | Smallest tank | Width / body | Sourced gal (ratio) | Verdict line |
|---|---|---|---|---|
| Mandarin x1 | 30 gal breeder | 6.4x | 30 (1.0) | "Meets recommended", no line |
| Livingstone's cichlid x1 | 55 gal | 1.3x | 124.2, Guidarium (**0.44**) | "gives 124.2 gal of water, this tank holds 56.1 gal; a small volume swings fast" |
| Yellow boxfish x1 (17.7 in) | 125 gal | **0.98x** | 203.2, *averaged pages* (0.62) | volume line |
| Blue tang x1 | 125 gal | 1.42x | 180, LiveAquaria (0.69; 0.65 on real volume) | volume line |
| Malawi synodontis x3 | 20 gal long | 1.71x | 28.5, Seriously Fish (0.70) | "recommends 47.2 in long" |
| Angelfish x1 | 30 gal breeder | 2.97x | no gallon figure | "recommends 19.7 in tall" |
| Clown loach x5 | 125 gal | 1.92x | 132.1 (0.95) | "recommends 23.6 in front to back" |
| Silver arowana x1 (36.5 in) | 240 gal | **0.63x** | 230, *averaged pages* (1.04) | "Meets recommended", no line |

L2's comet x2 and mandarin cases are short only against `care.ts minL`. They are not short against the tank-minimum figure, which is 1.0x for both.

### All species: the planner's answer under 0.67x of the sourced figure

The run covered 144 aquatic species; 126 of them have a sourced gallon figure. Two species pass no catalogue tank today: the bamboo shark, and the fire-bellied toad (paludarium).

- **14** species, judged on the tank's rated size:
  - ember tetra, chili rasbora, celestial pearl danio, Endler's, peacock gudgeon, clown killifish, scarlet badis and otocinclus: all in a 5.5 gal, except the chili in a 2.5 gal;
  - axolotl (5.5 gal);
  - Livingstone's cichlid, yellow tang, foxface and copperband: 55 gal;
  - yellow boxfish: 125 gal.
- **15** judged on the tank's real full volume: the blue tang is added.
- **39** under 0.9x, the same count L2 gave. L2's "15" matches the real-volume count; L2 did not list its 15, so the sets cannot be compared one for one.

## 2 Width floor evidence

### Narrowest passing tank by body plan

Each species, one animal, against all 132 aquarium models in the catalogue, including the shapes and named products a person can pick in the editor.

| Body plan | Species | Longest (in) | Narrowest passing width / adult length | Species under 1.0x (tank, width) | Planner's smallest tank under 1.0x |
|---|---|---|---|---|---|
| Fusiform cruiser | 62 | 36.5 | 0.62 | arowana (300 gal, 22.8 in); **comet (Lifegard Bookshelf 16 gal, 9.4 in, 0.96x)** | arowana |
| Deep-bodied (compressed, disc, box) | 29 | 18.1 | 0.94 | boxfish (135 gal, 17.2 in); **fancy goldfish (LANDEN 10.8 gal long, 7.5 in, 0.94x)** | boxfish (0.98x) |
| Bottom / flat | 27 | 15.0 | 1.15 | none | none |
| Eel / elongate, bends | 4 | 37.2 | 0.50 | snowflake moray (110 gal, 17.2 in) | snowflake moray (60 gal breeder, 0.52x) |
| Knifefish, reverses | 2 | 36.0 | 0.63 | clown knifefish (300 gal, 22.8 in) | clown knifefish (180 gal, 0.64x) |
| Axolotl | 1 | 11.8 | **0.43** | **axolotl (Lifegard Bookshelf 6 gal, 5.1 in)** | axolotl (5.5 gal, 0.68x) |
| Amphibian, other | 3 | 4.0 | 1.27 | none | none |
| Invertebrate | 16 | 7.9 | 1.54 | none | none |
| Turtle | 0 | n/a | n/a | none in the catalogue | n/a |

Body-plan lists are explicit in the script (`EEL`, `KNIFE`, `BENTHIC`, `DEEP`), so each assignment can be audited.

- **The editor is looser than the planner.** Narrow "bookshelf" tanks pass a 9.8 in comet at 9.4 in wide and a 11.8 in axolotl at 5.1 in wide, because a derived red line holds swimmers to length only, and the axolotl's line is a length alone.

### What each floor variant changes in the planner's answer

Answers are from `tankFor` with the floor added; the eel class and invertebrates are exempt.

| Variant | Planner answers that move |
|---|---|
| 1.0x, strict | axolotl 5.5 to 15 gal; boxfish 125 to 180 gal; arowana 240 gal to none; clown knifefish 180 gal to none |
| 1.0x with the red lines' 10 % slack (0.9x effective) | axolotl 5.5 to 15 gal; arowana to none; clown knifefish to none |
| 1.5x strict (`TURN_K`, Nathan's provisional amber value) | the above plus pleco (60 gal breeder to 120), Livingstone's (55 to 60 gal breeder), blue tang (125 to 180), foxface (55 to 60 gal breeder), naso tang (180 to 8 ft custom), boxfish to 8 ft custom, axolotl to 60 gal breeder |

### The long shallow cases the decisions protect

Gate only, geometry from the script's `SHAPES`.

| Shape | Species passing the gate today | Of those, failing 1.0x | Failing 1.5x |
|---|---|---|---|
| Tray 36 x 20 in, 2 in of water (Nathan 10-20: the kuhli case) | 100 | **0** | 0 |
| 48 x 12 x 12 in long | 114 | **0** | 4 (Livingstone's, comet, foxface, axolotl) |
| 30 x 12 x 12 in (Decision 3) | 83 | **0** | 1 (axolotl) |
| 18 in cube | 47 | **0** | 0 |
| 60 x 6 x 12 in (Decision 3's counter-example) | 95 | 11: kadango, Livingstone's, synodontis, fancy goldfish, comet, clown loach, yellow tang, kole tang, foxface, copperband, axolotl | 21 |

- **A 1.0x floor breaks nothing the decisions protect.** Decision 3 cites "30 x 12 vs 60 x 6 in" as two floors of equal area that are *not* equivalent, so failing 60 x 6 in for fish 6.7 to 11.8 in long is the intended direction.
- **1.5x is a different matter:** it starts failing ordinary 12 in deep tanks (48 x 12 x 12, 30 x 12 x 12) for 9 to 12 in fish.

### Where a source states a width below 1.0x

Of the sourced widths in `tankmin.json`, only three are under 1.0x body length:

- clown knifefish: 24 in (0.67x);
- silver arowana: 23.1 in (0.63x). This is a derived width (the catalogue tank of an averaged gallon figure), not a page;
- snowflake moray: 18 in (0.52x).

All three are elongate. No `tankmin.json` width for a fusiform, deep-bodied or bottom species is under its adult length.

### Sources read for the width question

R = read myself (page text fetched with curl); A = abstract only.

| Source | Status | What it says | Used for |
|---|---|---|---|
| Axolotl.org, [housing](https://www.axolotl.org/housing.htm) | R | Adults 18 to 35 cm (7 to 14 in); "the accepted minimum size would be a 45 cm long aquarium (US 10 gallons) for one adult ... 50 cm long x 25 cm wide x 25 cm tall" | The axolotl's red-line page states a width of 25 cm (9.8 in) that `tankmin.json` does not record (red = "45 cm" length only) |
| Fish, Kolpas, Crossett et al. 2018, J. Exp. Biol. 221 jeb166041 ([PDF](https://wordpress.lehigh.edu/kwm213/files/2017/01/Fish_2018-12qj0ve.pdf)) | R (introduction, discussion, Fig. 7) | Maneuverability is measured as turn radius over body length (R/L). "Swimmers with greater flexibility of the body are more agile and have higher maneuverability than rigid-bodied animals of equal size." Boxfish, turtles and rays plot with the rigid bodies | Why rigid and deep bodies need more turning room than flexible fish |
| Walker 2000, J. Exp. Biol. 203:3391, "Does a rigid body limit maneuverability?" ([record](https://digitalcommons.usm.maine.edu/bio-faculty/2)) | A (PDF blocked) | The boxfish spins with a turn radius near zero, but "the space required ... to turn is slightly greater than its theoretical minimum but much greater than that of highly flexible fish" | The minimum space to spin a rigid body in place is set by its own length (the swept circle), which is the physical case for about 1.0x on rigid bodies |
| Austria, 2. Tierhaltungsverordnung, Anlage 5 §1.1(7)-(9) ([PDF, vetmeduni.ac.at](https://www.vetmeduni.ac.at/fileadmin/v/vetrecht/2._Tierhaltungsverordnung.pdf), as of 2024-10-01) | R | Statutory floors tied to body length:<br>- species over 40 cm final size: at least 4 m² of floor for two;<br>- goldfish and koi: tank length at least 10x and depth at least 3x the largest fish's total adult length;<br>- reference tanks 60 x 30 x 30 to 150 x 50 x 50 cm;<br>- nothing under 54 L kept long term.<br>States no width multiple. | A welfare regulator does set size by body length; none of the read sources sets width as a multiple of length |
| Domenici & Blake 1997; Gerstner 1999; German BMEL Zierfisch-Gutachten 1998 | N (full text not reached) | n/a | Nothing |

**Reading.**
- A flexible fish physically turns in well under one body length (Walker; Fish et al.). For cruisers, a 1.0x floor is therefore a welfare margin, enough to turn without bending against the glass, not a physical limit.
- A rigid or deep body that spins in place sweeps about its own length. For those, 1.0x is close to the physical minimum.
- No read source states "width = k x length". The value is our judgment, with the rigid-body physics behind it.

## 3 Recommended width floor per body plan

This is a proposal; nothing is applied. In every class the floor is a red line, held with the same 10 % slack as the other red lines unless the table says otherwise.

| Body plan | Floor | Defensible? | Effect today (planner) | Why |
|---|---|---|---|---|
| Fusiform cruiser | **1.0x** adult length | Yes, as a welfare margin | arowana: no catalogue tank (L2's "think twice" case); editor: comet fails 9.4 in bookshelf tanks | Physics allows less (flexible turns); 1.0x is the smallest round value no source contradicts |
| Deep-bodied / rigid (tangs, angels, discus, boxfish, gouramis, fancy goldfish) | **1.0x** | Yes, the strongest case (Walker, Fish et al.) | none with slack; without slack the boxfish moves 125 to 180 gal | A rigid spin sweeps about its own length; the open choice is slack or none, and it only decides the boxfish |
| Bottom / flat | 1.0x | Harmless; never binds (narrowest passing 1.15x) | none | Already held to floor area and stated widths (Decision 3); include for consistency or leave out, same outcome |
| Eel / elongate, bends (kuhli, moray, bichir, bamboo shark) | **exempt** | Exemption defensible | none | Bend or coil to turn (Fish et al. on flexibility; `turnclear.ts` already exempts kuhli and aspect under 0.2) |
| Knifefish (clown knife, elephantnose) | **open** | No source read | 1.0x removes every catalogue tank for the 36 in clown knifefish | They swim backwards on a long fin. Nathan (R150) said a 3 ft knifefish "turns side to side, not end over end", which argues *for* a width need. Needs a source before it is a red line; until then L2's "think twice" flag |
| Axolotl | **the sourced width, 25 cm (9.8 in)**, not 1.0x | Yes: Axolotl.org states it | 5.5 gal fails (8.1 in); the 10 gal (10.1 in) passes, as the page says it should | 1.0x at the catalogue's 300 mm length also fails the 10 gal that Axolotl.org accepts as the minimum (`axolotl-width.json`). The page's width is a data fix within decisions MX2 and MX5, not a new rule |
| Other amphibians (ADF, newts, toads) | none needed | n/a | none (narrowest 1.27x) | They walk or paddle and bend; never binds |
| Turtle | 1.0x of shell length if ever added | Physics yes (rigid, Fish et al. Fig. 7) | n/a: no turtle in the catalogue | Record for when one is added |
| Invertebrates | none (MX6: clearance only) | n/a | none (narrowest 1.54x) | n/a |

## 4 Volume Caution at 0.67x of the sourced figure

| Counted how | Species with a Caution at the planner's own answer |
|---|---|
| One animal, rated gallons | **14**: ember, chili, CPD, Endler's, peacock gudgeon, clown killi, scarlet badis, oto, axolotl, Livingstone's, yellow tang, foxface, copperband, boxfish |
| One animal, real full volume | 15 (adds blue tang, 0.65x) |
| **At each species' group minimum** (the stocking people plan) | **10**: ember x8, CPD x6, Endler's x3, scarlet badis, axolotl, Livingstone's, yellow tang, foxface, copperband, boxfish |
| Group minimum, after the axolotl width fix | **9** (the axolotl moves to 10 gal, 1.0x of its figure) |

- **What changes on screen.** All of these already show a yellow line, "below the recommended size ... gives N gal of water, this tank holds M gal; a small volume swings fast" (`tankMin.ts recommendedOf`). The yellow tang shows the 72 in length line instead. A Caution would raise that line into a Caution category item and change the pill. It fails nothing, so Decision 2 ("volume can never fail a species") stays intact.
- **Long shallow tanks, the MX worry.** Looking for tanks that meet the species' own sourced footprint (green line, else red) on length and width, and pass the gate, but sit under 0.67x the gallon figure, the script finds **one**: the otocinclus in a 5.5 gal. That tank meets Guidarium's 45 cm length; Fishkeeping World gives 10 gal.

  For the other nano fish, the 5.5 gal is under their own sourced footprint too (Seriously Fish 45 x 30 cm green lines), so the Caution agrees with the geometry. No catalogue tank that is right on geometry for a big fish would be flagged.

## 5 Side findings (not fixed; for the coordinator)

1. **Averaged figures where the decision says "never average".** `tankmin.json` takes gallon figures from "averaged retail and care pages" for the boxfish (203.2 gal) and the arowana (230 gal). For the boxfish this also sets the *red line* (derived 71.2 x 23.2 in). Scarlet badis (10.5), foxface (85) and copperband (87) carry averaged advisory figures. Decision 5 and MX2 say a red line is the lowest well-supported figure, never averaged. L2 found the same drift in `care.ts`; it has reached `tankmin.json` for the species added since.
2. **The axolotl's red line drops a stated width.** Axolotl.org states 50 x 25 x 25 cm, but the line records only "45 cm" long. This is the single smallest change that removes the 5.5 gal answer (section 3).
3. **The editor passes long narrow product tanks that the planner never offers:**
   - axolotl in a 5.1 in wide 6 gal bookshelf tank;
   - comet in a 9.4 in wide 16 gal bookshelf tank;
   - fancy goldfish in a 7.5 in wide 10.8 gal long.

   A width floor is the only rule that would catch these.

## 6 What was not verified

- **The drawn screen.** No browser was used, by rule. The verdict is `habitatView`'s data, which the shell draws as is; colors and wording on screen were not seen.
- **The generator** was checked with `rosterPlan` at the tanks `tanksFor` tries with no wants, and the four tier sizes. It was not checked with a full `explorePool` or `pairGen` run, with a user's size preference, or with the Available tank, either of which can add smaller tanks. "Never below 20 gal high" for the axolotl holds only for the no-preference path.
- **Turning sources.** Walker 2000 is abstract only (the PDF was blocked). Domenici & Blake 1997, Gerstner 1999 and the German BMEL Zierfisch-Gutachten were not reached. No source on knifefish turning was found.
- **Width is the outer bounding box** (`floorOf`). For bowfronts it is the centre depth, and inside glass is about 0.4 in less. Both make the floor look slightly easier to meet than it is.
- **Adult lengths were not re-audited.** The axolotl's 300 mm is the upper end of Axolotl.org's 18 to 35 cm; at 250 mm a 1.0x floor would pass the 10 gal.
- **Group runs** were done only for the volume count and L2's x2, x3 and x5 cases. Width was judged with one animal.
- **No turtle** exists in the catalogue to test.

## 7 R309 implemented (lane TW1, 2026-12-05)

Nathan's approval, relayed by Coordinator 34: "Approve all three" (12-05), R309. At the time of writing, R309 was not yet in `research/decisions.md` on origin/main; the coordinator said it is recorded there.

### What changed in code

- **Width floor, a red line** (`src/scene/turnclear.ts` `WIDTH_FLOOR_K`, `widthFloorApplies`, `widthFloorMm`; held in `src/scene/tankMin.ts` `speciesMinimum`).
  - **Who:** every fish (`cat` ending in `-fish`) must have front-to-back width of at least 1.0x its adult length, with the usual 10 % slack (`MIN_SLACK_PCT`, like every red line).
  - **Exempt:**
    - eel-shaped bodies that bend: the `turnExempt` ones (kuhli, snakes, card aspect under 0.2), plus the bichir, bamboo shark and snowflake moray;
    - knifefish that reverse: the clown knifefish and elephantnose, until a source exists;
    - every animal that is not a fish.
  - **The axolotl** holds the 25 cm (9.8 in) width Axolotl.org states, restored in `tankmin.json`.
  - **Width** is the tank's **outer** footprint's shorter side (`floorOf`), as the B15 measurement used; inside the glass it is about 0.4 in less. The code comment says so.
  - **Reason line:** "wants a tank at least 36.5" front to back (room to turn round: one adult body length), this one is 28.8" front to back".
- **Volume Caution** (`tankMin.ts` `VOL_CAUTION = 0.67`, `MinRow.volCaution`, `volCautionIn`; `src/ui/stockSummary.ts` `minWarnings`).
  - **When:** a tank holds under 0.67x the sourced gallon figure (`tankmin.json` `vol`). The volume is the tank's full water volume, not its rated size.
  - **Effect:** the species' size line becomes a Caution item under Tank minimums, never a fail. The verdict percentage does not move; Decision 2 (volume is never a gate) stands.
  - **Wording:** where the Recommended line is already the gallon figure, its own sentence says it; otherwise "this tank holds N gal, under two thirds of the X gal <site> gives; a small volume swings fast (a caution, not a minimum)" is appended.
- **De-averaged `tankmin.json`.** 35 rows carried an averaged figure, not 5. Script: [`scripts/r309-deaverage.mjs`](../../scripts/r309-deaverage.mjs); before / after JSON: `data/B15/r309-deaverage.json`.
  - **Rule:** the gallon figure is the **lowest figure that two counted pages accept** (the second-lowest counted figure; MX1/MX2: the lowest well-supported, never averaged).
  - **Not counted:** search snippets, juvenile or single-fish figures for shoaling species, and figures for groups.
  - **Where the red line was derived from the gallon figure,** it becomes that figure's catalogue tank, and the strictest figure's tank becomes the Recommended (green) line.
  - **Averaged geometry** was split by hand into each page's own base, the lower one red and the stricter one green: bichir, frontosa, green spotted puffer.
  - **The arowana** keeps the gallon figure's tank. Seriously Fish states only "at least 2 m long", with no width, and a red line needs both (species onboarding). The width floor binds it anyway.
  - **Source URLs:** a URL is kept only where it is the named site's own page. The averaged rows carried one page's URL for the whole mean, and a figure from another site must not link to it. 44 lines now name their site without a URL, because those pages' URLs were never recorded.
  - **Result:** 0 rows carry an averaged value (the script checks every field but `why`).
- **`groups.ts` `minLengthMm`** follows the new red line for four species, because it is a copy of it (species-onboarding check `group-length`): bicolor blenny 756 to 902, orchid dottyback 761 to 765, copperband 1216 to 1220, yellowtail blue damsel 761 to 902 mm.
- **Tests** (`test/minimum.test.ts`, new R309 block):
  - the floor fails every fish it holds below 0.9 of its length;
  - the slack holds;
  - the exempt list;
  - the axolotl gets 10 gal or more;
  - the arowana's failure is readable;
  - the volume Caution appears below 0.67x and does not move the verdict.
- **Baseline updates:**
  - the turning-clearance sweep lists the arowana beside the bamboo shark as beyond the catalogue;
  - the onboarding baseline drops the axolotl from `tank-footprint` (it now passes);
  - the regression matrix baseline is regenerated, and `intended.json` notes cite R309 and gain two arowana guards.

### Acceptance

| Check | Result |
|---|---|
| Axolotl x1, smallest tank 10 gal or larger | **10 gal** (was 5.5 gal); 5.5 gal now reads Too small, Tank minimums Problem: "wants at least 174 sq in of floor (Axolotl.org), this tank has 129 sq in" |
| Arowana with no catalogue tank: readable, no crash | **Readable.** The planner offers the 8 ft custom tank, marked as failing: "1 Silver arowana: wants a tank at least 36.5" front to back (room to turn round: one adult body length), this one is 28.8" front to back" |
| Kuhli tray (36 x 20 in), 48 x 12 x 12 in, 30 x 12 x 12 in | **Still pass.** No width-floor failure for the kuhli, the protected bottom-dweller cases or the small fish (existing Decision 3 and R150 tests green); in a 12 in wide tank the width floor can fail only fish longer than about 13 in (the arowana, for one) |
| 0 averaged rows | **0** |
| Matrix diff limited to tank-minimum / size fields | **Yes.** 6 rows changed: axolotl x2, arowana x3, yellow tang. Every change is the tank minimum, the size line, or what follows from the tank changing size (the axolotl's 10 gal moves its water, floor, filter and nitrate lines) |
| Tests | 14 targeted files green: minimum, tankfit, fullnessTile, species-onboarding, habitat, groupMin, invariants, fs1 x3, ev3-saltwater, ev1-examples-green, examples, regressionMatrix. 261 passed, 1 expected fail; `tsc --noEmit` clean. No full local vitest |

### Regression matrix: every changed row (before to after)

| Row | Field | Before | After |
|---|---|---|---|
| axolotl-5g | gen.smallestTank | g5_5 (6 gal) | g10 (11 gal) |
| axolotl-5g | verdict.tankMinimum / bars min | near Meets minimum | over Too small |
| axolotl-5g | verdict.pill | Caution | Problem |
| axolotl-5g | Tank minimums | Compatible | Problem: "wants at least 174 sq in of floor (Axolotl.org), this tank has 129 sq in of floor" |
| axolotl-5g | warnings | below the recommended size (Reptile Centre 628 sq in) | the Problem line above |
| axolotl-alone | tank, gen.smallestTank | g5_5 (6 gal) | g10 (11 gal) |
| axolotl-alone | sizeLine | Tank 15.9 x 8.1 in, 5.8 gal of water | Tank 19.8 x 10.1 in, 10.8 gal of water |
| axolotl-alone | bars, filterLoad | water 59 %, floor 99 % near, filter 89 % near | water 38 %, floor 64 %, filter 56 % |
| axolotl-alone | Spatial fullness | Caution: 99 % of the floor | Compatible |
| axolotl-alone | Environment Caution | "Water changes cannot hold nitrate near 40 ppm" | "High water-change maintenance to hold nitrate near 40 ppm" |
| axolotl-alone | warnings | ... this tank has 129 sq in of floor | ... this tank has 201 sq in of floor |
| axolotl-alone | gen.finishLush | stone:river x4 | stone:river x5 |
| arowana-neon, neon-arowana, arowana-cherryshrimp | gen.smallestTank | g240 (223 gal) | c8 (348 gal), fails: minimum, cramped |
| same three | verdict.tankMinimum / bars min | ok Meets recommended | over Too small |
| same three | verdict.pill | Caution · 4 not checked | Problem · 4 not checked |
| same three | Tank minimums, warnings | Compatible, none | Problem: "1 Silver arowana: wants a tank at least 36.5" front to back (room to turn round: one adult body length), this one is 23" front to back" |
| yellowtang-alone | verdict.pill | Compatible | Caution |
| yellowtang-alone | Tank minimums | Compatible | Caution: "below the recommended size: Saltwater Aquarium Blog recommends 72" long, this one is 48.3" long; this tank holds 56.1 gal, under two thirds of the 90 gal Saltwater Aquarium Blog gives; a small volume swings fast (a caution, not a minimum)" |

Gap table: 18 decided gaps became 15. The three R309 expectations are now met: axolotl-5g never "Meets", axolotl-alone never g5_5, and yellowtang-alone never "Compatible".

### B15 rerun: before / after counts

The same script, `node scripts/b15-tankmin-repro.mjs`, over all 144 aquatic species. Before = commit 994def70e; after = this lane.

- **Smallest tank moved: 7 species.**

| Species | Before | After | Why |
|---|---|---|---|
| Axolotl | 5.5 gal | 10 gal | Axolotl.org's 25 cm width restored |
| Silver arowana | 240 gal | 8 ft custom, fails its minimum | width floor: 36 in fish, widest catalogue tank 30 in |
| Bicolor blenny | 20 gal long | 30 gal breeder | de-averaged: 30 gal from two pages, so the 30 gal breeder footprint |
| Yellowtail blue damsel | 20 gal long | 30 gal breeder | de-averaged: 30 gal from four pages |
| Frontosa | 210 gal | **125 gal** (smaller) | de-averaged: the red line is the 125 gal two pages give for a group, no longer averaged with Seriously Fish's 240 x 60 cm (now the green line) |
| Flame angelfish | 60 gal breeder | **30 gal breeder** (smaller) | de-averaged: 45 gal, whose footprint (36 x 18 in) the 30 gal breeder shares |
| Snowflake moray | 60 gal breeder | **30 gal breeder** (smaller) | de-averaged: 50 gal (36 x 18 in footprint); it gets the volume Caution there |

- **Three smallest tanks went down.** That is what "never average" does where the mean sat above the lowest well-supported figure. Each keeps a stricter Recommended line, and the snowflake moray also gets a Caution. Flagged for Nathan to see; this lane did not change those figures beyond the rule.
- **Tank minimums verdict changed: 15 species** (each alone in its smallest tank). **14 new Cautions**, all from the volume rule:
  - ember tetra, chili rasbora, celestial pearl danio, Endler's, peacock gudgeon, clown killifish, scarlet badis and otocinclus in 2.5 to 5.5 gal;
  - Livingstone's cichlid, yellow tang and foxface in 55 gal;
  - yellow boxfish and blue tang in 125 gal;
  - snowflake moray in the 30 gal breeder.

  The 15th is the arowana: Compatible became Problem (width floor). The verdict pill changed for 5 of them: Livingstone's, yellow tang, blue tang and foxface (Compatible to Caution), and the arowana (Caution to Problem). For the others the pill was already Caution or Problem for other reasons.
- **Under 0.67x on rated gallons:** 14 became 12. Boxfish, copperband and axolotl left; snowflake moray joined (its figure went from 62 to 50 gal, while its smallest tank went from the 60 breeder to the 30 breeder).
- **Under 0.67x on full volume:** 15 became 14. These are the Cautions above, because the rule uses the full volume.
- **Under 0.9x on rated gallons:** 39 became 32.
- **At each species' group minimum:** 10 became 8.
- **Gate validation** is still 4320 / 4320 agree.

### De-averaged rows (before to after)

`red` / `green` are L x W in mm and the page; `vol` is the advisory gallon figure. A dash means no green line. Each row's `why` lists every figure found and which were counted.

| Species | Before: red / vol | After: red / green / vol |
|---|---|---|
| tailspotblenny | 504x257 LiveAquaria / 12 gal | 504x257 LiveAquaria / 765x324 Aquarium Domain / 10 gal |
| yellowtailblue | 756x306 LiveAquaria / 28 gal | 902x445 LiveAquaria / - / 30 gal |
| domino | 902x445 averaged retail and care pages / 35 gal | 902x445 That Pet Place / - / 30 gal |
| flamehawk | 902x445 averaged retail and care pages / 37 gal | 902x445 Salt Water Aquarium Blog / - / 40 gal |
| copperband | 1216x454 averaged retail and care pages / 87 gal | 1220x458 Wikipedia / 1200x591 Aquarium Source / 75 gal |
| snowflakemoray | 1220x458 averaged retail and care pages / 62 gal | 902x445 Freshmarine / 1216x454 TFH / 50 gal |
| nasotang | 1829x610 Top Shelf Aquatics (length); standard 6 ft tank (width) / 204 gal | 1829x610 Top Shelf Aquatics (length); standard 6 ft tank (width) / - / 180 gal |
| powderbluetang | 1829x610 Top Shelf Aquatics (length); standard 6 ft tank (width) / 136 gal | 1829x610 Top Shelf Aquatics (length); standard 6 ft tank (width) / - / 120 gal |
| pajamacardinal | 756x306 averaged retail and care pages / 26 gal | 756x306 Reefapp / 902x445 LiveAquaria (group) / 26 gal |
| orchiddottyback | 756x306 LiveAquaria / 28 gal | 765x324 Bulk Reef Supply / 902x445 Reefs.com / 20 gal |
| lawnmowerblenny | 902x445 averaged retail and care pages / 42 gal | 902x445 several guides / - / 40 gal |
| flameangel | 1220x458 LiveAquaria / 57 gal | 902x445 That Pet Place / 1220x458 LiveAquaria / 45 gal |
| foxface | 1216x454 averaged retail and care pages / 85 gal | 1200x591 guides / 1813x441 LiveAquaria / 100 gal |
| koletang | 1220x458 averaged retail and care pages / 81 gal | 1220x458 LiveAquaria / 1200x591 SaltwaterFish / 70 gal |
| bichir | 1665x605 Seriously Fish and Practical Fishkeeping, averaged / 117.5 gal | 1500x600 Seriously Fish / 1829x610 Practical Fishkeeping / 90 gal |
| bambooshark | 2083x1041 That Pet Place / 227 gal | 2083x1041 That Pet Place / - / 200 gal |
| congotetra | 1200x300 Seriously Fish / 33.8 gal | 1200x300 Seriously Fish / - / 30 gal |
| denison | 1200x450 Seriously Fish / 57.25 gal | 1200x450 Seriously Fish / - / 55 gal |
| frontosa | 2115x605 Seriously Fish and a standard 150 gal tank, averaged / 157 gal | 1813x441 Fishkeeping World (3+ adults) / 2400x600 Seriously Fish / 125 gal |
| jackdempsey | 1200x450 Seriously Fish / 63 gal | 1200x450 Seriously Fish / - / 55 gal |
| paradisefish | 800x300 Seriously Fish / 19.7 gal | 800x300 Seriously Fish / - / 20 gal |
| greenspotpuffer | 1200x325 Seriously Fish and Pufferfish Enthusiasts Worldwide, averaged / 41 gal | 1200x300 Seriously Fish / 1200x350 Pufferfish Enthusiasts Worldwide / 53 gal |
| bumblebeegoby | 450x300 Seriously Fish / 10.5 gal | 450x300 Seriously Fish / - / 11 gal |
| scarletbadis | 450x300 Seriously Fish / 10.5 gal | 450x300 Seriously Fish / - / 10 gal |
| serpae | 800x300 Seriously Fish / 19.7 gal | 800x300 Seriously Fish / - / 20 gal |
| silverdollar | 1800x380 Seriously Fish / 73 gal | 1800x380 Seriously Fish / - / 75 gal |
| agassizii | 600x300 Seriously Fish / 18 gal | 600x300 Seriously Fish / - / 20 gal |
| blackneon | 800x300 Seriously Fish / 16.3 gal | 800x300 Seriously Fish / - / 19 gal |
| bleedingheart | 900x300 Seriously Fish / 20.3 gal | 900x300 Seriously Fish / - / 20 gal |
| dwarfchainloach | 800x300 Seriously Fish / 23 gal | 800x300 Seriously Fish / - / 20 gal |
| bluedamsel | 756x306 Quality Marine / 27.9 gal | 756x306 Reefapp (100 L) / 902x445 Quality Marine / 26 gal |
| boxfish | 1809x590 averaged retail and care pages / 203.2 gal | 1809x590 SaltwaterFish / 2407x578 Quality Marine / 180 gal |
| elephantnose | 1200x450 Seriously Fish / 70.7 gal | 1200x450 Seriously Fish / - / 50 gal |
| bicolorblenny | 756x306 Top Shelf Aquatics / 26 gal | 902x445 Top Shelf / - / 30 gal |
| arowana | 2414x586 averaged retail and care pages / 230 gal | 2407x578 Fish Tank Advisor / - / 250 gal |

### Not verified (R309)

- **The drawn screen:** no browser, by rule. The wording is `habitatView`'s data.
- **The decision record:** R309 was not yet in `research/decisions.md` on origin/main when this was written.
- **Figures not re-read:** no web page was reopened for the de-average. It uses only figures already listed in each row's `why` / provenance text, so source URLs could not be recovered for the 44 lines that lost a mismatched one.
- **`provenance.ts` "says" text** still quotes the averaged figures for some of these species. It is lane RF1's file, so it was left alone (follow-up).
- **The generator** (`rosterPlan`) was not rerun beyond the B15 script's own generator pass. The matrix's `gen.*` fields cover the axolotl and the arowana.
