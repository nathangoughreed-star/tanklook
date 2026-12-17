// How each species with a sex-ratio, males or pair rule is usually SOLD (lane DA4, 2026-11-06, Nathan: "we should only include info like
// this when the species is commonly sold by the correct sex"). A mixed bag is the normal purchase for most schooling fish, so telling the
// owner their mix is "short on females" is not actionable there. The sex-mix verdict (CARE.sexed "Your mix is ...", the males-fight line
// and the "keep 1 male to N females" advice on a fight warning) is shown only where `by` is 'sexed'; an unsexed species gets at most a
// grey tip (stockPlanLogic.notesOf). Group-size minimums and the pairing question are not touched by this.
// `by`: 'sexed' = retailers commonly offer or sell it by sex (male / female / pair / trio listings, or males only); 'unsexed' = sold as
// juveniles or a mixed bag with no sex choice. `sure`: false = a judgement from thin evidence (no listing found either way, or mixed).
// `basis`: what the call rests on; the pages were checked 2026-11-06 (retailer listings: Aquatic Arts, LiveFishDirect, aquariumfish.com,
// PlantedAquaria, iFISH, Finchville, Josh's Frogs, Tails and Scales; Aquahuna, which picks sex at random).
export interface SoldBy { by: 'sexed' | 'unsexed'; sure: boolean; basis: string }
const S = (by: SoldBy['by'], sure: boolean, basis: string): SoldBy => ({ by, sure, basis });
export const SOLD_BY: Record<string, SoldBy> = {
  // schooling fish: bags of mixed fish
  cpd: S('unsexed', true, 'LiveAquaria sells it as a group; eBay lists it unsexed; Aquahuna picks the sex at random'),
  cherrybarb: S('sexed', true, 'iFISH, Finchville and Tails and Scales sell males only (the red ones); other shops sell a mixed 3-pack'),
  boesemani: S('unsexed', true, 'sold almost only as drab juveniles; listings say "unsexed juvenile"; Aquatic Arts and iFISH list no sex choice'),
  // livebearers (Nathan kept the livebearer ratio warning at DA3)
  guppy: S('sexed', true, 'male, female, pair and trio listings (PlantedAquaria, Flip Aquatics, Light.fish); males are sold apart because they are the colourful ones'),
  endler: S('sexed', true, 'checked 2026-11-19: Light.fish lists Endler trios (1 male, 2 females), eBay sells pairs and 3M/3F lots, Petco sells a male-only pack of 6; Aquatic Sunlimited advises several females per male'),
  convict: S('unsexed', false, 'checked 2026-11-19: Aquatics Unlimited and most shops sell juveniles that cannot be sexed; a few sellers list females alone (eBay, Kijiji) or a pair (a Calgary classified), so the usual lot is unsexed'),
  firemouth: S('unsexed', false, 'C28 provisional, not checked against shop listings: sold as small juveniles; the sexes are told apart only as adults; to confirm in R142'),
  electricblueacara: S('unsexed', false, 'C28 provisional, not checked against shop listings: sold as small juveniles; the sexes are told apart only as adults; to confirm in R142'),
  peacockgudgeon: S('unsexed', true, 'checked 2026-11-19: Aquatic Arts, LiveAquaria, ThatPetPlace and Aquahuna sell it with no male / female choice (Aquahuna picks the sex at random); only Reach.dog offers a pair option'),
  threespot: S('unsexed', false, 'C28 provisional, not checked against shop listings: sold as juveniles of mixed sex; adults can be sexed by dorsal fin shape; to confirm in R142'),
  platy: S('sexed', false, 'no male / female split listing found in the 2026-11-06 search; kept as sexed because shops sort livebearers by sex and Nathan kept the livebearer ratio amber (DA3)'),
  molly: S('sexed', false, 'no male / female split listing found in the 2026-11-06 search; kept as sexed because shops sort livebearers by sex and Nathan kept the livebearer ratio amber (DA3)'),
  swordtail: S('sexed', false, 'no male / female split listing found in the 2026-11-06 search; kept as sexed because shops sort livebearers by sex and Nathan kept the livebearer ratio amber (DA3)'),
  // gouramis
  gourami: S('unsexed', false, 'pearl gourami listings are often marked "unsexed" (BioAcuatica) and shops say they cannot guarantee sex; males are the showy ones, so some shops sell males'),
  sparklinggourami: S('unsexed', false, 'retailer listings (Aquatic Arts, Dans Fish, Aquahuna, Tropical Treasures) sell it by the single fish or the group with no male / female choice; the sexes are hard to tell when young'),
  croakinggourami: S('unsexed', false, 'no US listing found; sold, where it is, as a group of unsexed fish (the sexes are hard to tell when young)'),
  dwarfgourami: S('sexed', false, 'shops sell mostly males (the colourful ones); no male / female choice found, the existing males rule stays'),
  // cichlids
  kribensis: S('sexed', true, 'sold as 1 male + 1 female pairs (Dan\'s Fish, Light.fish, Imperial Tropicals)'),
  cockatoo: S('sexed', true, 'aquariumfish.com sells pairs and males; Fish Barn sells females alone; schools of 4 for juveniles'),
  paradisefish: S('unsexed', false, 'checked 2026-11-28 by search: US shops (That Pet Place, LiveAquaria, Nuaqua, aquariumfish.com) list it with no sex choice, one fish per listing; a hobbyist pair ($10, a forum post) and a German retailer pair were the only pairs, and an Australian shop lists a male alone'),
  bicolorblenny: S('unsexed', true, 'checked 2026-11-28 by search: Microcosm (no known external sex difference), Fishkeeper (hard to sex), Petco (keep one unless a mated pair), Aquarium Fish Sale and Aquatics Unlimited list single fish with no sex choice'),
  jackdempsey: S('unsexed', true, 'checked 2026-11-28 by search: Aquatic Arts, Petco, iFISH and a stock list sell juveniles (1.5-3 in) with no sex choice ("sex of fish is never guaranteed", Monster Fish Keepers; a bioacuatica listing says UNSEXED); no sexed pair listing seen'),
  frontosa: S('unsexed', false, 'checked 2026-11-28 by search: LiveFishDirect lists 1.25 in juveniles at $20, LiveAquaria and That Pet Place sell small juveniles, Wet Spot lists locality-named fish at $25-40; none states a sex, and juveniles cannot be sexed, so a group is a mixed lot'),
  scarletbadis: S('sexed', true, 'checked 2026-11-28 by search: Aquatic Arts sells males only (it does not sex fish, so every shipped fish is a male) and Dans Fish lists "Scarlet Badis, Male" (out of stock); other US shops (That Pet Place, Imperial Tropicals, Mastah Betta) show it sold out; no matched pair listing seen'),
  agassizii: S('sexed', false, 'SO3 R204 2026-11-28, search snippets only: Aquatics Unlimited lists a double red male ($24.99) and the Aqua Huna and Wetspot fire red / Alenquer listings are single named fish; no pair or trio lot was seen, so kept as sexed like the cockatoo dwarf cichlid'),
  yellowlab: S('unsexed', true, 'sold as unsexed juveniles (Capital Cichlids sellers, LiveFishDirect "unsexed juvenile" option, Guidarium)'),
  peacock: S('sexed', true, 'LiveFishDirect offers Male / Female / Unsexed; ThatPetPlace and Rockland sell adult males; "assorted" bags are mixed'),
  demasoni: S('unsexed', false, 'no listing found with a sex option; sold as small juveniles that cannot be sexed (the species note says so)'),
  kadango: S('sexed', false, 'a peacock-type haplochromine: adult males are the product, but juveniles are common; no listing found either way'),
  labeo: S('unsexed', false, 'no listing found with a sex option; mbuna juveniles are sold unsexed'),
  auratus: S('unsexed', false, 'sold as small juveniles; a breeder lists a 1 male + 1 female pair (ohmy.ca), but the usual lot is unsexed'),
  livingstonii: S('unsexed', false, 'no listing found with a sex option; sold by size'),
  afra: S('unsexed', false, 'no listing found with a sex option; mbuna juveniles are sold unsexed'),
  // pair formers (the pairing question is a separate rule and stays)
  gbr: S('sexed', false, 'sold as pairs or by sex by specialist shops; pet-store fish are often unsexed'),
  bolivianram: S('unsexed', false, 'sold as singles or "pairs" of unsexed fish; no confirmed M / F listing found'),
  angel: S('unsexed', true, 'sold as juveniles by size; only "breeding pairs" are sold paired'),
  discus: S('unsexed', true, 'sold as juveniles by size; only proven pairs are sold paired, and discus cannot be sexed by eye'),
  ocellaris: S('unsexed', true, 'sold singly or as a matched pair; all clownfish start male, so the sex is not offered'),
  banggai: S('unsexed', true, 'sold singly or as a pair; the sexes look alike'),
  firefish: S('unsexed', true, 'sold singly or as a pair; the sexes look alike'),
  watchman: S('unsexed', true, 'sold singly or as a pair; the sexes look alike'),
  // catfish, puffers
  bristlenose: S('sexed', false, 'LiveFishDirect offers a sex selection on its bristlenose pages; eBay sells 2 male + 1 female colony packs; many shops sell unsexed juveniles (sexing a 1 in fish is guesswork)'),
  peapuffer: S('unsexed', false, 'sold unsexed; sexing small puffers is hard; no listing found with a sex option'),
  // R-sex audit 2026-12-17 (research/programs/sex-differentiation-audit-2026-12-17.md): species with a female look and no earlier call
  betta: S('sexed', true, 'checked 2026-12-17 by search results (Petco and PetSmart pages were not readable): Petco and PetSmart list male and female veiltail / halfmoon bettas as separate products; Nu Aqua sells a female betta'),
  regaljumper: S('sexed', true, 'checked 2026-12-17: Josh\'s Frogs has a page "for one MALE Regal Jumping Spider" (read); search results show Bugs In Cyberspace male, female and sexed-pair listings and Roach Crossing male / female / unsexed prices; spiderlings are sold unsexed'),
  mandarin: S('sexed', false, 'checked 2026-12-17 by search results only: Live Aquaria sells single males, Aquatics Unlimited, Biota, Daphne Oram and Masterfisch sell male / female pairs or separate sexes; many shops still sell an unsexed single'),
  honeygourami: S('unsexed', false, 'checked 2026-12-17 by search results only: Aquahuna picks the sex at random, eBay and Petco list no sex, Live Aquaria lists none; males are only the showier fish'),
  // inverts
  cherryshrimp: S('unsexed', false, 'sold by the dozen with no sex choice (the ratio is only a breeding tip)'),
  cpo: S('sexed', true, 'Aquatic Arts sells an unsexed single, a guaranteed female and a male / female pair; males and females are easy to tell apart'),
  cajundwarf: S('sexed', false, 'same dwarf-crayfish trade as the CPO (Aquatic Arts-style male / female / pair listings); none found for this one by name'),
  // herps
  dartfrog: S('unsexed', true, 'captive-bred juveniles are "unsexed unless otherwise noted" (Josh\'s Frogs, breeders); proven pairs are rare and expensive'),
  greenanole: S('unsexed', false, 'wild-import green anoles are listed "Sex: Unsexed" (Tails and Scales); pet stores sell them mixed'),
  greenanolebrown: S('unsexed', false, 'as the green anole'),
  brownanole: S('unsexed', false, 'as the green anole'),
};
/** Is the species commonly sold by sex? (Absent from the table: true, so a species without a call keeps its rule.) */
export const soldBySex = (id: string): boolean => SOLD_BY[id] ? SOLD_BY[id].by === 'sexed' : true;
