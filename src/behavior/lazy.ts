// R208: the behavior system (mind, sims, affordance map) is used only behind `?bh` / `?scene=bh1`, so none of it may load before the first tank. This is the one
// small static door to it: `bhLib()` starts the dynamic import on first use and returns the loaded modules, or null until they have arrived (callers keep the old
// behavior for those frames and ask again next frame).
import type { makeMixedSim } from './mixSim';
import type { makeCrawlerSim } from './crawlSim';
import type { buildAffordance } from './affordance';

export interface BhLib { makeMixedSim: typeof makeMixedSim; makeCrawlerSim: typeof makeCrawlerSim; buildAffordance: typeof buildAffordance; CRAWLERS: string[] }
let lib: BhLib | null = null, started = false;
export function bhLib(): BhLib | null {
  if (!lib && !started) {
    started = true;
    void Promise.all([import('./mixSim'), import('./crawlSim'), import('./affordance'), import('./species')]).then(([a, b, c, d]) => { lib = { makeMixedSim: a.makeMixedSim, makeCrawlerSim: b.makeCrawlerSim, buildAffordance: c.buildAffordance, CRAWLERS: d.CRAWLERS }; });
  }
  return lib;
}
