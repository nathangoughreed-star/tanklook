// CH2 block 2 (challenger, R351): independent probes for claims L2 (?fitgear door totals), L4 (?propcost) and L5 (kit tank gear picks). A failing expectation is an it.fails: it passes while the gap exists
// and goes red the day the gap is fixed (then flip it to a plain it). Nothing here changes product code.
import { afterEach, describe, expect, it } from 'vitest';
import { animalScene } from '../src/shell/logic/discover';
import { addPick } from '../src/shell/logic/discoverLite';
import { defaultProfile } from '../src/demand/types';
import { demandFor, costView, checksModel } from '../src/shell/logic/checks';
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween, previewProposal, type Proposal } from '../src/scene/proposal';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel, tankFromModel } from '../src/data/tanks';
import { TABS } from '../src/scene/scope';
import { gearItemOf, gearOfTank } from '../src/scene/gearOwn';
import { setOwned, useItem } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { proposalCost } from '../src/shell/logic/propCost';
import { clearPairCache } from '../src/scene/pairGen';
import { reconcileFish } from '../src/scene/reeval';
import type { TankSetup } from '../src/scene/types';

const g = globalThis as unknown as { window?: { __fitGear?: boolean } };
afterEach(() => { delete g.window; });
const P = defaultProfile();

// ---------------------------------------------------------------------------------------------- L2
function door(on: boolean) {
  g.window = { __fitGear: on };
  const sc = animalScene(addPick(addPick([], 'ocellaris'), 'ocellaris'), 'in')!, T = sc.tanks[0];
  const D = demandFor(T, 0, P);
  return { T, D, v: costView(D, 20, { S: T, P }) };
}
describe('L2: the door tank with 2 clownfish, ?fitgear off vs on', () => {
  const line = (r: { rows: { label: string; setup: string }[] }, re: RegExp) => r.rows.find(x => re.test(x.label))?.setup;
  it('both flows put a hang-on filter on this 16 gal marine tank (inferTech), so the filter choice is not the flag', () => {
    const off = door(false), on = door(true);
    expect(line(off.v, /^(Filter|Generic .*filter)$/)).toBeDefined(); expect(line(on.v, /Hang-on-back filter/)).toBeDefined();
  });
  // Same tank, same inferred gear (skimmer row 'hob'): writing the gear down explicitly (flag on) should not move the skimmer's price. It moves $302 -> $136: engine.ts:180 prices the no-tech
  // path with the in-sump skimmer row (gear:skimmer, not sized to the tank) while techDemand prices the inferred 'hob' skimmer sized to 16 gal.
  // QA24 fixed it: the no-tech path prices the inferred skimmer through scene/tech.ts optionCost, the same path techDemand uses.
  it('flag off and flag on price the same inferred hang-on skimmer the same', () => {
    const off = line(door(false).v, /skimmer/i), on = line(door(true).v, /skimmer/i);
    expect(off).toBe(on);
    expect(off).toBe('$136');
  });
  const tankOf = (sp: string, id: string, on: boolean) => {
    g.window = { __fitGear: on };
    const T = animalScene(addPick(addPick([], sp), sp), 'in')!.tanks[0], m = getTankModel(id)!;
    T.tank = tankFromModel(m); T.product = { model: m.id } as never;
    return costView(demandFor(T, 0, P), 20, { S: T, P });
  };
  it('a 90 gal marine tank (large, flag off) prices the same sized skimmer as flag on (QA24)', () => {
    expect(line(tankOf('ocellaris', 'g90', false), /skimmer/i)).toBe(line(tankOf('ocellaris', 'g90', true), /skimmer/i));
  });
  it('a freshwater tank has no skimmer line and its total does not move (QA24)', () => {
    const v = tankOf('neon', 'g20l', false);
    expect(line(v, /skimmer/i)).toBeUndefined();
    expect(v.setup).toBe('$175');
  });
});

