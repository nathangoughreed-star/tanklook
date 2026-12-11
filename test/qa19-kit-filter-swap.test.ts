// QA19 #3 + block 3 (R351): a gear pick on a kit tank is never silently discarded, and the scope / lock policy for a kit swap is explicit.
import { describe, expect, it } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { applyProposal, checkProposal, deltaBetween, type Proposal } from '../src/scene/proposal';
import { acceptPlan } from '../src/ui/ab/logic';
import type { CandidateRecord, DiscoverySession } from '../src/scene/discoveryTypes';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel } from '../src/data/tanks';
import { TABS, type Tab } from '../src/scene/scope';
import { gearItemOf, gearOfTank, keepGear } from '../src/scene/gearOwn';
import { pickItem, useItem } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { breakNote } from '../src/scene/integrated';

const [fA, fB] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id], L2 = LIGHT_PRODUCTS[1].id;
const kitSnap = (st: Store) => { const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel('n_flex_9gal')! } as never); return d; };
const kitProposal = (st: Store, scope: Tab[] = [...TABS]): Proposal => ({ baseRev: st.rev, scope, delta: deltaBetween(st.tank, kitSnap(st)), summary: 'kit' });
function kitTank(withModel = true) {
  const st = new Store(freshScene());
  if (withModel) st.edit(s => { useItem(s, 'filter', fA); });   // an Equipment-screen model exists before the kit goes on
  expect(applyProposal(st, kitProposal(st)).ok).toBe(true);
  expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearItemOf(st.tank, 'filter')).toBe('generic');   // fixture: the kit's own filter is on
  if (withModel) expect(gearOfTank(st.tank).filter?.use).toBe('generic');
  return st;
}

describe('1. Equipment "Use" on a kit tank asks before leaving the kit (integrated.ts breakNote / releaseProduct)', () => {
  it('fixture: the kit has a break note for its filter', () => { const st = kitTank(); expect(breakNote(st.tank, 'filter')).toMatch(/comes with its own filter.*custom tank/); });
  it('cancel keeps the kit: design, model and kit unchanged, nothing asked twice', () => {
    const st = kitTank(), json = JSON.stringify(st.tank), msgs: string[] = [];
    expect(pickItem(st, 'filter', fB, m => { msgs.push(m); return false; })).toBe(false);
    expect(msgs).toEqual([breakNote(st.tank, 'filter')]); expect(JSON.stringify(st.tank)).toBe(json);
    expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearItemOf(st.tank, 'filter')).toBe('generic'); expect(gearOfTank(st.tank).filter?.use).toBe('generic');
  });
  it('confirm leaves the kit: the picked filter is on the design AND in the model, the tank is custom, one Undo brings the kit back', () => {
    const st = kitTank(), json = JSON.stringify(st.tank);
    expect(pickItem(st, 'filter', fB, () => true)).toBe(true);
    expect(st.tank.integrated).toBeUndefined(); expect(gearItemOf(st.tank, 'filter')).toBe(fB); expect(gearOfTank(st.tank).filter?.use).toBe(fB);
    st.undo(); expect(JSON.stringify(st.tank)).toBe(json); expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearItemOf(st.tank, 'filter')).toBe('generic');
  });
  it('picking what the kit already has asks nothing; a light the kit supplies asks too', () => {
    const st = kitTank(); let asked = 0;
    expect(pickItem(st, 'filter', 'generic', () => { asked++; return false; })).toBe(true); expect(asked).toBe(0); expect(st.tank.integrated?.kit).toBeTruthy();
    expect(pickItem(st, 'light', L2, m => { asked++; return /light/.test(m); })).toBe(true); expect(asked).toBe(1); expect(st.tank.integrated).toBeUndefined(); expect(st.tank.light.product).toBe(L2);
  });
  it('Must-use on the kit filter: the pick still asks first; on yes the kit goes and the lock is not silently dropped (model keeps the kit filter locked or the new one in use)', () => {
    const st = kitTank(); st.edit(s => { keepGear(s, 'filter', 'generic'); });
    expect(gearOfTank(st.tank).filter?.locked).toContain('generic');   // fixture
    let asked = 0; expect(pickItem(st, 'filter', fB, () => { asked++; return false; })).toBe(false); expect(asked).toBe(1);
    expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearOfTank(st.tank).filter?.locked).toContain('generic');
    expect(pickItem(st, 'filter', fB, () => true)).toBe(true);
    expect(gearItemOf(st.tank, 'filter')).toBe(fB); expect(gearOfTank(st.tank).filter?.use).toBe(fB);
    expect(gearOfTank(st.tank).filter?.locked).toContain('generic');   // the Must-use entry is still the person's, untouched by the release
  });
  it('a custom (non-kit) tank is unaffected: no question', () => {
    const st = new Store(freshScene()); let asked = 0; expect(pickItem(st, 'filter', fB, () => { asked++; return false; })).toBe(true);
    expect(asked).toBe(0); expect(gearItemOf(st.tank, 'filter')).toBe(fB);
  });
});

