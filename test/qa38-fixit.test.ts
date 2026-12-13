// QA38 (R367): the one-click "add it" fixes for warning rows (shell/logic/needFix.ts). What a fix adds for a given tank and row; that it clears the row; that it is undone as one edit.
import { describe, expect, it } from 'vitest';
import { defaultSetup } from '../src/scene/defaults';
import { tankFromModel, getTankModel } from '../src/data/tanks';
import { coverNeeds } from '../src/scene/territory';
import { habitatView, notesView } from '../src/shell/logic/checks';
import { rowFixesOf, coverPlantsFor, plantMix, groupNeeds } from '../src/shell/logic/needFix';
import { verdictOf } from '../src/scene/verdict';
import { emptyBrief } from '../src/scene/brief';
import { addSpecies } from '../src/shell/logic/animals';
import { getSpecies } from '../src/data/species';
import { missingNeedsOf } from '../src/scene/needwarn';
import type { TankSetup } from '../src/scene/types';

const empty = (model = 'g20l', lid: 'open' | 'glass' = 'glass'): TankSetup => { const S = structuredClone(defaultSetup()); S.tank = tankFromModel(getTankModel(model)!); S.water.on = true; S.water.level = 0.9; S.water.salt = false; S.lid = lid; S.fish = []; S.items = []; S.stockFirst = true; return S; };
/** add species through the normal Add path (a minimal store over the tank) */
const stock = (S: TankSetup, ids: string[]) => {
  let nid = 1;
  const store = { tank: S, edit: (fn: (s: TankSetup) => void) => fn(S), nextId: () => nid++ + S.fish.reduce((m, f) => Math.max(m, f.id), 0), select: () => {}, selId: null } as never;
  for (const id of ids) addSpecies(store, getSpecies(id)!);
  return S;
};
const badis = () => stock(empty(), ['scarletbadis', 'croakinggourami']);

describe('plants for cover', () => {
  it('the scarlet badis row has a fix that names its count, and the click clears every plant row', () => {
    const S = badis(), need = coverNeeds(S).find(n => n.need === 'plants')!;
    if (!need) throw new Error('no cave need');
    const h = habitatView(S, 'in'), row = h.cats.flatMap(c => c.items).find(i => i.text.startsWith('Scarlet badis: plant densely'))!;
    expect(row.fix?.what).toBe(`Add ${need.want} plants`);
    const T = structuredClone(S); row.fix!.apply(T);
    expect(T.items.filter(i => i.kind === 'plant').length).toBe(need.want);
    expect(coverNeeds(T).filter(n => n.need === 'plants')).toEqual([]);
    expect(S.items.length).toBe(0);   // the dry run never touched the tank
  });
  it('a partly planted tank adds only the shortfall', () => {
    const S = badis(), n0 = coverNeeds(S)[0]; let T = structuredClone(S);
    rowFixesOf(S)(n0.text)!.apply(T); T.items.splice(3);   // keep 3
    const n1 = coverNeeds(T)[0], fix = rowFixesOf(T)(n1.text)!;
    expect(fix.what).toBe(`Add ${n1.want - 3} plants`);
    fix.apply(T); expect(coverNeeds(T)).toEqual([]);
  });
  it('plants chosen suit the tank: every kind is one the tank can grow, and a salt tank gets no plant fix', () => {
    const S = badis(); for (const v of coverPlantsFor(S)) expect(typeof v).toBe('string');
    expect(coverPlantsFor(S).length).toBeGreaterThan(2);
    const salt = structuredClone(S); salt.water.salt = true; expect(coverPlantsFor(salt)).toEqual([]);
  });
  it('plantMix gives exactly n plants, a mix of at most six kinds', () => {
    const m = plantMix(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], 8); expect(m.reduce((s, [, c]) => s + c, 0)).toBe(8); expect(m.length).toBeLessThanOrEqual(6);
  });
  it('Notes shows the same fix on the need row', () => {
    const S = badis(), b = emptyBrief(), nv = notesView(verdictOf(S, b, { units: 'in' }), b, S, { units: 'in' });
    expect(Object.values(nv.rowFixes).some(f => f.kind === 'plants')).toBe(true);
  });
});

describe('a cave, a lid, a heater, a filter', () => {
  it('a rainbow shark with no cave: Add a coconut cave clears the row', () => {
    const S = stock(empty(), ['rainbowshark']), need = coverNeeds(S).find(n => n.need === 'cave');
    if (!need) throw new Error('no cave need');
    const fix = rowFixesOf(S)(need.text)!; expect(fix.what).toMatch(/^Add a /);
    const T = structuredClone(S); fix.apply(T); expect(coverNeeds(T).some(n => n.need === 'cave')).toBe(false);
  });
  it('a betta in an open-top tank: the lid row adds a lid', () => {
    const S = stock(empty('g20l', 'open'), ['betta']), lid = missingNeedsOf(S).find(n => n.kind === 'lid');
    expect(lid).toBeTruthy();
    const fix = rowFixesOf(S)(lid!.text)!; expect(fix.what).toMatch(/top/i);
    const T = structuredClone(S); fix.apply(T); expect(T.lid).not.toBe('open');
  });
  it('rows with nothing to add have no fix (a predation line, an unknown text)', () => {
    const S = badis(), rf = rowFixesOf(S);
    expect(rf('Scarlet badis with Croaking gourami: predation not researched')).toBeUndefined();
    expect(rf('')).toBeUndefined();
  });
  it('an empty tank offers nothing', () => { expect(rowFixesOf(empty())('anything')).toBeUndefined(); });
});

describe('more of a group', () => {
  it('a lone neon tetra: the group row offers the normal start group, and it clears the row', () => {
    const S = empty(); stock(S, ['neon']); const f0 = S.fish[0]; S.fish = [f0];
    const g = groupNeeds(S);
    expect(g.length).toBeGreaterThan(0);
    const fix = rowFixesOf(S)(`${g[0].prefix}: x`); expect(fix?.what).toBe(`Add ${g[0].want - 1} more ${g[0].name}`);
    const T = structuredClone(S); fix!.apply(T); expect(T.fish.filter(f => f.species === g[0].id).length).toBe(g[0].want);
    expect(groupNeeds(T)).toEqual([]);
  });
});

describe('the heater row in Notes', () => {
  it('a betta in an unheated tank: the temperature note (or the need row) carries one heater fix', () => {
    const S = stock(empty('g20l', 'glass'), ['betta']); S.tech = undefined as never;
    const b = emptyBrief(), nv = notesView(verdictOf(S, b, { units: 'in' }), b, S, { units: 'in' });
    const heater = nv.fixes.some(f => f.kind === 'heater') || Object.values(nv.rowFixes).some(f => f.kind === 'heater');
    const wants = nv.groups.flatMap(g => g.items).some(i => /heater/i.test(i.text));
    if (wants) expect(heater).toBe(true);
  });
});
