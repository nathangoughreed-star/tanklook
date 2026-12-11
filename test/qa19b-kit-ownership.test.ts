// QA19 block 2 (R351, ChatGPT review of FC1): kit swaps through every Apply path, Guided ownership vs the model / cost / reload, and layout.comp reload normalization.
import { beforeEach, describe, expect, it } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween, type Proposal } from '../src/scene/proposal';
import { applyCard } from '../src/ui/discover/logic';
import type { DiscoveryProposal } from '../src/scene/discover';
import { acceptPlan } from '../src/ui/ab/logic';
import type { CandidateRecord, DiscoverySession } from '../src/scene/discoveryTypes';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel } from '../src/data/tanks';
import { TABS, type Tab } from '../src/scene/scope';
import { gearItemOf, gearOfTank, isOwned, keepGear } from '../src/scene/gearOwn';
import { useItem, setOwned } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, HEATER_PRODUCTS, LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import { filterUnits, heaterUnits, techOf } from '../src/scene/tech';
import { applyOwned, emptyOwned } from '../src/ui/ownedGear';
import { clearPairCache } from '../src/scene/pairGen';
import { parseScene } from '../src/scene/validate';
import { planOf } from '../src/scene/plan';
import type { TankSetup } from '../src/scene/types';

const [fA, fB] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id], [hA, hB] = [HEATER_PRODUCTS[0].id, HEATER_PRODUCTS[1].id], [L1, L2] = [LIGHT_PRODUCTS[0].id, LIGHT_PRODUCTS[1].id];
const KIT = 'n_flex_9gal';
beforeEach(() => clearPairCache());
const mk = (lock = false) => { const st = new Store(freshScene()); st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); useItem(s, 'heater', hA); if (lock) keepGear(s, 'filter', fA); }); return st; };
const kitSnap = (st: Store) => { const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel(KIT)! } as never); return d; };
const kitProposal = (st: Store): Proposal => ({ baseRev: st.rev, scope: [...TABS] as Tab[], delta: deltaBetween(st.tank, kitSnap(st)), summary: 'kit' });
const rec = (st: Store) => ({ id: 'r', sessionId: 's', createdAt: 0, baseRev: st.rev, purpose: 'explore', snapshot: kitSnap(st), facts: { title: 'kit', habitat: 'Freshwater', gallons: 9, newSpendUsd: { lo: 0, mean: 0, hi: 0, est: true }, weeklyMin: { lo: 0, mean: 0, hi: 0, est: true }, difficulty: 'Beginner', toBuy: [], reused: [], mustUse: [], stocking: [], plants: [], hardscape: [], substrate: [] } }) as unknown as CandidateRecord;
const sess = { id: 's', baseRev: 0, scope: [...TABS], freezes: [], direction: 'unsure', comparisons: [], status: 'active' } as unknown as DiscoverySession;
const card = (st: Store) => ({ ...kitProposal(st), source: 'test', size: 1, gear: ['integrated kit'] }) as unknown as DiscoveryProposal;

describe('1. kit swap against a Must-use filter, every Apply path', () => {
  it('fixture: the locked design holds fA as Must-use, and the kit would replace it', () => {
    const st = mk(true); expect(gearItemOf(st.tank, 'filter')).toBe(fA); expect(gearOfTank(st.tank).filter?.locked).toContain(fA);
    expect(kitSnap(st).integrated?.kit).toBeTruthy();
  });
  it('Discover card (applyCard): refused with a lock violation, design and model untouched', () => {
    const st = mk(true), json = JSON.stringify(st.tank); const r = applyCard(st, card(st), false);
    expect(r.ok).toBe(false); if (!r.ok) expect(r.reason).toBe('locks');
    expect(JSON.stringify(st.tank)).toBe(json); expect(st.tank.integrated).toBeUndefined();
  });
  it('A/B Make It Yours (acceptPlan): refused, nothing written', () => {
    const st = mk(true), json = JSON.stringify(st.tank); const r = acceptPlan(st, rec(st), sess);
    expect(r.ok).toBe(false); expect(JSON.stringify(st.tank)).toBe(json);
  });
  it('A/B Make It Yours with no lock: accepted, model follows the kit', () => {
    const st = mk(); expect(acceptPlan(st, rec(st), sess).ok).toBe(true);
    expect(st.tank.integrated?.kit).toBeTruthy(); expect(gearOfTank(st.tank).filter?.use).toBe(gearItemOf(st.tank, 'filter'));
  });
  it('COMPATIBLE kit: a Must-use filter the kit itself supplies is accepted, and the model stays consistent', () => {
    const st = mk(); expect(applyProposal(st, kitProposal(st)).ok).toBe(true);
    const kitFilter = gearItemOf(st.tank, 'filter'); st.edit(s => { keepGear(s, 'filter', kitFilter); });
    expect(gearOfTank(st.tank).filter?.locked).toContain(kitFilter);   // fixture: the lock is on the kit's own filter
    const r = applyProposal(st, { baseRev: st.rev, scope: [...TABS] as Tab[], delta: deltaBetween(st.tank, kitSnap(st)), summary: 'same kit again' });
    expect(r.ok).toBe(true); expect(gearItemOf(st.tank, 'filter')).toBe(kitFilter); expect(gearOfTank(st.tank).filter?.use).toBe(kitFilter);
    expect(gearOfTank(st.tank).filter?.locked).toContain(kitFilter);
  });
});

