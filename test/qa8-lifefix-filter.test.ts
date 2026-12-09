// QA8 (R343): the filter "Fix it" on a stock-first tank (filterState 'unset') used to vanish, because keepSet dropped the row choice equal to the inferred one.
import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/examples/scenes';
import { parseScene } from '../src/scene/validate';
import { inferTech, filterState } from '../src/scene/tech';
import { lifeSupportOf } from '../src/scene/lifeSupport';
import { lifeFixPlans } from '../src/shell/logic/lifeFix';
import type { TankSetup } from '../src/scene/types';

const base = (): TankSetup => { const sc = parseScene(JSON.parse(SCENES[Object.keys(SCENES).find(k => { const t = parseScene(JSON.parse(SCENES[k])).scene; return t.tanks[t.active].water.on; })!])).scene; return sc.tanks[sc.active]; };
const stockFirst = (): TankSetup => { const S = base(), f0 = S.fish[0]; return { ...S, stockFirst: true, tech: undefined, items: [], fish: Array.from({ length: 10 }, () => ({ ...f0, species: 'cardinal' })) } as TankSetup; };
const kinds = (S: TankSetup) => lifeSupportOf(S).map(m => m.kind);

describe('QA8 life-support Fix it persists the row', () => {
  it('stock-first tank: filter plan exists, applying it records a chosen filter and clears the line', () => {
    const S = stockFirst();
    expect(filterState(S)).toBe('unset'); expect(kinds(S)).toContain('filter');
    const plan = lifeFixPlans(S, 'in').filter; expect(plan).toBeDefined();
    plan!.apply(S);
    expect(filterState(S)).toBe('chosen'); expect(kinds(S)).not.toContain('filter');
  });
  it('stock-first tank: the heater needs no explicit row (inferred heater counts), so after the filter plan nothing is missing', () => {
    const S = stockFirst(); lifeFixPlans(S, 'in').filter?.apply(S);
    expect(kinds(S)).toEqual([]);
  });
  it('a tank whose filter is already chosen offers no filter plan and is not changed', () => {
    const S = { ...stockFirst(), tech: { rows: { ...inferTech(stockFirst()).rows, filter: 'canister' } } } as TankSetup;
    const before = JSON.stringify(S.tech);
    expect(lifeFixPlans(S, 'in').filter).toBeUndefined(); expect(JSON.stringify(S.tech)).toBe(before);
  });
});
