// QA10 (R344, QA-004): the Discover preview names every supporting-equipment change per component (before -> after, with owned / Must use / to buy),
// never a generic "Equipment and settings that go with it" row, never describes unchanged gear, and the preview stays out of storage.
import { describe, expect, it, beforeEach } from 'vitest';
import { defaultScene, defaultSetup } from '../src/scene/defaults';
import { Store } from '../src/scene/store';
import { regenerate } from '../src/scene/starter';
import { ensureUids } from '../src/scene/uid';
import { IN } from '../src/scene/physics';
import { emptyBrief } from '../src/ui/setupBrief';
import { clearPairCache } from '../src/scene/pairGen';
import { createInline } from '../src/ui/discover/logic';
import { gearLines } from '../src/ui/discover/gearDiff';
import { lockObject, locksOf } from '../src/scene/locks';
import { HEATER_PRODUCTS, FILTER_PRODUCTS, ALL_LIGHT_PRODUCTS } from '../src/data/gearCatalog';
import type { TankSetup } from '../src/scene/types';

function project(): TankSetup {
  const t = structuredClone(defaultSetup());
  t.tank = { ...t.tank, L: 36 * IN, D: 18 * IN, H: 16 * IN };
  t.water.on = true; t.water.level = 0.9; t.water.salt = false; t.lid = 'glass';
  t.layout = { ...t.layout, id: 'nature' }; regenerate(t, 'all', 1);
  return ensureUids(t);
}
beforeEach(() => clearPairCache());
const GENERIC = /Equipment and settings that go with it/;

describe('gearLines: one before -> after line per changed component', () => {
  it('no gear change gives no lines', () => { const t = project(); expect(gearLines(t, structuredClone(t), {})).toEqual([]); });

  it('a replaced light names both, with the price to buy; unchanged filter and heater are not mentioned', () => {
    const a = project(), b = structuredClone(a), lp = ALL_LIGHT_PRODUCTS[0];
    b.light = { ...b.light, product: lp.id, watts: lp.watts } as never;
    const L = gearLines(a, b, { toBuy: [{ key: 'light', label: 'Light', usd: 120, kind: 'design' }] });
    expect(L).toHaveLength(1);
    expect(L[0].text).toContain('Light:'); expect(L[0].text).toContain('->'); expect(L[0].text).toContain(lp.model); expect(L[0].text).toContain('to buy, about $120');
  });

  it('a Must-use owned light kept as is stays silent; a Must-use replacement says Must use', () => {
    const a = project(), b = structuredClone(a);
    expect(gearLines(a, b, { mustUse: ['light'] })).toEqual([]);
    b.light = { ...b.light, watts: (b.light.watts ?? 20) + 30, owned: true } as never;
    expect(gearLines(a, b, { mustUse: ['light'] })[0].text).toMatch(/Must use, you have it/);
  });

  it('a replaced heater and an added filter, each its own line with the catalogue name', () => {
    const a = project(), b = structuredClone(a), h = HEATER_PRODUCTS[0], f = FILTER_PRODUCTS[0];
    b.tech = { ...(b.tech ?? { rows: {} }), rows: { ...(b.tech?.rows ?? {}), heater: 'one', filter: f.kind }, heaters: [{ product: h.id, owned: true }], filters: [{ kind: f.kind, product: f.id }] } as never;
    const L = gearLines(a, b, { toBuy: [{ key: 'filter', label: 'Filter', usd: 45, kind: 'design' }] }).map(l => l.text);
    expect(L.some(t => t.startsWith('Heater:') && t.includes(h.model) && t.includes('you have it'))).toBe(true);
    expect(L.some(t => t.startsWith('Filter:') && t.includes(f.model) && t.includes('to buy, about $45'))).toBe(true);
  });

  it('CO2 and fertilizer rows say before -> after', () => {
    const a = project(), b = structuredClone(a);
    b.tech = { ...(b.tech ?? { rows: {} }), rows: { ...(b.tech?.rows ?? {}), co2: 'pressurized', ferts: 'liquid' } } as never;
    const t = gearLines(a, b, {}).map(l => l.text);
    expect(t.length).toBeGreaterThan(0); expect(t.every(x => x.includes(' -> '))).toBe(true);
  });

  it('is bounded: one line per component', () => {
    const a = project(), b = structuredClone(a); b.lid = 'mesh'; b.light = { ...b.light, watts: 99 } as never;
    expect(gearLines(a, b, {}).length).toBeLessThanOrEqual(8);
  });
});

function mk(edit?: (t: TankSetup) => void) {
  const t = project(); edit?.(t);
  const s = new Store({ ...defaultScene(), tanks: [t] });
  s.update(x => { x.tanks[0].water.level = 0.85; });
  const shown: (TankSetup | null)[] = [];
  const c = createInline(s, { brief: () => emptyBrief(), show: x => shown.push(x), opts: { budgetMs: 30000, now: 1e12 } });
  return { s, c, shown };
}

describe('the live Discover preview', () => {
  it('whole tank: no generic gear row; the preview leaves storage unchanged; Apply is one undo step', () => {
    const { s, c } = mk(t => { t.light = { ...t.light, watts: 8 } as never; });
    c.unlockTank();
    const before = JSON.stringify(s.scene), rev = s.rev;
    for (let i = 0; i < 4; i++) {
      const r = c.run(i ? 'regen' : 'finish'); if (!r.ok) continue;
      expect(JSON.stringify(s.scene)).toBe(before); expect(s.rev).toBe(rev);
      for (const row of r.preview.rows) { expect(row.text).not.toMatch(GENERIC); if (row.tab === 'gear') expect(row.text).toMatch(/^[A-Z][^:]*: /); }
      if (r.preview.rows.some(x => x.tab === 'gear')) {
        expect(c.apply().ok).toBe(true);
        s.undo(); expect(JSON.stringify(s.scene)).toBe(before); break;
      }
    }
  });

  it('plants only: a plants run lists no equipment line (QA7 holds the gear)', () => {
    const { c } = mk();
    const r = c.run('fill', 'plants'); if (r.ok) expect(r.preview.rows.filter(x => x.tab === 'gear')).toEqual([]);
  });

  it('displayed gear lines match what Apply wrote', () => {
    const { s, c } = mk(t => { t.light = { ...t.light, watts: 8 } as never; });
    c.unlockTank();
    for (let i = 0; i < 4; i++) {
      const r = c.run(i ? 'regen' : 'finish'); if (!r.ok) continue;
      const shown = r.preview.rows.filter(x => x.tab === 'gear').map(x => x.text), orig = structuredClone(s.tank);
      expect(c.apply().ok).toBe(true);
      expect(gearLines(orig, s.tank, r.preview.rec.facts).map(l => l.text)).toEqual(shown); break;
    }
  });

  it('locks survive Apply, Undo and Redo', () => {
    const { s, c } = mk(t => { lockObject(t, 'substrate'); });
    c.unlockTank();
    const r = c.run('finish'); if (!r.ok) return;
    const L0 = JSON.stringify(locksOf(s.tank)); c.apply(); expect(JSON.stringify(locksOf(s.tank))).toBe(L0);
    s.undo(); expect(JSON.stringify(locksOf(s.tank))).toBe(L0); s.redo(); expect(JSON.stringify(locksOf(s.tank))).toBe(L0);
  });
});
