// Demand rows from the tank's tech (lane TM step 3, 2026-10-19). A tank with `tech` gets its gear rows (filter, heater,
// skimmer, CO2, ferts, the filter cleaning minutes, an RO unit) from its chosen options, each sized to the tank by
// scene/tech.ts optionCost; a tank without `tech` keeps the engine's inferred rows untouched (old files do not move).
// Hooked from engine.ts with one line after the routine work rows, before the kit. Keys 'filter' and 'heater' stay, so a kit's price still covers them.
import dd from '../data/demand-defaults.json';
import { co2UnitsFor, coldSpecies, extraUnits, heatLoss, inferTech, optionCost, optionDef, returnInlineOf, rowsFor, techOf, tempEvidence, unitCosts, type TechSetup } from '../scene/tech';
import { operatingCheck, sharedRange } from '../scene/temprange';
import { getSpecies } from '../data/species';
import { filterByName, genericHeaterW, heaterForBundle, productName } from '../data/gearCatalog';
import { matchFilter, matchHeater, type FilterSpec } from './gear';
import { volume } from '../scene/physics';
import type { TankSetup } from '../scene/types';
import type { Contribution, Domain, Group, Range3 } from './types';

/** Engine rows the tech replaces. */
const REPLACED = new Set(['filter', 'heater', 'skimmer', 'co2', 'ferts', 'filterclean', 'rounit', 'refractometer', 'filter+', 'heater+']);
const CONSUMABLE = new Set(['ferts', 'co2', 'conditioner', 'dosing']);
const pos = (r: Range3) => r.hi > 0 || r.lo < 0;

export interface TechCtx {
  /** the engine's price-age widening */
  price: (r: Range3) => Range3;
  /** the user's skill multiplier for this tank's domain */
  riskMul: number;
  domain: Domain;
}
/** Replace the inferred gear rows with the chosen tech's rows (one per row with gear: setup, consumables, kWh, minutes, risk). */
export function techDemand(S: TankSetup, rows: Contribution[], c: TechCtx) {
  // a wet tank without `tech` keeps the engine's inferred rows; a dry tank always counts its lamps and misting, the inferred
  // ones too (Nathan 2026-10-26: the drawn gear is the priced gear, so dragging a lamp never changes the totals)
  if (S.water.on && !S.tech) return;
  for (let i = rows.length - 1; i >= 0; i--) if (REPLACED.has(rows[i].key)) rows.splice(i, 1);
  const t = techOf(S);
  for (const r of rowsFor(S)) {
    const opt = t.rows[r.id] ?? 'none', def = optionDef(r.id, opt), cost = optionCost(S, r.id, opt, { tech: t });
    // no heater: each stocked species the room leaves beyond its tolerable range counts as a compatibility warning (lane TM step 5),
    // but only where the shared temperature assessment is definitive (temprange.ts operatingCheck 'outside': a room the user entered).
    // An assumed room is a conditional concern on screen, so it adds no definite penalty here either (temp-tiers 2026-10-22).
    const ev = r.id === 'heater' ? tempEvidence({ ...S, tech: t }, false) : undefined;
    const cold = ev ? coldSpecies(S, t).filter(x => x.fit === 'out' && operatingCheck(sharedRange([getSpecies(x.id)!]), { ...ev, target: undefined }).state === 'outside').length * dd.risk.animalWarnPts.compat : 0;
    const risk = ((def?.risk ?? 0) + cold) * c.riskMul;
    if (!cost.parts.length && !risk) continue;
    let label = `${r.label}: ${def?.label ?? opt}`;
    // a heater built into the filter or in line on its return is the tank's heater: one line, no second price (lane IL1, Nathan 2026-11-16)
    if (r.id === 'heater') { const sp = heatLoss(S, t).units.filter(u => u.builtIn || u.inline), b = sp.find(u => u.builtIn), n = heatLoss(S, t).units.length; if (sp.length) label = `Heater: ${b ? `built into ${productName(b.builtIn!)}` : `in line on the canister return (${productName(sp[0].inline!)})`}${n > 1 ? ` + ${n - 1} more` : ''}`; }
    if (r.id === 'co2') { const ip = returnInlineOf(S, t).find(x => x.kind !== 'heater'); if (ip && opt === 'pressurized') label += `, in-line ${ip.kind === 'reactor' ? 'reactor' : 'diffuser'} (${productName(ip)})`; }
    // a charge the owner renews (baking-soda reactor, yeast bottle): say how often, so the cheap option's chore is on the row (GC1, R376)
    if (r.id === 'co2' && co2UnitsFor(S, opt, t) > 1) label += ` x${co2UnitsFor(S, opt, t)}`;
    if (r.id === 'co2' && def?.cap?.rechargeDays) label += `, fresh charge every ${def.cap.rechargeDays} days`;
    const group: Group = CONSUMABLE.has(r.id) && cost.setup.mode === 0 ? 'consumable' : 'gear';
    // heaters / filters added on top of a bundle's own: their setup is a row of its own ('heater+'), which a bundle's price does not cover
    let setup = cost.setup;
    if (r.id === 'heater' || r.id === 'filter') {
      const extra = extraUnits(t, r.id), each = extra.length ? unitCosts(S, r.id, { tech: t }) : [];
      const add = extra.reduce((a, i) => ({ lo: a.lo + each[i].setup.lo, mode: a.mode + each[i].setup.mode, hi: a.hi + each[i].setup.hi }), { lo: 0, mode: 0, hi: 0 });
      if (add.mode > 0) {
        setup = { lo: Math.max(0, setup.lo - add.lo), mode: Math.max(0, setup.mode - add.mode), hi: Math.max(0, setup.hi - add.hi) };
        rows.push({ key: `${r.id}+`, label: `${r.label}: added to the bundle's`, group: 'gear', risk: 0, domain: c.domain, setup: c.price(add) });
      }
    }
    rows.push({
      key: r.id, label, group, risk, domain: c.domain,
      ...(setup.mode > 0 ? { setup: c.price(setup) } : {}),
      ...(pos(cost.monthly) ? { upkeep: cost.monthly } : {}),
      ...(cost.kwhMo > 0 ? { kwhMo: cost.kwhMo } : {}),
      ...(pos(cost.minutes) ? { minutes: cost.minutes } : {}),
    });
  }
}

