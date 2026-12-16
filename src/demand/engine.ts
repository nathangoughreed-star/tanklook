// The demand engine (lane KK phase 1): what the current tank asks of its keeper, derived from the scene, not from new fields.
// demandOf(setup, profile) -> per-item contributions + means + the 0-10 risk score. One expected value per bar; limits: cost.ts.
import { isFloat } from '../art/plants';
import { capableCredit } from '../scene/equipCredit';
import { CARE } from '../data/care';
import { getSpecies, type Species } from '../data/species';
import factorsJson from '../data/factors.json';
import dj from '../data/demand-defaults.json';
import { groupShort, hasCorals, whyAnimal } from '../scene/animalfit';
import { grazerShort } from '../data/grazers';
import { itemLights } from '../scene/lightcheck';
import { traitsOn } from '../scene/traitFit';
import { traitDifficulty } from '../scene/traitNeeds';
import { needOf, isCoralNeed, isLand, parRange, type PlantNeed } from '../scene/lightneeds';
import { wattsOf } from '../scene/lightout';
import { lightProduct, listedPrice } from '../data/gearCatalog';
import { standOf, standLabel } from '../data/stands';
import { hoodOf, withHoodLight, NO_HOOD_NOTE } from '../data/hoods';
import { lidOf } from '../data/lids';
import { growRate } from '../scene/growtime';
import { LIBRARY } from '../scene/items';
import { outcomeOf, waterTempF } from '../scene/plantfit';
import { volume } from '../scene/physics';
import { minFit } from '../scene/tankMin';
import { tankSaleFor } from '../data/tanks';
import { groundVolume, pieceKg } from '../scene/setupsheet';
import type { TankSetup } from '../scene/types';
import { brandUsdPerL } from '../data/substrateBrands';
import { add3, mean3, r3, scale3, widen3 } from './range';
import { buyFraction, fillWeeks, PROP, unitsAtPlanting, type AtPlantingRow } from './atplanting';
import { interp, price as rowPrice, priceRow, tankRowPrice } from './prices';
import { filterModelPrice } from './pricecurves';
import { genericHeaterName, genericLightName, genericModelFilterName } from '../scene/genericName';
import { defaultFilter, defaultHeater, filterName, matchFilter, matchHeater, type FilterSpec } from './gear';
import { techDemand } from './tech';
import { choreDays } from './rhythm';
import { isLivePlantPatch, PATCH_PLANTS } from '../scene/nitrogen';
import { waterChangeFraction } from '../scene/stocking';
import { filterNeeded, heaterNeeded, optionCost, sumpLitres, techOf } from '../scene/tech';
import { withNeedGear } from './needs';
import { TERRARIUM_STAND_ROW, terrariumPrice, terrariumStandK } from '../scene/drygear';
import type { Contribution, Demand, Domain, Group, Range3, Rangeish, UserProfile } from './types';

export const FACTORS = factorsJson;
export const DEFAULTS = dj;

export interface DemandOpts {
  /** The tank's own price (lane KA / KB data via a lookup); absent = the $/gallon rule of thumb in demand-defaults.json. */
  tankPrice?: (S: TankSetup, gallons: number) => Rangeish | undefined;
  /** A kit the user starts from: its listed price replaces the separate tank, stand, lid, light, filter and heater prices
   *  (their power use stays). Prices come from src/data/kits.ts (lane KB); a kit without a price falls back to the parts. */
  kit?: { id: string; priceUsd: number; asOf: string; /** which parts the price covers; default all six (a tank+stand deal says ['tank','stand']) */ includes?: string[]; /** row label, default `Kit (id)` */ label?: string; /** the real filter and heater the kit or deal ships with; matched to the nearest generic model (gear.ts) for power and row name */ filter?: FilterSpec; heater?: { watts: number } };
  /** A product on sale the user picked for a gear row (lane GD, demand/gearDeals.ts): row key -> its price, which replaces the
   *  row's typical price (power use stays). A kit covering the same part still wins. */
  parts?: Record<string, { usd: number; asOf: string; label: string }>;
  /** A plant pack the user bought (lane BS, demand/plantBundles.ts): the first `covers[variant]` plants of each variant it contains carry no set-up price of their own; one `bundle:<id>` row (price + shipping) stands in. Covers nothing in this tank = no row. */
  plantBundle?: { id: string; priceUsd: number; asOf: string; label: string; covers: Record<string, number> };
  /** For the price-age widening; default now. */
  now?: number;
}

/** Plant difficulty 0 easy / 1 medium / 2 hard, DERIVED from NEEDS (no hand labels): epiphytes and floaters are easy; band and CO2 add up. */
const EPIPHYTE = new Set(['anubias', 'moss', 'fern', 'buce']);
export function plantDifficulty(variant: string): 0 | 1 | 2 {
  if (traitsOn()) { const d = traitDifficulty(variant); if (d !== undefined) return d; } // B-20: the table's sourced difficulty
  const n = needOf(variant);
  if (!n || isLand(n) || isCoralNeed(n)) return 0;
  if (isFloat(variant) || EPIPHYTE.has(variant)) return 0;
  const p = n as PlantNeed;
  const s = { low: 0, medium: 1, high: 2 }[p.band] + { none: 0, recommended: 1, required: 2 }[p.co2];
  return s >= 3 ? 2 : s >= 1 ? 1 : 0;
}

