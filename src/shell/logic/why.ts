// SX1 (R152): "why does this tank read 87%?" - the per-species working behind each Habitat bar, in plain words. Pure and lazy: the drawer calls it
// only when a bar's "Who fills it?" is opened. Every number comes from the engine itself (stockingOf) - the share of the bar each species takes,
// in percentage points, and the same run with every animal at its grown length - never a second formula, so it cannot disagree with the bar.
import { stockingOf, MET_CLASS, type Stocking, type MetClass } from '../../scene/stocking';
import { grownSetup, horizonOf } from '../../scene/outgrows';
import { getSpecies } from '../../data/species';
import { fmtLenShort } from '../../units';
import type { TankSetup, Units } from '../../scene/types';

export type WhyKey = 'water' | 'floor' | 'filter';
export interface WhyRow { id: string; name: string; n: number; /** percentage points of the bar this species fills */ pts: number; /** the same at full grown size, when it differs by 2 points or more */ grownPts?: number; /** plain-words facts about this species' part */ notes: string[] }
export interface WhyData { rows: WhyRow[]; /** every species in the tank, so a species keeps one colour in every pie */ all: string[]; /** "In 14 months, when everything is grown, this reads 112%" */ grown?: string; /** what the percent is made of */ how: string }

const WASTE: Record<MetClass, string> = { messy: 'a messy eater (makes the most waste for its weight)', active: 'an active swimmer (above average waste)', normal: '', sedentary: 'sedentary (below average waste)', grazer: 'a grazer (low waste)', shrimp: 'tiny waste per animal', shell: 'a snail (very little waste)', applesnail: 'a big snail (low waste)', herp: 'a land animal (little reaches the water)', sessile: 'fixed in place (very little waste)' };

const part = (c: { space: number; floor: number; load: number }, key: WhyKey) => key === 'water' ? c.space : key === 'floor' ? c.floor : c.load;
const total = (r: Stocking, key: WhyKey) => key === 'water' ? r.waterPercent : key === 'floor' ? r.floorPercent : r.filtrationPercent;
/** Points of the bar each species fills: its share of the summed parts times the bar's percent. */
function pointsBy(r: Stocking, key: WhyKey): Map<string, number> {
  const sum = r.contributors.reduce((t, c) => t + part(c, key), 0), pct = total(r, key), m = new Map<string, number>();
  for (const c of r.contributors) m.set(c.id, sum > 0 && Number.isFinite(pct) ? part(c, key) / sum * pct : 0);
  return m;
}

export function whyOf(S: TankSetup, r: Stocking, key: WhyKey, units: Units, flags: (name: string) => string | undefined = () => undefined): WhyData {
  const now = pointsBy(r, key), months = Math.ceil(horizonOf(S.fish)), g = months > 0 ? stockingOf(grownSetup(S, months)) : undefined, grownPts = g ? pointsBy(g, key) : undefined;
  const rows: WhyRow[] = r.contributors.filter(c => part(c, key) > 0).map(c => {
    const sp = getSpecies(c.id), fish = S.fish.filter(f => f.species === c.id), avg = fish.length ? fish.reduce((t, f) => t + (f.tl ?? sp?.tl ?? 0), 0) / fish.length : 0;
    const notes: string[] = [];
    if (avg > 0) notes.push(`${c.n === 1 ? 'about' : 'each about'} ${fmtLenShort(avg, units)} long now${sp && sp.tl - avg > 12 ? `, ${fmtLenShort(sp.tl, units)} when grown` : ''}`);
    if (key !== 'filter' && Math.abs(c.spaceFactor - 1) >= 0.15) notes.push(`counted ${c.spaceFactor.toFixed(1)}x for ${key === 'floor' ? 'floor' : 'room'} (${c.spaceFactor > 1 ? 'needs more than its length alone says' : 'needs less than its length alone says'}: our fitted factor)`);
    if (key === 'filter' && WASTE[c.cls]) notes.push(WASTE[c.cls] + (c.cls === 'normal' ? '' : `: waste counted ${MET_CLASS[c.cls]}x (our judgment)`));
    const f = flags(c.name); if (f) notes.push(f);
    const p = now.get(c.id) ?? 0, gp = grownPts?.get(c.id);
    return { id: c.id, name: c.name, n: c.n, pts: p, ...(gp !== undefined && Math.abs(gp - p) >= 2 ? { grownPts: gp } : {}), notes };
  }).sort((a, b) => b.pts - a.pts);
  const tot = total(g ?? r, key), cur = total(r, key);
  const grown = g && Number.isFinite(tot) && Math.abs(tot - cur) >= 2 ? `When everything is full grown (about ${months} month${months === 1 ? '' : 's'}) this reads ${Math.round(tot)}%` : undefined;
  const how = key === 'water' ? 'Each animal takes room by its length and how much it swims; school members share. The bar is the sum over the room the water holds. Our fit, not AqAdvisor\'s.'
    : key === 'floor' ? 'Bottom dwellers take floor by their length; the bar is their floor over the tank\'s floor.'
    : 'Each animal makes waste by its weight and habits; the bar is that waste over what the filter and plants clear.';
  return { rows, all: r.contributors.map(c => c.id), how, ...(grown ? { grown } : {}) };
}