describe('2. scope vs locks for a kit swap: gear is part of the tank tab, so the raw delta and the landed kit design name the same tabs', () => {
  it('tank-only scope kit swap: accepted, and its touches already include the tank tab that carries the kit gear', () => {
    const st = new Store(freshScene()); const c = checkProposal(st.tank, kitProposal(st, ['tank']));
    expect(c.ok).toBe(true); expect(c.touches.tabs).toEqual(['tank']); expect(c.outside).toEqual([]);
    expect(c.after.integrated?.kit).toBeTruthy(); expect(c.after.tech?.filters ?? c.after.tech?.rows.filter).toBeDefined();   // returned `after` is the landed (kit-normalized) design
    expect(applyProposal(st, kitProposal(st, ['tank'])).ok).toBe(true);
  });
  it('tank-only scope kit swap against a Must-use filter: refused as a lock violation, not a scope one', () => {
    const st = new Store(freshScene()); st.edit(s => { useItem(s, 'filter', fA); keepGear(s, 'filter', fA); });
    const r = applyProposal(st, kitProposal(st, ['tank']));
    expect(r.ok).toBe(false); if (!r.ok && r.reason !== 'stale') expect(r.reason).toBe('locks'); expect(gearItemOf(st.tank, 'filter')).toBe(fA);
  });
  it('a non-tank edit on an existing kit tank (animals-only scope, a fish added) is accepted and leaves the kit gear alone', () => {
    const st = kitTank(false), before = JSON.stringify([st.tank.light, st.tank.tech]);
    const d = structuredClone(st.tank); d.fish.push({ ...structuredClone(d.fish[0] ?? { id: 1, species: 'neon', x: 0, y: 0, depth: 0, yaw: 0, pitch: 0, roll: 0, bend: 0 }), id: 99, uid: 'f-qa19' } as never);
    const r = applyProposal(st, { baseRev: st.rev, scope: ['animals'], delta: deltaBetween(st.tank, d), summary: 'fish' });
    expect(r.ok).toBe(true); expect(JSON.stringify([st.tank.light, st.tank.tech])).toBe(before); expect(st.tank.integrated?.kit).toBeTruthy();
  });
  it('A/B Make It Yours (acceptPlan -> applyProposal) follows the same policy: refused on a Must-use filter, accepted without one', () => {
    const rec = (s: Store) => ({ id: 'r', sessionId: 's', createdAt: 0, baseRev: s.rev, purpose: 'explore', snapshot: kitSnap(s), facts: { title: 'kit', habitat: 'Freshwater', gallons: 9, newSpendUsd: { lo: 0, mean: 0, hi: 0, est: true }, weeklyMin: { lo: 0, mean: 0, hi: 0, est: true }, difficulty: 'Beginner', toBuy: [], reused: [], mustUse: [], stocking: [], plants: [], hardscape: [], substrate: [] } }) as unknown as CandidateRecord;
    const sess = { id: 's', baseRev: 0, scope: [...TABS], freezes: [], direction: 'unsure', comparisons: [], status: 'active' } as unknown as DiscoverySession;
    const locked = new Store(freshScene()); locked.edit(s => { useItem(s, 'filter', fA); keepGear(s, 'filter', fA); });
    expect(acceptPlan(locked, rec(locked), sess).ok).toBe(false); expect(gearItemOf(locked.tank, 'filter')).toBe(fA);
    const free = new Store(freshScene()); expect(acceptPlan(free, rec(free), sess).ok).toBe(true); expect(free.tank.integrated?.kit).toBeTruthy();
  });
});
