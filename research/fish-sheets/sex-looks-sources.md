# Sex / albino look sources (2026-12-17)

Rule: a new sheet only for body/fin SHAPE or COLORATION differences; size only = scale the model; behavior = R415. Looks live in `C:/Users/nreed/fish-sheets/batch/looks/<species>_<sex>.txt` (outside the repo); classes in `sex-looks.json`. "SF" = seriouslyfish.com (no licence shown on pages; photos credited to photographers, reference only, never redistributed). Wikipedia text is CC BY-SA 4.0. Photos were downloaded to a scratchpad only and looked at; none committed.

## Rejected-sheet looks (viewed by hand)
<a id="auratus"></a>**auratus_male** (model = golden female, auratus-b6-gen/species.txt). Text: SF melanochromis-auratus (mature males dark, females golden, anal egg spots). Photos: https://www.seriouslyfish.com/images/2012/03/Melanochromis-auratus-A43850_4.jpg (male); https://commons.wikimedia.org/wiki/File:Melanochromis_auratus_(male).jpg (male, CC BY 2.0); https://www.mit.edu/~lxs/cichlids/images/auratus-foo-3.jpg (male, hobbyist page). Seen: charcoal blue-black body, bright mid-flank blue-white stripe plus fainter upper stripe, dark caudal, dark anal with yellow-orange egg spots, black pelvic with white edge, gold eye.

<a id="clownkilli"></a>**clownkilli_female**. Text: SF epiplatys-annulatus (males more colourful, more extended fins; fin colour varies by population); TFH/Hellweg per Nathan (female anal clear to pale amber). Photos: https://www.seriouslyfish.com/images/2013/04/Epiplatys-annulatus-female.jpg (female); https://www.seriouslyfish.com/images/2014/11/epiplatys-annulatus-4.jpg (pair, male on right); https://commons.wikimedia.org/wiki/File:Clown_killi_1.jpg (CC0, pair from above). Seen: female fins clear to pale amber with dark rays, rounded short caudal, no red edge; FOUR dark bands (eye, behind gill cover, mid-body, tail stalk).

**Current clown killifish MALE model (clownkilli-b7-gen/sheet.webp) vs photos**: wrong in three ways. (1) Caudal is yellow with a red edge and only a small point; the photographed male has a blue/red/orange striped caudal whose central rays extend into a pointed tip, and a pointed yellow-green dorsal. (2) Six body bars; both photographed fish show four bands (eye + three) on the body. (3) Body is deeper and plainer yellow-olive than the photographed fish. Not fixed; needs a decision (one population may differ: SF says fin colour varies by population).

<a id="boesemani"></a>**boesemani_female**. Text: SF melanotaenia-boesemani (males much deeper bodied, brighter; females plumper only when breeding); animal.photos rainb-boes (female "a slimmer, muted version", sometimes a black half lateral line); Georgia Aquarium via search snippet only (broad dark mid-lateral stripe, narrow yellow/orange stripes; page not readable). Photos: https://www.seriouslyfish.com/images/2012/03/melanotaenia_boesemani_3.jpg (female) and _2.jpg (male); https://www.animal.photos/fish2/rainb-boes_files/boesemans5.jpg (slim fish in background, dark stripe). Depth measured by eye and pixel on the two SF photos: female about 31-32 % of standard length (body only), male about 42 %; current model male = 40 %. Target 31 %, medium-low confidence (two photos, one fish each).

<a id="tigerbarb"></a>**tigerbarb_albino**. Text: https://www.thatpetplace.com/Puntius-tetrazona-albino-tiger-barb-208060 ("paler beige bodies with white stripes instead of black"); https://aquariumfishparadise.com.au/?p=2967 ("golden fish featuring 4 white bars"). Photos: https://cdn11.bigcommerce.com/s-nzocnvfw4r/products/227/images/490/Puntigrus-tetrazona-Albino-Albino-Tiger-Barb__03964.1731440270.386.513.jpg (retailer); https://www.aquariumfishparadise.com.au/wordpress/wp-content/uploads/2017/06/Albino-Tiger-Barb-Female-Male.fw_-400x382.png (female and male). Seen: pale golden cream to peach body (not true beige), white bands, orange-red pelvic fins, peach-pink dorsal with orange-red edge, pale peach caudal, pink-red eye with pale ring. The look file is appended to the generic albino clause.

