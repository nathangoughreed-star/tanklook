// B-20 steps 3-7 (R318, 2026-12-06): the OLD-shaped views of the unified trait table (data/plantTraits.ts), for the consumers that still read PlantNeed, minPar,
// plantDifficulty, PLANT_DEPTH and the nitrogen growth class. They are read only while the trait switch is on (`?traits`, see traitFit.ts); with it off every
// consumer keeps its old table, so live advice is unchanged until Nathan has read research/chatgpt/PE1-B20-plant-traits-comparison-2026-12-06.md.
// The mapping from table fields to the old words is one place, here, and each rule says what it does to today's value:
//   co2     needed -> 'required'; helps with a LARGE gain -> 'recommended'; anything else -> 'none'   (no page says any plant REQUIRES injected CO2: carpet and red stems drop required -> recommended)
//   ferts   liquid ferts needed -> 'required'; root tabs with a LARGE gain -> 'recommended'; else 'none'   (a small gain is not a need)
//   par     the thrive range (comfortable); minPar is the floor (below it the plant struggles)
//   band    thrive top <= 50 low, thrive bottom >= 45 high, else medium (a label for the guide's words; the numbers are `par`)
//   difficulty  table 1 easy / 2 medium / 3 hard -> 0 / 1 / 2     depth  inches in the table -> mm     growth  the table's class
import { PLANT_TRAITS } from '../data/plantTraits';
import { PLANT_DEPTH } from '../data/substrateTraits';
import { traitsOn } from './traitFit';
import type { Demand, FreshBand, PlantNeed } from './lightneeds';

const MM_PER_IN = 25.4;
const cache = new Map<string, PlantNeed>();

/** The PlantNeed a table row implies. `old` supplies what the table does not model (the `note` word: floater / succulent). undefined = no table row. */
export function traitNeed(variant: string, old?: PlantNeed): PlantNeed | undefined {
  const t = PLANT_TRAITS[variant]; if (!t) return undefined;
  const hit = cache.get(variant); if (hit) return hit;
  const th = t.light.thrive.v ?? [0, 400], co2 = t.co2.v, liquid = t.liquidFerts.v, root = t.root.v;
  const need = (): Demand => (co2?.need === 'needed' ? 'required' : co2?.need === 'helps' && co2.gain === 'large' ? 'recommended' : 'none');
  const ferts = (): Demand => (liquid === 'needed' ? 'required' : root?.need !== 'none' && root?.gain === 'large' ? 'recommended' : 'none');
  const band: FreshBand = th[1] <= 50 ? 'low' : th[0] >= 45 ? 'high' : 'medium';
  const n: PlantNeed = { band, co2: need(), ferts: ferts(), par: [th[0], th[1]], ...(old?.note ? { note: old.note } : t.growth.v === 'float' ? { note: 'floater' } : {}) };
  cache.set(variant, n); return n;
}
/** The floor PAR below which the plant struggles (the table's `floor`), or undefined with no row. */
export const traitMinPar = (variant: string): number | undefined => { const f = PLANT_TRAITS[variant]?.light.floor.v; return f === undefined || f === null ? undefined : f; };
/** Plant difficulty 0 easy / 1 medium / 2 hard from the table's sourced 1-3, or undefined with no row. */
export const traitDifficulty = (variant: string): 0 | 1 | 2 | undefined => { const d = PLANT_TRAITS[variant]?.difficulty.v; return d ? ((d - 1) as 0 | 1 | 2) : undefined; };
/** Rooting depth {min, rec} in mm: the table's [min, rec] inches. null = the table says it needs none; undefined = no row. */
export function traitDepth(variant: string): { min: number; rec: number } | null | undefined {
  const t = PLANT_TRAITS[variant]; if (!t) return undefined;
  const d = t.depthIn.v; return d ? { min: d[0] * MM_PER_IN, rec: d[1] * MM_PER_IN } : null;
}
/** The nitrogen growth class (slow / medium / fast / float) from the table, or undefined with no row. */
export const traitGrowth = (variant: string): 'slow' | 'medium' | 'fast' | 'float' | undefined => PLANT_TRAITS[variant]?.growth.v ?? undefined;

/** The rooting depth {min, rec} (mm) a consumer reads: the old PLANT_DEPTH (default), or with the trait switch on the table's depthIn (a table plant with no depth reads none). undefined = no depth need. */
export function depthOf(variant: string): { min: number; rec: number } | undefined {
  if (traitsOn()) { const d = traitDepth(variant); if (d !== undefined) return d ?? undefined; }
  return PLANT_DEPTH[variant];
}