export const skillMul = (P: UserProfile, d: Domain) => FACTORS.fundamentalsShare * FACTORS.skillRiskMultiplier[P.skill.fundamentals] + (1 - FACTORS.fundamentalsShare) * FACTORS.skillRiskMultiplier[P.skill[d]];

const RISK_REPEAT = 0.5;
const ageWiden = (asOf: string, now: number) => Math.min(FACTORS.priceAgeMax, 1 + FACTORS.priceAgePerMonth * Math.max(0, (now - Date.parse(asOf)) / (30.44 * 864e5)));
/** The expected set-up dollars of a demand row: its mean times the price level, except the user's own figure (lane PR1) and a bundle's advertised price (R389), which are exact. */
export const setupOf = (c: Contribution, pl = mean3(FACTORS.priceLevel)) => c.setup ? mean3(c.setup) * (c.yours || c.exact ? 1 : pl) : 0;
const pick = (r: Range3): Range3 => ({ lo: r.lo, mode: r.mode, hi: r.hi });
/** A plant's care need met at a comfortable light, so only the CO2 / dosing mismatch can make it struggle. */
const comfortPar = (n: PlantNeed) => { const [lo, hi] = parRange(n); return Math.min(hi, lo * 1.2 + 5); };

/** Identical rows (same key) become one row with n: keeps the driver list short and the Monte Carlo cheap. */
function fold(items: Contribution[]): Contribution[] {
  const m = new Map<string, Contribution>(), out: Contribution[] = [];
  for (const c of items) {
    const g = m.get(c.key);
    if (!g) { const k = { ...c, n: c.n ?? 1 }; m.set(c.key, k); out.push(k); continue; }
    g.n! += c.n ?? 1; g.risk = Math.max(g.risk, c.risk);
    for (const f of ['setup', 'upkeep', 'minutes'] as const) if (c[f]) g[f] = g[f] ? add3(g[f]!, c[f]!) : c[f];
    if (c.kwhMo) g.kwhMo = (g.kwhMo ?? 0) + c.kwhMo;
  }
  // many of one kind are not many times the risk: the worst one counts in full, each further doubling adds half again
  for (const c of out) if (c.n! > 1) c.risk *= 1 + RISK_REPEAT * Math.log(c.n!);
  return out;
}

/** Expected electricity rate, USD per kWh: the user's own, else the US mean. */
export const kwhRate = (P: Pick<UserProfile, 'kwhUsd'>) => P.kwhUsd ?? mean3(FACTORS.kwhUsd);

/** A basic LED bar, $ per inch of tank length (ESTIMATE, Nathan 2026-11-26 "probably like $30" for a 48 in kit light): the cheapest
 *  catalogued bars, AQUANEAT 12 in $7.99 and 18-24 in $14.88 (Amazon, 2026-10-20), are about $0.65-0.83 an inch; the range runs to
 *  $1.00 an inch for a store brand (Top Fin LED strip 48 in, $89.99 list at PetSmart 2026-11-26, is the high outlier, not used). */
