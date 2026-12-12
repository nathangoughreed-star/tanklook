// QA24: the inferred marine skimmer (no S.tech) is priced by the same sized path techDemand uses (scene/tech.ts optionCost); kinds, sizes, overrides, explicit picks and the sump keep their own rows.
import { describe, expect, it } from 'vitest';
import { demandOf } from '../src/demand/engine';
import { defaultProfile } from '../src/demand/types';
import { bareSetup } from '../src/scene/defaults';
import { getTankModel, tankFromModel } from '../src/data/tanks';
import { SKIMMER_PRODUCTS } from '../src/data/gearCatalog';
import { optionCost, techOf, withUnits, type TechSetup } from '../src/scene/tech';
import type { TankSetup } from '../src/scene/types';

const P = defaultProfile();
const tankOf = (id: string, tech?: TechSetup, salt = true): TankSetup => {
  const S = bareSetup();
  S.tank = tankFromModel(getTankModel(id)!);
  S.water.on = true; S.water.level = 0.9; S.water.salt = salt; S.lid = 'open';
  if (tech) S.tech = tech;
  return S;
};
const skim = (S: TankSetup) => demandOf(S, P).items.find(c => c.key === 'skimmer');
const mode = (S: TankSetup) => skim(S)?.setup?.mode;

describe('QA24: marine skimmer pricing', () => {
  it('no tech: priced as optionCost of the inferred hang-on row, not the flat in-sump row, at every size', () => {
    const modes: number[] = [];
    for (const id of ['g20h', 'g40b', 'g75', 'g90', 'g125']) {
      const S = tankOf(id), want = optionCost(S, 'skimmer', techOf(S).rows.skimmer!).setup.mode;
      expect(techOf(S).rows.skimmer, id).toBe('hob');
      expect(mode(S), id).toBeCloseTo(want, 0);
      modes.push(want);
    }
    expect(modes[0]).toBeLessThan(modes[modes.length - 1]); // sized by tank volume
    expect(new Set(modes).size).toBeGreaterThan(2);
  });
  it('no tech equals the same gear written down (tech with the inferred rows)', () => {
    for (const id of ['g20h', 'g75']) {
      const a = tankOf(id), b = tankOf(id, { rows: { ...techOf(a).rows } });
      expect(mode(a), id).toBeCloseTo(mode(b)!, 0);
    }
  });
  it('a user price override replaces it exactly (key "skimmer"), with or without tech', () => {
    for (const tech of [undefined, { rows: { filter: 'hob', skimmer: 'hob' } } as TechSetup]) {
      const S = tankOf('g40b', tech); S.priceOverrides = { skimmer: 250 };
      const c = skim(S)!;
      expect(c.yours).toBe(true); expect(c.setup!.mode).toBe(250); expect(c.guessUsd).toBeGreaterThan(0);
    }
  });
  it('an explicit skimmer product pick prices as that product (tech path), not the inferred hang-on', () => {
    const p = SKIMMER_PRODUCTS.find(x => (x as { kind: string }).kind === 'hob' && (x as { priceUsd?: unknown }).priceUsd)!;
    const base = tankOf('g40b', { rows: { filter: 'hob', skimmer: 'hob' } }), S = tankOf('g40b', { rows: { filter: 'hob', skimmer: 'hob' }, products: { skimmer: p.id } });
    expect(mode(S)).toBeCloseTo(optionCost(S, 'skimmer', 'hob').setup.mode, 0);
    expect(mode(S)).not.toBeCloseTo(mode(base)!, 0);
  });
  it('a sump tank (explicit sump choice, >60 gal) still prices the in-sump skimmer row, dearer than the hang-on', () => {
    for (const id of ['g75', 'g125']) {
      const hob = tankOf(id, { rows: { filter: 'canister', skimmer: 'hob' } }), sump = tankOf(id, withUnits({ rows: {} }, 'filter', [{ kind: 'sump' }]));
      expect(techOf(sump).rows.skimmer, id).toBe('sump');
      expect(mode(sump), id).toBeCloseTo(optionCost(sump, 'skimmer', 'sump').setup.mode, 0);
      expect(mode(sump), id).not.toBeCloseTo(mode(hob)!, 0);
    }
  });
  it('freshwater: no skimmer line', () => { expect(skim(tankOf('g20l', undefined, false))).toBeUndefined(); });
});
