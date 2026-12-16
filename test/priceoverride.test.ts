// Lane PR1 (R315, B-16, 2026-12-05): a per-line price override. Every priced line can take the person's own figure (S.priceOverrides, whole-line dollars):
// the total uses it exactly, the line says "your figure", undo puts the sourced guess back, and the figure survives Save / reload (parseScene) and a Share link.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { defaultProfile, demandOf } from '../src/demand';
import { FACTORS, setupOf } from '../src/demand/engine';
import { mean3 } from '../src/demand/range';
import { drivers } from '../src/demand/cost';
import { planOf } from '../src/scene/plan';
import { Store } from '../src/scene/store';
import { readShare, shareHash } from '../src/scene/share';
import { parseScene } from '../src/scene/validate';
import { sceneFile } from '../src/ui/logic/files';
import type { Scene, TankSetup } from '../src/scene/types';

const NOW = Date.parse('2026-11-23');
const scene = (id: string): Scene => parseScene(SCENES[id]).scene;
const D = (S: TankSetup) => demandOf(S, defaultProfile(), { now: NOW });
const PL = mean3(FACTORS.priceLevel);
const priced = (S: TankSetup) => D(S).items.filter(c => c.setup && setupOf(c) >= 5);

describe('B-16 per-line price override: the engine', () => {
  it('every priced line of the example tanks can be overridden, and the total moves by exactly the difference', () => {
    let checked = 0;
    for (const id of ['planted', 'iwagumi', 'betta', 'reef', 'paludarium', 'terrarium']) {
      const S = scene(id).tanks[0], base = D(S);
      for (const c of priced(S)) {
        const guess = setupOf(c), mine = Math.round(guess + 37);
        const d = D({ ...S, priceOverrides: { [c.key]: mine } }), line = d.items.find(x => x.key === c.key)!;
        expect(line.yours, `${id} ${c.key}`).toBe(true);
        expect(setupOf(line), `${id} ${c.key}`).toBeCloseTo(mine, 6);
        expect(line.label, `${id} ${c.key}`).toMatch(/your figure/);
        expect(line.guessUsd, `${id} ${c.key}`).toBeCloseTo(guess, 6);
        expect(d.totals.setupUsd - base.totals.setupUsd, `${id} ${c.key}`).toBeCloseTo(mine - guess, 6);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(30);
  });

  it('the override is exact dollars: not scaled by the price level, and an owned $0 is possible', () => {
    const S = scene('planted').tanks[0], f = D(S).items.find(c => c.key === 'filter')!;
    const d = D({ ...S, priceOverrides: { filter: 100 } });
    expect(setupOf(d.items.find(c => c.key === 'filter')!)).toBe(100);
    expect(PL).not.toBe(1); // the guess is scaled, which is why the override must not be
    expect(drivers(d, defaultProfile(), 'setup', 99).find(r => r.key === 'filter')!.mean).toBeCloseTo(100, 6);
    const free = D({ ...S, priceOverrides: { filter: 0 } });
    expect(free.totals.setupUsd).toBeCloseTo(D(S).totals.setupUsd - setupOf(f), 6);
  });

  it('a whole line: several of one kind (plants) are overridden as one line', () => {
    const S = scene('planted').tanks[0], plant = priced(S).find(c => c.key.startsWith('plant:'))!;
    const d = D({ ...S, priceOverrides: { [plant.key]: 42 } });
    expect(setupOf(d.items.find(c => c.key === plant.key)!)).toBe(42);
  });

  it('a key with no priced line (owned, in a kit, not in the tank) changes nothing', () => {
    const S = scene('planted').tanks[0], base = D(S).totals.setupUsd;
    expect(D({ ...S, priceOverrides: { 'animal:nothing-here': 500, stability: 9 } }).totals.setupUsd).toBe(base);
  });

  it('the custom tank own figure is exact too (it used to be scaled by the price level)', () => {
    const S = scene('planted').tanks[0], d = D({ ...S, customTank: { name: 'Mine', priceUsd: 520 } }), t = d.items.find(c => c.key === 'tank')!;
    expect(t.yours).toBe(true);
    expect(setupOf(t)).toBe(520);
  });

  it('the shopping list line says "your figure"; a grouped line says it includes one', () => {
    const S = scene('planted').tanks[0];
    const row = (S2: TankSetup, name: RegExp) => planOf(S2, undefined, NOW, 'in').rows.find(r => name.test(r.item))!;
    const f = priced(S).find(c => c.key === 'filter')!;
    expect(row({ ...S, priceOverrides: { filter: 77 } }, /^(Filter|Generic .*filter)/).yours).toBe(true);
    expect(row({ ...S, priceOverrides: { filter: 77 } }, /^(Filter|Generic .*filter)/).item).toMatch(/your figure/);
    expect(row({ ...S, priceOverrides: { filter: 77 } }, /^(Filter|Generic .*filter)/).usd).toBe(77);
    expect(f).toBeDefined();
    const plant = priced(S).find(c => c.key.startsWith('plant:'))!;
    const g = row({ ...S, priceOverrides: { [plant.key]: 12 } }, /^Live plants/);
    expect(g.yours).toBe(true);
    expect(row(S, /^Live plants/).yours).toBeUndefined();
  });
});

describe('B-16 undo, Save / reload and Share', () => {
  const edit = (st: Store, k: string, usd: number) => st.edit(t => { (t.priceOverrides ??= {})[k] = usd; });

  it('undo restores the guess, redo restores the figure', () => {
    const st = new Store(scene('planted')), base = D(st.tank).totals.setupUsd;
    edit(st, 'filter', 250);
    const mine = D(st.tank).totals.setupUsd;
    expect(mine).not.toBe(base);
    st.undo();
    expect(st.tank.priceOverrides).toBeUndefined();
    expect(D(st.tank).totals.setupUsd).toBe(base);
    st.redo();
    expect(st.tank.priceOverrides).toEqual({ filter: 250 });
    expect(D(st.tank).totals.setupUsd).toBe(mine);
  });

  it('typing again in the same line is one undo step; a second line is its own step', () => {
    const st = new Store(scene('planted')), put = (k: string, usd: number) => st.edit(t => { (t.priceOverrides ??= {})[k] = usd; }, { coalesce: 'priceov:' + k }); // as ui/demandPanel.ts edits
    put('filter', 100); put('filter', 120);
    put('heater', 30);
    st.undo();
    expect(st.tank.priceOverrides).toEqual({ filter: 120 });
    st.undo();
    expect(st.tank.priceOverrides).toBeUndefined();
  });

  it('survives Save / reload: the autosave text and the Save file read back to the same figure and the same total', () => {
    const st = new Store(scene('planted'));
    edit(st, 'filter', 250); edit(st, 'heater', 31.5);
    const total = D(st.tank).totals.setupUsd;
    const reloaded = parseScene(JSON.parse(st.persistText()));
    expect(reloaded.warnings).toEqual([]);
    expect(reloaded.scene.tanks[0].priceOverrides).toEqual({ filter: 250, heater: 31.5 });
    expect(D(reloaded.scene.tanks[0]).totals.setupUsd).toBe(total);
    const file = parseScene(sceneFile(JSON.parse(st.persistText()) as Scene).text);
    expect(file.scene.tanks[0].priceOverrides).toEqual({ filter: 250, heater: 31.5 });
  });

  it('survives a Share link round trip, with the same total', async () => {
    const st = new Store(scene('planted'));
    edit(st, 'filter', 250);
    const sc = parseScene(JSON.parse(st.persistText())).scene, back = await readShare(await shareHash(sc));
    expect(back.warnings).toEqual([]);
    expect(back.scene.tanks[0].priceOverrides).toEqual({ filter: 250 });
    expect(D(back.scene.tanks[0]).totals.setupUsd).toBe(D(st.tank).totals.setupUsd);
  });

  it('an override on a second tank stays on that tank', () => {
    const sc = scene('planted'), other = structuredClone(sc.tanks[0]);
    other.priceOverrides = { filter: 9 };
    sc.tanks = [sc.tanks[0], other];
    const back = parseScene(JSON.parse(JSON.stringify(sc))).scene;
    expect(back.tanks[0].priceOverrides).toBeUndefined();
    expect(back.tanks[1].priceOverrides).toEqual({ filter: 9 });
  });

  it('bad values and keys are dropped, good ones kept (nothing is silently invented)', () => {
    const raw = JSON.parse(SCENES['planted']), t = raw.scene?.tanks?.[0] ?? raw.tanks?.[0] ?? raw;
    t.priceOverrides = { filter: 12.345, heater: -1, light: 'x', stand: null, 'bad key': 5, huge: 1e9, ok_zero: 0, 'hard:dragon_stone': 80 };
    expect(parseScene(JSON.stringify(raw)).scene.tanks[0].priceOverrides).toEqual({ filter: 12.35, ok_zero: 0, 'hard:dragon_stone': 80 });
    t.priceOverrides = [1, 2];
    expect(parseScene(JSON.stringify(raw)).scene.tanks[0].priceOverrides).toBeUndefined();
  });
});

import { costView } from '../src/shell/logic/checks';
describe('B-16 the Cost drawer lists every priced line', () => {
  it('prices: the guess beside the figure, "your figure" only on the typed line, the list of the biggest lines marked', () => {
    const S = scene('planted').tanks[0], plain = costView(D(S)), mine = costView(D({ ...S, priceOverrides: { filter: 99 } }));
    expect(plain.prices.length).toBeGreaterThan(5);
    expect(plain.prices.some(p => p.yours)).toBe(false);
    const f = mine.prices.find(p => p.key === 'filter')!, g = plain.prices.find(p => p.key === 'filter')!;
    expect(f).toMatchObject({ yours: true, usd: 99, guess: g.usd });
    expect(f.label).not.toMatch(/your figure/); // the drawer adds its own mark
    expect(mine.prices.filter(p => p.yours)).toHaveLength(1);
    expect(mine.setup).not.toBe(plain.setup);
  });
});