export const BASIC_LED_USD_PER_IN = { lo: 0.5, mode: 0.7, hi: 1.0 };
export function demandOf(S: TankSetup, P: UserProfile, opts: DemandOpts = {}): Demand {
  const hood = S.lid === 'hood' ? hoodOf(S) : undefined, hoodsLight = !!hood && !S.light.product;
  if (hood) S = withHoodLight(S); // HD1: a hood brings its own light (type and watts) into the light model
  S = capableCredit(S); // lane DX3: owned light / heater / filter is $0 only when it meets the requirement
  if (S.stockFirst && !opts.kit) S = withNeedGear(S); // lane GV2: a tank started from its animals is priced for what they and its plants need (basic light, feed)
  const wid = ageWiden(DEFAULTS.asOf, opts.now ?? Date.now());
  const wet = S.water.on, salt = !!S.water.salt && wet, vol = volume(S.tank), gal = vol.gallons, litres = vol.litres;
  const animals = S.fish.map(f => ({ f, sp: getSpecies(f.species) })).filter((a): a is { f: typeof a.f; sp: Species } => !!a.sp);
  const plants = S.items.filter(i => i.kind === 'plant' || i.kind === 'coral');
  const domain: Domain = !wet ? 'terrarium' : salt ? 'salt' : animals.length ? 'fish' : 'planted';
  const domOf = (kind: 'animal' | 'plant'): Domain => !wet ? 'terrarium' : salt ? 'salt' : kind === 'animal' ? 'fish' : 'planted';
  const sMul = salt ? FACTORS.saltMultiplier : { setup: 1, upkeep: 1, minutes: 1 };
  const rows: Contribution[] = [], warnings: string[] = [];
  const add = (key: string, label: string, group: Group, c: Partial<Contribution> = {}) => rows.push({ key, label, group, risk: 0, ...c });
  const price = (r: Range3) => widen3(r, wid); // price-age widening; the price level's mean is applied in the totals
  const G = DEFAULTS.gear;

  // ---- tank, stand, lid, substrate, gear
  const own = S.customTank?.priceUsd; // P9: a custom tank's own figure (quote / DIY cost) beats every estimate and sale
  const tank = own ?? opts.tankPrice?.(S, gal) ?? (wet ? undefined : terrariumPrice(S.tank)), band = G.tank.find(b => gal <= b.maxGal) ?? G.tank[G.tank.length - 1];
  const catTank = tankRowPrice(gal);
  const tankTypical = tank !== undefined ? r3(tank)! : catTank ?? scale3(pick(band.perGal), gal);
  // a bare tank of this size on sale right now (read from a retailer page) is what buying the parts would cost
  const tSale = tank === undefined && wet ? tankSaleFor(gal, S.tank.shape ?? 'rect', opts.now ?? Date.now(), undefined, undefined, S.tank) : undefined;
  if (tSale && tSale.usd < tankTypical.mode) add('tank', `Tank (${Math.round(gal)} gal; on sale at ${tSale.retailer} $${Math.round(tSale.usd)}, was $${Math.round(tSale.regularUsd)}${tSale.saleEnds ? ', ends ' + tSale.saleEnds : ''})`, 'tank', { setup: price({ lo: tSale.usd * 0.97, mode: tSale.usd, hi: Math.min(tankTypical.mode, tSale.usd * 1.15) }) });
  else if (own !== undefined) add('tank', `Tank (${Math.round(gal)} gal; your figure)`, 'tank', { setup: r3(own)!, yours: true }); // P9: the user's own price, exact (not widened by price age, not scaled by the price level)
  else add('tank', `Tank (${Math.round(gal)} gal)`, 'tank', { setup: price(tankTypical) });
  const stand = interp('gear:stand-', [20, 55], gal);
  // only a stand the owner added counts (Nathan 2026-10-26: an undecided stand is not in the price)
  const tStand = !wet ? rowPrice(TERRARIUM_STAND_ROW) : undefined; // a terrarium: its own reptile-stand row, by footprint (S240b)
  // a table is furniture the user already owns (Nathan 2026-10-28): only a cabinet, frame or custom stand is priced
  const sProd = wet && S.stand.show ? standOf(S) : undefined; // SP1: a real product that fits this tank, else the generic by-gallons estimate below
  if (sProd) add('stand', `Stand: ${standLabel(sProd)}`, 'gear', { setup: price({ lo: sProd.priceUsd * 0.9, mode: sProd.priceUsd, hi: sProd.priceUsd * 1.1 }) });
  else if (S.stand.show && S.stand.style !== 'table') add('stand', tStand ? 'Stand (terrarium)' : 'Stand' + (wet && S.stand.style !== 'custom' ? ' (typical, estimate)' : ''), 'gear', { setup: price(tStand ? scale3(tStand, terrariumStandK(S.tank)) : stand ? scale3(stand, gal > 55 ? Math.pow(gal / 55, 0.8) : 1) : add3(pick(G.stand.base), scale3(pick(G.stand.perGal), gal))) });
  // HD1: a hood is one product with its light built in; no product for this tank = priced as the glass lid (the scene keeps its hood; the user is told)
  const ownLid = !!S.bundleLid && !S.hoodProduct && !S.lidProduct, noHood = S.lid === 'hood' && !hood && !ownLid, lidKind = noHood ? 'glass' : S.lid;
  if (noHood && !opts.kit) warnings.push(NO_HOOD_NOTE); // a kit's own hood is the kit's (its price replaces these rows), so no note for a bundle
  const lidRow = lidKind === 'open' ? undefined : rowPrice(`gear:lid-${lidKind === 'glass' ? 'glass' : lidKind === 'mesh' ? 'mesh' : 'hood'}`), lidK = Math.min(2.5, Math.max(0.6, Math.sqrt(gal / 25)));
  const lid = (G.lid as Record<string, Rangeish>)[lidKind];
  const lidProd = lidKind === 'glass' || lidKind === 'mesh' ? lidOf({ tank: S.tank, lid: lidKind, lidProduct: S.lidProduct, bundleLid: S.bundleLid }) : undefined; // TL1: a real glass lid / mesh top sold for this size
  if (hood) { // one line: the hood with its light; its watts are the light's power draw (no separate light row below unless a light was chosen as well)
    const hp = hood.priceUsd;
    add('lid', `Hood with light: ${hood.brand} ${hood.model} (${hood.light.type === 'led' ? 'LED' : hood.light.tech}, ${hood.light.watts} W)`, 'gear', { setup: price({ lo: hp * 0.9, mode: hp, hi: hp * 1.1 }), ...(hoodsLight ? { kwhMo: hood.light.watts * G.lightHoursPerDay * 30 / 1000 } : {}) });
  }
  else if (lidProd) add('lid', `Lid: ${lidProd.brand} ${lidProd.model}`, 'gear', { setup: price({ lo: lidProd.priceUsd * 0.9, mode: lidProd.priceUsd, hi: lidProd.priceUsd * 1.1 }) });
  else if (lidRow && ownLid) add('lid', `${S.lid === 'hood' ? 'Hood' : 'Lid'} that comes with the bundle (${S.bundleLid})`, 'gear', { setup: price(scale3(lidRow, lidK)) });
  else if (lidRow) add('lid', noHood ? 'Lid (glass: no hood sold for this size)' : `Lid (${S.lid})`, 'gear', { setup: price(scale3(lidRow, lidK)) });
  else if (lid && r3(lid)!.mode > 0) add('lid', `Lid (${lidKind})`, 'gear', { setup: price(r3(lid)!) });
  const gv = S.substrate.show ? groundVolume(S, 24).litres : 0;
  const bp = S.substrate.show ? brandUsdPerL(S.substrate.type, S.substrate.priceLb) : null; // SB1: a chosen product is priced from its own page (or the user's price), not the generic range
  if (gv > 0) add('substrate', bp ? `Substrate: ${bp.name}` : 'Substrate', 'gear', { setup: price(scale3(bp ? { lo: bp.usd * (bp.own ? 1 : 0.85), mode: bp.usd, hi: bp.usd * (bp.own ? 1 : 1.2) } : pick(G.substrateUsdPerL), gv * 1.1)) });
  const watts = wattsOf(S);
  if (watts > 0 && !(hood && hoodsLight)) {
    const inch = S.tank.L / 25.4, rowL = salt ? rowPrice('gear:led-reef-24') && scale3(rowPrice('gear:led-reef-24')!, Math.max(0.6, inch / 24)) : interp('gear:led-planted-', [24, 48], inch);
    // a catalogued product (Tech > Lighting) costs its own listed price (one retailer, one day: +-10 %), as heaters and filters do
    const lprod = lightProduct(S.light.product), listed = listedPrice(lprod);
    // a bundle's own light with no price of its own (sold only in the kit): a basic LED bar's price for this length, not a planted light's
    const basic = !listed && S.light.bundled != null && S.light.watts === S.light.bundled;
    const lp = listed ? { lo: listed * 0.9, mode: listed, hi: listed * 1.1 } : basic ? scale3(BASIC_LED_USD_PER_IN, inch) : rowL ? scale3(rowL, !salt && inch > 48 ? inch / 48 : !salt && inch < 24 ? Math.max(0.3, inch / 24) : 1) : scale3(pick(G.lightUsdPerW), watts * sMul.setup);
    add('light', listed && lprod ? `Light: ${lprod.brand} ${lprod.model}` : basic ? `Light (${Math.round(watts)} W, priced as a basic LED bar)` : genericLightName(S), 'gear', { ...(S.light.owned ? {} : { setup: price(lp) }), kwhMo: watts * G.lightHoursPerDay * 30 / 1000 }); // an owned light (lane GM6; $0 only when capable, see capableCredit above) costs no set-up: its line reads $0 "you have" (costlines.ts)
  }
  // a tank started from its animals (path 1) has no filter or heater until the owner adds one (Nathan 2026-10-26: not in the price either)
  const bare = !!S.stockFirst && !opts.kit;
  // a bare tank pick (tech.ts bareTech, lane ST3) set the filter and conditioner rows to 'none': nothing is priced for them until the owner adds gear
  const bareRows = !!S.tech && !opts.kit && S.tech.rows.filter === 'none' && !S.tech.filters?.length;
  const noFilter = (bare && !filterNeeded(S)) || bareRows, noHeater = bare && !heaterNeeded(S).length; // lane GV2: only the gear a species needs
  if (wet) {
    if (!noFilter) {
      const fm = (opts.kit?.filter && matchFilter({ ...opts.kit.filter, gal })?.model) || defaultFilter(gal);
      add('filter', opts.kit?.filter ? `Filter (${filterName(fm)})` : genericModelFilterName(fm, gal), 'gear', { setup: price(scale3(filterModelPrice(fm) ?? add3(pick(G.filter.base), scale3(pick(G.filter.perGal), gal)), sMul.setup)), upkeep: scale3(pick(G.filter.upkeepUsdMo), sMul.upkeep), kwhMo: fm.watts * 24 * 30 / 1000 });
    }
    if (!noHeater) {
      const hm = opts.kit?.heater ? matchHeater(opts.kit.heater.watts) : defaultHeater(gal, G.heater.wattsPerGal);
      add('heater', opts.kit?.heater ? `Heater (${hm.label})` : genericHeaterName(hm.watts), 'gear', { setup: price(scale3(rowPrice(hm.priceKey) ?? add3(pick(G.heater.base), scale3(pick(G.heater.perGal), gal)), sMul.setup)), kwhMo: (opts.kit?.heater?.watts ?? hm.watts) * 24 * 30 * G.heater.duty / 1000 });
    }
    if (salt) {
      // QA24: the same inferred skimmer (hang-on, or in-sump with a sump) priced by the ONE sized path techDemand uses once the gear is written down (scene/tech.ts optionCost),
      // not the flat in-sump row; the flat row stays only as the fallback when the option has no priced part
      const so = techOf(S).rows.skimmer ?? 'hob', sc = optionCost(S, 'skimmer', so);
      if (sc.setup.mode > 0) add('skimmer', 'Protein skimmer', 'gear', { setup: price(sc.setup), upkeep: sc.monthly.hi > 0 ? sc.monthly : pick(G.skimmer.upkeepUsdMo) });
      else add('skimmer', 'Protein skimmer', 'gear', { setup: price(rowPrice('gear:skimmer') ?? pick(G.skimmer.setup)), upkeep: pick(G.skimmer.upkeepUsdMo) });
    }
    if (plants.some(p => needOf(p.variant) && !isLand(needOf(p.variant)))) {
      if (S.grow.feed === 'co2') add('co2', 'CO2 injection', 'gear', { setup: price(rowPrice('gear:co2-kit') ?? pick(G.co2.setup)), upkeep: rowPrice('gear:co2-refill') ? scale3(rowPrice('gear:co2-refill')!, 1 / 3) : pick(G.co2.upkeepUsdMo), minutes: r3(G.co2.minPerWeek) });
      if (S.grow.feed !== 'low') add('ferts', 'Fertilizer', 'consumable', { upkeep: rowPrice('gear:ferts') ?? pick(G.ferts.upkeepUsdMo), minutes: r3(G.ferts.minPerWeek) });
    }
  }

  // ---- hardscape
  for (const it of S.items) {
    if (it.kind === 'plant' || it.kind === 'coral') continue;
    const h = (DEFAULTS.hardscape as unknown as Record<string, { setup: Range3 }>)[it.variant === 'liverock' ? 'liverock' : it.kind], row = rowPrice(`hard:${it.variant}`), perLb = priceRow(`hard:${it.variant}`)?.unit.startsWith('per lb');
    const label = LIBRARY[it.variant]?.label ?? it.variant;
    if (row) add(`hard:${it.variant}`, label, 'hardscape', { setup: price(scale3(row, perLb ? pieceKg(it) * 2.2046 : Math.pow(it.size / (LIBRARY[it.variant]?.size ?? 150), 1.5))) });
    else if (h) add(`hard:${it.variant}`, label, 'hardscape', { setup: price(scale3(pick(h.setup), Math.pow(it.size / 150, 1.5))) });
  }

  // ---- plants and corals
  const lights = watts > 0 ? itemLights(S) : null;
  const pdom = domOf('plant'), left = { ...(opts.plantBundle?.covers ?? {}) };
  let packed = 0;
  const bought: Record<string, number> = {};
  const paid: Record<string, { units: number; unit?: Range3; label: string }> = {}; // PP1: paid retail units per kind and what one costs // placements paid for so far, per kind: one retail unit covers several (portionsPerUnit)
  for (const it of plants) {
    const n = needOf(it.variant), label = LIBRARY[it.variant]?.label ?? it.variant, diff = plantDifficulty(it.variant);
    const cls = !wet || (n && isLand(n)) ? 'land' : n && isCoralNeed(n) ? `coral-${n.band}` : (n as PlantNeed | undefined)?.note === 'succulent' ? 'succulent' : (['easy', 'medium', 'hard'] as const)[diff];
    const unit = (DEFAULTS.plants as unknown as Record<string, { setup: Range3 }>)[cls];
    // risk: difficulty, plus a struggle (the light's verdict when set, else only the care mismatch: CO2 / dosing)
    const out = n && !isLand(n) && !isFloat(it.variant) ? lights?.get(it.id)?.outcome ?? outcomeOf(it.variant, comfortPar(n as PlantNeed), S.grow.feed, waterTempF(S)) : null;
    const struggle = out && out.state === 'struggle' ? Math.max(out.severity, DEFAULTS.risk.struggleMinPts) : 0;
    if (out && out.state === 'struggle') { const w = `${label}: ${out.short}`; if (!warnings.includes(w)) warnings.push(w); }
    const raw = (n && !isLand(n) ? DEFAULTS.risk.plantDifficulty[diff] : 0) + struggle;
    const inPack = (left[it.variant] ?? 0) > 0 && !!n && !isLand(n);
    if (inPack) { left[it.variant]--; packed++; }
    const ppu = (DEFAULTS.plants.portionsPerUnit as Record<string, number>)[it.variant] ?? 1, newUnit = !inPack && (bought[it.variant] = (bought[it.variant] ?? 0) + 1) % ppu === 1 % ppu;
    const setupR = inPack || !newUnit ? undefined : rowPrice(`plant:${it.variant}`) ? price(rowPrice(`plant:${it.variant}`)!) : unit ? price(pick(unit.setup)) : undefined;
    if (setupR && wet && !salt && n && !isLand(n) && !isCoralNeed(n)) { const q = paid[it.variant] ??= { units: 0, label }; q.units++; q.unit = setupR; }
    add(`plant:${it.variant}`, label, 'plant', {
      setup: setupR, livestock: true, domain: pdom,
      minutes: r3(DEFAULTS.plants.minPerWeekEach * Math.pow(plants.filter(q => q.variant === it.variant).length, -DEFAULTS.plants.bunchExp) * (isFloat(it.variant) ? DEFAULTS.plants.floaterMinK : 1) * growRate(it.variant, S.grow.feed) * (it.size / DEFAULTS.plants.refSizeMm)), risk: raw * skillMul(P, pdom),
    });
  }

  if (opts.plantBundle && packed) add(`bundle:${opts.plantBundle.id}`, opts.plantBundle.label, 'plant', { setup: widen3({ lo: opts.plantBundle.priceUsd * 0.95, mode: opts.plantBundle.priceUsd, hi: opts.plantBundle.priceUsd * 1.05 }, Math.min(FACTORS.priceAgeMax, 1 + FACTORS.priceAgePerMonth * Math.max(0, ((opts.now ?? Date.now()) - Date.parse(opts.plantBundle.asOf)) / (30.44 * 864e5)))) });

  // painted patches of live plants (carpets, moss mats) are trimmed too
  for (const pt of S.patches ?? []) if (isLivePlantPatch(pt)) add('patch', 'Live plant patches (carpet, moss)', 'plant', { minutes: r3(DEFAULTS.time.plantPatchMin.mode * growRate(pt.brush.slice(6), S.grow.feed)) });

  // ---- animals
  const present: Species[] = [];
  for (const a of animals) if (!present.includes(a.sp)) present.push(a.sp);
  const adom = domOf('animal'), env = { corals: hasCorals(S.items), fit: minFit(S) }, nOf = (id: string) => animals.filter(a => a.sp.id === id).length;
  for (const { f, sp } of animals) {
    const u = (DEFAULTS.animals as unknown as Record<string, typeof DEFAULTS.animals["fw-fish"]>)[sp.cat];
    if (!u) continue;
    const tl = f.tl ?? sp.tl, c = CARE[sp.id];
    const food = (DEFAULTS.foodMo as Record<string, Range3 | undefined>)[sp.id];   // a species fed from a listed price x its feeding rate, not scaled by length
    let raw = c ? DEFAULTS.risk.careLevel[c.care] : 0.4;
    const why = c ? whyAnimal(sp, litres, (P.skill[adom] + 1) as 1 | 2 | 3, present, env) : null;
    if (why) { raw += DEFAULTS.risk.animalWarnPts[why.kind]; const w = `${sp.name}: ${why.text}`; if (!warnings.includes(w)) warnings.push(w); }
    const few = groupShort(sp, nOf(sp.id));
    if (few) { const w = `${sp.name}: ${few}`; if (!warnings.includes(w)) { warnings.push(w); raw += DEFAULTS.risk.animalWarnPts.group; } } // once per species
    const hungry = wet ? grazerShort(sp.id, nOf(sp.id), litres) : null; // more grazers than the algae feeds (data/grazers.ts)
    if (hungry) { const w = `${sp.name}: ${hungry}`; if (!warnings.includes(w)) { warnings.push(w); raw += DEFAULTS.risk.animalWarnPts.group; } }
    add(`animal:${sp.id}`, sp.name, 'animal', {
      setup: price(scale3(rowPrice(`animal:${sp.id}`) ?? pick(u.setup), Math.pow(tl / (rowPrice(`animal:${sp.id}`) ? sp.tl : u.refMm), 1.2))), upkeep: scale3(food ? pick(food) : pick(u.upkeep), (food ? 1 : Math.pow(tl / u.refMm, 0.8)) * sMul.upkeep), minutes: r3(u.mins * sMul.minutes), everyDays: (DEFAULTS.reptileCadence as Record<string, { everyDays?: number }>)[sp.id]?.everyDays,
      livestock: true, domain: adom, risk: raw * skillMul(P, adom),
    });
  }

  // ---- routine work and consumables (water changes, testing, cleaning, yearly jobs)
  const T = DEFAULTS.time;
  if (!wet) {
    // lane LT: hand misting is the bulk of a humid terrarium's work; an automatic mister leaves the refill; a dry one only the spot clean
    const mr = techOf(S).rows.mist, mist = mr === 'hand' ? 'hand' : mr === 'mister' || mr === 'fogger' ? 'auto' : 'none';
    add('mistwork', mist === 'auto' ? 'Spot cleaning, refilling the mister' : mist === 'hand' ? 'Misting by hand and spot cleaning' : 'Spot cleaning', 'work', { minutes: pick(mist === 'hand' ? T.terrariumMistMin : mist === 'auto' ? T.terrariumAutoMistMin : T.terrariumDryMin), everyDays: choreDays('mistwork') });
  }
  else {
    // the share of the tank to change comes from the nitrogen budget (plants and the filter take part of it away), floored and capped
    const frac = waterChangeFraction(S), galWk = (gal + sumpLitres(S) / 3.785) * frac; // lane SU: the change is a share of all the water, the sump's too
    const hose = techOf(S).rows.wcmethod === 'hose';
    const water = (P.waterSource === 'bought-ro' ? rowPrice('gear:ro-bought') : undefined) ?? pick((FACTORS.waterUsdPerGal as Record<string, Range3>)[P.waterSource]), per = salt ? add3(water, rowPrice('gear:salt-mix') ?? pick(FACTORS.saltMixUsdPerGal)) : water;
    if (P.waterSource === 'own-ro' && rowPrice('gear:ro-unit')) add('rounit', 'RO unit', 'gear', { setup: price(rowPrice('gear:ro-unit')!) });
    // a test kit is recommended, not required: only the setups where water chemistry can go wrong unseen carry it in the set-up cost (a simple betta or small community tank does not); the build plan's cycling section recommends one whenever this row is absent
    const needsKit = salt || hasCorals(S.items) || gal >= 30 || animals.length >= 8 || S.items.filter(i => i.kind === 'plant').length >= 10;
    if (needsKit && salt && rowPrice('gear:test-kit-salt')) add('testkit', 'Marine test kit (ammonia, nitrite, nitrate, pH)', 'gear', { setup: price(rowPrice('gear:test-kit-salt')!) }); // lane EV2: the test kit follows the water type
    else if (needsKit && rowPrice('gear:test-kit')) add('testkit', 'Water test kit (ammonia, nitrite, nitrate, pH)', 'gear', { setup: price(rowPrice('gear:test-kit')!) });
    // lane U5: the rest of a COMPLETE set-up: the maintenance tools and first consumables every wet tank needs on day one (a salt tank mixes with RO water and needs a refractometer, not dechlorinator)
    if (salt) { if (rowPrice('gear:refractometer')) add('refractometer', 'Refractometer (salinity)', 'gear', { setup: price(rowPrice('gear:refractometer')!) }); }
    else if (rowPrice('gear:start-conditioner') && !(bareRows && S.tech!.rows.conditioner === 'none')) add('startconditioner', 'Dechlorinator (first bottle)', 'gear', { setup: price(rowPrice('gear:start-conditioner')!) });
    if (rowPrice('gear:siphon')) add('siphon', 'Siphon / gravel vacuum', 'gear', { setup: price(rowPrice('gear:siphon')!) });
    if (rowPrice('gear:bucket')) add('bucket', 'Bucket (aquarium only)', 'gear', { setup: price(rowPrice('gear:bucket')!) });
    if (rowPrice('gear:net')) add('net', 'Fish net', 'gear', { setup: price(rowPrice('gear:net')!) });
    if (rowPrice('gear:thermometer')) add('thermometer', 'Thermometer', 'gear', { setup: price(rowPrice('gear:thermometer')!) });
    add('waterchange', `Water changes (${Math.round(frac * 100)} % a week${hose ? ', by hose' : ''})`, 'work', { upkeep: scale3(per, galWk * 4.33), minutes: add3(scale3(pick(hose ? T.waterChangeHosePerGalMin : T.waterChangePerGalMin), galWk * sMul.minutes), scale3(pick(hose ? T.waterChangeHoseFixedMin : T.waterChangeFixedMin), sMul.minutes)), everyDays: choreDays('waterchange') });
    // feeding trips (an automatic feeder leaves only the refill) and wiping the glass (algae follows the light; live plants take nutrients, artificial ones need a wipe)
    add('feeding', techOf(S).rows.feeder === 'auto' ? 'Feeding (automatic feeder: refills)' : 'Feeding trips', 'work', { minutes: pick(techOf(S).rows.feeder === 'auto' ? T.feederRefillMinPerWeek : T.feedingTripMinPerWeek), everyDays: techOf(S).rows.feeder === 'auto' ? 14 : 1 });
    const g = T.glass, wpg = Math.min(g.wpgCap, wattsOf(S) / Math.max(gal, 1)), live = S.items.filter(i => i.kind === 'plant').length + (S.patches ?? []).filter(isLivePlantPatch).length * PATCH_PLANTS;
    const fake = S.items.filter(i => i.kind === 'artificial').length, cover = Math.min(1, live / Math.max(gal / 10, 1));
    const glassMid = (g.baseMin + g.minPerHalfWpg * wpg / 0.5) * (1 - g.liveCut * cover) + Math.min(g.artificialCapMin, g.artificialEachMin * fake);
    add('glass', 'Wiping the glass and algae', 'work', { minutes: { lo: glassMid * 0.6, mode: glassMid, hi: glassMid * 1.6 }, everyDays: choreDays('glass') });
    const tt = T.testing, testDays = salt ? tt.salt.everyDays : animals.some(a => a.sp.id === 'goldfish') ? tt.goldfish.everyDays : tt.fresh.everyDays; // sourced intervals per tank type (research/maintenance/cadence.json)
    add('testing', 'Testing the water', 'work', { minutes: scale3(pick(tt.minPerSession), 7 / testDays), everyDays: testDays });
    if (!noFilter) add('filterclean', 'Cleaning the filter', 'work', { minutes: pick(T.filterCleanMinPerWeek), everyDays: 14 });
    if (salt) add('saltwork', 'Mixing salt water, top-off, dosing', 'work', { minutes: pick(T.saltExtraMin) });
  }
  add('yearly', 'Yearly jobs (deep clean, replacing gear)', 'work', { minutes: pick(T.yearlyJobsMinPerWeek), everyDays: choreDays('yearly') });

  // ---- tank-level risk: a small volume is unforgiving, salt is harder
  const small = DEFAULTS.risk.tankSmall.find(b => gal <= b.maxGal);
  const tankRisk = (wet && small ? small.pts : 0) + (salt ? DEFAULTS.risk.salt : 0);
  if (tankRisk) add('stability', salt ? 'Saltwater chemistry and volume' : 'Small volume', 'tank', { risk: tankRisk * skillMul(P, domain), domain });

  techDemand(S, rows, { price, riskMul: skillMul(P, domain), domain }); // lane TM: gear rows from the chosen tech (a wet tank without S.tech: no-op; a dry tank: its lamps and misting)
  for (const c of rows) {
    const p = opts.parts?.[c.key];
    if (p && c.setup) { c.setup = widen3({ lo: p.usd * 0.97, mode: p.usd, hi: p.usd * 1.1 }, ageWiden(p.asOf, opts.now ?? Date.now())); c.label += ` (${p.label})`; }
  }
  if (opts.kit) {
    // the kit's one price (listing +-15 %, widened with age) stands in for the parts it contains
    const parts = new Set(opts.kit.includes ?? ['tank', 'stand', 'lid', 'light', 'filter', 'heater']);
    for (const c of rows) if (parts.has(c.key)) delete c.setup;
    const k = opts.kit.priceUsd, w = Math.min(FACTORS.priceAgeMax, 1 + FACTORS.priceAgePerMonth * Math.max(0, ((opts.now ?? Date.now()) - Date.parse(opts.kit.asOf)) / (30.44 * 864e5)));
    add('kit', opts.kit.label ?? `Kit (${opts.kit.id})`, 'tank', { setup: widen3({ lo: k * 0.85, mode: k, hi: k * 1.15 }, w), exact: true });
  }
  const items = fold(rows), sum = (f: (c: Contribution) => number) => items.reduce((s, c) => s + f(c), 0);
  const pl = mean3(pick(FACTORS.priceLevel));
  // lane PR1 (R315, B-16): the user's own price for a whole line (S.priceOverrides) replaces the sourced guess: exact dollars, marked "your figure"; a line with no set-up price (owned, in a kit) has nothing to override
  for (const c of items) {
    const o = S.priceOverrides?.[c.key];
    if (c.setup && !c.yours && o !== undefined) { c.guessUsd = setupOf(c, pl); c.setup = r3(o)!; c.yours = true; if (!/your figure/.test(c.label)) c.label += ' (your figure)'; }
    else if (c.setup && c.yours && c.guessUsd === undefined) c.guessUsd = mean3(c.setup) * pl;
  }
  for (const c of items) if (c.livestock && c.domain && c.setup) c.lossMo = setupOf(c, pl) * mean3(pick((FACTORS.annualLoss as Record<Domain, Range3[]>)[c.domain][P.skill[c.domain]])) / 12;
  const kwh = kwhRate(P), riskRaw = sum(c => c.risk);
  // lane PP1 (R232): the same plants priced as bought at planting (the grown-in design stays the total)
  let atPlanting: Demand['atPlanting'];
  const pRows: AtPlantingRow[] = [];
  let grownUsd = 0, buyUsd = 0, weeksToFill = 0, slowest: { label: string; weeks: number } | undefined;
  for (const [variant, q] of Object.entries(paid)) {
    const f = buyFraction(variant, S.grow.feed), wk = fillWeeks(variant, S.grow.feed), own = S.plantBuy?.[variant]; // own: the user's count (S.plantBuy) beats the sourced guess
    if (f === undefined || !wk || !q.unit) continue;
    const buy = own !== undefined ? Math.min(q.units, Math.max(0, own)) : unitsAtPlanting(q.units, f), u = mean3(q.unit) * pl;
    grownUsd += q.units * u; buyUsd += buy * u;
    pRows.push({ variant, label: q.label, grown: q.units, buy, saveUsd: (q.units - buy) * u, ...(own !== undefined ? { own: true } : {}), weeks: wk, work: PROP[variant].work, conf: PROP[variant].conf });
    if (buy < q.units && buy > 0) weeksToFill = Math.max(weeksToFill, wk[1]);
    if (!slowest || wk[1] > slowest.weeks) slowest = { label: q.label, weeks: wk[1] };
  }
  if (pRows.length) atPlanting = { setupUsd: buyUsd, grownUsd, savedUsd: grownUsd - buyUsd, weeksToFill, slowest, rows: pRows.sort((a, b) => b.saveUsd - a.saveUsd) };
  return {
    items, domain, gallons: gal, warnings, ...(atPlanting ? { atPlanting } : {}),
    totals: {
      setupUsd: sum(c => setupOf(c, pl)),
      upkeepUsdMo: sum(c => (c.upkeep ? mean3(c.upkeep) : 0) + (c.kwhMo ?? 0) * kwh + (c.lossMo ?? 0)),
      minPerWeek: sum(c => (c.minutes ? mean3(c.minutes) : 0)),
      riskRaw, risk: riskScore(riskRaw),
    },
  };
}
/** Raw points -> 0-10, saturating so a pile of small risks cannot clip at once. Cut points are a proposal (phase 3). */
export const riskScore = (raw: number) => 10 * (1 - Math.exp(-raw / DEFAULTS.risk.squashScale));
export const riskLabel = (score: number): 'safe' | 'moderate' | 'demanding' => score < DEFAULTS.risk.cut.safe ? 'safe' : score < DEFAULTS.risk.cut.demanding ? 'moderate' : 'demanding';
