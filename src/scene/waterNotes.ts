// B-22 (R313, 2026-12-05; L2 R5): two plain notes on the nitrogen sheet that depend on the stock's pH, never on a number. At a high pH
// far more of any ammonia is the toxic form (about 10 times more at pH 8 than at pH 7: the standard ammonia / ammonium equilibrium; L2
// read an un-ionized table giving 14.5 to 14.7 times from pH 7 to 8.2 at 24 to 26 C); in acid water nitrifying bacteria slow down (CWEA:
// "rates of nitrification will decline significantly at pH values below 6.8"). The notes only say it: nothing here changes a capacity,
// a bar or a verdict. Salt water counts as high pH (it is kept at 8.1 to 8.4).
import { CARE } from '../data/care';
import type { Species } from '../data/species';

/** A stocked species whose preferred pH starts at or above this (Malawi and Tanganyika cichlids 7.5 and up) puts the tank in the high-pH note. */
export const AMMONIA_PH_FLOOR = 7.5;
/** Every stocked species (with a pH on record) preferring a pH ceiling under this gets the blackwater note: nitrification slows below pH 6.8. */
export const BLACKWATER_PH_CEIL = 6.8;

export function waterNotes(species: Species[]): string[] {
  const aq = species.filter(s => s.habitat !== 'land');
  const out: string[] = [];
  if (aq.some(s => s.salt || (CARE[s.id]?.ph?.[0] ?? 0) >= AMMONIA_PH_FLOOR))
    out.push('At this pH about 10 times more of any ammonia is in its toxic form than at pH 7. Keep spare filter capacity, add animals slowly, and never skip cycling.');
  const withPh = aq.filter(s => CARE[s.id]?.ph);
  if (withPh.length && withPh.length === aq.length && withPh.every(s => CARE[s.id].ph![1] < BLACKWATER_PH_CEIL))
    out.push('Soft, acid water (these animals want a pH under 6.8): nitrifying bacteria slow down below about pH 6.8, so the filter may carry less than the bar says. Cycle for longer and test ammonia and nitrite after any change.');
  return out;
}