/** The tech of a tank started from a bundle (lane TG, 2026-10-19): the inferred rows, with the filter and heater the
 *  bundle ships with (matched to the nearest generic model), so the drawn gear and the gear rows are the bundle's own.
 *  The bundle's price still covers their setup (engine.ts: kit parts 'filter' / 'heater'). Undefined: nothing to set. */
export function kitTech(S: TankSetup, gear: { filter?: FilterSpec; heater?: { watts: number }; label?: string; includes?: string[] }): TechSetup | undefined {
  const heaterIn = !!gear.heater || !!gear.includes?.includes('heater');
  if (!S.water.on || (!gear.filter && !heaterIn)) return undefined;
  const t: TechSetup = { rows: { ...inferTech(S).rows } };
  // the exact product when the listing names a catalogued one (step 3: "AquaClear 20", "Tetra Whisper PF20"), else the nearest generic model
  const fp = gear.filter && filterByName(`${gear.filter.name ?? ''} ${gear.filter.rating ?? ''}`, gear.filter.kind, gear.filter.gal ?? volume(S.tank).gallons);
  const fm = !fp && gear.filter ? matchFilter({ ...gear.filter, gal: gear.filter.gal ?? volume(S.tank).gallons })?.model : undefined;
  // each one a unit flagged as the bundle's (Nathan 2026-10-20: its price is crossed out in the Tech menu; more can be added on top)
  if (fp) { t.rows.filter = fp.kind; t.filters = [{ kind: fp.kind, product: fp.id, kit: true }]; }
  else if (fm) { t.rows.filter = fm.kind; t.filters = [{ kind: fm.kind, model: fm.id, kit: true }]; }
  if (heaterIn) {
    // the brand's own heater (a Top Fin kit ships a Top Fin heater) at the listed watts, or at the size this tank needs
    t.rows.heater = 'one';
    const w = gear.heater?.watts ?? genericHeaterW(heatLoss(S, t).needW), hp = gear.label ? heaterForBundle(gear.label, w) : undefined;
    if (hp && (!gear.heater?.watts || hp.watts === gear.heater.watts)) t.heaters = [{ product: hp.id, kit: true }];
    else t.heaters = [{ w: gear.heater?.watts ? matchHeater(gear.heater.watts).watts : w, kit: true }];
  }
  return t;
}
