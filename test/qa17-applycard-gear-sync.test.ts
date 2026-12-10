// QA17 (R349 residual, QA16 3/3 on live 5325): the Discover card's Apply goes through applyCard, not applyProposal; it must reconcile the equipment model too,
// inside the same undo step, so Undo / Redo carry the model and the design together.
import { describe, expect, it, beforeEach } from 'vitest';
import { Store } from '../src/scene/store';
import { applyCard } from '../src/ui/discover/logic';
import type { DiscoveryProposal } from '../src/scene/discover';
import { filterUnits, heaterUnits, techOf } from '../src/scene/tech';
import { useItem, setOwned } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, HEATER_PRODUCTS } from '../src/data/gearCatalog';
import { clearPairCache } from '../src/scene/pairGen';
import type { TankSetup } from '../src/scene/types';

const [fA, fB] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id], [hA, hB] = [HEATER_PRODUCTS[0].id, HEATER_PRODUCTS[1].id];
beforeEach(() => clearPairCache());
const gear = (S: TankSetup) => S.brief?.project?.gear;

/** A card shaped like a "Whole tank" one: whole `tech` replaced, no gear model, no ownership flags. */
function card(st: Store, filter: string, heater: string): DiscoveryProposal {
  const other = new Store(); other.edit(s => { useItem(s, 'filter', filter); useItem(s, 'heater', heater); });
  return { baseRev: st.rev, scope: ['tank'], summary: 'swap gear', delta: { set: { tech: structuredClone(other.tank.tech) } }, source: 'test', size: 1, gear: ['filtration'] } as unknown as DiscoveryProposal;
}

for (const keep of [false, true]) describe(`applyCard keep=${keep}`, () => {
  it('not owned: the model names the new pair, nothing is marked owned, the old items stay owned', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); useItem(s, 'heater', hA); setOwned(s, 'heater', hA, true); });
    expect(applyCard(st, card(st, fB, hB), keep).ok).toBe(true);
    expect(filterUnits(techOf(st.tank))[0].product).toBe(fB);
    expect(gear(st.tank)?.filter?.use).toBe(fB); expect(gear(st.tank)?.heater?.use).toBe(hB);
    expect(filterUnits(techOf(st.tank))[0].owned).toBeFalsy(); expect(heaterUnits(techOf(st.tank))[0].owned).toBeFalsy();
    expect(gear(st.tank)?.filter?.owned).toEqual([fA]);
  });
  it('owned: a card that picks an item the person owns marks the unit owned', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fB, true); useItem(s, 'heater', hA); });
    expect(applyCard(st, card(st, fB, hA), keep).ok).toBe(true);
    expect(gear(st.tank)?.filter?.use).toBe(fB);
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
  });
  it('Undo restores design and model; Redo reapplies the applied pair, not the stale one', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); useItem(s, 'heater', hA); });
    const before = JSON.stringify(st.tank);
    applyCard(st, card(st, fB, hB), keep); const after = JSON.stringify(st.tank);
    st.undo(); expect(JSON.stringify(st.tank)).toBe(before);
    expect(gear(st.tank)?.filter?.use).toBe(fA); expect(gear(st.tank)?.heater?.use).toBe(hA);
    st.redo(); expect(JSON.stringify(st.tank)).toBe(after);
    expect(gear(st.tank)?.filter?.use).toBe(fB); expect(gear(st.tank)?.heater?.use).toBe(hB);
    expect(filterUnits(techOf(st.tank))[0].product).toBe(fB);
  });
});
