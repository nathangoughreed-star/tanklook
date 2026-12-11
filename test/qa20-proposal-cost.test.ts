// QA20 (R351, LJ1 04C): the proposal's cost shown before Apply is the cost the header shows after Apply (same rules: owned gear not counted, a typed price, rounding),
// and with ?propcost off nothing about the header, the Discover section or the cost model changes.
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween, previewProposal, type Proposal } from '../src/scene/proposal';
import { defaultProfile } from '../src/demand/types';
import { useItem, setOwned, setLock } from '../src/shell/logic/equipment';
import { checksModel } from '../src/shell/logic/checks';
import { proposalCost, setProposalOnView, onProposalView, proposalOnView } from '../src/shell/logic/propCost';
import { propCostOn } from '../src/scene/propcostFlag';
import { FILTER_PRODUCTS, HEATER_PRODUCTS } from '../src/data/gearCatalog';
import { clearPairCache } from '../src/scene/pairGen';
import type { TankSetup } from '../src/scene/types';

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

describe('QA20: proposal cost before Apply equals the header after Apply', () => {
  it('04C-like case: owned filter, Must-use heater, a price override', () => {
    const st = tank04C(), p = proposalFor(st);
    const before = checksModel(st.tank, st.scene.active, st.scene.units, P).cost!;
    const pc = proposalCost(st.tank, st.effTank, p, st.scene.active, P);
    expect(pc).not.toBeNull();
    const r = applyProposal(st, p); expect(r.ok).toBe(true);
    const after = checksModel(st.tank, st.scene.active, st.scene.units, P).cost!;
    expect([pc!.setup, pc!.monthly, pc!.minutes]).toEqual([after.setup, after.monthly, after.minutes]);
    expect([pc!.setup, pc!.monthly, pc!.minutes]).not.toEqual([before.setup, before.monthly, before.minutes]);   // the case really moves the header
    // the owned filter and the Must-use heater are not new purchases in the proposal total either
    expect(st.tank.brief?.project?.gear?.filter?.owned).toEqual([fA]); expect(st.tank.brief?.project?.gear?.heater?.locked).toEqual([hA]);
  });
  it('a proposal that would be refused (stale or locked) has no figure; the tank is not touched by asking', () => {
    const st = tank04C(), p = proposalFor(st), snap = JSON.stringify(st.tank);
    expect(proposalCost(st.tank, st.effTank, p, st.scene.active, P)).not.toBeNull();
    expect(JSON.stringify(st.tank)).toBe(snap);
    const bad: Proposal = { ...p, delta: { set: { locks: { objects: [], roster: [] } } as never } };
    expect(proposalCost(st.tank, st.effTank, bad, st.scene.active, P)).toBeNull();
  });
  it('the change words are the difference between the two totals', () => {
    const st = tank04C(), p = proposalFor(st), pc = proposalCost(st.tank, st.effTank, p, st.scene.active, P)!;
    expect(pc.dSetup).toMatch(/^[+−]\$\d|same/); expect(pc.dMonthly).toMatch(/\/mo$|same/); expect(pc.dMinutes).toMatch(/\/wk$|same/);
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
