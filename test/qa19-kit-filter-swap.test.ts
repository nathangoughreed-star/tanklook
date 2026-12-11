// QA19 (R351) defect 3, characterization: on a kit tank, a Discover filter swap. What does the user end up with: the design, or the gear model?
import { describe, expect, it } from 'vitest';
import { freshScene } from '../src/scene/freshScene';
import { Store } from '../src/scene/store';
import { applyProposal, deltaBetween } from '../src/scene/proposal';
import { applyCard } from '../src/ui/discover/logic';
import type { DiscoveryProposal } from '../src/scene/discover';
import { chooseCommercial } from '../src/shell/logic/tank';
import { getTankModel } from '../src/data/tanks';
import { TABS, type Tab } from '../src/scene/scope';
import { gearItemOf, gearOfTank } from '../src/scene/gearOwn';
import { useItem } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS } from '../src/data/gearCatalog';
import { filterUnits, techOf } from '../src/scene/tech';
import { pickFilterProduct } from '../src/scene/techEdit';

const fB = FILTER_PRODUCTS[1].id;
function kitTank() {
  const st = new Store(freshScene()); const d = structuredClone(st.tank); chooseCommercial(d, { m: getTankModel('n_flex_9gal')! } as never);
  expect(applyProposal(st, { baseRev: st.rev, scope: [...TABS] as Tab[], delta: deltaBetween(st.tank, d), summary: 'kit' }).ok).toBe(true);
  return st;
}
describe('QA19 #3: kit tank, filter swap', () => {
  it('Discover card Apply (gear filter): design and gear model end up agreeing', () => {
    const st = kitTank(); expect(st.tank.integrated?.kit).toBeTruthy();
    const want = structuredClone(st.tank); want.tech = pickFilterProduct(want, 0, fB);
    const card = { baseRev: st.rev, scope: [...TABS] as Tab[], delta: deltaBetween(st.tank, want), summary: 'swap', source: 't', size: 1, gear: ['filter'] } as unknown as DiscoveryProposal;
    const r = applyCard(st, card, false);
    const design = gearItemOf(st.tank, 'filter'), model = gearOfTank(st.tank).filter?.use;
    console.log('QA19#3', JSON.stringify({ ok: r.ok, design, model, units: filterUnits(techOf(st.tank)).map(u => u.product ?? u.kind) }));
    expect(model ?? design).toBe(design);   // no disagreement either way
  });
  it('Equipment screen useItem on a kit tank: design and model agree', () => {
    const st = kitTank(); st.edit(s => { useItem(s, 'filter', fB); });
    const design = gearItemOf(st.tank, 'filter'), model = gearOfTank(st.tank).filter?.use;
    console.log('QA19#3b', JSON.stringify({ design, model }));
    expect(model ?? design).toBe(design);
  });
});
