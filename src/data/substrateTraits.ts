// Substrate depth and bottom-dweller data (lane SD1, 2026-11-12). Sources and evidence grades: research/substrate-depth-2026-11-12.md.
// Hobby consensus ranges, not measured thresholds: the checks word them as "needs / may", never as proof.
import type { Grain, SubstrateType } from '../scene/types';

export const MM_IN = 25.4;

/** Grain size order, finest first. */
export const GRAIN_ORDER: Grain[] = ['mud', 'sand', 'gravel', 'pebble'];
export const grainRank = (g: Grain) => GRAIN_ORDER.indexOf(g);

/** Our substrate types as grain + sharpness (the one table; see the doc's mapping). Terrestrial grounds are absent: not checked. */
export const SUBSTRATE_TRAITS: Partial<Record<SubstrateType, { grain: Grain; sharp: boolean; name: string }>> = {
  gravel: { grain: 'gravel', sharp: false, name: 'natural gravel' },
  pea: { grain: 'pebble', sharp: false, name: 'pea gravel' },
  clown: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  blue: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  onyx: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  red: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  pink: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  green: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  wgrav: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  black: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  white: { grain: 'gravel', sharp: false, name: 'coloured gravel' },
  aragonite: { grain: 'sand', sharp: false, name: 'aragonite sand' },
  coral: { grain: 'gravel', sharp: true, name: 'crushed coral' },
};

/** Bed depth (mm) above which a bed of this grain may go anoxic in pockets (advisory; the doc's table). */
export const DEEP_MM: Record<Grain, number> = { mud: 3 * MM_IN, sand: 4 * MM_IN, gravel: 6 * MM_IN, pebble: 8 * MM_IN };

/** Rooting depth (mm) per plant variant: the least that anchors it, and the depth the hobby recommends. Absent = no substrate need (epiphytes, floaters, land plants). */
export const PLANT_DEPTH: Record<string, { min: number; rec: number }> = {
  sword: { min: 2 * MM_IN, rec: 4 * MM_IN }, ozelot: { min: 2 * MM_IN, rec: 4 * MM_IN },
  crypt: { min: 2 * MM_IN, rec: 3 * MM_IN }, balansae: { min: 2 * MM_IN, rec: 3 * MM_IN },
  sagittaria: { min: 2 * MM_IN, rec: 3 * MM_IN }, lotus: { min: 3 * MM_IN, rec: 4 * MM_IN },
  stem: { min: 1.5 * MM_IN, rec: 2.5 * MM_IN }, stemred: { min: 1.5 * MM_IN, rec: 2.5 * MM_IN },
  rotala: { min: 1.5 * MM_IN, rec: 2.5 * MM_IN }, ludwigia: { min: 1.5 * MM_IN, rec: 2.5 * MM_IN },
  grass: { min: 2 * MM_IN, rec: 3 * MM_IN },
  carpet: { min: 1.2 * MM_IN, rec: 1.75 * MM_IN }, hairgrass: { min: 1.2 * MM_IN, rec: 1.75 * MM_IN },
};

/** Animal substrate rules, by species id. `needs`: coarsest grain it can live on (a mismatch is a welfare Caution; Guided Discover drops it).
 *  `prefers`: coarsest grain it likes (a soft advisory). `minDepth`: mm of bed it needs to bury in. `sharp`: sharp / rough substrate is a Caution. */
