// R208 BH: the species files (species.json) with their types. `body` picks the sim: 'tail' (tailSim.ts, the default), 'und' (undSim.ts, kuhli),
// 'crawl' (crawlSim.ts, the bristlenose: it runs through render/cling.ts, not roam).
// R244: `gait` (gait.ts) gives clock, turn, speedBL and the startle numbers as defaults; anything the species file writes itself wins.
import type { ClockSpec } from './clock';
import data from './species.json';
import { GAITS, type Gait, type GaitName } from './gait';
import type { MindSpec } from './mind';

export interface BhSpecies {
  zone: 'bottom' | 'water'; belly?: number; body?: 'tail' | 'und' | 'crawl'; /** S2: a startle clip (crawlClips.ts): Amano 'flip' (backward tail-flip), nerite 'pull' (into its shell) */ clip?: 'flip' | 'pull'; speedBL: number; clock: ClockSpec; turn: [number, number]; rest: [number, number]; tilt: number; moveTilt: number;
  places: [string, number, string][];
  mind: MindSpec;
  /** R244 */ gait: GaitName;
  /** R254: dorsal fold pose.dorsalFold = clamp(base + scale * what the fish is doing); default {base 0, scale 1} (a species the renderer folds by default keeps its own default under this) */ dorsalFold?: { base?: number; scale?: number };
  /** R244: startle sensitivity (the gait's, with the species file's overrides): radius share, chance multiplier, dart seconds, dart turn multiplier */
  startle: Gait['startle'];
}
type Raw = Partial<Omit<BhSpecies, 'mind' | 'startle'>> & { gait: GaitName; mind: MindSpec | (Omit<MindSpec, 'escape'> & { escape: Partial<MindSpec['escape']> & Pick<MindSpec['escape'], 'tags' | 'how'> }); startle?: Partial<Gait['startle']> };
function resolve(r: Raw): BhSpecies {
  const g = GAITS[r.gait], st = { ...g.startle, ...r.startle };
  const esc = { speed: st.dartSpeed, spread: st.spread, freeze: [4, 10] as [number, number], run: 4, ...r.mind.escape } as MindSpec['escape'];
  return { ...r, speedBL: r.speedBL ?? g.speedBL, clock: { ...g.clock, ...r.clock }, turn: r.turn ?? g.turn, startle: st, mind: { ...r.mind, escape: esc } } as unknown as BhSpecies;
}
export const BH_SPECIES: Record<string, BhSpecies> = Object.fromEntries(Object.entries(data).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [k, resolve(v as unknown as Raw)]));
export const bodyOf = (id: string | undefined): 'tail' | 'und' | 'crawl' | null => { const s = id ? BH_SPECIES[id] : undefined; return s ? s.body ?? 'tail' : null; };
/** Species that run on the new brain through roam.ts (tail swimmers and undulators). */
export const PILOTS = Object.keys(BH_SPECIES).filter(k => bodyOf(k) !== 'crawl');
export const CRAWLERS = Object.keys(BH_SPECIES).filter(k => bodyOf(k) === 'crawl');
