// GC1 (R376, Nathan 2026-12-13): which CO2 option to offer a planted freshwater tank. The options and what each can do are DATA (tech.json row 'co2', each option's `cap`:
// largest tank, highest plant demand served, recharge interval); this file only reads them. The pressurized system stays the answer for demanding plants and big tanks;
// the cheap kits (baking-soda + citric-acid reactor, cartridge) are offered only where they can do the job, and cost more attention (minutes, recharge) on the row. Pure.
import { TECH_ROWS, co2UnitsFor, unitsNeeded, optionCost, techOf, type TechOption } from './tech';
import { needOf, isCoralNeed, isLand, type PlantNeed } from './lightneeds';
import { volume } from './physics';
import type { TankSetup } from './types';

/** What the plants in the tank ask of CO2: helps (recommended), needed (required, not high light), needed-high (required, high light: reds, carpets). */
export type Co2Demand = 'none' | 'helps' | 'needed' | 'needed-high';
const RANK: Record<Co2Demand, number> = { none: 0, helps: 1, needed: 2, 'needed-high': 3 };

/** The tank's CO2 demand: the strongest of its plants' needs. */
export function co2DemandOf(S: TankSetup): Co2Demand {
  let d: Co2Demand = 'none';
  for (const it of S.items) {
    if (it.kind !== 'plant') continue;
    const n = needOf(it.variant);
    if (!n || isLand(n) || isCoralNeed(n)) continue;
    const p = n as PlantNeed, x: Co2Demand = p.co2 === 'required' ? (p.band === 'high' ? 'needed-high' : 'needed') : p.co2 === 'recommended' ? 'helps' : 'none';
    if (RANK[x] > RANK[d]) d = x;
  }
  return d;
}

export interface Co2Candidate {
  opt: string; label: string; /** how many side by side (baking-soda reactors / yeast bottles; 1 otherwise) */ units: number; setupUsd: number; monthlyUsd: number; minutesWk: number; rechargeDays?: number; maxGal?: number;
  /** false = shown as an alternative, never chosen on its own */
  autoPick: boolean;
}
/** Every CO2 option that can do the job on this tank (tank size within its limit, demand within what it serves), cheapest set-up first. */
export function co2Candidates(S: TankSetup, demand: Co2Demand): Co2Candidate[] {
  if (demand === 'none' || !S.water.on || S.water.salt) return [];
  const gal = volume(S.tank).gallons, row = TECH_ROWS.find(r => r.id === 'co2');
  const out: Co2Candidate[] = [];
  for (const o of (row?.options ?? []) as TechOption[]) {
    const c = o.cap;
    const maxUnits = c?.maxUnits ?? 1;
    if (!c || RANK[c.serves] < RANK[demand] || (c.maxGal !== undefined && unitsNeeded(gal, c.maxGal) > maxUnits)) continue;
    const units = c.maxGal ? Math.max(1, Math.min(maxUnits, unitsNeeded(gal, c.maxGal))) : 1, base = techOf(S), tech = { ...base, co2Units: units > 1 ? units : undefined };
    if (tech.co2Units === undefined) delete tech.co2Units;
    const cost = optionCost(S, 'co2', o.id, { tech }), u = co2UnitsFor(S, o.id, tech);
    out.push({ opt: o.id, label: o.label, units: o.id === 'bscit' || o.id === 'diy' ? u : 1, setupUsd: cost.setup.mode, monthlyUsd: cost.monthly.mode, minutesWk: cost.minutes.mode, ...(c.rechargeDays ? { rechargeDays: c.rechargeDays } : {}), ...(c.maxGal !== undefined ? { maxGal: c.maxGal * maxUnits } : {}), autoPick: c.autoPick !== false });
  }
  return out.sort((a, b) => a.setupUsd - b.setupUsd);
}
/** The cheapest adequate option, or null when none is (no demand, salt or dry tank). */
export const co2Pick = (S: TankSetup, demand: Co2Demand = co2DemandOf(S)): Co2Candidate | null => co2Candidates(S, demand).find(c => c.autoPick) ?? null;
/** "recharge weekly" / "recharge every 2 weeks": the chore, in the button's words (empty when the option has none). */
export const rechargeWords = (days?: number) => !days ? '' : days === 7 ? 'recharge weekly' : days % 7 === 0 ? `recharge every ${days / 7} weeks` : `recharge every ${days} days`;
/** The short name an option goes by on a button. */
export const CO2_SHORT: Record<string, string> = { bscit: 'baking-soda CO2 kit', diy: 'yeast CO2 bottle', cartridge: 'cartridge CO2 kit', pressurized: 'CO2 system' };
/** Months until the pressurized rig has cost less in total than this DIY setup (its extra set-up paid back by the lower monthly); null when the DIY one is never dearer. */
export const breakEvenMonths = (diy: { setupUsd: number; monthlyUsd: number }, rig: { setupUsd: number; monthlyUsd: number }): number | null =>
  diy.monthlyUsd > rig.monthlyUsd ? Math.max(0, Math.ceil((rig.setupUsd - diy.setupUsd) / (diy.monthlyUsd - rig.monthlyUsd))) : null;
