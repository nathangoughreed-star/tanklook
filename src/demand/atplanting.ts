// "At planting" price of a planted tank (lane PP1 unit 2, R232): the design is the grown-in layout; what a keeper buys on day one is
// less, because plants multiply. Per species: the share of the grown-in count to buy (src/data/plant-propagation.json, from
// research/plant-propagation-price.md), by the tank's feeding tier. Slow plants (anubias, crypts, buce, marimo, swords) keep ~all
// of their count; floaters, vallisneria, sagittaria and stems drop most. The set-up total stays the grown-in figure; this is shown beside it.
import data from '../data/plant-propagation.json';
import type { GrowFeed } from '../scene/types';

export interface PlantProp { buy: { low: number; co2: number }; weeks: { low: [number, number]; co2: [number, number] }; work: 'none' | 'trim' | 'divide'; conf: string }
export const PROP = data.plants as unknown as Record<string, PlantProp>;

/** Share of the grown-in count to buy at planting. 'ferts' sits midway between low-tech and CO2. A user override (0..1) wins. */
export function buyFraction(variant: string, feed: GrowFeed, override?: number): number | undefined {
  const p = PROP[variant];
  if (!p) return undefined;
  if (override !== undefined) return Math.min(1, Math.max(0, override));
  return feed === 'low' ? p.buy.low : feed === 'co2' ? p.buy.co2 : (p.buy.low + p.buy.co2) / 2;
}
/** Weeks for the planting to fill in to the design, [fast, slow]; 'ferts' is midway. */
export function fillWeeks(variant: string, feed: GrowFeed): [number, number] | undefined {
  const p = PROP[variant];
  if (!p) return undefined;
  const a = p.weeks.low, b = p.weeks.co2;
  return feed === 'low' ? a : feed === 'co2' ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}
/** How many retail units to buy at planting of `paidUnits` grown-in units: at least one when any are needed. */
export const unitsAtPlanting = (paidUnits: number, f: number) => paidUnits <= 0 ? 0 : Math.min(paidUnits, Math.max(1, Math.ceil(paidUnits * f - 1e-9)));

export interface AtPlantingRow { /** the user typed their own count */ own?: boolean; variant: string; label: string; grown: number; buy: number; saveUsd: number; weeks: [number, number]; work: PlantProp['work']; conf: string }
export interface AtPlanting {
  /** USD, mean, with the price level applied like the totals */
  setupUsd: number; grownUsd: number; savedUsd: number;
  /** the slowest plant that is cut back, and the slowest of all (weeks, upper bound) */
  weeksToFill: number; slowest?: { label: string; weeks: number };
  rows: AtPlantingRow[];
}
