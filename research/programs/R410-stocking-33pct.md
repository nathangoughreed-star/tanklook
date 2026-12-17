# R410 / D06: what the "33% stocked" on the six-fish marine tank means (analysis only, 2026-12-17)

Lane for C45. Read-only: no score, constant, default or nitrogen-class decision changed. Engine at origin/main 71edab992.
The owner's screenshot and the tank file are held privately; only the species list and the catalog ids are used here.

Labels: **measured** = computed by the engine in this lane (scratch test, not committed); **estimate** = my reading of
sources or of the code; **hypothesis** = needs an input we do not have.

## 0. Short answer

- The headline number is **room only** (`percent = spacePercent`, scene/stocking.ts:327; Nathan 2026-10-27). For this tank the
  binding term is the **water-column limit**, not floor, filtration or nitrogen. (measured)
- The cardinalfish are **Banggai** (`banggai`, art `banggaib`): the fins and spotting in the private screenshot match, and the
  catalog has only two cardinalfish, `banggai` (pair species) and `pajamacardinal`. (measured; id identified from the picture)
- Tank size is not recoverable from the repo. At assumed sizes the same six fish read 33% somewhere around 36-40 gal of
  bioload water (40 gal breeder: 30%; 55 gal: 28%; 29 gal: 51%). (measured at assumed inputs; the real tank is a hypothesis)
- 33% is **not evidence of a marine under-count**: published beginner lists read 60-90% at their stated sizes (section 3), and
  a source that calls 9-15 fish normal at 40 gal makes six fish about half full. "A complete beginner stocking" is not "full".
- The real defects are elsewhere: marine numbers are **uncalibrated** (no marine AqAdvisor rows; section 2), and a room-only
  headline can **falsely reassure** when another limit binds (tangs; section 4). The five-category pill already catches
  most of that; the percentage on its own does not.

## 1. How the percentage is computed (file:line, scene/stocking.ts unless noted)

1. `stockingOf` (303) loops over the animals. Per animal: `s = spaceOf(sp, tl) x heightMul x waterShare x group-growth / lengthFactor` (317).
   - `spaceOf` (97) = body mass^0.45 x species space factor. Mass is the FishBase length-weight row (data/bodymass.json), at the species adult length.
   - space factor (88-92): a species row in data/spacefactor.ts, else **1 for any `salt` species** (line 91). Marine fish never had
     the AqAdvisor fit the freshwater rows got. Only `tailspotblenny` has a row (0.83, the freshwater "mid" class median, copied).
   - `heightMul` (HC lane): a taller tank gives diminishing credit; bottom-zone fish are credited at 35 cm of water whatever the height.
   - `waterShare`: bottom-zone animals (the watchman goby) charge only 0.7 of their water room, and the floor in full.
2. One school curve over all fish (`schoolShare`, SCHOOL_REF 10, exponent 0.72): up to 10 animals each counts in full, so six fish are linear.
3. `waterPercent = spaceLoad / (litres x SPACE_PER_L)` (324; SPACE_PER_L 0.3702 per effective litre, fitted to 24 freshwater AqAdvisor
   combinations and re-centred so 37 published lists read a median 74% at their own maximum).
   `litres = bioloadLitres` = tank volume x water level (starter.ts:53); rock and sand displacement are not subtracted.
4. `floorPercent` = bottom/"all"-zone fish at 15 sq in of floor per inch of mass-equivalent length over the floor area.
5. `spacePercent = max(water, floor)`; **`percent = spacePercent`**. `filtrationPercent` (nitrogen budget) and `loadPercent` exist but are not the headline.
   `STRESS_FROM/FULL` (behavior/stress.ts) read this same number.

Trace for the case (Banggai x2 + tailspot + royal gramma + firefish + watchman; assumed 30 x 12 x 18 in tank, 25 gal of water): space load units
banggai x2 6.96 (38%), watchman 4.15, royal gramma 2.97, firefish 2.50, tailspot 1.60: total 18.2 against 35.3 held = 51%
at 29 gal; the same 18.2 over a larger tank's effective litres gives ~30% at 40 gal breeder. Floor 13-23%, filtration
17-37%, none close. (measured)

Where the 33% was displayed is not confirmed: the code has no literal "% stocked" string; the room bar and `stockingLine` ("Stocking N%") both read `percent`.

