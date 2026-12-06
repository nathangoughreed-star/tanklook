# HN1 B-19 (R321): every new default-predation line, hand-checked

2026-12-06, lane HN1. Flag `?predation` (default OFF); `setDefaultPredation(true)` in tests. Enumerated by running `whysAnimal` with the flag off and on over every same-water species pair (one-off script, not kept).

## Result

- **208 new Caution pairs** (acceptance: fewer than 250). Per predator: Firemouth cichlid 29, Electric blue acara 38, Malawi synodontis 40, Silver arowana 101. Each is shown from both sides in the app (the prey fish also reads "it may eat this one"), so 2 lines per pair.
- **Hand review of 40 random lines** (seeded sample, marked *): plausible 28, weak 11, implausible 1. Acceptance: at most 1 in 5 called wrong; 1 of 40 is called wrong. Weak = the gape fits but the pair rarely meets (armored or bottom-dwelling prey, a surface hunter, prey nearly as aggressive as the predator).
- Whole list by the same rule: plausible 163, weak 44, implausible 1. Only the starred lines were judged one by one; the rest follow the rule on the prey type, so treat them as a rule check, not 208 separate readings.
- **Not a second reader:** the verdicts are my judgment from the care-page text plus general hobby knowledge. The diet classes came from care pages summarised by a fetch tool (not raw text); see provenance `PREDATOR_DIET` (assumption).
- Held out for weak evidence: goldfish and comet (RSPCA line + uncited Wikipedia; their pairs with tropical fish already read Problem on temperature). With them the count would be 307, over the limit.
- B-10 matrix with the flag ON: 3 of 44 fixtures change (arowana-neon, neon-arowana, arowana-cherryshrimp), 15 new output lines, all intended. Flag OFF: 0 changes (the matrix test and `test/predationDefault.test.ts` parity over all same-water pairs).

## Rules in force

- Predator must have no `prey` rule and no `preyChecked` mark (`preyKnowledge` unknown). Prey must be a fish or a non-snail, non-sessile invertebrate.
- Caution when prey length <= share x predator length (young predators and prey use their current length): piscivore 0.5 (cited), carnivore 0.33 (assumption).
- Caution only, never a block; no generator, plan-builder or grow check reads it.

## Sources

- **Silver arowana**: https://www.seriouslyfish.com/species/osteoglossum-bicirrhosum/ ("peaceful with anything too large to swallow"; generalised predator) + Mihalitsis & Bellwood 2017 (0.41-0.56 of predator length)
- **Firemouth cichlid**: https://www.seriouslyfish.com/species/thorichthys-meeki/ ("may eat much smaller fishes")
- **Electric blue acara**: https://www.seriouslyfish.com/species/andinoacara-pulcher/ (mainly carnivorous; tankmates "too large to swallow")
- **Malawi synodontis**: https://www.seriouslyfish.com/species/synodontis-njassae/ ("not with any fish so small as to be considered food")

## Every new line

