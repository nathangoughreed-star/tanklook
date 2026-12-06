// B-12 (R314): a tank with a plant-eater or uprooter (data/plantEaters.ts) is planted only with what survives it: anubias and Java fern tied to the hardscape, and
// floating plants. Every other live aquatic plant the style drew is swapped for one of the two (up to MAX_TIED, set against the stones and wood as the starter finish
// does) or dropped. Land plants, corals, artificial plants and floaters are left alone. A salt or dry tank is untouched (no recorded eater there).
import { atRiskPlant, eatersOf } from '../data/plantEaters';
import { LIBRARY } from './items';
import type { TankSetup } from './types';

const MAX_TIED = 6, TIED = ['anubias', 'fern'] as const;
export function eaterSafe(S: TankSetup, species: Iterable<string>): void {
  if (!S.water.on || S.water.salt || !eatersOf(species).length || !S.items.some(i => i.kind === 'plant' && atRiskPlant(i.variant))) return;
  const hard = S.items.filter(i => i.kind === 'stone' || i.kind === 'wood');
  let n = 0;
  S.items = S.items.flatMap(it => {
    if (it.kind !== 'plant' || !atRiskPlant(it.variant)) return [it];
    if (n >= MAX_TIED) return [];
    const v = TIED[n % 2], to = LIBRARY[v], at = hard.length ? hard[n % hard.length] : undefined, side = n % 2 ? 1 : -1, k = Math.floor(n / Math.max(1, hard.length)); n++;
    const { spread: _s, stems: _t, dens: _d, ...rest } = it;
    return [{ ...rest, variant: v, size: Math.min(to.max, Math.max(to.min, to.size)), ...(at ? { x: at.x + side * (25 + 30 * k), depth: Math.min(at.depth + 30, S.tank.D / 2) } : {}) }];
  });
}
