// R413 (Nathan 2026-12-17): only species that are sold by sex, or whose sexes look significantly different, show sex in the app (separate
// Male / Female rows and counts, Sex buttons, two models). Every other species has one row, one count and one model; each animal added
// still gets a random sex stored (randomSexOf) for data continuity, but the drawing, size and bioload ignore it.
// Class per species from research/programs/R413-dimorphism-research.md (the 37 species sold unsexed or unclear). Basis for each is in that
// document. 'significant' = a clear colour / pattern / ornamental-fin / body-shape difference a keeper would call wrong if missing.
import { soldBySex } from './soldSex';

export type Dimorphism = 'significant' | 'modest' | 'none-known' | 'unclear';
export const DIMORPHISM: Record<string, Dimorphism> = {
  // significant (11; borderline: boesemani, clownkilli, paradisefish, greenanole, greenanolebrown, brownanole, honeygourami = wild type only)
  cpd: 'significant', boesemani: 'significant', clownkilli: 'significant', cherryshrimp: 'significant', honeygourami: 'significant',
  gourami: 'significant', paradisefish: 'significant', auratus: 'significant', greenanole: 'significant', greenanolebrown: 'significant', brownanole: 'significant',
  // modest (17)
  neonrainbow: 'modest', peacockgudgeon: 'modest', peapuffer: 'modest', threespot: 'modest', sparklinggourami: 'modest', croakinggourami: 'modest',
  firemouth: 'modest', electricblueacara: 'modest', convict: 'modest', jackdempsey: 'modest', frontosa: 'modest', yellowlab: 'modest',
  livingstonii: 'modest', bolivianram: 'modest', ocellaris: 'modest', dartfrog: 'modest', chacogoldenknee: 'modest',
  // none known (6)
  demasoni: 'none-known', angel: 'none-known', discus: 'none-known', bicolorblenny: 'none-known', banggai: 'none-known', firefish: 'none-known',
  // unclear (3): never forced into a bin; treated as not dimorphic until researched
  labeo: 'unclear', afra: 'unclear', watchman: 'unclear',
};
/** Is the species significantly sexually dimorphic (researched, R413)? A species not in the table is not. */
export const isDimorphic = (id: string): boolean => DIMORPHISM[id] === 'significant';
/** Does the app show this species' sex at all (rows, counts, Sex buttons, two models)? Sold by sex (data/soldSex.ts; a species with no call
 *  keeps its rule) or significantly dimorphic. Otherwise one row, one count and one model. */
export const showsSex = (id: string): boolean => soldBySex(id) || isDimorphic(id);

/** The random sex an animal is stored with where the app does not show sex: deterministic in the species and the animal's id, so a share
 *  link or a reopened tank gives the same answer. About half and half. */
export function randomSexOf(species: string, id: number): 'm' | 'f' {
  let h = 2166136261 ^ id;
  for (let i = 0; i < species.length; i++) h = Math.imul(h ^ species.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) % 2 ? 'f' : 'm';
}