describe('2. Guided "What you have" (applyOwned) vs the model, the next Equipment tap, cost and reload', () => {
  const reload = (S: TankSetup): TankSetup => parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [S], active: 0 }))).scene.tanks[0];
  const unitOf = (S: TankSetup, cat: 'filter' | 'heater' | 'light') => cat === 'light' ? S.light : (cat === 'filter' ? filterUnits(techOf(S)) : heaterUnits(techOf(S)))[0];
  const cases = [['filter', fB, fA], ['heater', hB, hA], ['light', L2, L1]] as const;
  for (const [cat, pick, other] of cases) {
    describe(cat, () => {
      const OTHER_CAT = cat === 'filter' ? 'heater' : 'filter', OTHER_ITEM = cat === 'filter' ? hA : fA;
      function sheet() {
        const st = new Store(freshScene());
        st.edit(s => { useItem(s, cat, other); useItem(s, OTHER_CAT, OTHER_ITEM); setOwned(s, OTHER_CAT, OTHER_ITEM, true); });   // an Equipment-screen model exists, plus another owned item
        const o = emptyOwned(); o.on.add(cat); if (cat === 'filter') o.filterKind = filterUnits(techOf(st.tank))[0]?.kind ?? 'hob'; (o as unknown as Record<string, string>)[cat] = pick;
        st.edit(s => applyOwned(s, o), { coalesce: 'owned' });
        return st;
      }
      it('the model and the unit agree right after the sheet', () => {
        const st = sheet(); expect(unitOf(st.tank, cat).owned).toBe(true); expect(gearOfTank(st.tank)[cat]?.use).toBe(pick); expect(isOwned(gearOfTank(st.tank), cat, pick)).toBe(true);
      });
      it('the next Equipment tap in the category keeps the flag; another owned item survives', () => {
        const st = sheet(); st.edit(s => { setOwned(s, cat, other, true); });
        expect(unitOf(st.tank, cat).owned).toBe(true); expect(isOwned(gearOfTank(st.tank), OTHER_CAT, OTHER_ITEM)).toBe(true);
      });
      it('the owned item is not counted as a purchase, and a save / reload round trip keeps flag, model and cost', () => {
        const st = sheet(), cost = (S: TankSetup) => JSON.stringify(planOf(S, undefined, Date.UTC(2026, 11, 11)).rows);
        const before = cost(st.tank), r = reload(st.tank);
        expect(unitOf(r, cat).owned).toBe(true); expect(gearOfTank(r)[cat]?.use).toBe(pick); expect(cost(r)).toBe(before);
        const unowned = structuredClone(st.tank); const u = unitOf(unowned, cat) as { owned?: boolean }; delete u.owned;
        const [un, ow] = [planOf(unowned, undefined, Date.UTC(2026, 11, 11)).setupUsd, planOf(st.tank, undefined, Date.UTC(2026, 11, 11)).setupUsd];
        if (cat === 'heater') expect(un).toBeGreaterThanOrEqual(ow);   // the default room needs no heater, so nothing is priced either way: owned must still never cost more
        else expect(un).toBeGreaterThan(ow);   // owned = $0 in the total
      });
    });
  }
  it('a Must-use lock on another category survives the sheet', () => {
    const st = new Store(freshScene()); st.edit(s => { useItem(s, 'heater', hA); keepGear(s, 'heater', hA); });
    expect(gearOfTank(st.tank).heater?.locked).toContain(hA);   // fixture
    const o = emptyOwned(); o.on.add('filter'); o.filterKind = 'hob'; o.filter = fB; st.edit(s => applyOwned(s, o));
    expect(gearOfTank(st.tank).heater?.locked).toContain(hA); expect(gearItemOf(st.tank, 'heater')).toBe(hA);
  });
});

describe('3. layout.comp: "any" and absent', () => {
  const rt = (S: TankSetup) => parseScene(JSON.parse(JSON.stringify({ ...defaultScene(), tanks: [S], active: 0 }))).scene.tanks[0];
  it('an explicit non-default value survives reload', () => { const S = structuredClone(defaultSetup()); S.layout.comp = 'mound'; expect(rt(S).layout.comp).toBe('mound'); });
  it('"any" and absent drive identical behavior and normalize to one canonical form', () => {
    const a = structuredClone(defaultSetup()), b = structuredClone(defaultSetup()); a.layout.comp = 'any'; delete b.layout.comp;
    const ra = rt(a), rb = rt(b);
    expect(ra.layout.comp).toBe(rb.layout.comp);
    expect(JSON.stringify(rt(ra))).toBe(JSON.stringify(ra));   // canonical: a second round trip changes nothing
    expect(JSON.stringify(ra.items)).toBe(JSON.stringify(rb.items));
  });
});
