import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { defaultProfile, demandOf } from '../src/demand';
import { buyFraction, fillWeeks, unitsAtPlanting, PROP } from '../src/demand/atplanting';
import { parseScene } from '../src/scene/validate';

// Lane PP1 unit 2 (R232): the at-planting price of a planted tank sits beside the grown-in total, which does not move.
const NOW = Date.parse('2026-11-23');
const run = (id: string, opts = {}) => demandOf(parseScene(SCENES[id]).scene.tanks[0], defaultProfile(), { now: NOW, ...opts });

describe('at-planting buy fraction', () => {
  it('every library aquatic plant has a row with fractions in 0..1 and weeks in order', () => {
    for (const [id, p] of Object.entries(PROP)) {
      for (const f of [p.buy.low, p.buy.co2]) expect(f, id).toBeGreaterThan(0), expect(f, id).toBeLessThanOrEqual(1);
      expect(p.weeks.low[0], id).toBeLessThanOrEqual(p.weeks.low[1]);
      expect(p.weeks.co2[0], id).toBeLessThanOrEqual(p.weeks.co2[1]);
    }
  });
  it('slow plants are never green-washed; fast ones drop most', () => {
    for (const v of ['anubias', 'buce', 'fern', 'marimo', 'sword', 'lotus']) expect(buyFraction(v, 'low'), v).toBeGreaterThanOrEqual(0.9);
    for (const v of ['salvinia', 'frogbit', 'redroot', 'lettuce', 'hornwort']) expect(buyFraction(v, 'low'), v).toBeLessThanOrEqual(0.2);
  });
  it('ferts is midway, an override wins and is clamped', () => {
    expect(buyFraction('stem', 'ferts')).toBeCloseTo((PROP.stem.buy.low + PROP.stem.buy.co2) / 2);
    expect(buyFraction('stem', 'low', 0.25)).toBe(0.25);
    expect(buyFraction('stem', 'low', 3)).toBe(1);
    expect(buyFraction('nope', 'low')).toBeUndefined();
    expect(fillWeeks('stem', 'co2')).toEqual(PROP.stem.weeks.co2);
  });
  it('buys at least one unit, never more than the design', () => {
    expect(unitsAtPlanting(10, 0.3)).toBe(3);
    expect(unitsAtPlanting(1, 0.1)).toBe(1);
    expect(unitsAtPlanting(4, 1)).toBe(4);
    expect(unitsAtPlanting(0, 0.5)).toBe(0);
  });
});
describe('demandOf atPlanting', () => {
  it('a planted tank costs less to buy than the grown-in design and the totals are the grown-in ones', () => {
    const D = run('planted'), A = D.atPlanting!;
    expect(A).toBeDefined();
    expect(A.setupUsd).toBeLessThanOrEqual(A.grownUsd + 1e-9);
    expect(A.savedUsd).toBeCloseTo(A.grownUsd - A.setupUsd);
    expect(A.grownUsd).toBeLessThanOrEqual(D.totals.setupUsd);
    expect(A.rows.every(r => r.buy >= 1 && r.buy <= r.grown)).toBe(true);
  });
  it('the user own count (S.plantBuy) beats the guess', () => {
    const S = parseScene(SCENES['planted']).scene.tanks[0], base = demandOf(S, defaultProfile(), { now: NOW }).atPlanting!;
    const all = Object.fromEntries(base.rows.map(r => [r.variant, r.grown]));
    const full = demandOf({ ...S, plantBuy: all }, defaultProfile(), { now: NOW }).atPlanting!;
    expect(full.savedUsd).toBeCloseTo(0);
    expect(full.rows.every(r => r.own)).toBe(true);
    const none = demandOf({ ...S, plantBuy: { ...all, stem: 99 } }, defaultProfile(), { now: NOW }).atPlanting!;
    expect(none.rows.find(r => r.variant === 'stem')!.buy).toBe(base.rows.find(r => r.variant === 'stem')!.grown);
  });
  it('plantBuy survives a save round trip and bad values are dropped', () => {
    const raw = JSON.parse(SCENES['planted']);
    const t = raw.scene?.tanks?.[0] ?? raw.tanks?.[0] ?? raw;
    t.plantBuy = { stem: 3, bad: -2, 'x y': 4, anubias: 'a' };
    expect(parseScene(JSON.stringify(raw)).scene.tanks[0].plantBuy).toEqual({ stem: 3 });
  });
  it('a tank with no priced plants has none', () => { expect(run('terrarium').atPlanting).toBeUndefined(); });
});

import { atPlantingSetup, START_GROWTH } from '../src/demand/atplantingView';
describe('Show at planting view (a copy, never the design)', () => {
  it('thins each kind to the priced share, leaves the design alone and starts fast growers small', () => {
    const S = parseScene(SCENES['iwagumi']).scene.tanks[0], before = JSON.stringify(S), A = demandOf(S, defaultProfile(), { now: NOW }).atPlanting!;
    const v = atPlantingSetup(S, NOW);
    expect(JSON.stringify(S)).toBe(before);
    expect(v.kept).toBeLessThan(v.of);
    const grass = A.rows.find(r => r.variant === 'grass')!, n = (T: typeof S) => T.items.filter(i => i.variant === 'grass').length;
    expect(n(v.setup)).toBeCloseTo(n(S) * grass.buy / grass.grown, -0.3);
    for (const it of v.setup.items) if (it.variant === 'grass') expect(it.growth!).toBeLessThanOrEqual(START_GROWTH + 1e-9);
  });
  it('slow plants keep their design size and count', () => {
    const S = parseScene(SCENES['planted']).scene.tanks[0], v = atPlantingSetup(S, NOW), a = S.items.filter(i => i.variant === 'anubias'), b = v.setup.items.filter(i => i.variant === 'anubias');
    expect(b.length).toBe(a.length);
  });
  it('a tank with no plants comes back unchanged', () => {
    const S = parseScene(SCENES['reef']).scene.tanks[0], v = atPlantingSetup(S, NOW);
    expect(v.setup.items.length).toBe(S.items.length);
  });
});