## Classification of the 14 "research" species
Each: the model's sex from its species.txt/sheet, one or more text sources read, 2+ photos viewed by the subagent that did the lookup (SF photos credited, not licensed; Commons files per page). Mandarin held.

| key | model shows | class | draw | differs | conf | text | photos (examples) |
|---|---|---|---|---|---|---|---|
| cherrybarb | male | look | female | colour | high | SF puntius-titteya; Wikipedia Cherry_barb | SF Puntius-titteya-female.jpg, -male-non-spawning.jpg |
| guppy | male (wild-type style) | look | female | colour, fins, body | high | SF poecilia-reticulata; Wikipedia Guppy | SF PLEY-1.jpg, PLEY-2.jpg |
| endler | male | look | female | colour, fins, body | high | SF poecilia-wingei; Wikipedia | SF poecilia_wingei_female_1/2.jpg; Commons Poecilia_wingei_female.jpg |
| platy | male (orange form) | look (borderline) | female | fins (anal fan vs gonopodium, fuller belly) | med | SF xiphophorus-maculatus; Wikipedia Southern_platyfish | SF xiphophorus_maculatus_1/2/6.jpg |
| molly | female (black) | look (borderline) | male | fins (gonopodium, slimmer) | med | SF poecilia-sphenops | SF poecilia_sphenops_black_molly_1/2.jpg |
| swordtail | male | look | female | fins, body | high (colour med) | SF xiphophorus-hellerii; Wikipedia Green_swordtail | Commons Xiphophorus_hellerii_red_male_female_01.jpg, Xiphophorus_helleri_03.jpg |
| dwarfgourami | male | look | female | colour, fins | high | SF trichogaster-lalius; Wikipedia Dwarf_gourami | Commons Female_Trichogaster_lalius, Colisa_lalia-Male_and_Female.jpg |
| kribensis | female | look | male | fins, body, colour | med | SF pelvicachromis-pulcher | SF Pelvicachromis-pulcher-Nigeria-Red.jpg (male), pelvicachromis_pulcher_1.jpg (female) |
| cockatoo | male | look | female | colour, fins | high | SF apistogramma-cacatuoides | SF Apisto-Cac-Female.jpg, Apisto-cacatuoides.jpg |
| peacock | male | look | female | colour, fins | high | SF aulonocara-stuartgranti | SF Aulonocara-stuartgranti-Ngara-3.jpg (female), Ngara-ER.jpg (male) |
| kadango | male | look | female | colour, fins | med | Wikipedia Copadichromis_borleyi; SF; malawi.si; aquaristatlas | Commons Copadichromis_borleyi2.jpg (male), Red_Fin.jpg (female-like juveniles); no adult female photo |
| gbr | male | look | female | colour, fins | med | SF mikrogeophagus-ramirezi | SF Mikrogeophagus-ramirezi-male2.jpg, -female.jpg |
| betta | male (veiltail) | look | female | colour, fins, body | high | SF betta-splendens; Wikipedia Siamese_fighting_fish | Commons Betta_splendens_female.jpg (CC BY 2.5), HM_Orange_M_Sarawut.jpg |
| mandarin | male | research (leans look: fins) | female | fins | low | Wikipedia Mandarinfish only; Practical Fishkeeping snippet unread | no clearly sexed female photo |

Open: kadango female colour varies by locality (no adult female photo). Mandarin needs a full text source on the female plus a sexed photo. Livebearer anal fins (platy, molly): Nathan to confirm anal-fin-only counts. dwarfgourami and gbr prompts are held by sheet_batch (their build folders have no species.txt, so no base prompt can be made), not by the looks.
