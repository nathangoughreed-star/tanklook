// QA9 (R343): QA8 residual. On a stock-first tank (filterState 'unset') picking, from the Tech menu, the filter row equal to the inferred default was dropped by keepSet,
// so the tank still read "Filter not chosen". An explicit user pick persists as a chosen unit; a tank whose filter is already chosen is written exactly as before.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { inferTech, filterState } from '../src/scene/tech';
import { commitTech, pickRowOption } from '../src/scene/techEdit';
import { lifeSupportOf } from '../src/scene/lifeSupport';
import type { TankSetup } from '../src/scene/types';

const base = (): TankSetup => { const sc = parseScene(JSON.parse(SCENES[Object.keys(SCENES).find(k => { const t = parseScene(JSON.parse(SCENES[k])).scene; return t.tanks[t.active].water.on; })!])).scene; return sc.tanks[sc.active]; };
const stockFirst = (): TankSetup => { const S = base(), f0 = S.fish[0]; return { ...S, stockFirst: true, tech: undefined, items: [], fish: Array.from({ length: 10 }, () => ({ ...f0, species: 'cardinal' })) } as TankSetup; };
const kinds = (S: TankSetup) => lifeSupportOf(S).map(m => m.kind);

describe('QA9 Tech-menu filter pick on a stock-first tank', () => {
  it('picking the row equal to the inferred default records a chosen filter and clears the line', () => {
    const S = stockFirst(), id = inferTech(S).rows.filter!;
    expect(id).not.toBe('none'); expect(filterState(S)).toBe('unset'); expect(kinds(S)).toContain('filter');
    commitTech(S, s => pickRowOption(s, 'filter', id));
    expect(filterState(S)).toBe('chosen'); expect(kinds(S)).not.toContain('filter');
  });
  it('picking none stays unset', () => {
    const S = stockFirst(); commitTech(S, s => pickRowOption(s, 'filter', 'none'));
    expect(filterState(S)).toBe('unset');
  });
  it('an already-chosen tank is saved as before (no unit list added)', () => {
    const S0 = { ...stockFirst(), tech: { rows: { ...inferTech(stockFirst()).rows, filter: 'canister' } } } as TankSetup;
    expect(filterState(S0)).toBe('chosen');
    const S = structuredClone(S0); commitTech(S, s => pickRowOption(s, 'filter', 'hob'));
    expect(S.tech!.filters).toBeUndefined(); expect(S.tech!.rows.filter).toBe('hob');
    const T = structuredClone(S0); commitTech(T, s => pickRowOption(s, 'heater', 'two'));
    expect(T.tech!.filters).toBeUndefined();
  });
});
