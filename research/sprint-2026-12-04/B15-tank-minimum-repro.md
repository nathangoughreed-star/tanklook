# B15 Tank-minimum cases reproduced end to end; width floor and volume Caution measured

Lane TW1, R306, BACKLOG B-15, 2026-12-05. **Investigation only: nothing in `src/` changed.** Nathan (12-05): "Do not change the stocking rules yet." The proposed rules exist only inside the script below, as hypotheticals.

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
