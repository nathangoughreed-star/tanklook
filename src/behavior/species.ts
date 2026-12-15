// R208 BH: the species files (species.json) with their types. `body` picks the sim: 'tail' (tailSim.ts, the default), 'und' (undSim.ts, kuhli),
// 'crawl' (crawlSim.ts, the bristlenose: it runs through render/cling.ts, not roam).
// R244: `gait` (gait.ts) gives clock, turn, speedBL and the startle numbers as defaults; anything the species file writes itself wins.
import type { ClockSpec } from './clock';
import data from './species.json';
import { GAITS, type Gait, type GaitName } from './gait';
import type { MindSpec } from './mind';
import type { SpeedSpec } from './speed';

export interface BhSpecies {
  zone: 'bottom' | 'water'; belly?: number; body?: 'tail' | 'und' | 'crawl'; /** S2: a startle clip (crawlClips.ts): Amano 'flip' (backward tail-flip), nerite 'pull' (into its shell) */ clip?: 'flip' | 'pull'; speedBL: number; clock: ClockSpec; turn: [number, number]; rest: [number, number]; tilt: number; moveTilt: number;
  places: [string, number, string][];
  mind: MindSpec;
  /** R244 */ gait: GaitName;
  /** R257: fin flutter scale (median fins, caudal, pectoral) and pelvic streamer scale, default 1; the renderer multiplies them in (pose.finAmp / pose.pelvicAmp) */ finAmp?: number; pelvicAmp?: number;
  /** R255: BL/s at 60 mm by activity (speed.ts): the gait's with the species file's overrides; max = speedBL x dart multiple unless written */
  speed: SpeedSpec;
  /** R244: startle sensitivity (the gait's, with the species file's overrides): radius share, chance multiplier, dart seconds, dart turn multiplier */
  startle: Gait['startle'];
}
type Raw = Partial<Omit<BhSpecies, 'mind' | 'startle'>> & { gait: GaitName; mind: MindSpec | (Omit<MindSpec, 'escape'> & { escape: Partial<MindSpec['escape']> & Pick<MindSpec['escape'], 'tags' | 'how'> }); startle?: Partial<Gait['startle']>; speed?: Partial<SpeedSpec> };
function resolve(r: Raw): BhSpecies {
  const g = GAITS[r.gait], st = { ...g.startle, ...r.startle };
  const esc = { speed: st.dartSpeed, spread: st.spread, freeze: [4, 10] as [number, number], run: 4, ...r.mind.escape } as MindSpec['escape'];
  const sb = r.speedBL ?? g.speedBL, speed = { ...g.speed, max: sb * esc.speed, ...r.speed } as SpeedSpec;
  return { ...r, speed, speedBL: sb, clock: { ...g.clock, ...r.clock }, turn: r.turn ?? g.turn, startle: st, mind: { ...r.mind, escape: esc } } as unknown as BhSpecies;
}
export const BH_SPECIES: Record<string, BhSpecies> = Object.fromEntries(Object.entries(data).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [k, resolve(v as unknown as Raw)]));
/** RV3 (R379, Nathan: panda cory "scoot is good, but they are a bit too active in general"): `?bhsp=pandacory` (the review link) rests the cory more and picks explore / follow less; the scoot (clock, speed, escape) is untouched. Only this flag changes it, so every other path keeps species.json as is.
 *  Measured 5 seeds x 300 s in the bh1 tank (test/rv3Measure.test.ts): fraction of time moving above 0.5 BL/s 0.257 -> 0.179, mean speed 0.59 -> 0.43 BL/s. Estimated parameters. */
export const CORY_CALM = { rest: [8, 30] as [number, number], w: { rest: 2.6, forage: 1.1, explore: 0.4, follow: 0.9 } };
export const calmCory = (sp: BhSpecies | undefined) => { if (sp) { (sp as unknown as { rest: [number, number] }).rest = CORY_CALM.rest; Object.assign(sp.mind.w, CORY_CALM.w); } };
if (typeof location !== 'undefined' && (new URLSearchParams(location.search).get('bhsp') ?? '').split(',').includes('pandacory')) calmCory(BH_SPECIES.pandacory);
export const bodyOf = (id: string | undefined): 'tail' | 'und' | 'crawl' | null => { const s = id ? BH_SPECIES[id] : undefined; return s ? s.body ?? 'tail' : null; };
/** Species that run on the new brain through roam.ts (tail swimmers and undulators). */
export const PILOTS = Object.keys(BH_SPECIES).filter(k => bodyOf(k) !== 'crawl');
export const CRAWLERS = Object.keys(BH_SPECIES).filter(k => bodyOf(k) === 'crawl');
