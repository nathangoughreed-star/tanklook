// R208 BH: the species files (species.json) with their types. `body` picks the sim: 'tail' (tailSim.ts, the default), 'und' (undSim.ts, kuhli),
// 'crawl' (crawlSim.ts, the bristlenose: it runs through render/cling.ts, not roam).
import type { ClockSpec } from './clock';
import data from './species.json';
import type { MindSpec } from './mind';

export interface BhSpecies {
  zone: 'bottom' | 'water'; belly?: number; body?: 'tail' | 'und' | 'crawl'; /** S2: a startle clip (crawlClips.ts): Amano 'flip' (backward tail-flip), nerite 'pull' (into its shell) */ clip?: 'flip' | 'pull'; /** S2c: how much it grazes broad leaves (the weight against wood 3 / rock 2.5 / glass 1.5; absent = never) */ leaf?: number; speedBL: number; clock: ClockSpec; turn: [number, number]; rest: [number, number]; tilt: number; moveTilt: number;
  places: [string, number, string][];
  mind: MindSpec;
}
export const BH_SPECIES = Object.fromEntries(Object.entries(data).filter(([k]) => !k.startsWith('_'))) as unknown as Record<string, BhSpecies>;
export const bodyOf = (id: string | undefined): 'tail' | 'und' | 'crawl' | null => { const s = id ? BH_SPECIES[id] : undefined; return s ? s.body ?? 'tail' : null; };
/** Species that run on the new brain through roam.ts (tail swimmers and undulators). */
export const PILOTS = Object.keys(BH_SPECIES).filter(k => bodyOf(k) !== 'crawl');
export const CRAWLERS = Object.keys(BH_SPECIES).filter(k => bodyOf(k) === 'crawl');