## 2. What the model does and does not represent

| aspect | in the headline % | elsewhere in the product | gap |
|---|---|---|---|
| Swimming room (volume) | yes, water column | - | marine factor = 1, never fitted to marine data |
| Floor / bottom space | yes (max with water) | - | rock footprint not subtracted |
| Effective volume (rock/sand displacement, sump) | water level only | sump litres count in nitrogen only | rock and substrate displacement ignored |
| Nitrogen / feed / waste | **no** (Nathan 2026-10-27: fullness means room) | filtration percent, nitrogen tile; bar shelved 2026-10-30 | binding limit for big messy fish, invisible in the number |
| Filtration / skimmer | no | `stockCapacity`; a default filter is assumed when none chosen | marine export (skimmer, live rock) not credited in `capacity` |
| Territory / aggression | no | `crowdWarnings`, group minimum, compat risks, Social category | warnings only, not in %. Royal gramma and tailspot "keep one" rest on care guides |
| Social grouping | no | `groupMin` (pajama pair reads "a little under 3") | banggai is a pair species, so 2 reads fine |
| Compatibility / predation | no | `compatRisks`, Behaviour category | judgment rules capped at Caution |
| Tank minimum | no | Minimums bar and category | royal gramma est. 30 gal (LiveAquaria via tankmin.json) is 96% of a 40 gal breeder: near its own line while room reads 30% |
| Open top / jumpers | no | Environment category | all four gobies/blennies flag "needs a lid" |

Nitrogen-class decisions (decisions.md 12-12 R358, 12-16 "nitrogen keeps its old growth classes") are untouched by anything below.

## 3. Calibration table (measured engine output; **inputs assumed**: standard nominal tank dimensions, water level 0.9, no items, default assumed filter)

Sources actually read this session: Bulk Reef Supply beginner stocking page (20/30/40 gal lists), Saltwater Aquarium Blog 40 gal and 55 gal stocking pages. The
yellow tang minimum is from the repo's data/tankmin.json (cites saltwateraquariumblog.com yellow-tang-care-guide; **not re-read**; a LiveAquaria URL I tried returned 404).
Species the sources list but the catalog lacks (shrimp goby, pistol shrimp, clown goby, filefish) are omitted; that lowers our percent slightly.
"Load" = stage the source calls it, my label. Room % / filtration % / tank-minimum % (the most demanding species' line against this tank). Cat = worst of the other categories.

| example (source) | load | size | room % | filt. % | min % | other flags |
|---|---|---|---|---|---|---|
| **Owner case**, 6 fish, Banggai | beginner complete | 29 / 40B / 55 gal | 51 / 30 / 28 | 37 / 17 / 16 | 173 / 96 / 100 | 29: minimums caution (gramma est.), lid caution |
| BRS 20 gal list (2 ocellaris, firefish, gramma) | comfortable | 20H / 29 | 60 / 45 | 32 / 29 | 216 / 173 | minimums caution in both: gramma est. 30 gal |
| BRS 30 gal list (2 ocellaris, 3 banggai, flame hawk, orchid dottyback) | full | 29 / 40B | 77 / 46 | 56 / 26 | 118 / 99 | 29: behaviour caution |
| BRS 40 gal list (2 ocellaris, 4 chromis, gramma, hawk, sixline, firefish) | full | 40B / 55 | 88 / 80 | 42 / 40 | 99 / 100 | social caution |
| SAB 40 gal mixed menu, one of each (7 fish here) | comfortable | 40B / 55 | 43 / 39 | 22 / 21 | 99 / 100 | social caution |
| SAB 40 gal damselfish display, 12 chromis | full (source) | 40B / 55 | 126 / 117 | 63 / 59 | 99 / 74 | 40B reads fullness **problem**, source calls it a normal display: probable false warning |
| 1 yellow tang | problematic (tang min 90 gal est.) | 29 / 55 | 29 / 14 | **84 / 36** | **160 / 100** | minimums problem at 29 |
| 3 yellow tangs | problematic | 55 / 75 | 43 / 31 | **107 / 51** | 100 / 100 | behaviour problem; filtration over 100 invisible in the % |
| yellow + blue + kole tang + foxface | problematic | 75 / 125 | 68 / 44 | **127 / 114** | 148 / 99 | behaviour problem; headline 44-68 |

Freshwater regression reads (engine unchanged, measured): 2 angelfish in 29 gal 52 (table in expert-stockings.md: 47), 10 tiger barbs in 55 gal 44 (25-42),
6 neons in 29 gal 25, 15 cardinal tetras in 29 gal 64, 1 oscar in 55 gal room 47 / filtration 130 / minimum 182 (flowerhorn analogue 53 / 111 in expert-stockings.md).
No freshwater number was moved by this lane; the table just shows the same room-vs-waste split exists there.

Reading: for the published beginner lists, TankLook puts "complete" lists at 45-90% of room, and the owner's six fish are about half of the 40 gal
BRS list's count, so ~30% is the expected order of magnitude. The sample (3 marine pages, assumed tanks, omitted species) is small; no claim of marine accuracy to better than about +-40% (the engine's own stated scatter).