| Predator | Prey | Line | Verdict |
|---|---|---|---|
| Firemouth cichlid (144 mm) | Neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Cardinal tetra (45 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Ember tetra (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Dwarf pencilfish (35 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Green neon tetra (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Strawberry rasbora (24 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Exclamation point rasbora (19 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Dwarf spotted rasbora (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Chili rasbora (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | White cloud mountain minnow (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Celestial pearl danio (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Marbled hatchetfish (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Firemouth cichlid (144 mm) | Guppy (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Endler's livebearer (28 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Salt and pepper corydoras (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Clown killifish (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Platy (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Black neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Serpae tetra (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Scarlet badis (22 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Bumblebee goby (39 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Firemouth cichlid (144 mm) | Panda corydoras (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | implausible * |
| Firemouth cichlid (144 mm) | Pygmy corydoras (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Firemouth cichlid (144 mm) | Otocinclus (33 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Firemouth cichlid (144 mm) | Pea puffer (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Firemouth cichlid (144 mm) | Cherry shrimp (30 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Cajun dwarf crayfish (40 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Firemouth cichlid (144 mm) | Thai micro crab (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | weak * |
| Firemouth cichlid (144 mm) | Aquatic isopod (water slater) (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Cardinal tetra (45 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Ember tetra (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Dwarf pencilfish (35 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Green neon tetra (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Strawberry rasbora (24 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Electric blue acara (175 mm) | Exclamation point rasbora (19 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Dwarf spotted rasbora (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Rummy-nose tetra (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Harlequin rasbora (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Electric blue acara (175 mm) | Chili rasbora (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Zebra danio (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Electric blue acara (175 mm) | White cloud mountain minnow (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Celestial pearl danio (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Marbled hatchetfish (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Cherry barb (55 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Guppy (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Endler's livebearer (28 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Salt and pepper corydoras (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Clown killifish (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Glowlight tetra (48 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Platy (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Sparkling gourami (48 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | German blue ram (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Black neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Serpae tetra (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Scarlet badis (22 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Bumblebee goby (39 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Panda corydoras (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Electric blue acara (175 mm) | Pygmy corydoras (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Electric blue acara (175 mm) | Otocinclus (33 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Electric blue acara (175 mm) | Pea puffer (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Electric blue acara (175 mm) | Cherry shrimp (30 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible * |
| Electric blue acara (175 mm) | Amano shrimp (51 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Orange dwarf crayfish (CPO) (50 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Cajun dwarf crayfish (40 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Electric blue acara (175 mm) | Thai micro crab (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | weak |
| Electric blue acara (175 mm) | Aquatic isopod (water slater) (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Malawi synodontis (190 mm) | Cardinal tetra (45 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Ember tetra (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Dwarf pencilfish (35 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Green neon tetra (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Malawi synodontis (190 mm) | Strawberry rasbora (24 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Malawi synodontis (190 mm) | Exclamation point rasbora (19 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Dwarf spotted rasbora (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Rummy-nose tetra (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Harlequin rasbora (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Malawi synodontis (190 mm) | Chili rasbora (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Zebra danio (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | White cloud mountain minnow (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Celestial pearl danio (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Marbled hatchetfish (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Cherry barb (55 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Malawi synodontis (190 mm) | Guppy (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Endler's livebearer (28 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Salt and pepper corydoras (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Malawi synodontis (190 mm) | Clown killifish (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Glowlight tetra (48 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Malawi synodontis (190 mm) | Platy (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Honey gourami (60 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Sparkling gourami (48 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | German blue ram (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Black neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Malawi synodontis (190 mm) | Serpae tetra (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Scarlet badis (22 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Bumblebee goby (39 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Panda corydoras (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Malawi synodontis (190 mm) | Pygmy corydoras (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Malawi synodontis (190 mm) | Otocinclus (33 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Malawi synodontis (190 mm) | Reticulated hillstream loach (60 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Malawi synodontis (190 mm) | Pea puffer (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Malawi synodontis (190 mm) | Cherry shrimp (30 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Amano shrimp (51 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Orange dwarf crayfish (CPO) (50 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Cajun dwarf crayfish (40 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Malawi synodontis (190 mm) | Thai micro crab (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | weak |
| Malawi synodontis (190 mm) | Aquatic isopod (water slater) (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Cardinal tetra (45 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Ember tetra (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Dwarf pencilfish (35 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Green neon tetra (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Strawberry rasbora (24 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Exclamation point rasbora (19 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Dwarf spotted rasbora (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Rummy-nose tetra (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Black skirt tetra (70 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Harlequin rasbora (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Chili rasbora (23 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Zebra danio (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | White cloud mountain minnow (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Celestial pearl danio (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Marbled hatchetfish (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Cherry barb (55 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Tiger barb (70 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Boeseman's rainbowfish (108 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Guppy (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Endler's livebearer (28 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Glass catfish (78 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Yoyo loach (160 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Clown pleco (100 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Salt and pepper corydoras (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Firemouth cichlid (144 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Neon dwarf rainbowfish (96 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | False julii corydoras (66 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Peacock gudgeon (90 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Clown killifish (42 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Electric blue acara (175 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Convict cichlid (150 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Glowlight tetra (48 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Common pleco (380 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Three-spot gourami (180 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Silver arowana (926 mm) | Platy (40 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Black molly (85 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Swordtail (110 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Betta (65 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Dwarf gourami (80 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Honey gourami (60 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Sparkling gourami (48 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Croaking gourami (80 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Pearl gourami (120 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | German blue ram (50 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Bolivian ram (89 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Kribensis (110 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Cockatoo dwarf cichlid (85 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Silver arowana (926 mm) | Yellow lab cichlid (100 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Peacock cichlid (118 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Demasoni cichlid (70 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Kadango (red-fin) cichlid (170 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Blue-nosed mbuna (120 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Golden mbuna (110 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Livingstone's cichlid (250 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Dogtooth cichlid (100 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Malawi synodontis (190 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Angelfish (150 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Discus (150 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Senegal bichir (445 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Elephantnose fish (245 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Dwarf chain loach (64 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Bleeding heart tetra (68 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Black neon tetra (38 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Agassiz's dwarf cichlid (83 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Silver dollar (160 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Serpae tetra (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Scarlet badis (22 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Bumblebee goby (39 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Green spotted puffer (176 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Paradise fish (80 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Jack Dempsey cichlid (245 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Silver arowana (926 mm) | Frontosa cichlid (345 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Denison barb (143 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Silver arowana (926 mm) | Congo tetra (88 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Oscar (300 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Fancy goldfish (203 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Comet goldfish (250 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Bronze corydoras (65 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Peppered corydoras (70 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Panda corydoras (46 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Pygmy corydoras (25 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Sterba's corydoras (65 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Silver arowana (926 mm) | Bristlenose pleco (125 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Otocinclus (33 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Kuhli loach (100 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak * |
| Silver arowana (926 mm) | Clown loach (230 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Siamese algae eater (150 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Bala shark (330 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Rainbow shark (150 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Red-tail shark (150 mm, fw-fish) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Reticulated hillstream loach (60 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Pea puffer (30 mm, fw-fish) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Cherry shrimp (30 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Amano shrimp (51 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Orange dwarf crayfish (CPO) (50 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible * |
| Silver arowana (926 mm) | Cajun dwarf crayfish (40 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
| Silver arowana (926 mm) | Red swamp crayfish (120 mm, fw-invert) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Redclaw crayfish (200 mm, fw-invert) | Caution: may eat it (diet-based estimate) | weak |
| Silver arowana (926 mm) | Thai micro crab (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | weak * |
| Silver arowana (926 mm) | Aquatic isopod (water slater) (12 mm, fw-invert) | Caution: may eat it (diet-based estimate) | plausible |
