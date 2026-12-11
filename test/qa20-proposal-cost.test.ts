// QA20 (R351, LJ1 04C): the proposal's cost shown before Apply is the cost the header shows after Apply (same rules: owned gear not counted, a typed price, rounding),
// and with ?propcost off nothing about the header, the Discover section or the cost model changes.
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween, previewProposal, type Proposal } from '../src/scene/proposal';
import { defaultProfile } from '../src/demand/types';
import { useItem, setOwned, setLock } from '../src/shell/logic/equipment';
import { checksModel, demandFor, usd } from '../src/shell/logic/checks';
import { readFileSync } from 'node:fs';
import { proposalCost, ideaUpdate, changeWord, setProposalOnView, onProposalView, proposalOnView } from '../src/shell/logic/propCost';
import { propCostOn } from '../src/scene/propcostFlag';
import { FILTER_PRODUCTS, HEATER_PRODUCTS } from '../src/data/gearCatalog';
import { clearPairCache } from '../src/scene/pairGen';
import type { TankSetup } from '../src/scene/types';
import { freshScene } from '../src/scene/freshScene';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel } from '../src/data/tanks';
import { TABS } from '../src/scene/scope';
import { keepGear } from '../src/scene/gearOwn';

const P = defaultProfile();
const [fA] = [FILTER_PRODUCTS[0].id], [hA] = [HEATER_PRODUCTS[0].id];
beforeEach(() => clearPairCache());
afterEach(() => { delete (globalThis as unknown as { window?: unknown }).window; setProposalOnView(null); });

/** The 04C-like tank: an owned filter in use, a heater held with Must-use, a typed price on the tank line. */
function tank04C(): Store {
  const st = new Store();
  st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); useItem(s, 'heater', hA); setLock(s, 'heater', hA, true); });
  st.editTank(st.scene.active, t => { t.priceOverrides = { tank: 120 }; });
  return st;
}
/** A proposal the way Discover builds one: the whole result diffed against the tank (here a bigger light and more fish; the kept heater and owned filter untouched). */
function proposalFor(st: Store): Proposal {
  const draft = previewProposal(st.tank, { baseRev: st.rev, scope: [], summary: '', delta: {} }) as TankSetup;
  draft.light = { ...draft.light, type: 'led', count: 2, watts: 40 } as never;
  draft.fish = [...draft.fish, ...structuredClone(draft.fish).slice(0, 2)];
  return { baseRev: st.rev, scope: ['tank', 'plants', 'animals', 'hardscape', 'gear'] as never, delta: deltaBetween(st.tank, draft), summary: 'more light and fish' };
}

const header = (st: Store) => { const c = checksModel(st.tank, st.scene.active, st.scene.units, P).cost!; return [c.setup, c.monthly, c.minutes]; };
/** The estimate for `p`, then the real Apply, then the header the committed tank shows: the three must agree. Returns the estimate and the headers before / after. */
function parity(st: Store, p: Proposal) {
  const before = header(st), pc = proposalCost(st, p, P), t0 = demandFor(st.tank, st.scene.active, P).totals;
  expect(pc).not.toBeNull();
  expect(applyProposal(st, p).ok).toBe(true);
  const after = header(st), t1 = demandFor(st.tank, st.scene.active, P).totals;
  expect([pc!.setup, pc!.monthly, pc!.minutes]).toEqual(after);
  return { pc: pc!, before, after, t0, t1 };
}
const kitProposal = (st: Store): Proposal => { const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel('n_flex_9gal')! } as never); return { baseRev: st.rev, scope: [...TABS], delta: deltaBetween(st.tank, d), summary: 'kit' }; };

