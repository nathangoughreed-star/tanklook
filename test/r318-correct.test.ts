// R318 correction after ChatGPT's result review (2026-12-15). The trait table is the DEFAULT here (no ?traits=0 pin).
//   Finding 1: water temperature. Outside the sourced optimum (inside the tolerance) caps "thrives" at "plainer"; beyond the tolerance is never "thrives"
//   (a struggle with its own temperature reason, never "harmed": the table records no injury temperature). Worse states keep their reasons.
//   Finding 2: the CO2 picker, Plants card boost buttons and Fix it actions with the table ON (gc1-cheap-co2 and qa38-fixit stay pinned to ?traits=0 as compatibility checks).
//   npx vitest run test/r318-correct.test.ts --no-file-parallelism
import { describe, expect, it, afterEach } from 'vitest';
import { PLANT_TRAITS } from '../src/data/plantTraits';
import { fitInputs, outcomeOf, plantFit, gateFits, waterTempF, type FitInputs } from '../src/scene/plantfit';
import { setTraits, traitFit, traitOutcome } from '../src/scene/traitFit';
import { itemLights } from '../src/scene/lightcheck';
import { Store } from '../src/scene/store';
import { addPiece } from '../src/shell/logic/scape';
import { plantNeedsView } from '../src/shell/logic/plantNeeds';
import { co2Candidates, co2DemandOf, co2Pick } from '../src/scene/co2Pick';
import { techOf } from '../src/scene/tech';
import { volume } from '../src/scene/physics';
import { LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { pickLightProduct } from '../src/scene/techEdit';
import { defaultSetup } from '../src/scene/defaults';
import { tankFromModel, getTankModel } from '../src/data/tanks';
import { habitatView } from '../src/shell/logic/checks';
import { addItem } from '../src/scene/itemEdit';
import { plantRows } from '../src/shell/logic/plantNeeds';
import { addSpecies } from '../src/shell/logic/animals';
import { getSpecies } from '../src/data/species';
import type { TankSetup } from '../src/scene/types';

afterEach(() => setTraits(undefined));
const base = (par = 40): FitInputs => ({ par, co2: 'inject', liquid: true, rootTabs: true, substrate: 'sand' });
const at = (v: string, t?: number) => traitFit(v, { ...base(PLANT_TRAITS[v].light.thrive.v![0] + 5), tempF: t });
const TEMPS = Array.from({ length: 23 }, (_, k) => 50 + 2 * k);

describe('finding 1: temperature in the gate (traitFit and plantFit)', () => {
  // anacharis: tolerance 39-86, optimum 68-75
  it('inside the optimum, at each edge: thrives', () => { for (const t of [68, 70, 75]) expect(at('anacharis', t).state, String(t)).toBe('thrives'); });
  it('just outside the optimum but inside the tolerance: plainer, with a plain reason and a fix, never hidden by the gate', () => {
    for (const t of [67, 76, 80, 86, 40, 39]) { const r = at('anacharis', t); expect(r.state, String(t)).toBe('plainer'); expect(r.reasons.join(' ')).toMatch(/best at about 68-75 °F; it lives fine at/); expect(r.fixes.some(f => /water/.test(f))).toBe(true); expect(gateFits(r.state)).toBe(true); expect(r.reasons.join(' ')).not.toMatch(/harm|danger|die/i); }
    expect(at('anacharis', 86).fixes).toContain('cooler water'); expect(at('anacharis', 60).fixes).toContain('warmer water');
  });
  it('beyond the tolerance: never thrives, a struggle with an explicit temperature reason, never harmed', () => {
    for (const t of [86.6, 87, 90, 94, 38, 30]) { const r = at('anacharis', t); expect(r.state, String(t)).toBe('struggles'); expect(r.state).not.toBe('harmed'); expect(r.reasons.join(' ')).toMatch(/water at \d+ °F is (warmer|cooler) than the 39-86 °F it tolerates/); expect(r.fixes).toContain(t > 86 ? 'cooler water' : 'warmer water'); }
  });
  it('the table is in whole deg F: a default tank (24 C = 75.2 F) is judged as 75 F, the top of the anacharis optimum', () => {
    expect(at('anacharis', 75.2).state).toBe('thrives'); expect(at('anacharis', 75.6).state).toBe('plainer'); expect(at('anacharis', 86.4).state).toBe('plainer'); expect(at('anacharis', 86.6).state).toBe('struggles');
  });
  it('unknown temperature: no cap, the old result', () => { expect(at('anacharis', undefined).state).toBe('thrives'); expect(traitFit('anacharis', base(40)).state).toBe('thrives'); });
  it('no optimum in the table (carpet): no optimum cap, the tolerance still applies', () => {
    expect(PLANT_TRAITS.carpet.temperature.v!.optimumF).toBeNull();
    for (const t of [68, 75, 82]) expect(at('carpet', t).state, String(t)).toBe('thrives');
    for (const t of [67, 83]) expect(at('carpet', t).state, String(t)).toBe('struggles');
    expect(at('carpet', undefined).state).toBe('thrives');
  });
  it('hornwort at 86 F (optimum 50-86, tolerance 39-86) thrives; above 86 it struggles; the old tables called it harmed from 84 F (RESPONSE warmF 82)', () => {
    expect(at('hornwort', 86).state).toBe('thrives'); expect(at('hornwort', 84).state).toBe('thrives'); expect(at('hornwort', 87).state).toBe('struggles');
    setTraits(false); expect(plantFit('hornwort', { ...base(40), tempF: 86 }).state).toBe('harmed'); expect(plantFit('hornwort', { ...base(40), tempF: 82 }).state).toBe('thrives');
  });
  it('worse states stay with their reasons: a plant already struggling for light keeps that reason', () => {
    const r = traitFit('stemred', { ...base(10), tempF: 80 }); expect(r.state).toBe('struggles'); expect(r.reasons[0]).toMatch(/PAR/);
    const r2 = traitFit('stemred', { ...base(10), tempF: 95 }); expect(r2.state).toBe('struggles'); expect(r2.reasons.length).toBe(2); expect(r2.reasons[0]).toMatch(/PAR/); expect(r2.reasons[1]).toMatch(/warmer than/);
    const lc = traitFit('grass', { ...base(40), co2: 'liquid', tempF: 90 }); expect(lc.state).not.toBe('thrives');
  });
  it('plainer for another reason keeps that reason and adds the temperature one', () => {
    const r = traitFit('anacharis', { ...base(10), tempF: 80 }); expect(r.state).toBe('plainer'); expect(r.reasons.length).toBe(2); expect(r.reasons[0]).toMatch(/PAR/); expect(r.reasons[1]).toMatch(/best at about 68-75/);
  });
  it('every table plant: state at each of the 2 F steps follows the bands exactly (never thrives outside the optimum when one is recorded)', () => {
    for (const [id, t] of Object.entries(PLANT_TRAITS)) { const T = t.temperature.v!;
      for (const f of TEMPS) { const s = at(id, f).state, beyond = f < T.toleranceF[0] || f > T.toleranceF[1], out = !!T.optimumF && (f < T.optimumF[0] || f > T.optimumF[1]);
        expect(s, `${id} ${f}`).toBe(beyond ? 'struggles' : out ? 'plainer' : 'thrives'); } }
  });
  it('through the real gate function: plantFit reads tempF and the old tables are untouched with ?traits=0', () => {
    expect(plantFit('anacharis', { ...base(50), tempF: 80 }).state).toBe('plainer');
    setTraits(false); expect(plantFit('anacharis', { ...base(50), tempF: 80 }).state).toBe('harmed');
  });
});

describe('finding 1: temperature in the user-facing verdict (outcomeOf / traitOutcome)', () => {
  it('inside the optimum or unknown: thrive; outside it: ok with the temperature in the text; beyond tolerance: a visible struggle', () => {
    expect(outcomeOf('anacharis', 50, 'co2', 72).state).toBe('thrive');
    expect(outcomeOf('anacharis', 50, 'co2').state).toBe('thrive');
    const o = outcomeOf('anacharis', 50, 'co2', 80); expect(o.state).toBe('ok'); expect(o.text).toMatch(/Thrives best at about 68-75 °F; it lives fine at 80 °F/); expect(o.severity).toBe(0);
    const w = outcomeOf('anacharis', 50, 'co2', 90); expect(w.state).toBe('struggle'); expect(w.short).toBe('too warm'); expect(w.text).toMatch(/water at 90 °F is warmer than the 39-86 °F it tolerates/);
    const c = outcomeOf('anacharis', 50, 'co2', 36); expect(c.state).toBe('struggle'); expect(c.short).toBe('too cold');
  });
  it('carpet: only the tolerance counts; light struggle still wins over temperature', () => {
    expect(outcomeOf('carpet', 50, 'co2', 75).state).toBe('thrive'); expect(outcomeOf('carpet', 50, 'co2', 90).short).toBe('too warm');
    expect(outcomeOf('stemred', 5, 'co2', 95).why).toBe('dim');
  });
  it('every plant at every step: the verdict matches the gate (thrive / ok / struggle)', () => {
    for (const id of Object.keys(PLANT_TRAITS)) { const par = PLANT_TRAITS[id].light.thrive.v![0] + 5; for (const f of TEMPS) {
      const g = traitFit(id, { ...base(par), tempF: f }).state, o = traitOutcome(id, par, 'co2', f)!;
      expect(o.state === 'struggle', `${id} ${f}`).toBe(g === 'struggles'); expect(o.state === 'thrive', `${id} ${f}`).toBe(g === 'thrives'); } }
  });
  it('the tank carries the temperature to the verdict: fitInputs reads the Tech set point, the item verdict follows it', () => {
    const st = new Store(); st.edit(s => { s.water.on = true; delete s.water.salt; });
    const L = st.tank.tank.L, prod = LIGHT_PRODUCTS.filter(p => p.water !== 'salt' && L >= p.fitMinMm && L <= p.fitMaxMm && p.mount !== 'hanging' && p.watts >= 6).sort((a, b) => a.watts - b.watts);
    if (prod[0]) st.edit(s => { pickLightProduct(s, prod[0].id); });
    addPiece(st, 'anacharis');
    expect(fitInputs(st.tank, 40).tempF).toBeCloseTo(waterTempF(st.tank), 6);
    // item positions (so PAR) are random per store: compare with the same call made by hand at the same PAR and the tank's own temperature
    const check = (c: number, f: number) => { st.edit(s => { s.tech = { ...(s.tech ?? {}), targetC: c } as never; });
      const it = st.tank.items.find(i => i.variant === 'anacharis')!, l = itemLights(st.tank)!.get(it.id)!;
      expect(waterTempF(st.tank)).toBeCloseTo(f, 6); expect(l.outcome).toEqual(outcomeOf('anacharis', l.par, st.tank.grow.feed, f));
      if (l.par >= 20 && l.par <= 80) return l.outcome; };
    expect(check(22, 71.6)?.state ?? 'thrive').toBe('thrive'); expect(check(27, 80.6)?.state ?? 'ok').toBe('ok'); expect(check(32, 89.6)?.short ?? 'too warm').toBe('too warm');
    setTraits(false); expect(fitInputs(st.tank, 40).tempF).toBeUndefined();
  });
});

const kitEligible = (S: TankSetup) => co2Candidates(S, co2DemandOf(S)).map(c => c.opt);
describe('finding 2: CO2 picker, boost buttons, Fix it and kit eligibility with the trait table ON', () => {
  const stocked = (ids: string[], gal = 10) => {
    const st = new Store(); st.edit(s => { s.water.on = true; delete s.water.salt; });
    const k = Math.cbrt(gal / volume(st.tank.tank).gallons);
    st.edit(s => { s.tank.L = Math.round(s.tank.L * k); s.tank.D = Math.round(s.tank.D * k); s.tank.H = Math.round(s.tank.H * k); });
    const L = st.tank.tank.L, prod = LIGHT_PRODUCTS.filter(p => p.water !== 'salt' && L >= p.fitMinMm && L <= p.fitMaxMm && p.mount !== 'hanging' && p.watts >= 6).sort((a, b) => a.watts - b.watts);
    if (prod[0]) st.edit(s => { pickLightProduct(s, prod[0].id); });
    for (const id of ids) addPiece(st, id);
    return st;
  };
  const price = (S: { tech?: unknown }) => 100 + (S.tech ? 40 : 0);
  it('demand follows the table: stem has no CO2 recommendation, red stems and carpet an optional benefit, none requires it', () => {
    expect(co2DemandOf(stocked(['fern']).tank)).toBe('none');
    expect(co2DemandOf(stocked(['stem']).tank)).toBe('none');
    expect(co2DemandOf(stocked(['stemred']).tank)).toBe('helps');
    expect(co2DemandOf(stocked(['carpet']).tank)).toBe('helps');
    for (const [id, t] of Object.entries(PLANT_TRAITS)) expect(t.co2.v?.need, id).not.toBe('needed');
  });
  it('a plant with no CO2 recommendation: no picker candidate, no CO2 fix, no boost button', () => {
    const S = stocked(['stem'], 10).tank, v = plantNeedsView(S, price as never);
    expect(co2Pick(S)).toBeNull(); expect(co2Candidates(S, co2DemandOf(S))).toEqual([]); expect(v.fixes.some(f => f.kind === 'co2')).toBe(false); expect(v.boost).toEqual([]);
  });
  it('a plant with an optional benefit (red stems): the cheap kit is offered as an optional boost, not a fix; the rig is never forced', () => {
    const st = stocked(['stemred'], 10), S = st.tank, v = plantNeedsView(S, price as never);
    expect(co2DemandOf(S)).toBe('helps'); expect(co2Pick(S)!.opt).toBe('bscit');
    expect(v.fixes.some(f => f.kind === 'co2')).toBe(false);
    const b = v.boost[0]; expect(b.label).toMatch(/^Optional: add a baking-soda CO2 kit.*recharge weekly\)/);
    st.edit(s => b.apply(s)); expect(st.tank.grow.feed).toBe('co2'); expect(techOf(st.tank).rows.co2).toBe('bscit');
  });
  it('the required-demand rule at its own input boundary (no plant requires CO2 in the table, so the picker is called with the demand directly)', () => {
    const S = stocked(['stemred'], 5).tank;
    expect(co2Candidates(S, 'needed-high').map(c => c.opt)).toEqual(['pressurized']); expect(co2Pick(S, 'needed-high')!.opt).toBe('pressurized');
    expect(co2Candidates(S, 'needed').map(c => c.opt)).not.toContain('diy');
    expect(co2Pick(S, 'helps')!.opt).toBe('bscit'); expect(co2Candidates(S, 'none')).toEqual([]);
  });
  it('a 40 gal tank of red stems: two kits as an optional boost; an 80 gal tank of them has no cheap kit', () => {
    expect(plantNeedsView(stocked(['stemred'], 40).tank, price as never).boost[0].label).toMatch(/^Optional: add 2 baking-soda CO2 kits/);
    expect(plantNeedsView(stocked(['stemred'], 80).tank, price as never).boost).toEqual([]);
  });
  it('kits eligible with the table ON follow the new demand (stem: none; stemred / carpet: helps = every kit in size)', () => {
    expect(kitEligible(stocked(['stem'], 10).tank)).toEqual([]);
    expect(kitEligible(stocked(['stemred'], 10).tank)).toEqual(expect.arrayContaining(['bscit', 'cartridge', 'pressurized']));
    expect(kitEligible(stocked(['stemred'], 10).tank)).toContain('diy');
  });
  it('Fix it with the table ON: a plant that needs liquid ferts (red stems) in a low-tech tank carries the right Habitat action, and it helps that plant', () => {
    const empty = (): TankSetup => { const S = structuredClone(defaultSetup()); S.tank = tankFromModel(getTankModel('g20l')!); S.water.on = true; return S; };
    let nid = 1; const S = empty(); const store = { tank: S, edit: (fn: (s: TankSetup) => void) => fn(S), nextId: () => nid++ + S.fish.reduce((m, f) => Math.max(m, f.id), 0), select: () => {}, selId: null } as never;
    addSpecies(store, getSpecies('neon')!); addItem(S, 'stemred', 1, 5);
    const row = habitatView(S, 'in').cats.flatMap(c => c.items).find(i => i.text.includes('Red stem plant:'));
    expect(row?.fix).toBeTruthy(); expect(['co2', 'ferts', 'light']).toContain(row!.fix!.kind);
    const T = structuredClone(S); row!.fix!.apply(T); expect(plantRows(T)[0].issues.length).toBeLessThan(plantRows(S)[0].issues.length);
  });
});

