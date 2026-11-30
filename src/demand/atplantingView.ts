// "Show at planting" (lane PP1 unit 3, R232): the same tank as it looks on planting day, drawn from a COPY (the design stays the
// grown-in build). Each plant kind keeps buy/grown of its placements, spread evenly through the layout (the counts are the ones the
// Cost drawer prices, the user's own included); the survivors start small (a fast grower comes as small cuttings or pots; a slow
// one is bought at close to its full size, so it keeps its design size).
import { demandOf } from './engine';
import { defaultProfile } from './index';
import { speedOf } from '../scene/growtime';
import { growthNow } from '../scene/growtime';
import type { TankSetup } from '../scene/types';

/** Growth (0..1 of the species' size range) a bought fast or medium plant starts at. */
export const START_GROWTH = 0.15;

export interface AtPlantingView { setup: TankSetup; kept: number; of: number }
export function atPlantingSetup(S: TankSetup, now?: number): AtPlantingView {
  const A = demandOf(S, defaultProfile(), now ? { now } : {}).atPlanting, out = structuredClone(S);
  const frac = new Map((A?.rows ?? []).map(r => [r.variant, r.grown > 0 ? r.buy / r.grown : 1]));
  const byKind = new Map<string, number[]>();
  out.items.forEach((it, i) => { if (it.kind === 'plant' && frac.has(it.variant)) { const l = byKind.get(it.variant) ?? []; l.push(i); byKind.set(it.variant, l); } });
  const drop = new Set<number>();
  for (const [v, idx] of byKind) {
    const f = frac.get(v)!, keep = Math.min(idx.length, Math.max(f > 0 ? 1 : 0, Math.round(idx.length * f))), stay = new Set<number>();
    for (let k = 0; k < keep; k++) stay.add(idx[Math.floor(((k + 0.5) * idx.length) / keep)]);
    for (const i of idx) if (!stay.has(i)) drop.add(i);
  }
  let of = 0;
  for (const idx of byKind.values()) of += idx.length;
  out.items = out.items.filter((_, i) => !drop.has(i));
  for (const it of out.items) if (it.kind === 'plant' && frac.has(it.variant)) {
    const design = growthNow(it);
    it.growth = speedOf(it.variant) === 'slow' ? design : Math.min(design, START_GROWTH);
    delete it.planted; delete it.brood;
  }
  return { setup: out, kept: of - drop.size, of };
}