describe('QA20: proposal cost before Apply equals the header after Apply', () => {
  it('04C-like case: owned filter, Must-use heater, a price override', () => {
    const st = tank04C(), r = parity(st, proposalFor(st));
    expect(r.after).not.toEqual(r.before);   // the case really moves the header
    expect(st.tank.brief?.project?.gear?.filter?.owned).toEqual([fA]); expect(st.tank.brief?.project?.gear?.heater?.locked).toEqual([hA]);
  });
  it('an integrated kit swap (the Store lays the kit gear on after the proposal)', () => {
    const st = new Store(freshScene()); st.edit(s => { useItem(s, 'filter', fA); });
    const r = parity(st, kitProposal(st));
    expect(st.tank.integrated?.kit).toBeTruthy(); expect(r.after).not.toEqual(r.before);
  });
  it('a kit tank where the proposal sets its own light: the kit gear is held back, the estimate follows', () => {
    const st = new Store(freshScene()); expect(applyProposal(st, kitProposal(st)).ok).toBe(true);
    const draft = structuredClone(st.tank); draft.light = { ...draft.light, watts: 99, count: 3 } as never;
    parity(st, { baseRev: st.rev, scope: [...TABS], delta: deltaBetween(st.tank, draft), summary: 'light on a kit' });
  });
  it('held gear (A/B Keep): a kept filter stays, the proposal changes the rest', () => {
    const st = new Store(); st.edit(s => { useItem(s, 'filter', fA); keepGear(s, 'filter', fA); });
    const r = parity(st, proposalFor(st));
    expect(st.tank.brief?.project?.gear?.filter?.locked).toContain(fA); expect(r.after).not.toEqual(r.before);
  });
  it('an altered price override carried by the proposal', () => {
    const st = tank04C(), draft = structuredClone(st.tank); draft.priceOverrides = { tank: 333 };
    const r = parity(st, { baseRev: st.rev, scope: [...TABS], delta: deltaBetween(st.tank, draft), summary: 'override' });
    expect(r.pc.dSetup).toBe(changeWord(r.t1.setupUsd - r.t0.setupUsd, usd, 0.5)); expect(r.t1.setupUsd).toBeGreaterThan(r.t0.setupUsd + 100);
  });
  it('the change words are the real amounts: from the totals, and within a dollar of the difference of the two header strings', () => {
    const st = tank04C(), r = parity(st, proposalFor(st)), num = (x: string) => Number(x.replace(/[^0-9.]/g, ''));
    expect(r.pc.dSetup).toBe(changeWord(r.t1.setupUsd - r.t0.setupUsd, usd, 0.5));
    expect(r.pc.dMonthly).toBe(changeWord(r.t1.upkeepUsdMo - r.t0.upkeepUsdMo, usd, 0.5, '/mo'));
    expect(Math.abs(num(r.pc.dSetup) * (r.pc.dSetup.startsWith('−') ? -1 : 1) - (num(r.after[0]) - num(r.before[0])))).toBeLessThanOrEqual(1);
  });
  it('rounding boundary of the change word', () => {
    expect(changeWord(0.49, usd, 0.5)).toBe('same'); expect(changeWord(-0.49, usd, 0.5)).toBe('same');
    expect(changeWord(0.5, usd, 0.5)).toBe('+$1'); expect(changeWord(-0.5, usd, 0.5)).toBe('−$1');
    expect(changeWord(1.5, usd, 0.5)).toBe('+$2'); expect(changeWord(579.6, usd, 0.5)).toBe('+$580'); expect(changeWord(0.7, usd, 0.5, '/mo')).toBe('+$1/mo');
  });
  it('STALE: the store moves while a result is on view: the estimate is gone and Apply refuses', () => {
    const st = tank04C(), p = proposalFor(st);
    expect(proposalCost(st, p, P)).not.toBeNull();
    st.edit(t => { t.priceOverrides = { tank: 150 }; });   // the design changed under the preview
    expect(proposalCost(st, p, P)).toBeNull();
    const snap = JSON.stringify(st.tank), r = applyProposal(st, p);
    expect(r.ok).toBe(false); expect(r.ok === false && r.reason).toBe('stale'); expect(JSON.stringify(st.tank)).toBe(snap);
  });
  it('a locked proposal has no figure; asking touches nothing', () => {
    const st = tank04C(), p = proposalFor(st), snap = JSON.stringify(st.tank);
    expect(proposalCost(st, p, P)).not.toBeNull(); expect(JSON.stringify(st.tank)).toBe(snap);
    const bad: Proposal = { ...p, delta: { set: { locks: { objects: [], roster: [] } } as never } };
    expect(proposalCost(st, bad, P)).toBeNull();
  });
});

describe('QA20: flag and publish/subscribe', () => {
  it('defaults OFF; on only with ?propcost', () => {
    expect(propCostOn('')).toBe(false); expect(propCostOn('?propcost=0')).toBe(false); expect(propCostOn('?propcost')).toBe(true);
    (globalThis as unknown as { window?: unknown }).window = { __propCost: true }; expect(propCostOn('')).toBe(true);
  });
  it('flag off: the header model is byte-identical with or without a proposal on view; a proposal on view is only held, never read by checksModel', () => {
    const st = tank04C(), p = proposalFor(st), m0 = JSON.stringify(checksModel(st.tank, st.scene.active, st.scene.units, P).cost, (_k, v) => typeof v === 'function' ? undefined : v);
    setProposalOnView(p);
    const m1 = JSON.stringify(checksModel(st.tank, st.scene.active, st.scene.units, P).cost, (_k, v) => typeof v === 'function' ? undefined : v);
    expect(m1).toBe(m0); expect(propCostOn('')).toBe(false);
  });
  it('subscribers hear the proposal and its removal', () => {
    const got: (Proposal | null)[] = [], off = onProposalView(x => got.push(x)), p = proposalFor(tank04C());
    setProposalOnView(p); setProposalOnView(null); off(); setProposalOnView(p);
    expect(got).toEqual([p, null]); expect(proposalOnView()).toBe(p);
  });
});

describe('QA28: the cost drawer keeps the idea on view (narrow screens)', () => {
  it('a clear while the drawer holds the idea is ignored; a new proposal wins; no hold means clear', () => {
    const p = proposalFor(tank04C());
    expect(ideaUpdate(null, true)).toEqual({ set: false, keep: true });
    expect(ideaUpdate(p, true)).toEqual({ set: true, keep: false });
    expect(ideaUpdate(null, false)).toEqual({ set: true, keep: false });
  });
  it('kept proposal still prices while fresh and gives null once the tank has moved (stale)', () => {
    const st = tank04C(), p = proposalFor(st);
    expect(proposalCost(st, p, P)).not.toBeNull();
    st.editTank(st.scene.active, t => { t.priceOverrides = { tank: 150 }; });
    expect(proposalCost(st, p, P)).toBeNull();
  });
  it('flag off: the header markup is the old one, and the flag is off', () => {
    const src = readFileSync('src/shell/App.tsx', 'utf8');
    expect(src).toContain(': m.cost ? <><b>{m.cost.setup}</b><span class="dim"> · {m.cost.monthly} · {m.cost.minutes}</span></>');
    expect(propCostOn()).toBe(false);
  });
});