// ---------------------------------------------------------------------------------------------- L4
function propOf(st: Store, edit: (d: TankSetup) => void): Proposal {
  const draft = previewProposal(st.tank, { baseRev: st.rev, scope: [], summary: '', delta: {} }) as TankSetup;
  edit(draft);
  return { baseRev: st.rev, scope: [...TABS], delta: deltaBetween(st.tank, draft), summary: 'x' };
}
const figs = (c: { setup: string; monthly: string; minutes: string }) => [c.setup, c.monthly, c.minutes].join(' | ');
function kitStore() {
  const st = new Store(freshScene());
  const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel('n_flex_9gal')! } as never);
  expect(applyProposal(st, { baseRev: st.rev, scope: [...TABS], delta: deltaBetween(st.tank, d), summary: 'kit' }).ok).toBe(true);
  return st;
}
describe('L4: ?propcost preview equals the header after Apply (differential over six proposal shapes)', () => {
  const stock = () => new Store(freshScene());
  const cases: [string, () => Store, (d: TankSetup) => void][] = [
    ['bigger tank', stock, d => { const m = getTankModel('g75') ?? getTankModel('g55')!; d.tank = tankFromModel(m); d.product = { model: m.id } as never; }],
    ['salt + 2 clownfish', stock, d => { d.water.salt = true; d.water.on = true; d.stockFirst = true; reconcileFish(d, [{ id: 'ocellaris', n: 2 } as never]); }],
    ['light product', stock, d => { d.light = { ...d.light, product: LIGHT_PRODUCTS[1].id } as never; }],
    ['heater unit', stock, d => { d.tech = { ...(d.tech ?? { rows: {} }), rows: { ...(d.tech?.rows ?? {}), heater: 'one' }, heaters: [{ product: HEATER_PRODUCTS[1].id }] } as never; }],
    ['kit onto an owned-filter tank', () => { const st = stock(); st.edit(s => { useItem(s, 'filter', FILTER_PRODUCTS[0].id); setOwned(s, 'filter', FILTER_PRODUCTS[0].id, true); }); return st; }, d => chooseCommercial(d, { m: getTankModel('n_flex_9gal')! } as never)],
    ['a different tank on a kit tank (kit released)', kitStore, d => { const m = getTankModel('g20l')!; d.tank = tankFromModel(m); d.product = { model: m.id } as never; }],
  ];
  for (const [name, mk, edit] of cases) it(name, () => {
    clearPairCache();
    const st = mk(), p = propOf(st, edit), pc = proposalCost(st, p, P);
    expect(pc).not.toBeNull();
    expect(applyProposal(st, p).ok).toBe(true);
    const h = checksModel(st.tank, st.scene.active, st.scene.units, P).cost!;
    expect(figs(pc!)).toBe(figs(h));
  });
  // On the build before QA20b, proposalCost never read baseRev (only discover.tsx hid it); QA20b's prepareProposal now refuses a stale proposal in both Apply and the estimate.
  it('a stale proposal gets no estimate and Apply refuses it (prepareProposal)', () => {
    const st = new Store(freshScene()), p = propOf(st, d => { d.light = { ...d.light, product: LIGHT_PRODUCTS[1].id } as never; });
    st.edit(t => { t.light = { ...t.light, watts: 33 } as never; });
    expect(applyProposal(st, p)).toMatchObject({ ok: false, reason: 'stale' });
    expect(proposalCost(st, p, P)).toBeNull();
  });
  // A proposal that locks refuse: no figure either.
  it('a lock-refused proposal gets no estimate', () => {
    const st = new Store(freshScene()), p = propOf(st, d => { d.locks = { objects: [{ target: 'light' }], roster: [] } as never; });
    expect(applyProposal(st, p).ok).toBe(false);
    expect(proposalCost(st, p, P)).toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------- L5 (neighbouring paths)
describe('L5: other Equipment paths on a kit tank (QA19 only guards "Use")', () => {
  // "I have this" on a filter that is not the kit's writes that filter into the gear model as IN USE while the design keeps the kit's filter, with no question and no note.
  it('owning a different filter leaves the model and the design agreeing on the filter in use', () => {
    const st = kitStore(), fB = FILTER_PRODUCTS[1].id;
    expect(gearItemOf(st.tank, 'filter')).toBe('generic');
    st.edit(s => setOwned(s, 'filter', fB, true));
    expect(gearOfTank(st.tank).filter?.use).toBe(gearItemOf(st.tank, 'filter'));
  });
});
