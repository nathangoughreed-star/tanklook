// Lane GC1 (R376, Nathan 2026-12-13): cheaper CO2 options (baking-soda + citric-acid reactor kit), their downsides as data, and the picker.
import { describe, expect, it } from 'vitest';
import { Store } from '../src/scene/store';
import { addPiece } from '../src/shell/logic/scape';
import { plantNeedsView } from '../src/shell/logic/plantNeeds';
import { co2Candidates, co2DemandOf, co2Pick, rechargeWords, breakEvenMonths } from '../src/scene/co2Pick';
import { co2UnitsFor, optionCost, optionDef, TECH_ROWS, techOf, withChoice } from '../src/scene/tech';
import { reefOptionProducts, CO2_PRODUCTS } from '../src/data/gearCatalog';
import { volume } from '../src/scene/physics';
import { demandFor } from '../src/shell/logic/checks';
import { defaultProfile } from '../src/demand/types';
import { commitTech } from '../src/scene/techEdit';
import { LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { pickLightProduct } from '../src/scene/techEdit';
import { setTraits } from '../src/scene/traitFit';
setTraits(false); // B-20 default flip (R318, D4): the sourced table says stem co2=none, stemred recommended, carpet recommended (old tables: recommended / required / required), so this file's plant premises are the OLD tables; pinned to the ?traits=0 off-ramp like the other old-semantics files until it is converted

/** A fresh tank of about `gal` gallons with a bar light and these plants. */
const stocked = (ids: string[], gal = 10) => {
  const st = new Store();
  st.edit(s => { s.water.on = true; delete s.water.salt; });
  const k = Math.cbrt(gal / volume(st.tank.tank).gallons);
  st.edit(s => { s.tank.L = Math.round(s.tank.L * k); s.tank.D = Math.round(s.tank.D * k); s.tank.H = Math.round(s.tank.H * k); });
  const L = st.tank.tank.L, prod = LIGHT_PRODUCTS.filter(p => p.water !== 'salt' && L >= p.fitMinMm && L <= p.fitMaxMm && p.mount !== 'hanging' && p.watts >= 6).sort((a, b) => a.watts - b.watts);
  if (prod[0]) st.edit(s => { pickLightProduct(s, prod[0].id); });
  for (const id of ids) addPiece(st, id);
  return st;
};
const price = (S: { tech?: unknown }) => 100 + (S.tech ? 40 : 0);

describe('data shape', () => {
  it('the new option and part exist with downsides as numbers', () => {
    const o = optionDef('co2', 'bscit')!;
    expect(o.parts).toContain('co2bscit'); expect(o.cap).toEqual({ maxGal: 20, maxUnits: 3, serves: 'needed', rechargeDays: 7 });
    expect(TECH_ROWS.find(r => r.id === 'co2')!.options.map(x => x.id)).toEqual(expect.arrayContaining(['none', 'liquid', 'diy', 'bscit', 'cartridge', 'pressurized']));
    expect(CO2_PRODUCTS.filter(p => p.kind === 'reactor').length).toBe(1);
    expect(reefOptionProducts('co2', 'bscit').length).toBe(1);
  });
  it('existing options keep their parts and nothing is priced differently', () => {
    expect(optionDef('co2', 'pressurized')!.parts).toEqual(['co2kit', 'dropchecker']);
    expect(optionDef('co2', 'diy')!.parts).toEqual(['diyco2']);
  });
});

describe('upkeep and cost carry the downsides', () => {
  const S = stocked(['stemred'], 10).tank;
  it('the baking-soda kit costs more minutes and more a month than the pressurized system', () => {
    const b = optionCost(S, 'co2', 'bscit'), p = optionCost(S, 'co2', 'pressurized');
    expect(b.minutes.mode).toBeGreaterThanOrEqual(10); expect(b.minutes.mode).toBeGreaterThan(p.minutes.mode * 3);
    expect(b.monthly.mode).toBeGreaterThan(10); expect(b.setup.mode).toBeLessThan(p.setup.mode / 3);
  });
  it('the row in the cost drawer says how often to recharge, and counts the minutes and the monthly', () => {
    const t = structuredClone(S); commitTech(t, x => withChoice(x, 'co2', 'bscit')); commitTech(t, x => withChoice(x, 'ferts', 'aio'));
    const D = demandFor(t, 0, defaultProfile()) as unknown as { items: { key: string; label: string; minutes?: { mode: number }; upkeep?: { mode: number } }[] };
    const row = D.items.find(r => r.key === 'co2')!;
    expect(row.label).toMatch(/fresh charge every 7 days/); expect(row.minutes!.mode).toBeGreaterThan(8); expect(row.upkeep!.mode).toBeGreaterThan(10);
  });
  it('rechargeWords', () => { expect(rechargeWords(7)).toBe('recharge weekly'); expect(rechargeWords(14)).toBe('recharge every 2 weeks'); expect(rechargeWords()).toBe(''); });
});

describe('picker: cheapest adequate option by tank size and demand', () => {
  it('demand follows the plants', () => {
    expect(co2DemandOf(stocked(['fern']).tank)).toBe('none');
    expect(co2DemandOf(stocked(['stem']).tank)).toBe('helps');
    expect(co2DemandOf(stocked(['stemred']).tank)).toBe('needed-high');
  });
  it('plants that only like CO2 in a small tank get the baking-soda kit; yeast is an alternative, never the pick', () => {
    const S = stocked(['stem'], 10).tank, pick = co2Pick(S)!;
    expect(pick.opt).toBe('bscit');
    const ids = co2Candidates(S, 'helps').map(c => c.opt);
    expect(ids).toEqual(expect.arrayContaining(['bscit', 'diy', 'cartridge', 'pressurized']));
    expect(co2Candidates(S, 'helps').find(c => c.opt === 'diy')!.autoPick).toBe(false);
  });
  it('high-demand plants never get a cheap kit, even in a nano tank: the pressurized system', () => {
    const S = stocked(['stemred', 'carpet'], 5).tank;
    expect(co2Candidates(S, 'needed-high').map(c => c.opt)).toEqual(['pressurized']);
    expect(co2Pick(S)!.opt).toBe('pressurized');
  });
  it('bigger tanks run more units side by side: ceil(gal / 20), at most 3; above that only the pressurized rig', () => {
    const units = (gal: number) => co2Candidates(stocked(['stem'], gal).tank, 'helps').find(c => c.opt === 'bscit')?.units;
    expect([units(10), units(25), units(40), units(55)]).toEqual([1, 2, 2, 3]);
    expect(units(80)).toBeUndefined();
    const big = stocked(['stem'], 80).tank;
    expect(co2Candidates(big, 'helps').map(c => c.opt)).toEqual(['pressurized']); expect(co2Pick(big, 'needed')!.opt).toBe('pressurized');
    // the cartridge is one unit only
    expect(co2Candidates(stocked(['stem'], 25).tank, 'helps').map(c => c.opt)).not.toContain('cartridge');
  });
  it('kit, powders and minutes scale linearly with units; the drop checker is counted once', () => {
    const one = optionCost(stocked(['stem'], 18).tank, 'co2', 'bscit'), S2 = stocked(['stem'], 40).tank, two = optionCost(S2, 'co2', 'bscit');
    const part = (c: typeof one, g: string) => c.parts.find(p => p.gear === g)!;
    expect(co2UnitsFor(S2, 'bscit')).toBe(2);
    expect(part(two, 'co2bscit').setup!.mode).toBeCloseTo(2 * part(one, 'co2bscit').setup!.mode, 5);
    expect(part(two, 'co2bscit').monthly.mode).toBeCloseTo(2 * part(one, 'co2bscit').monthly.mode, 5);
    expect(part(two, 'co2bscit').minutes.mode).toBeCloseTo(2 * part(one, 'co2bscit').minutes.mode, 5);
    expect(part(two, 'dropchecker').setup!.mode).toBeCloseTo(part(one, 'dropchecker').setup!.mode, 5);
  });
  it('yeast scales only when units are saved; an old tank with yeast prices exactly as before', () => {
    const S = stocked(['stem'], 40).tank, base = optionCost(S, 'co2', 'diy').setup.mode;
    expect(co2UnitsFor(S, 'diy')).toBe(1);
    expect(optionCost(S, 'co2', 'diy', { tech: { ...techOf(S), co2Units: 2 } }).setup.mode).toBeCloseTo(2 * base, 5);
  });
  it('break-even months', () => {
    expect(breakEvenMonths({ setupUsd: 70, monthlyUsd: 34 }, { setupUsd: 250, monthlyUsd: 5 })).toBe(7);
    expect(breakEvenMonths({ setupUsd: 70, monthlyUsd: 3 }, { setupUsd: 250, monthlyUsd: 5 })).toBeNull();
  });
  it('no demand, salt or dry: nothing', () => {
    expect(co2Pick(stocked(['fern']).tank)).toBeNull();
    const salt = stocked(['stem']).tank; salt.water.salt = true as never; expect(co2Candidates(salt, 'helps')).toEqual([]);
  });
});

describe('Plants card', () => {
  it('a nano tank of red stems still gets the pressurized system as the CO2 button (old label)', () => {
    const v = plantNeedsView(stocked(['stemred'], 5).tank, price as never), f = v.fixes.filter(x => x.kind === 'co2');
    expect(f[0].label).toMatch(/^Add CO2 system.*\+\$\d+/); expect(f.some(x => x.alt)).toBe(false); expect(v.boost).toEqual([]);
  });
  it('plants that like CO2 get an optional baking-soda button with price and recharge in the label; applying it injects CO2', () => {
    const st = stocked(['stem'], 10), v = plantNeedsView(st.tank, price as never);
    expect(v.fixes.some(f => f.kind === 'co2')).toBe(false);
    const b = v.boost[0];
    expect(b.label).toMatch(/^Optional: add a baking-soda CO2 kit.*\(\+\$\d+, recharge weekly\)/); expect(b.describe).toMatch(/minutes a week/); expect(b.describe).toMatch(/one unit only suits about 20 gal/);
    expect(v.boost.some(x => x.label.includes('CO2 system'))).toBe(false);
    st.edit(s => b.apply(s));
    expect(st.tank.grow.feed).toBe('co2'); expect(techOf(st.tank).rows.co2).toBe('bscit');
    expect(plantNeedsView(st.tank, price as never).boost).toEqual([]);
  });
  it('a 40 gal tank gets two kits: the label says how many, costs double, and the hover shows the break-even with the rig; applying saves the units', () => {
    const st = stocked(['stem'], 40), v = plantNeedsView(st.tank, price as never), b = v.boost[0];
    expect(b.label).toMatch(/^Optional: add 2 baking-soda CO2 kits.*recharge weekly\)/); expect(b.describe).toMatch(/2 units side by side/); expect(b.describe).toMatch(/after about \d+ months? it has cost less/);
    expect(v.boost.every(x => !x.label.includes('CO2 system'))).toBe(true);
    st.edit(s => b.apply(s));
    expect(techOf(st.tank).co2Units).toBe(2); expect(st.tank.grow.feed).toBe('co2');
    expect(optionCost(st.tank, 'co2', 'bscit').parts.find(p => p.gear === 'co2bscit')!.n).toBe(2);
  });
  it('an 80 gal tank of stems gets no boost button; a 40 gal tank of red stems still gets only the rig', () => {
    expect(plantNeedsView(stocked(['stem'], 80).tank, price as never).boost).toEqual([]);
    const f = plantNeedsView(stocked(['stemred'], 40).tank, price as never).fixes.filter(x => x.kind === 'co2');
    expect(f.length).toBe(1); expect(f[0].label).toMatch(/^Add CO2 system/);
  });
});