## 4. False reassurance and binding-constraint visibility

- **Measured:** the room % is blind to the waste limit. Three tangs in 55 gal: 43% room, 107% filtration; four tangs/foxface in 125 gal: 44% room, 114% filtration.
  The filtration bar is shelved (2026-10-30) and the "fullness" category excludes it by decision, so no flag appears; only the tank-minimum and behaviour categories catch tangs.
- **Measured:** 1 yellow tang in 29 gal reads 29% but Minimums = problem: the pill catches it, the number does not.
- **Measured, opposite direction:** the owner case sits at 96-100% of the royal gramma's (estimated) 30 gal minimum while room reads ~30%. The label "stocked 33%" suggests two-thirds spare capacity, but the tank is near one species' stated minimum.
- **Estimate:** a possible **false warning** the other way: 12 chromis in 40 gal reads 126% (problem) although the cited page presents it as an ordinary 40 gal setup. The 24-row AqAdvisor fit and the 0.8 tiny-fish discount were freshwater-only evidence.
- The name matters: a bare "33% stocked" reads as total capacity; the engine means "share of swimming room". Nothing proves the number wrong; the semantics are the risk.

### Proposed presentation (not an arbitrary marine multiplier)

Show the headline as the **binding limit and its name**, e.g. "Room 33% · Waste 17% · Smallest species minimum 96%", with the largest in the pill's colour and one plain line
naming it ("limited by: tank minimum"). The data already exists (`waterPercent`, `floorPercent`, `filtrationPercent`, `tankMinimum().percent`, `Stocking.reasons`); the filtration figure is the one currently hidden,
so un-shelving it as a text row (not a colour driver) would be the smallest change. This keeps Nathan's "fullness = room" definition and nitrogen classes as they are, and only adds the other limits beside it. It needs his call (a visible default).

## 5. Recommendation (before any score change)

1. **Do not change marine space factors or SPACE_PER_L now.** (estimate) The only marine evidence read agrees with ~30-60% for beginner lists, and one anecdote must not retune the model.
2. **Relabel and show the binding limit** (section 4), as a flag-gated preview first. (hypothesis that it removes the trust problem; test on the owner's tank)
3. **Gather marine calibration data** before touching constants: 10-20 source-stated marine stockings (counts, tank dims), with skimmer/live-rock/sump noted, run through the engine at their stated sizes.
4. Separately, consider a lid-aware "jumper" reassurance as environment items already fire; no change.
5. Two code gaps to log, not fix here: rock/sand displacement not in effective litres (marine reef tanks can lose 10-25% of water; **estimate**), and the 12-chromis false warning.

## 6. Open questions (not invented)

- For Nathan: the tank size (gal and L x W x H), water level, filter/skimmer/sump, and whether the "33%" was the room bar, the "Stocking N%" line, or something else. A screenshot of the tile with the three bars would settle it.
- For ChatGPT-sourced input: the exact "Beginner Saltwater Stocking" (Dec 16) answer and its cited links; I did not have it and did not reconstruct it. Whether it named the cardinalfish species or tank size.
- For Nathan: is a named-limit presentation (section 4) wanted, and may the filtration figure return as text beside room?
- Repro: engine only, `stockingOf` + `tankMinimum` + `stockSummary`; inputs in section 3.
