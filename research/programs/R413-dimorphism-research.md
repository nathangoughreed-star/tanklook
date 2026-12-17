# R413 sexual dimorphism research (2026-12-17)

Nathan 12-17 (ticket R413-Q2): "just because we currently have the same model for males and females doesnt mean that 'this species does not have significant sexual dimorphism'. That answer needs to come from research. And I believe that CPDs do, and this represents a gap in our model library." This unit is research and records only: no app, art, default or UI change. Significance below comes from the sources, not from what species.json or the art currently shows.

## Scope

All 37 species with a SOLD_BY 'unsexed' entry (src/data/soldSex.ts): the 23 with a groups.ts `sexed` ratio plus 11 other unsexed entries, plus the 3 unclear ones (neonrainbow, clownkilli, chacogoldenknee). Sizes below are US units; data stays metric.

## Definition of SIGNIFICANT

Both must hold: (1) visible to a hobbyist at normal viewing distance without handling the animal, in an adult kept in a tank; (2) large enough that a drawn model of the species without it would look wrong to a keeper: a clear colour or pattern difference, long ornamental fins, or an obvious body-size or body-shape difference. Reasoning: the models are drawn to be recognised by keepers, and a keeper who owns the species would call a single look "wrong" only for an obvious difference, not a subtle one.
- MODEST: real and documented but subtle (slightly larger, slightly brighter, slightly pointed fins, rounder belly, small hump) or only seen in spawning dress; one drawn model is acceptable.
- NONE-KNOWN: sources say the sexes look alike or can be told apart only by venting, papillae or behaviour.
- UNCLEAR: sources say there is a difference but not what it is, or only one weak source exists. Never forced into a bin.
- BORDERLINE flags a call that could go either way; Nathan decides those.

## Method and limits

Each species was researched from pages read in full through WebFetch: Seriously Fish species pages for nearly all the fish, Wikipedia and Animal Diversity Web for the herps, shrimp, clownfish and banggai, one Josh's Frogs blog, FishBase for a few, one keeper guide for the tarantula. The summaries are the fetch tool's paraphrases of each page. Limits: Seriously Fish rarely gives the size or age at which a difference appears, so that column is mostly "adult"; FishBase and primary papers were read for few species; amphibiaweb (bot check), tarantulaguide.com (HTTP 526), Animal Diversity Web Anolis_sagrei (404), theaquariumwiki (blocked), animalia.bio (403) and the Josh's Frogs catalogue (404) could not be read and are not cited; a Seriously Fish page can exist but have no dimorphism section (jackdempsey, discus), in which case a secondary source is named. Claims known only from a search snippet are marked.

## Table

Model now = species.json `female` field and art: "none" no female field; "size" female size only, same art; "art" own female drawing.

