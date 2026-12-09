// QA15 (R349, R348b, R344 gaps): after a Discover Apply the equipment model follows the gear the proposal put on the design (and the owned flag with it);
// the cost panel's lines are the same figures the header total adds; the Discover preview names the light and its wattage truthfully and never shows the old generic row.
import { describe, expect, it, beforeEach } from 'vitest';
import { Store } from '../src/scene/store';
import { applyProposal, type Proposal } from '../src/scene/proposal';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { demandOf, setupOf } from '../src/demand/engine';
import { defaultProfile } from '../src/demand/types';
import { filterUnits, heaterUnits, techOf } from '../src/scene/tech';
import { useItem, setOwned } from '../src/shell/logic/equipment';
import { costView } from '../src/shell/logic/checks';
import { FILTER_PRODUCTS, HEATER_PRODUCTS } from '../src/data/gearCatalog';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { IN } from '../src/scene/physics';
import { emptyBrief } from '../src/ui/setupBrief';
import { clearPairCache } from '../src/scene/pairGen';
import { createInline } from '../src/ui/discover/logic';
import { gearLines } from '../src/ui/discover/gearDiff';
import type { TankSetup } from '../src/scene/types';

const P = defaultProfile();
const [fA, fB] = [FILTER_PRODUCTS[0].id, FILTER_PRODUCTS[1].id], [hA, hB] = [HEATER_PRODUCTS[0].id, HEATER_PRODUCTS[1].id];
beforeEach(() => clearPairCache());

/** A proposal that swaps the filter and heater the way a generator does: whole `tech` replaced, no ownership flags, no gear model. */
function swapProposal(st: Store, filter: string, heater: string): Proposal {
  const other = new Store(); other.edit(s => { useItem(s, 'filter', filter); useItem(s, 'heater', heater); });
  return { baseRev: st.rev, scope: ['tank'], summary: 'swap gear', delta: { set: { tech: structuredClone(other.tank.tech) } } };
}
const gear = (S: TankSetup) => S.brief?.project?.gear;

describe('R349: Apply keeps the gear model and the design one fact', () => {
  it('a replaced owned filter and heater: model names the new units, the new units are NOT marked owned, the old items stay owned', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); useItem(s, 'heater', hA); setOwned(s, 'heater', hA, true); });
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
    const r = applyProposal(st, swapProposal(st, fB, hB)); expect(r.ok).toBe(true);
    expect(filterUnits(techOf(st.tank))[0].product).toBe(fB);
    expect(gear(st.tank)?.filter?.use).toBe(fB); expect(gear(st.tank)?.heater?.use).toBe(hB);
    expect(filterUnits(techOf(st.tank))[0].owned).toBeFalsy(); expect(heaterUnits(techOf(st.tank))[0].owned).toBeFalsy();
    expect(gear(st.tank)?.filter?.owned).toEqual([fA]); expect(gear(st.tank)?.heater?.owned).toEqual([hA]);
    expect(demandOf(st.tank, P).items.find(i => i.key === 'filter')?.setup?.mode).toBeGreaterThan(5);   // the new filter is priced as bought
  });
  it('a proposal that picks an item the person owns: the unit is marked owned and costs $0', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fB, true); });   // fB owned, fA in use (bought)
    expect(filterUnits(techOf(st.tank))[0].owned).toBeFalsy();
    expect(applyProposal(st, swapProposal(st, fB, hA)).ok).toBe(true);
    expect(gear(st.tank)?.filter?.use).toBe(fB);
    expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
    expect(demandOf(st.tank, P).items.find(i => i.key === 'filter')?.setup).toBeUndefined();
  });
  it('Undo restores the model and the design together; Redo reapplies both', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); });
    const before = JSON.stringify(st.tank);
    applyProposal(st, swapProposal(st, fB, hB)); const after = JSON.stringify(st.tank);
    st.undo(); expect(JSON.stringify(st.tank)).toBe(before);
    expect(gear(st.tank)?.filter?.use).toBe(fA); expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
    st.redo(); expect(JSON.stringify(st.tank)).toBe(after);
    expect(gear(st.tank)?.filter?.use).toBe(fB); expect(filterUnits(techOf(st.tank))[0].owned).toBeFalsy();
  });
  it('a part the proposal does not change is left exactly as the person set it', () => {
    const st = new Store();
    st.edit(s => { useItem(s, 'filter', fA); setOwned(s, 'filter', fA, true); useItem(s, 'heater', hA); });
    const f0 = JSON.stringify(gear(st.tank)?.filter);
    applyProposal(st, swapProposal(st, fA, hB));
    expect(JSON.stringify(gear(st.tank)?.filter)).toBe(f0); expect(filterUnits(techOf(st.tank))[0].owned).toBe(true);
    expect(gear(st.tank)?.heater?.use).toBe(hB);
  });
});

