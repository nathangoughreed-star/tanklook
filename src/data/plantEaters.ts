// Plant-eaters and uprooters (B-12, R314, 2026-12-05; audit L5 2.1 / R1). Species that eat, dig up or chew live plants. Every row names the page it rests on and
// the words it rests on: a species is in this table only on a source we read (research/sprint-2026-12-04/L5-plants.md 2.1, pages re-read 2026-12-05).
// The table is per species, never per family: dwarf crayfish (CPO), mystery snails, rams, Apistogramma, mollies and Siamese algae eaters are stated safe
// by the same sources and are deliberately absent. A species absent from here is "not recorded", not "safe".
import { NEEDS, isLand, isCoralNeed } from '../scene/lightneeds';
import { isFloat } from '../art/plants';

export type PlantHabit = 'eats' | 'uproots' | 'nibbles';
export interface PlantEater { habit: PlantHabit; /** the words on the page (short) */ quote: string; /** the page */ url: string; source: string }

export const PLANT_EATERS: Record<string, PlantEater> = {
  goldfish: { habit: 'eats', quote: 'notorious for munching on or digging up aquatic plants', url: 'https://aquariumcoop.com/blogs/aquarium/goldfish-plants', source: 'Aquarium Co-Op, Easy Plants for Goldfish Aquariums' },
  comet: { habit: 'eats', quote: 'notorious for munching on or digging up aquatic plants (goldfish)', url: 'https://aquariumcoop.com/blogs/aquarium/goldfish-plants', source: 'Aquarium Co-Op, Easy Plants for Goldfish Aquariums' },
  silverdollar: { habit: 'eats', quote: 'an avid plant-eater; hardy plants will still need to be replaced regularly', url: 'https://www.seriouslyfish.com/species/metynnis-hypsauchen/', source: 'Seriously Fish, Metynnis hypsauchen' },
  oscar: { habit: 'uproots', quote: 'unsuitable for the carefully-aquascaped aquarium since it has a tendency to dig into the substrate', url: 'https://www.seriouslyfish.com/species/astronotus-ocellatus/', source: 'Seriously Fish, Astronotus ocellatus' },
  jackdempsey: { habit: 'uproots', quote: 'plants rooted into the substrate are likely to be uprooted by the digging behaviour of the fish', url: 'https://www.seriouslyfish.com/species/rocio-octofasciata/', source: 'Seriously Fish, Rocio octofasciata' },
  convict: { habit: 'uproots', quote: 'plants can be used but may be uprooted by the fish, as they are avid diggers', url: 'https://www.seriouslyfish.com/species/amatitlania-nigrofasciata/', source: 'Seriously Fish, Amatitlania nigrofasciata' },
  electricblueacara: { habit: 'uproots', quote: 'rooted plants are less [a good idea], as this fish is an avid digger', url: 'https://www.seriouslyfish.com/species/andinoacara-pulcher/', source: 'Seriously Fish, Andinoacara pulcher' },
  redclaw: { habit: 'eats', quote: 'most plants will be uprooted, shredded, and eaten, so are best omitted from the aquascape', url: 'https://www.fishkeeper.co.uk/fish/freshwater/miscellaneous/red-clawed-crayfish', source: 'Fishkeeper, Red-clawed crayfish' },
  greenspotpuffer: { habit: 'nibbles', quote: 'soft-leaved plants may be chewed by the fish', url: 'https://www.seriouslyfish.com/species/dichotomyctere-nigroviridis/', source: 'Seriously Fish, Dichotomyctere nigroviridis' },
};

/** The live plants that survive these animals: tied to hardscape (anubias, Java fern) or floating (nothing to uproot or reach from the bottom). */
export const EATER_SAFE_LIVE = new Set(['anubias', 'fern']);
/** Is this a live aquatic plant the eaters would take (a rooted or soft one: anything but anubias, Java fern and floaters)? Land plants and corals are not. */
export function atRiskPlant(variant: string): boolean {
  const n = NEEDS[variant];
  return !!n && !isLand(n) && !isCoralNeed(n) && !isFloat(variant) && !EATER_SAFE_LIVE.has(variant);
}
/** The plant-eater species ids among these species ids (each once, in order). */
export const eatersOf = (ids: Iterable<string>): string[] => [...new Set([...ids].filter(id => id in PLANT_EATERS))];

const VERB: Record<PlantHabit, string> = { eats: 'eats plants', uproots: 'digs up rooted plants', nibbles: 'chews soft-leaved plants' };
/** "Goldfish eats plants, Oscar digs up rooted plants" for the named animals (display names in order of `ids`). */
export const eaterPhrase = (ids: string[], name: (id: string) => string): string => ids.map(id => `${name(id)} ${VERB[PLANT_EATERS[id].habit]}`).join(', ');
