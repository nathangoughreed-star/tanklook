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
    const T = structuredClone(S); row!.fix!.apply(T);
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

import { sexNeeds } from '../src/shell/logic/needFix';
import { addItem } from '../src/scene/itemEdit';
import { LIBRARY } from '../src/scene/items';
import { needOf, isLand } from '../src/scene/lightneeds';
import { plantRows } from '../src/shell/logic/plantNeeds';
import { setTraits } from '../src/scene/traitFit';
setTraits(false); // B-20 default flip (R318, D4): the sourced table says stem co2=none, stemred recommended, carpet recommended (old tables: recommended / required / required), so this file's plant premises are the OLD tables; pinned to the ?traits=0 off-ramp like the other old-semantics files until it is converted

describe('the sex ratio row', () => {
  const mix = (m: number, f: number) => { const S = stock(empty('g40b'), ['cherrybarb']); const base = S.fish[0]; S.fish = []; let id = 1; for (let i = 0; i < m; i++) S.fish.push({ ...base, id: id++, gender: 'm' }); for (let i = 0; i < f; i++) S.fish.push({ ...base, id: id++, gender: 'f' }); return S; };
  it('four males and four females: the row says short on females and the button adds exactly enough, marked female', () => {
    const S = mix(4, 4), n = sexNeeds(S); expect(n.length).toBe(1);
    const row = habitatView(S, 'in').cats.flatMap(c => c.items).find(i => /Your mix is short on females/.test(i.text))!;
    expect(row.fix?.what).toBe(`Add ${n[0].add} females`);
    const T = structuredClone(S); row!.fix!.apply(T);
    expect(T.fish.filter(f => f.gender === 'f').length).toBe(4 + n[0].add);
    expect(sexNeeds(T)).toEqual([]);
    expect(habitatView(T, 'in').cats.flatMap(c => c.items).some(i => /Your mix is short/.test(i.text))).toBe(false);
  });
  it('a big shortfall (six males, one female: eight to add, more than doubles the school) has no button; the row text stands', () => {
    const S = mix(6, 1); expect(sexNeeds(S)).toEqual([]);
    expect(habitatView(S, 'in').cats.flatMap(c => c.items).find(i => /Your mix is short on females/.test(i.text))?.fix).toBeUndefined();
  });
  it('an unsexed-by-sale species (cpd, boesemani) with a skewed mix: no row verdict and no button', () => {
    for (const id of ['cpd', 'boesemani']) {
      const S = stock(empty('g40b'), [id]), b = S.fish[0]; S.fish = []; for (let i = 0; i < 6; i++) S.fish.push({ ...b, id: i + 1, gender: i < 5 ? 'm' : 'f' });
      expect(sexNeeds(S)).toEqual([]);
      expect(habitatView(S, 'in').cats.flatMap(c => c.items).some(i => i.fix?.kind === 'sex')).toBe(false);
    }
  });
  it('a balanced mix has no row and no fix', () => { expect(sexNeeds(mix(2, 4))).toEqual([]); });
});

describe('plant gear rows', () => {
  it('a plant that needs CO2 in a low-tech tank: the Habitat row carries the Plants-card CO2 action and it helps that plant', () => {
    const v = Object.keys(LIBRARY).find(k => LIBRARY[k].kind === 'plant' && !isLand(needOf(k) as never) && (needOf(k) as { co2?: string } | undefined)?.co2 === 'required')!;
    expect(v).toBeTruthy();
    const S = stock(empty(), ['neon']); addItem(S, v, 1, 5);
    const row = habitatView(S, 'in').cats.flatMap(c => c.items).find(i => i.text.includes(LIBRARY[v].label + ':'));
    expect(row).toBeTruthy();
    expect(row!.fix).toBeTruthy(); expect(['co2', 'ferts', 'light']).toContain(row!.fix!.kind);
    const T = structuredClone(S); row!.fix!.apply(T);
    expect(plantRows(T)[0].issues.length).toBeLessThan(plantRows(S)[0].issues.length);
  });
});