// GEN_R318_PROBE=1 writes research/chatgpt/data/RC1-R318/temperature-probe.json: 24 plants x 50-94 F in 2 F steps, PAR at the middle of the thrive range, injected CO2, ferts, sand.
// old = the old tables (?traits=0); before = the table before the correction (temperature never changed the state, only a caution outside the tolerance); after = now.
describe.skipIf(!(globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env.GEN_R318_PROBE)('temperature probe (generator)', () => {
  it('writes the probe', async () => {
    // @ts-expect-error node only (no node types in this project)
    const { mkdirSync, writeFileSync } = await import('node:fs');
    const out: Record<string, unknown> = {}, tally: Record<string, Record<string, number>> = { old: {}, before: {}, after: {} };
    const bump = (k: string, s: string) => { tally[k][s] = (tally[k][s] ?? 0) + 1; };
    for (const [id, t] of Object.entries(PLANT_TRAITS)) {
      const th = t.light.thrive.v!, par = (th[0] + th[1]) / 2, T = t.temperature.v!, steps: Record<number, string[]> = {};
      for (const f of TEMPS) {
        setTraits(false); const o = plantFit(id, { ...base(par), tempF: f }).state;
        setTraits(undefined); const b = traitFit(id, base(par)).state, a = traitFit(id, { ...base(par), tempF: f }).state;
        steps[f] = [o, b, a]; bump('old', o); bump('before', b); bump('after', a);
      }
      out[id] = { optimumF: T.optimumF, toleranceF: T.toleranceF, par, steps };
    }
    mkdirSync('research/chatgpt/data/RC1-R318', { recursive: true });
    writeFileSync('research/chatgpt/data/RC1-R318/temperature-probe.json', JSON.stringify({ note: 'steps[tempF] = [old tables, before the R318 correction, after]; states are plantFit states', tally, plants: out }));
    console.log(JSON.stringify(tally));
  });
});