export interface DwellerRule { needs?: Grain; prefers?: Grain; minDepth?: number; sharp?: boolean; why: string }
export const DWELLER: Record<string, DwellerRule> = {
  bta: { why: 'sits on rock or sand and anchors its foot in a crevice or rubble; no grain need stated (Aquariadise, Coral Magazine); keep it off a bare floor in strong flow' },
  kuhli: { needs: 'sand', minDepth: 1 * MM_IN, sharp: true, why: 'buries itself in soft sand and scrapes its barbels and belly on coarse or sharp material' },
  bichir: { prefers: 'sand', why: 'rests and hunts on the floor on its pectoral fins; soft sand or smooth gravel spares its belly (hobby pages), Seriously Fish states no grain' },
  snowflakemoray: { prefers: 'sand', why: 'a reef-rock eel that rests and forages on the bottom; soft sand is advised (Fishkeeper) and rock should not be stacked on a shifting substrate (Build Your Aquarium)' },
  bambooshark: { prefers: 'sand', why: 'a floor shark that rests on sand and mud bottoms in the wild (Florida Museum); soft sand spares its belly' },
  elephantnose: { needs: 'sand', minDepth: 1 * MM_IN, sharp: true, why: 'Seriously Fish: a sand substrate is absolutely critical, sharp or coarse substrates damage the mouthparts; Aquarium Source: soft sand, rough floor cuts the nose; Fishkeeping World: a thick layer of fine sand' },
  dwarfchainloach: { needs: 'sand', minDepth: 1 * MM_IN, sharp: true, why: 'a bottom loach; Seriously Fish advises sand or fine gravel with smooth rocks and Aquarium Source fine sand and smooth pebbles, and warns off hard, sharp gravel' },
  agassizii: { needs: 'sand', minDepth: 1 * MM_IN, sharp: true, why: 'sifts and moves soft sand to dig out its caves; Seriously Fish advises a soft sandy bottom' },
  bumblebeegoby: { prefers: 'sand', why: 'a mud and sand bottom dweller in the wild; sand rather than chunky gravel (Seriously Fish, Aquarium Source); no source states that it sifts' },
  jackdempsey: { prefers: 'sand', why: 'a digger that sifts the floor for food; fine sand about 2 in deep (Aquarium Source, Aquariadise); Seriously Fish: soft sand preferred, not essential' },
  frontosa: { prefers: 'sand', why: 'Seriously Fish: sand or fine gravel; no source states that it sifts' },
  bronzecory: { prefers: 'sand', sharp: true, why: 'sifts the bottom with its barbels, which sharp or coarse gravel can wear down and infect' },
  pandacory: { prefers: 'sand', sharp: true, why: 'sifts the bottom with its barbels, which sharp or coarse gravel can wear down and infect' },
  sterbai: { prefers: 'sand', sharp: true, why: 'sifts the bottom with its barbels, which sharp or coarse gravel can wear down and infect' },
  pepperedcory: { prefers: 'sand', sharp: true, why: 'sifts the bottom with its barbels, which sharp or coarse gravel can wear down and infect' },
  yoyoloach: { prefers: 'sand', sharp: true, why: 'a barbelled loach that sifts the bottom for food; sharp or coarse gravel can wear the barbels and belly (hobby practice, as for the other loaches here; no page opened)' },
  pleco: { why: 'rasps algae and wood from hard surfaces and sits on the floor; no special grain need, but the waste of an adult fouls a shallow bed fast' },
  rainbowshark: { why: 'a floor-dwelling grazer that holds a cave or log as territory; no special grain need (Seriously Fish gives none); keep the bed clear of sharp edges around its cover' },
  redtailshark: { why: 'a floor-dwelling grazer that holds a cave or log as territory; no special grain need (Seriously Fish gives none)' },
  clownpleco: { why: 'grazes driftwood and hard surfaces; no special grain need' },
  saltpepper: { prefers: 'sand', sharp: true, why: 'sifts the bottom with its barbels, which sharp or coarse gravel can wear down and infect' },
  falsejulii: { prefers: 'sand', sharp: true, why: 'sifts the bottom with its barbels, which sharp or coarse gravel can wear down and infect' },
  pygmycory: { sharp: true, why: 'forages with its barbels, which sharp gravel can wear down' },
  clownloach: { prefers: 'sand', sharp: true, why: 'roots in the bottom with sensitive barbels' },
  watchman: { needs: 'gravel', minDepth: 2 * MM_IN, why: 'builds its burrow in sand and rubble' },
  // R142 (2026-12-18): the older bottom dwellers; pages in research/r142-onboarding-backfill.md
  adf: { prefers: "sand", why: "Aquariadise: sandy substrate, medium gravel can be swallowed and damage the gut; Fishkeeper: sand is the preferred substrate and coarse substrate lets waste build up" },
  amano: { prefers: "pebble", why: "Fishkeeping World suggests small rocks and pebbles to resemble Japanese river beds; no other grain need stated" },
  asellus: { why: "no special grain need stated (Pond Informer); found on substrate surfaces under stones, in crevices and among roots, with no preferred substrate named" },
  axolotl: { prefers: "sand", why: "Practical Fishkeeping: substrate is optional, smooth lime-free sand is acceptable and gravel should be avoided because of intestinal blockages. Stated as 'widely agreed', not 'essential', so only prefers is set; the caller may promote it to needs sand as an impaction (injury) risk" },
  bristlenose: { prefers: "gravel", why: "Fishkeeping World: a deep bed of at least 3 in, clay-based topped with fine gravel, and says the fish dig burrows (no burying stated); Seriously Fish (L255): gravel or sand with rounded stones; no grain need stated" },
  cherryshrimp: { prefers: "pebble", why: "Fishkeeping World recommends fine pebbles to mimic the natural habitat; no grain need stated" },
  cleanershrimp: { why: "no special grain need stated (TopShelf Aquatics); wants live rock with caves and overhangs to hide in and to molt" },
  cajundwarf: { prefers: "sand", why: "no special grain need stated; fine sand or small gravel suggested, not picky about type (Aquarium Source, a genus-level page on Cambarellus dwarf crayfish; Seriously Fish and The Shrimp Farm state none)" },
  cpo: { prefers: "sand", why: "no special grain need stated; fine sand or small gravel suggested, not picky about type (Aquarium Source, a genus-level page on Cambarellus dwarf crayfish; Seriously Fish and The Shrimp Farm state none)" },
  hillstream: { why: "no special grain need stated for general keeping; wild habitat is bedrock, sand, gravel and boulders, and rounded river gravel is advised only for breeding (Seriously Fish)" },
  mandarin: { why: "no grain need stated: Bulk Reef Supply says no substrate is mandatory (sand, crushed coral or bare bottom); a sand preference appears only in search snippets not opened (R142 review)" },
  hermit: { prefers: "sand", why: "a grazer that needs live rock, crevices and a sandy or mixed substrate for foraging and footing (Top Shelf Aquatics); no grain need or depth stated" },
  oto: { prefers: "sand", why: "Aquariadise advises a sandy substrate with plants and wood for hiding; it does not say sand is essential" },
  redclaw: { prefers: "gravel", why: "Fishkeeper recommends aquatic sand or fine, rounded gravel; it is classed as non-burrowing but wallows and digs small amounts while enlarging its shelter" },
  rswcrayfish: { why: "no substrate rule found on an opened page (the one aquarium wiki page was blocked by bot protection; it is not used); a search snippet said wild red swamp crayfish favour mud or sand, which is not verified here" },
  sae: { prefers: "sand", why: "a bottom dweller for which Fishkeeping World recommends a sandy substrate; not stated as essential" },
  syno: { why: "no special grain need stated (Seriously Fish gives no substrate; it asks for rock caves)" },
  thaicrab: { why: "no special grain need stated (Aquarium Source gives no substrate; it asks for dense plants, wood and rock); search snippets from retail guides (not opened) say fine sand or small smooth gravel" },
};