| id | Visible dimorphism in adults | From when | Degree | Model now | Basis (read) |
|---|---|---|---|---|---|
| cpd | Males steel-to-deep blue with intense red and black stripes on all fins except pectorals, pearly white spots, reddish belly; females blue-green with faint red/orange fin patches, plain ventral fins, cream spots that stop short of the belly, slightly larger and rounder | Maturity (adults 0.8 in) | SIGNIFICANT | size | https://www.seriouslyfish.com/species/danio-margaritatus/ |
| boesemani | Mature males larger, brighter, much deeper body; females slimmer | Develops over 12+ months; juveniles drab | SIGNIFICANT, BORDERLINE (body depth clear, colour only "brighter") | size (male 4.3 in, female 3.1 in) | https://www.seriouslyfish.com/species/melanotaenia-boesemani/ |
| neonrainbow | Mature males larger, brighter, deeper body; females slimmer | Maturity | MODEST, BORDERLINE (body depth could rate higher; no colour detail on page) | size | https://www.seriouslyfish.com/species/melanotaenia-praecox/ |
| clownkilli | Males more colourful, longer extended fins, larger; fin colour varies by population | Maturity | SIGNIFICANT, BORDERLINE (three differences named, no strength given) | size | https://www.seriouslyfish.com/species/epiplatys-annulatus/ |
| peacockgudgeon | Male more colourful in spawning, nuchal hump, slightly larger; female yellow belly and dark bar on anal fin edge | Anal fin bar visible in young fish | MODEST | size | https://www.seriouslyfish.com/species/tateurndina-ocellicauda/ |
| peapuffer | Mature male has a dark lengthwise belly line and close lines behind the eye; female often rounder | Maturity; juveniles hard to sex | MODEST, BORDERLINE (belly line is a colour marker; "often" rounder) | size | https://www.seriouslyfish.com/species/carinotetraodon-travancoricus/ |
| cherryshrimp | Female larger, richer and more opaque colour, broader tail; male smaller and paler; saddle visible in translucent morphs | Adult | SIGNIFICANT (secondary source; no size ratio) | none | https://en.wikipedia.org/wiki/Neocaridina_davidi |
| honeygourami | Wild type: female brownish and larger; nuptial male bright orange with dark blue-black head and underside; ornamental strains (red, sunset, golden) show no male colour change | Adult; colour change is nuptial | SIGNIFICANT for wild type (nuptial only); NONE-KNOWN for ornamental strains | size (same tl) | https://www.seriouslyfish.com/species/trichogaster-chuna/ |
| gourami (pearl) | Mature male much more colourful, orange-red throat, extended dorsal and anal fins; female blander, plumper | Maturity (5 in max) | SIGNIFICANT | size (male 4.7 in, female 4.3 in) | https://www.seriouslyfish.com/species/trichopodus-leerii/ |
| threespot | Male larger with pointed dorsal; female smaller, rounder belly; no colour difference on the page | Not given | MODEST | none | https://www.seriouslyfish.com/species/trichopodus-trichopterus/ |
| sparklinggourami | Male more intense pattern, longer ventral, anal, dorsal, caudal fins; page itself calls sexing tricky; backlight shows ovaries | Maturity (1.6 in max) | MODEST, BORDERLINE | none | https://www.seriouslyfish.com/species/trichopsis-pumila/ |
| croakinggourami | Male larger with extended fin-ray filaments; no colour difference | Maturity | MODEST, BORDERLINE (filaments could count as ornamental; no length given) | none | https://www.seriouslyfish.com/species/trichopsis-vittata/ |
| paradisefish | Male larger with extended soft rays on dorsal, anal, caudal fins; breeding female paler | Maturity | SIGNIFICANT, BORDERLINE (no length or colour detail) | none | https://www.seriouslyfish.com/species/macropodus-opercularis/ |
| firemouth | Male larger, longer dorsal/anal extensions, more intense colour when spawning | Adult; young hard to sex | MODEST, BORDERLINE | none | https://www.seriouslyfish.com/species/thorichthys-meeki/ |
| electricblueacara | Mature male slightly pointed dorsal/anal fins; female rounder (page is the wild blue acara) | Mature | MODEST | none | https://www.seriouslyfish.com/species/andinoacara-pulcher/ |
| convict | Male larger, pointed fins, some with nuchal bump; female dark dorsal spot and orange belly when spawning | Mature | MODEST, BORDERLINE (spawning-dress female is a noticeable look) | size (male 5.9 in, female 3.9 in) | https://www.seriouslyfish.com/species/amatitlania-nigrofasciata/ |
| jackdempsey | Male pointed dorsal/anal extensions; no consistent colour difference | Mature | MODEST (Seriously Fish page has no dimorphism section; secondary only) | none | https://en.wikipedia.org/wiki/Jack_Dempsey_(fish) |
| frontosa | Adult male larger, longer fins, more pronounced nuchal hump; juveniles cannot be sexed | Adult | MODEST, BORDERLINE (hump visible, magnitude not given) | none | https://www.seriouslyfish.com/species/cyphotilapia-frontosa/ |
| yellowlab | Male slightly larger, brighter in spawning, fin black unreliable; male anal egg spots | Adult | MODEST | size | https://www.seriouslyfish.com/species/labidochromis-caeruleus/ |
| demasoni | Sexes identical in colour and pattern; males slightly larger; vent-sexing only | Adult | NONE-KNOWN | none | https://www.seriouslyfish.com/species/pseudotropheus-demasoni/ |
| labeo | Male anal egg spots clear, female spots faint or absent; females may be orange (OB morph); some males show female colouring | Adult | UNCLEAR (page does not give each sex's normal colour or size) | none | https://www.seriouslyfish.com/species/labeotropheus-trewavasae/ |
| auratus | Mature males dark (black and striped), females, juveniles and subordinate males golden; males larger; stressed males may revert | Male darkening at maturity | SIGNIFICANT (colour reversal) | size (male 4.3 in, female 3.9 in) | https://www.seriouslyfish.com/species/melanochromis-auratus/ |
| livingstonii | Male larger, somewhat more colourful with blue; brooding female dark pattern | Adult | MODEST, BORDERLINE | none | https://www.seriouslyfish.com/species/nimbochromis-livingstonii/ |
| afra | "Much more colourful" males, no description; male egg spots | Adult | UNCLEAR (hints at significant) | none | https://www.seriouslyfish.com/species/cynotilapia-afra/ |
| bolivianram | Male larger, slightly longer fins, more intense colour; limited dimorphism | Adult | MODEST | none | https://www.seriouslyfish.com/species/mikrogeophagus-altispinosus/ ; https://en.wikipedia.org/wiki/Bolivian_ram |
| angel | No external difference; papillae at spawning and behaviour only | n/a | NONE-KNOWN | none | https://www.seriouslyfish.com/species/pterophyllum-scalare/ |
| discus | Look alike until about 4 in; later tendencies (pointed dorsal, thicker lips, larger), none reliable | About 4 in | NONE-KNOWN, BORDERLINE (tendencies only; secondary source) | none | https://en.wikipedia.org/wiki/Symphysodon (Seriously Fish page has no dimorphism section) |
| ocellaris | Sequential hermaphrodite: female is the largest in the group, breeding male next; no colour or fin difference | Adult, as size rank | MODEST (size rank only) | none | https://en.wikipedia.org/wiki/Ocellaris_clownfish ; https://www.floridamuseum.ufl.edu (amphiprion-ocellaris) |
| banggai | Monomorphic; only a brooding male's enlarged mouth | Brooding only | NONE-KNOWN | none | https://en.wikipedia.org/wiki/Banggai_cardinalfish |
| firefish | No documented difference; hobbyist claims anecdotal | n/a | NONE-KNOWN | none | https://en.wikipedia.org/wiki/Nemateleotris_magnifica (silent); Reef Central thread (snippet only) |
| watchman | One hobby profile: male elongated first dorsal spine; unverified | Adult | UNCLEAR (MODEST at most) | none | https://www.fishprofiles.com (Cryptocentrus_cinctus); FishBase 7208 |
| bicolorblenny | Male probably somewhat larger; difficult to sex; no colour difference found | Unclear | NONE-KNOWN (leans; one Springer 1971 abstract calls the genus dimorphic, not read) | none | fishkeeper.co.uk bicolour-blenny; FishBase 6033 |
| dartfrog | Female larger with arched back, swollen when gravid; male toe pads larger and heart-shaped; no colour difference | Mature (toe pads need a close look) | MODEST | none | https://www.joshsfrogs.com blog how-to-visually-sex-dart-frogs; https://en.wikipedia.org/wiki/Dyeing_poison_dart_frog |
| greenanole | Male about 15% larger, bigger head, dewlap bright pink-red about 3x the female's (shown when displayed); female often a white dorsal stripe | Adult | SIGNIFICANT, BORDERLINE (dewlap hidden at rest, but the signature feature) | art (own female drawing) | https://en.wikipedia.org/wiki/Carolina_anole ; https://animaldiversity.org/accounts/Anolis_carolinensis/ |
| greenanolebrown | Same dimorphism in the brown phase; both sexes switch colour | Adult | SIGNIFICANT, BORDERLINE (as green anole) | none (its green sibling has female art) | same pages |
| brownanole | Male much larger, colourful dewlap (yellow to red); female smaller, striped or in about a third of one study male-like chevrons | Adult | SIGNIFICANT, BORDERLINE (female pattern polymorphic; dewlap hidden at rest) | art (own female drawing) | https://en.wikipedia.org/wiki/Brown_anole |
| chacogoldenknee | Female plumper; mature male smaller abdomen, longer legs; hooks and bulbs only on close inspection; no sourced colour difference | Mature (after moults) | MODEST | art (own female drawing, tl 50 vs 45 mm) | https://en.wikipedia.org/wiki/Grammostola_pulchripes ; crawlspot.pages.dev gender-chaco-golden-knee |

Rows marked "size" use the same art at the female length (species.json `female.tl`).

## Counts (37 species)

- SIGNIFICANT: 11 (cpd, boesemani, clownkilli, cherryshrimp, honeygourami (wild type), gourami, paradisefish, auratus, greenanole, greenanolebrown, brownanole). Borderline among them: boesemani, clownkilli, paradisefish, the three anoles.
- MODEST: 17 (neonrainbow, peacockgudgeon, peapuffer, threespot, sparklinggourami, croakinggourami, firemouth, electricblueacara, convict, jackdempsey, frontosa, yellowlab, livingstonii, bolivianram, ocellaris, dartfrog, chacogoldenknee). Several borderline up (convict, firemouth, frontosa, neonrainbow, croakinggourami).
- NONE-KNOWN: 6 (demasoni, angel, discus, bicolorblenny, banggai, firefish).
- UNCLEAR: 3 (labeo, afra, watchman).

## Gaps: significantly dimorphic, model library has no separate female look

Ranked by how common the species is in tanks (editorial judgment from the trade; not measured):

1. Pearl gourami (gourami): male red throat and long fins; female size only, shared art. A gap.
2. Cherry shrimp (cherryshrimp): female larger, deeper colour; no female field at all. A gap (secondary source only; confirm with a primary keeper reference before drawing).
3. Celestial pearl danio (cpd): male red/black fin striping vs plain female fins; female size only, shared art. A gap, confirming Nathan's belief.
4. Golden mbuna (auratus): adult males dark, females golden; female size only, shared art. The look currently drawn is golden, so only one sex is drawn right. A gap, with the strongest visual change of all.
5. Honey gourami (honeygourami): wild-type nuptial male orange with dark head; shared art. A gap for the wild type only (ornamental strains show none).
6. Paradise fish (paradisefish): male larger with extended fins; no female field. A gap, borderline.
7. Boeseman's rainbowfish (boesemani): male much deeper bodied; size only, shared art. A gap, borderline.
8. Green anole brown phase (greenanolebrown): no female field though green anole has female art. A gap by consistency.
9. Clown killifish (clownkilli): male fins and colour; size only. A gap, borderline, uncommon in tanks.

Not gaps: greenanole, brownanole and chacogoldenknee already have a separate female drawing. Edge cases to decide: neonrainbow and the MODEST-borderline species could rise to significant with better sources (neon dwarf rainbowfish males are described only as "brighter, deeper"; a primary photo comparison is needed before calling it).

Remaining research owed: labeo, afra, watchman (UNCLEAR) need photographic comparison or a primary reference; neonrainbow, firemouth, frontosa, convict as borderline; cherryshrimp and discus need a primary keeper source.

## Recommendation

For R397 scope: in addition to the species SOLD_BY marks sexed, generate a separate female look for the significantly dimorphic unsexed-sold species in this order: gourami, cpd, auratus, cherryshrimp, honeygourami (wild-type), then the borderline ones Nathan chooses (paradisefish, boesemani, greenanolebrown, clownkilli). Do not generate female looks for the MODEST, NONE-KNOWN or UNCLEAR groups. This unit authorizes nothing.

For the screen controls (Male/Female rows, Sex buttons, 2M/4F start), Nathan's call with this table in front of him. A defensible split by this evidence:
- Keep the controls and two models: the 11 SIGNIFICANT species (including borderlines Nathan accepts).
- May lose the controls (sold unsexed and no documented visible dimorphism): demasoni, angel, discus, bicolorblenny, banggai, firefish. Ocellaris is a special case (sex is a rank; the male/female split makes no sense for a clownfish anyway).
- Hold until researched: labeo, afra, watchman (UNCLEAR).
- MODEST group (17): controls could go or stay; the drawn models are acceptable either way, so the choice is about whether an owner who has sexed their fish needs to record it. Recommend dropping the invented 2M/4F default start for them even if the Sex buttons stay, because the starting split is an unverified guess for a mixed bag.
Caveat: the SOLD_BY basis for several of these is provisional (sure: false), so the sold-by-sex check should be done before gating.
