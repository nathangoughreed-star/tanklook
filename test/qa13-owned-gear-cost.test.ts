// QA13 (R346): "I own it" on the Equipment screen must make the item $0 everywhere the cost is read (demand totals, cost lines),
// not only on the Equipment row. Found by the deployed DQA-04 04C run on 5280 (owned Tetra Whisper IQ 20 still $23 in the cost panel).
import { describe, expect, it } from 'vitest';
import { Store } from '../src/scene/store';
import { demandOf, setupOf } from '../src/demand/engine';
import { defaultProfile } from '../src/demand/types';
import { ownedGearLines } from '../src/scene/ownedGear';
import { filterUnits, heaterUnits, techOf } from '../src/scene/tech';
import { useItem, setOwned, categoryView } from '../src/shell/logic/equipment';
import { FILTER_PRODUCTS, HEATER_PRODUCTS } from '../src/data/gearCatalog';

const P = defaultProfile();
const filterLine = (S: Store['tank']) => demandOf(S, P).items.find(i => i.key === 'filter');
const setup = (S: Store['tank']) => demandOf(S, P).totals.setupUsd;

describe('QA13 owned gear costs $0 everywhere', () => {
  it('an owned filter has no set-up price, drops the total, and is listed as "you have"', () => {
    const st = new Store(), id = FILTER_PRODUCTS[0].id;
    st.edit(s => useItem(s, 'filter', id));
    const before = setup(st.tank), priced = filterLine(st.tank)?.setup?.mode ?? 0;
    expect(priced).toBeGreaterThan(5);
    st.edit(s => setOwned(s, 'filter', id, true));
    expect(categoryView(st.tank, 'filter', 'in').owned[0].price).toBe('Owned · $0');
    expect(filterLine(st.tank)?.setup).toBeUndefined();
    expect(setup(st.tank)).toBeLessThan(before - 5);
    expect(ownedGearLines(st.tank).some(l => l.label.startsWith('Filter'))).toBe(true);
    st.edit(s => setOwned(s, 'filter', id, false));   // un-owning prices it again
    expect(setup(st.tank)).toBeCloseTo(before, 6);
  });
  it('an owned heater has no set-up price, and switching the one in use to a bought one prices it', () => {
    const st = new Store(), [a, b] = [HEATER_PRODUCTS[0].id, HEATER_PRODUCTS[1].id];
    st.edit(s => { useItem(s, 'heater', a); setOwned(s, 'heater', a, true); });
    expect(heaterUnits(techOf(st.tank))[0].owned).toBe(true);
    expect(st.tank.brief?.project?.gear?.heater?.owned).toEqual([a]);
    st.edit(s => useItem(s, 'heater', b));
    expect(heaterUnits(techOf(st.tank))[0].owned).toBeFalsy();
    expect(demandOf(st.tank, P).items.find(i => i.key === 'heater')?.setup?.mode).toBeGreaterThan(5);
    st.edit(s => useItem(s, 'heater', a));
    expect(heaterUnits(techOf(st.tank))[0].owned).toBe(true);
  });
  it('owning the filter in use keeps one consistent filter unit (no second unit)', () => {
    const st = new Store(), id = FILTER_PRODUCTS[0].id;
    st.edit(s => useItem(s, 'filter', id));
    const n = filterUnits(techOf(st.tank)).length;
    st.edit(s => setOwned(s, 'filter', id, true));
    expect(filterUnits(techOf(st.tank)).length).toBe(n);
  });
  it('owning an item that is NOT the one on the design leaves the design unit priced', () => {
    const st = new Store(), [a, b] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id];
    st.edit(s => useItem(s, 'filter', a));
    const before = setup(st.tank);
    st.edit(s => setOwned(s, 'filter', b, true));   // owned, but filter a is in use on the design
    expect(filterUnits(techOf(st.tank))[0].owned).toBeFalsy();
    expect(setup(st.tank)).toBeCloseTo(before, 6);
  });
});

describe('QA13 (b) probe: a price override moves the total by the line change', () => {
  it('the header total moves by exactly the change in the overridden line (same setupOf)', () => {
    const st = new Store(); st.edit(s => useItem(s, 'filter', FILTER_PRODUCTS[0].id)); const S0 = st.tank, a = demandOf(S0, P), line = a.items.find(i => i.key === 'filter')!;
    const was = setupOf(line);
    const S1 = { ...S0, priceOverrides: { ...(S0.priceOverrides ?? {}), filter: 41 } }, b = demandOf(S1, P);
    expect(setupOf(b.items.find(i => i.key === 'filter')!)).toBeCloseTo(41, 6);
    expect(a.totals.setupUsd - b.totals.setupUsd).toBeCloseTo(was - 41, 6);
  });
});