describe('R348b: the cost panel lines are the figures the header adds', () => {
  it('every line equals setupOf (what the total sums), so a $41 override moves the line and the header by the same amount', () => {
    const st = new Store(); st.edit(s => useItem(s, 'filter', fA));
    const D0 = demandOf(st.tank, P), v0 = costView(D0, 20, { S: st.tank, P });
    for (const r of v0.rows) { const it = D0.items.find(i => (i.n && i.n > 1 ? `${i.label} × ${i.n}` : i.label) === r.label)!; expect(r.setup).toBe('$' + Math.round(setupOf(it)).toLocaleString('en-US')); }
    const S1 = { ...st.tank, priceOverrides: { filter: 41 } }, D1 = demandOf(S1, P), v1 = costView(D1, 20, { S: S1, P });
    const line = (v: typeof v0) => +v.rows.find(r => r.label.startsWith('Filtration'))!.setup.replace(/[$,]/g, '');
    const headerDrop = D0.totals.setupUsd - D1.totals.setupUsd, lineDrop = line(v0) - line(v1);
    expect(Math.abs(headerDrop - lineDrop)).toBeLessThanOrEqual(1);   // rounding to whole dollars only
  });
});

// ---- R344 gaps
function project(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.tank = { ...t.tank, L: 36 * IN, D: 18 * IN, H: 16 * IN };
  t.water.on = true; t.water.level = 0.9; t.water.salt = false; t.lid = 'glass';
  t.layout = { ...t.layout, id: 'nature' }; regenerate(t, 'all', 1);
  return ensureUids(t);
}
describe('R344 gaps', () => {
  it('(b) the default "no light" fixture is named as no light, not "2 x flat light, 0 W"; a powered fixture shows its real watts', () => {
    const a = project(), b = structuredClone(a);
    a.light = { ...a.light, type: 'flat', count: 2 } as never; b.light = { ...b.light, type: 'led', count: 1, watts: 10 } as never;
    const t = gearLines(a, b, {})[0].text;
    expect(t).not.toMatch(/flat light|0 W ->/); expect(t).toContain('no light (room light only) -> led light, 10 W');
  });
  it('(a) a whole-tank Discover preview with a gear change lists per-component rows and never the old generic row', () => {
    const t = project(); t.light = { ...t.light, watts: 8 } as never;
    const s = new Store({ ...defaultScene(), tanks: [t] }); s.update(x => { x.tanks[0].water.level = 0.85; });
    const c = createInline(s, { brief: () => emptyBrief(), show: () => {}, opts: { budgetMs: 30000, now: 1e12 } });
    c.unlockTank();
    let found = false;
    for (let i = 0; i < 6 && !found; i++) {
      const r = c.run(i ? 'regen' : 'finish'); if (!r.ok) continue;
      const rows = r.preview.rows;
      expect(rows.some(x => /Equipment and settings that go with it/.test(x.text))).toBe(false);
      if (rows.some(x => x.tab === 'gear')) { found = true; for (const g of rows.filter(x => x.tab === 'gear')) expect(g.text).toMatch(/^[A-Z][^:]*: .+/); }
    }
    expect(found).toBe(true);   // the old code emitted exactly one gear row, "Equipment and settings that go with it", so this fails there
  });
});
